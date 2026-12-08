import { OracleFeed, PricePoint } from './oracle';

/**
 * Phase 10 follow-up: REAL price feeds (CoinGecko public API) behind the same
 * `OracleFeed` interface as the simulators.
 *
 * WHY: simulated feeds prove the aggregation math but price nothing real. The
 * median across REAL independent sources (plus simulators as tie-breakers) is
 * what makes treasury conversions trustworthy. When the network or the API is
 * unavailable the feed throws and the aggregate drops it — graceful
 * degradation to fewer sources, never a fabricated price (same contract as
 * every other feed).
 *
 * PRODUCTION NOTE: CoinGecko's free tier is rate-limited (~10-30 req/min).
 * A production deployment should use paid/signed feeds (Chainlink, Uniswap
 * TWAP) or cache aggressively; the scheduler's 5-min cadence with 5 pairs is
 * 5 requests per tick, well inside the free tier, but a burst of manual
 * refreshes can hit the limit — hence the per-request timeout and the drop-
 * on-failure contract.
 *
 * The fetch function is injectable so tests never touch the network and so a
 * deployment can swap in an authenticated proxy without touching this file.
 */

/** Minimal fetch shape — avoids depending on DOM/undici typings. */
export type FetchLike = (url: string, init?: { signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}>;

/** CoinGecko coin ids for the pairs the scheduler knows about. */
export const COINGECKO_IDS: Record<string, string> = {
  ETH: 'ethereum',
  BTC: 'bitcoin',
  DAI: 'dai',
  USDC: 'usd-coin',
  UNI: 'uniswap'
};

/**
 * Default fetch adapter. Wrapping the CALL (instead of assigning the
 * `globalThis.fetch` reference) needs no type assertion at all — the returned
 * object literal is structurally FetchLike by construction, so there is
 * nothing for a safety comment to justify.
 */
const defaultFetch: FetchLike = async (url, init) => {
  const res = await globalThis.fetch(url, init);
  return { ok: res.ok, status: res.status, json: () => res.json() };
};

export class HttpOracleFeed implements OracleFeed {
  // Tells the sync refresh() path to skip this feed entirely — calling
  // fetchPrice there would float an unawaited promise (daemon crash 2026-12-08).
  readonly async = true;

  constructor(
    public name: string = 'coingecko',
    private fetchFn: FetchLike = defaultFetch,
    private timeoutMs: number = 5000
  ) {}

  /**
   * Bulk fetch: ONE request for many pairs (rate-limit protection — the
   * per-pair fetchPrice path burst 5 requests into CoinGecko's free tier and
   * 4/5 were throttled away in live testing on 2026-12-08). Pairs the API
   * didn't answer are simply absent from the result — the aggregate treats
   * absence as "this feed has no opinion on that pair".
   *
   * Whole-request failures (network, HTTP error, bad shape) still THROW: the
   * caller drops the entire feed for this cycle rather than mixing partial
   * data of unknown freshness.
   */
  async fetchPrices(pairs: string[], now: number): Promise<PricePoint[]> {
    const wanted = pairs.map(p => p.toUpperCase());
    const coinIds = [...new Set(wanted.map(p => p.split('/')[0] ?? '').map(b => COINGECKO_IDS[b]).filter((id): id is string => !!id))];
    if (coinIds.length === 0) throw new Error(`no supported pairs in ${pairs.join(',')}`);

    const res = await this.fetchFn(
      `https://api.coingecko.com/api/v3/simple/price?ids=${coinIds.join(',')}&vs_currencies=usd&precision=full`,
      this.timeoutMs > 0 ? { signal: AbortSignal.timeout(this.timeoutMs) } : undefined
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json() as Record<string, unknown> | null;
    if (data === null || typeof data !== 'object') throw new Error('unexpected response shape');

    const out: PricePoint[] = [];
    for (const pair of wanted) {
      const [base] = pair.split('/');
      const coinId = base ? COINGECKO_IDS[base] : undefined;
      if (!coinId) continue; // unsupported pair — absent, not an error
      const entry = data[coinId] as Record<string, unknown> | undefined;
      const price = entry?.usd;
      if (typeof price !== 'number' || !isFinite(price) || price <= 0) continue; // absent, not an error
      out.push({ source: this.name, pair, price, timestamp: now });
    }
    return out;
  }

  /**
   * Fetch one pair's price. Throws on: unsupported pair, non-USD quote (the
   * simple/price endpoint is USD-based), HTTP errors, timeouts, or a response
   * whose shape isn't what we expect. Every throw is intentional — the caller
   * (refreshAsync) drops the feed and the median survives on the rest.
   */
  async fetchPrice(pair: string, now: number): Promise<PricePoint> {
    const [base, quote] = pair.toUpperCase().split('/');
    const coinId = base ? COINGECKO_IDS[base] : undefined;
    if (!base || !coinId) throw new Error(`unsupported pair ${pair}`);
    if (quote !== 'USD') throw new Error(`only USD quotes supported, got ${quote}`);

    // AbortSignal.timeout keeps a hung API from stalling the whole refresh —
    // the scheduler's tick would otherwise block forever on one bad feed.
    const res = await this.fetchFn(
      `https://api.coingecko.com/api/v3/simple/price?ids=${coinId}&vs_currencies=usd&precision=full`,
      this.timeoutMs > 0 ? { signal: AbortSignal.timeout(this.timeoutMs) } : undefined
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json() as Record<string, unknown> | null;
    const entry = data?.[coinId] as Record<string, unknown> | undefined;
    const price = entry?.usd;
    if (typeof price !== 'number' || !isFinite(price) || price <= 0) {
      throw new Error('unexpected response shape or non-positive price');
    }
    return { source: this.name, pair: pair.toUpperCase(), price, timestamp: now };
  }
}
