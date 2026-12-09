import { ExchangeRateOracle } from './treasury';

/**
 * Phase 10: External Oracle integration (real-world data feeds).
 *
 * WHY THIS EXISTS: `ExchangeRateOracle.getRate` was a hardcoded table
 * (ETH: 3000, BTC: 60000 …) — treasury conversions silently misprice whenever
 * markets move, and nobody can see how old a rate is. A governance treasury
 * routing real funds needs prices that are (a) fresh, (b) aggregated across
 * independent sources so one compromised feed can't set the price, and (c)
 * auditable: every rate carries its age, its feed count, and its agreement.
 *
 * DESIGN: pluggable feeds each report {price, timestamp}; the oracle takes the
 * MEDIAN across feeds (manipulation-resistant: one outlier feed cannot move the
 * median), then reports confidence as feed agreement. Rates older than
 * `maxAgeMs` are flagged stale — callers should refuse to trade on stale
 * prices rather than pretend. `ExchangeRateOracle.getRate` delegates here and
 * falls back to its legacy table until the first refresh, so existing
 * conversion paths (crowdfunding matching, treasury) keep working unchanged.
 *
 * PRODUCTION NOTE: the bundled feeds are deterministic simulators for the PoC.
 * A real deployment swaps in Chainlink/Uniswap TWAP feeds implementing the
 * same `OracleFeed` interface — the aggregation/staleness logic is unchanged.
 */

export interface PricePoint {
  source: string;
  pair: string;      // e.g. 'ETH/USD'
  price: number;
  timestamp: number; // epoch ms when the feed observed the price
}

export interface RateReport {
  pair: string;
  rate: number;         // median across feeds
  feedCount: number;    // feeds that contributed
  sources: string[];    // which feeds contributed (auditability)
  confidence: number;   // 0..1 — agreement across feeds (1 = unanimous)
  timestamp: number;    // when the newest contributing feed observed it
  ageMs: number;
  stale: boolean;       // age exceeds maxAgeMs
}

export interface OracleFeed {
  name: string;
  /**
   * True for DEMO simulators. Real feeds (HTTP/on-chain) leave this unset and
   * their median becomes the simulator anchor (see realBaseByPair) — without
   * it the simulators drift from reality and, when they outnumber real feeds,
   * they DOMINATE the median (caught live 2026-12-08: 3 fantasy-~3000 sims vs
   * 3 real ~1433 feeds produced a median of 2211 — a number no source vouched
   * for). Simulated = excluded from the anchor computation.
   */
  readonly simulated?: boolean;
  /**
   * True when fetchPrice resolves asynchronously (HTTP feeds, etc.). The SYNC
   * refresh() path skips such feeds WITHOUT invoking them — invoking would
   * both waste rate-limit budget and float a promise nobody awaits (that
   * exact pattern crashed the daemon 2026-12-08: a discarded 429 rejection
   * became an unhandledRejection and Node killed the process).
   */
  readonly async?: boolean;
  /**
   * Sync for simulated feeds, async for real HTTP feeds (Phase 10 follow-up).
   * `refresh()` only collects sync results; `refreshAsync()` awaits both.
   */
  fetchPrice(pair: string, now: number): PricePoint | Promise<PricePoint>;
  /**
   * Optional bulk path: fetch MANY pairs in one request. Discovered live
   * (2026-12-08): per-pair HTTP calls burst 5 requests into CoinGecko's free
   * tier and 4/5 got rate-limited away. refreshAsync() prefers this when a
   * feed provides it — one request per tick instead of one per pair.
   */
  fetchPrices?(pairs: string[], now: number): Promise<PricePoint[]>;
}

/**
 * Real-source anchor per pair: the median of NON-simulated points from the
 * last refreshAsync. SimulatedFeed reads it so demo feeds wobble AROUND
 * reality instead of around the legacy ExchangeRateOracle's fixed table
 * (which still serves as the cold-start fallback and is deliberately left
 * untouched — the v1.1.123 circularity note still applies to it).
 */
const realBaseByPair = new Map<string, number>();

/** Exported for tests/demo reset only. */
export function resetRealBaseForTests(): void {
  realBaseByPair.clear();
}

/**
 * Deterministic simulating feed: price wobbles within ±spread around the
 * reference rate, with a per-source offset so feeds genuinely disagree and
 * the median/confidence math is exercised. Deterministic per (source, pair,
 * time-slice) so tests and demos are reproducible.
 */
export class SimulatedFeed implements OracleFeed {
  readonly simulated = true as const;

  constructor(public name: string, private spreadPct: number = 0.004, private offset: number = 0) {}

  fetchPrice(pair: string, now: number): PricePoint {
    // Anchor preference: REAL sources first (updated each async tick), then
    // the legacy fixed table for cold start / offline demos.
    const reference = realBaseByPair.get(pair)
      ?? ExchangeRateOracle.getRate(pair.split('/')[0]!, pair.split('/')[1]!);
    // Time slice (5 min) + source name seed the wobble — stable within a
    // slice, drifting across slices like a real feed.
    const slice = Math.floor(now / (5 * 60 * 1000));
    const seed = [...(this.name + pair + slice)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const wobble = ((seed % 2000) / 1000 - 1) * this.spreadPct; // ±spread
    return {
      source: this.name,
      pair,
      price: reference * (1 + wobble + this.offset),
      timestamp: now
    };
  }
}

export class PriceOracle {
  // pair -> contributing price points from the last refresh
  private last: Map<string, PricePoint[]> = new Map();

  constructor(
    private feeds: OracleFeed[] = [new SimulatedFeed('feed-alpha'), new SimulatedFeed('feed-beta', 0.006, 0.001), new SimulatedFeed('feed-gamma', 0.003, -0.001)],
    private maxAgeMs: number = 15 * 60 * 1000,
    private now: () => number = () => Date.now()
  ) {}

  /**
   * Register an extra feed at runtime (e.g. the real HTTP feed at server boot,
   * so importing this module never touches the network).
   */
  addFeed(feed: OracleFeed): void {
    this.feeds.push(feed);
  }

  /**
   * Pull every SYNC feed for the requested pairs. Async (HTTP) feeds are
   * skipped here — use refreshAsync() to include them. Missing/throwing feeds
   * are dropped, not fatal.
   */
  refresh(pairs: string[]): void {
    for (const pair of pairs) {
      const points: PricePoint[] = [];
      for (const feed of this.feeds) {
        if (feed.async) continue; // don't even invoke — see the interface note
        try {
          const point = feed.fetchPrice(pair, this.now());
          if (point instanceof Promise) {
            // Unmarked async feed: neutralize the floating rejection (a bare
            // `continue` here is what crashed the daemon) and skip storing.
            void point.catch(() => { /* feed failed — same drop contract */ });
            continue;
          }
          points.push(point);
        } catch {
          // A failing feed must not take down the aggregate — the whole point
          // of multi-source aggregation is surviving bad feeds.
        }
      }
      if (points.length > 0) this.last.set(pair, points);
    }
  }

  /**
   * Pull ALL feeds (sync + async) for the requested pairs. Results REPLACE the
   * pair's feed set wholesale: a feed that fails this cycle is simply absent
   * from the aggregate rather than leaving stale points from a previous cycle.
   *
   * Bulk-capable feeds (fetchPrices) are called ONCE per refresh instead of
   * once per pair — rate-limit protection discovered live (see OracleFeed).
   */
  async refreshAsync(pairs: string[]): Promise<void> {
    // pair -> points collected this cycle
    const collected = new Map<string, PricePoint[]>();
    const add = (point: PricePoint) => {
      const list = collected.get(point.pair) ?? [];
      list.push(point);
      collected.set(point.pair, list);
    };

    // TWO-PHASE REFLECT (caught live by tests/oracleAnchoring): sims must run
    // AFTER the real feeds and AFTER the anchor update — collecting in feed
    // order let tick 1 store legacy-anchored sim points beside fresh real
    // ones (median 2212 = [1433, ~2991], a number no source reported). Phase
    // order also matches the semantics: reality first, demo wobble second.
    const simulatedNames = new Set(this.feeds.filter(f => f.simulated).map(f => f.name));

    // PHASE 1: real (non-simulated) feeds.
    for (const feed of this.feeds) {
      if (feed.simulated) continue;
      await this.collectFrom(feed, pairs, add);
    }

    // ANCHOR UPDATE (before sims read it): median of the REAL points per
    // pair. Excluding simulated points prevents self-reference (sims
    // anchoring on a median they helped set). No real points this tick →
    // keep the previous anchor (a dead RPC must not yank the demo feeds back
    // to the fantasy table).
    for (const [pair, points] of collected) {
      const real = points.filter(p => !simulatedNames.has(p.source)).map(p => p.price).sort((a, b) => a - b);
      if (real.length === 0) continue;
      const mid = Math.floor(real.length / 2);
      const anchor = real.length % 2 === 1 ? real[mid]! : (real[mid - 1]! + real[mid]!) / 2;
      if (isFinite(anchor) && anchor > 0) realBaseByPair.set(pair, anchor);
    }

    // PHASE 2: simulated feeds — now anchored to THIS tick's reality.
    for (const feed of this.feeds) {
      if (!feed.simulated) continue;
      await this.collectFrom(feed, pairs, add);
    }

    for (const [pair, points] of collected) {
      if (points.length > 0) this.last.set(pair, points);
    }
  }

  /**
   * Pull one feed's points into the collector. Bulk-capable feeds are called
   * ONCE for all pairs; single-pair feeds are called per pair. All failures
   * are contained here (whole-feed and per-pair) — same contract as refresh().
   * Extracted to keep the two-phase orchestration readable.
   */
  private async collectFrom(feed: OracleFeed, pairs: string[], add: (p: PricePoint) => void): Promise<void> {
    try {
      if (feed.fetchPrices) {
        // Bulk path: one call for all pairs. A feed may legitimately return
        // fewer pairs than asked (unsupported pair) — absence is fine.
        for (const point of await feed.fetchPrices(pairs, this.now())) add(point);
      } else {
        for (const pair of pairs) {
          try {
            add(await feed.fetchPrice(pair, this.now()));
          } catch {
            // Per-pair failure on a non-bulk feed drops only that pair.
          }
        }
      }
    } catch {
      // Whole-feed failure (bulk request died, etc.): drop the feed, keep
      // whatever the other feeds contributed.
    }
  }

  /** Median-based report for one pair; null until at least one refresh landed. */
  getRate(base: string, quote: string): RateReport | null {
    const pair = `${base.toUpperCase()}/${quote.toUpperCase()}`;
    const points = this.last.get(pair);
    if (!points || points.length === 0) return null;

    const prices = points.map(p => p.price).sort((a, b) => a - b);
    const mid = Math.floor(prices.length / 2);
    const median = prices.length % 2 === 0 ? (prices[mid - 1]! + prices[mid]!) / 2 : prices[mid]!;

    // Agreement: 1 - (spread / median), clamped to [0,1]. Unanimous = 1.
    const spread = prices[prices.length - 1]! - prices[0]!;
    const confidence = Math.max(0, Math.min(1, 1 - spread / median));

    const timestamp = Math.max(...points.map(p => p.timestamp));
    return {
      pair,
      rate: median,
      feedCount: points.length,
      sources: points.map(p => p.source).sort(),
      confidence: Number(confidence.toFixed(4)),
      timestamp,
      ageMs: this.now() - timestamp,
      stale: this.now() - timestamp > this.maxAgeMs
    };
  }

  /** All tracked pairs' reports (only pairs that have been refreshed). */
  getRates(): RateReport[] {
    const out: RateReport[] = [];
    for (const pair of this.last.keys()) {
      const [base, quote] = pair.split('/');
      const report = this.getRate(base!, quote!);
      if (report) out.push(report);
    }
    return out.sort((a, b) => a.pair.localeCompare(b.pair));
  }
}

/** Singleton wired to simulated feeds; routes/tests use it. */
export const globalPriceOracle = new PriceOracle();

/**
 * Synchronous snapshot accessor for the legacy conversion path: returns the
 * aggregated rate when fresh data exists, else null (caller falls back to the
 * legacy table). Kept sync because TreasuryManager's conversion math is sync.
 */
export function snapshotRate(fromToken: string, toToken: string): number | null {
  const report = globalPriceOracle.getRate(fromToken, toToken);
  if (!report || report.stale) return null;
  return report.rate;
}

/**
 * Phase 10 follow-up: automatic feed refresh.
 *
 * WHY: without a scheduler, data is only fresh when someone clicks "Refresh"
 * — a treasury pricing stale rates silently defeats the oracle's purpose.
 * The scheduler pulls the majors on a fixed interval and records the last
 * refresh, so `/oracle/status` can answer "how fresh is this data, really?"
 *
 * Timer functions are injectable so tests drive ticks deterministically
 * instead of sleeping. `stop()` is idempotent — safe for repeated boot/teardown
 * (the API server restarts this in tests and dev reloads).
 */
export class OracleScheduler {
  lastRefresh: number | null = null;
  lastRefreshCount = 0;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private oracle: PriceOracle,
    private pairs: string[] = ['ETH/USD', 'BTC/USD', 'DAI/USD', 'USDC/USD', 'UNI/USD'],
    private intervalMs: number = 5 * 60 * 1000,
    private now: () => number = () => Date.now(),
    private setIntervalFn: typeof setInterval = setInterval,
    private clearIntervalFn: typeof clearInterval = clearInterval
  ) {}

  /** Refresh once immediately (sync — instant simulator data), then on every
   * interval tick via tickAsync() so HTTP feeds are included in steady state.
   * The interval callback RETURNS the tick promise so tests can await the
   * fake interval fire deterministically (fire-and-forget for setInterval). */
  start(): this {
    this.tick();
    this.timer = this.setIntervalFn(() => this.tickAsync(), this.intervalMs);
    return this;
  }

  stop(): void {
    if (this.timer !== null) {
      this.clearIntervalFn(this.timer);
      this.timer = null;
    }
  }

  /** One refresh cycle. Public so tests (and the manual endpoint) can drive it directly. */
  tick(): void {
    this.oracle.refresh(this.pairs);
    this.lastRefresh = this.now();
    this.lastRefreshCount = this.pairs.length;
  }

  /**
   * Async variant: includes HTTP feeds. The interval callback and server boot
   * use this; tick() stays sync so existing callers/tests keep deterministic
   * behavior with simulator-only feeds.
   */
  async tickAsync(): Promise<void> {
    await this.oracle.refreshAsync(this.pairs);
    this.lastRefresh = this.now();
    this.lastRefreshCount = this.pairs.length;
  }

  status() {
    return {
      running: this.timer !== null,
      intervalMs: this.intervalMs,
      pairs: this.pairs,
      lastRefresh: this.lastRefresh,
      lastRefreshCount: this.lastRefreshCount,
      // How stale the auto-refresh loop itself is — null means never ran.
      ageMs: this.lastRefresh === null ? null : this.now() - this.lastRefresh
    };
  }
}

/** Singleton scheduler; the API server starts/stops it at boot/teardown. */
export const globalOracleScheduler = new OracleScheduler(globalPriceOracle);
