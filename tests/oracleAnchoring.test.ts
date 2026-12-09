/**
 * Simulator-anchoring tests (Phase 10, caught-live fix 2026-12-08).
 *
 * The bug these pin: 3 demo simulators anchored to a fixed ~3000 table
 * OUTNUMBERED 3 real feeds at ~1433 and dragged the median to 2211 — a number
 * no source actually reported. Simulators must now track the real-source
 * median, and must never contribute to their own anchor.
 *
 * API NOTE: RateReport exposes AGGREGATES only (rate/sources/confidence) —
 * per-source prices are read by sampling a SimulatedFeed directly after the
 * tick (deterministic within a 5-min slice), which is also the thing under
 * test. (First draft invented a getRateReport().points API; the compile
 * errors caught it.)
 */
import {
  SimulatedFeed,
  PriceOracle,
  OracleFeed,
  PricePoint,
  resetRealBaseForTests
} from '../src/core/oracle';

const NOW = 1_770_000_000_000; // fixed: keeps the wobble slice deterministic

/** Deterministic async 'real' feed returning a fixed price. */
class FakeRealFeed implements OracleFeed {
  readonly name = 'fake-real';
  fail = false;
  constructor(private price: number) {}
  async fetchPrice(pair: string, now: number): Promise<PricePoint> {
    if (this.fail) throw new Error('down');
    return { source: this.name, pair, price: this.price, timestamp: now };
  }
}

describe('SimulatedFeed anchoring', () => {
  beforeEach(() => resetRealBaseForTests());

  it('wobbles around the REAL anchor once one exists', async () => {
    const oracle = new PriceOracle([], 15 * 60 * 1000, () => NOW);
    oracle.addFeed(new FakeRealFeed(1433));
    const sim = new SimulatedFeed('feed-alpha');
    oracle.addFeed(sim);
    await oracle.refreshAsync(['ETH/USD']);

    // Sample the simulator directly (deterministic in-slice wobble).
    const simPoint = sim.fetchPrice('ETH/USD', NOW);
    // Must land within a tight band of the REAL price — before the fix it
    // wobbled around ~3000 while reality said 1433.
    expect(simPoint.price).toBeGreaterThan(1425);
    expect(simPoint.price).toBeLessThan(1441);

    // And the aggregate median is the middle of [real, sim] — both near 1433.
    const report = oracle.getRate('ETH', 'USD');
    expect(report).not.toBeNull();
    expect(report!.rate).toBeGreaterThan(1425);
    expect(report!.rate).toBeLessThan(1441);
  });

  it('falls back to the legacy table only at cold start (no anchor yet)', () => {
    const sim = new SimulatedFeed('feed-alpha');
    const p = sim.fetchPrice('ETH/USD', NOW);
    // Legacy ExchangeRateOracle's ETH/USD table price (~3000) — acceptable as
    // a documented cold-start fallback when NO real source has ever landed.
    expect(p.price).toBeGreaterThan(1000);
  });

  it('EXCLUDES simulated points from their own anchor (no self-reference)', async () => {
    const oracle = new PriceOracle([], 15 * 60 * 1000, () => NOW);
    oracle.addFeed(new FakeRealFeed(1433));
    // Two sims with large offsets: if they fed the anchor, the anchor would
    // drift from 1433 within a tick. With exclusion it stays pinned.
    const beta = new SimulatedFeed('feed-beta', 0.006, 0.5);   // +50%
    const gamma = new SimulatedFeed('feed-gamma', 0.003, -0.5); // -50%
    oracle.addFeed(beta);
    oracle.addFeed(gamma);
    await oracle.refreshAsync(['ETH/USD']);
    await oracle.refreshAsync(['ETH/USD']);

    // Anchored on the real 1433: +50% => ~2150 (band proves the anchor held).
    const p = beta.fetchPrice('ETH/USD', NOW);
    expect(p.price).toBeGreaterThan(2100);
    expect(p.price).toBeLessThan(2200);
  });

  it('keeps the previous anchor when real feeds fail (no fantasy snap-back)', async () => {
    const oracle = new PriceOracle([], 15 * 60 * 1000, () => NOW);
    const real = new FakeRealFeed(1433);
    const sim = new SimulatedFeed('feed-alpha');
    oracle.addFeed(real);
    oracle.addFeed(sim);
    await oracle.refreshAsync(['ETH/USD']);
    const anchored = sim.fetchPrice('ETH/USD', NOW).price;

    // Real feed dies next tick: no real points => anchor unchanged.
    real.fail = true;
    await oracle.refreshAsync(['ETH/USD']);
    expect(sim.fetchPrice('ETH/USD', NOW).price).toBeCloseTo(anchored, 6);
  });
});
