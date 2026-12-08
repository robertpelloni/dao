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
  confidence: number;   // 0..1 — agreement across feeds (1 = unanimous)
  timestamp: number;    // when the newest contributing feed observed it
  ageMs: number;
  stale: boolean;       // age exceeds maxAgeMs
}

export interface OracleFeed {
  name: string;
  fetchPrice(pair: string, now: number): PricePoint;
}

/**
 * Deterministic simulating feed: price wobbles within ±spread around the
 * reference rate, with a per-source offset so feeds genuinely disagree and
 * the median/confidence math is exercised. Deterministic per (source, pair,
 * time-slice) so tests and demos are reproducible.
 */
export class SimulatedFeed implements OracleFeed {
  constructor(public name: string, private spreadPct: number = 0.004, private offset: number = 0) {}

  fetchPrice(pair: string, now: number): PricePoint {
    const reference = ExchangeRateOracle.getRate(pair.split('/')[0]!, pair.split('/')[1]!);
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

  /** Pull every feed for the requested pairs. Missing/throwing feeds are dropped, not fatal. */
  refresh(pairs: string[]): void {
    for (const pair of pairs) {
      const points: PricePoint[] = [];
      for (const feed of this.feeds) {
        try {
          points.push(feed.fetchPrice(pair, this.now()));
        } catch {
          // A failing feed must not take down the aggregate — the whole point
          // of multi-source aggregation is surviving bad feeds.
        }
      }
      if (points.length > 0) this.last.set(pair, points);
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
