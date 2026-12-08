import { PriceOracle, SimulatedFeed, OracleFeed, PricePoint, snapshotRate } from '../src/core/oracle';

/**
 * Phase 10: price oracle tests.
 *
 * WHY: the legacy `ExchangeRateOracle.getRate` was a hardcoded table —
 * treasury conversions silently mispriced on market moves and nobody could see
 * rate age. These tests pin the properties the oracle exists for: median
 * aggregation (one bad feed can't move the price), survival of failing feeds,
 * staleness flagging, and honest empty-state semantics.
 */
describe('PriceOracle', () => {
  const fixedFeed = (name: string, price: number, ts: number = 1000): OracleFeed => ({
    name,
    fetchPrice: (pair: string): PricePoint => ({ source: name, pair, price, timestamp: ts })
  });

  test('aggregates multiple feeds by median (one outlier cannot move the price)', () => {
    let now = 5000;
    const oracle = new PriceOracle(
      [fixedFeed('a', 100), fixedFeed('b', 101), fixedFeed('c', 102), fixedFeed('evil', 99999)],
      60_000,
      () => now
    );
    oracle.refresh(['ETH/USD']);
    const report = oracle.getRate('ETH', 'USD')!;
    // Median of [100, 101, 102, 99999] is (101+102)/2 = 101.5 — the outlier is ignored.
    expect(report.rate).toBe(101.5);
    expect(report.feedCount).toBe(4);
    // A single extreme outlier collapses confidence to 0 (honest: the feeds
    // wildly disagree) but cannot flip the rate — that is the whole point.
    expect(report.confidence).toBe(0);
  });

  test('unanimous feeds report full confidence', () => {
    const oracle = new PriceOracle([fixedFeed('a', 50), fixedFeed('b', 50)], 60_000, () => 2000);
    oracle.refresh(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')!.confidence).toBe(1);
  });

  test('a failing feed is dropped without breaking the aggregate', () => {
    const broken: OracleFeed = { name: 'broken', fetchPrice: () => { throw new Error('feed down'); } };
    const oracle = new PriceOracle([broken, fixedFeed('ok', 42)], 60_000, () => 1000);
    oracle.refresh(['ETH/USD']);
    const report = oracle.getRate('ETH', 'USD')!;
    expect(report.rate).toBe(42);
    expect(report.feedCount).toBe(1);
  });

  test('rates go stale after maxAgeMs and fresh reports clear the flag', () => {
    let now = 10_000;
    // This feed stamps with the LIVE clock so refresh() genuinely renews data
    // (fixedFeed stamps a constant — the first version of this test forgot
    // that and the refresh silently re-stamped old data).
    const clockFeed: OracleFeed = {
      name: 'clock',
      fetchPrice: (pair: string): PricePoint => ({ source: 'clock', pair, price: 10, timestamp: now })
    };
    const oracle = new PriceOracle([clockFeed], 5_000, () => now);
    oracle.refresh(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')!.stale).toBe(false);

    now = 10_000 + 5_001; // 1ms past the threshold
    expect(oracle.getRate('ETH', 'USD')!.stale).toBe(true);

    oracle.refresh(['ETH/USD']); // feeds stamp with `now`
    expect(oracle.getRate('ETH', 'USD')!.stale).toBe(false);
    expect(oracle.getRate('ETH', 'USD')!.ageMs).toBe(0);
  });

  test('unknown pairs return null from getRate and are omitted from getRates', () => {
    const oracle = new PriceOracle([fixedFeed('a', 1)], 60_000, () => 0);
    expect(oracle.getRate('ETH', 'USD')).toBeNull();
    oracle.refresh(['BTC/USD']);
    expect(oracle.getRates().map(r => r.pair)).toEqual(['BTC/USD']);
    expect(oracle.getRate('ETH', 'USD')).toBeNull();
  });

  test('all feeds failing leaves no data point (never invents a rate)', () => {
    const broken: OracleFeed = { name: 'broken', fetchPrice: () => { throw new Error('down'); } };
    const oracle = new PriceOracle([broken], 60_000, () => 0);
    oracle.refresh(['ETH/USD']);
    expect(oracle.getRate('ETH', 'USD')).toBeNull();
    expect(oracle.getRates()).toEqual([]);
  });

  test('simulated feeds disagree slightly and stay near the reference rate', () => {
    const oracle = new PriceOracle(
      [new SimulatedFeed('a'), new SimulatedFeed('b'), new SimulatedFeed('c')],
      60_000,
      () => 1_700_000_000_000
    );
    oracle.refresh(['ETH/USD', 'BTC/USD']);
    const eth = oracle.getRate('ETH', 'USD')!;
    // Legacy reference for ETH/USD is 3000; simulator wobble is <1.5%.
    expect(eth.rate).toBeGreaterThan(2950);
    expect(eth.rate).toBeLessThan(3050);
    expect(eth.feedCount).toBe(3);
    expect(eth.confidence).toBeGreaterThan(0.95);
    expect(oracle.getRate('BTC', 'USD')!.rate).toBeGreaterThan(59_000);
  });

  test('snapshotRate refuses to guess when no fresh aggregate exists', () => {
    // The global singleton starts empty — snapshot must return null, and the
    // legacy ExchangeRateOracle table handles the fallback in conversion math.
    // (Identity pairs like ETH/ETH resolve to 1 in that legacy path; the
    // snapshot only ever reports real aggregate data.)
    expect(snapshotRate('NOPE', 'USD')).toBeNull();
  });
});
