import { PriceOracle, OracleScheduler, OracleFeed, PricePoint } from '../src/core/oracle';

/**
 * OracleScheduler tests.
 *
 * WHY: the scheduler keeps treasury rates from going silently stale, so its
 * contract is load-bearing: it must tick immediately on start (no empty window
 * at boot), tick on interval, stop cleanly (idempotently), and report honest
 * status including "never ran". Timers are injected fakes — deterministic, no
 * sleeps, no flaky timing assertions.
 */
describe('OracleScheduler', () => {
  // Feed stamps with the LIVE test clock — a fixed timestamp makes ageMs
  // assertions lie (the exact trap from oracle.test.ts; the helper takes the
  // clock explicitly so no test can forget it).
  const feed = (price: number, clock: () => number): OracleFeed => ({
    name: 'f',
    fetchPrice: (pair: string): PricePoint => ({ source: 'f', pair, price, timestamp: clock() })
  });

  /** Minimal fake setInterval/clearInterval that records the callback for manual ticking.
   *  fire() returns the callback's result so async ticks can be awaited. */
  function fakeTimers() {
    let cb: (() => unknown) | null = null;
    let cleared = false;
    return {
      setIntervalFn: ((fn: () => unknown) => { cb = fn; return 1 as unknown as ReturnType<typeof setInterval>; }) as unknown as typeof setInterval,
      clearIntervalFn: (() => { cleared = true; cb = null; }) as unknown as typeof clearInterval,
      fire: () => cb && cb(),
      wasCleared: () => cleared
    };
  }

  test('start() refreshes immediately (no stale window at boot)', () => {
    let now = 1000;
    const oracle = new PriceOracle([feed(5, () => now)], 60_000, () => now);
    const t = fakeTimers();
    const sched = new OracleScheduler(oracle, ['ETH/USD'], 60_000, () => now, t.setIntervalFn, t.clearIntervalFn);

    expect(oracle.getRate('ETH', 'USD')).toBeNull(); // nothing before start
    sched.start();
    expect(oracle.getRate('ETH', 'USD')!.rate).toBe(5); // refreshed on start
    expect(sched.status().running).toBe(true);
    expect(sched.status().lastRefresh).toBe(1000);
  });

  test('each tick refreshes and updates status age', async () => {
    let now = 0;
    const oracle = new PriceOracle([feed(7, () => now)], 60_000, () => now);
    const t = fakeTimers();
    const sched = new OracleScheduler(oracle, ['ETH/USD'], 60_000, () => now, t.setIntervalFn, t.clearIntervalFn);
    sched.start();

    now = 5_000;
    await t.fire(); // interval tick (async — must be awaited before asserting)
    expect(oracle.getRate('ETH', 'USD')!.ageMs).toBe(0);
    expect(sched.status().ageMs).toBe(0);

    now = 9_000;
    expect(sched.status().ageMs).toBe(4_000); // nothing ran since the last tick
    expect(oracle.getRate('ETH', 'USD')!.ageMs).toBe(4_000);
  });

  test('stop() clears the timer and is idempotent', () => {
    const oracle = new PriceOracle([feed(1, () => 0)], 60_000, () => 0);
    const t = fakeTimers();
    const sched = new OracleScheduler(oracle, ['ETH/USD'], 60_000, () => 0, t.setIntervalFn, t.clearIntervalFn);
    sched.start();
    sched.stop();
    sched.stop(); // must not throw or double-clear
    expect(t.wasCleared()).toBe(true);
    expect(sched.status().running).toBe(false);
  });

  test('status() before start reports never-ran honestly', () => {
    const oracle = new PriceOracle([feed(1, () => 0)], 60_000, () => 0);
    const t = fakeTimers();
    const sched = new OracleScheduler(oracle, ['ETH/USD'], 60_000, () => 0, t.setIntervalFn, t.clearIntervalFn);
    const s = sched.status();
    expect(s.running).toBe(false);
    expect(s.lastRefresh).toBeNull();
    expect(s.ageMs).toBeNull();
    expect(s.pairs).toEqual(['ETH/USD']);
    expect(s.intervalMs).toBe(60_000);
  });

  test('tick() refreshes all configured pairs', () => {
    const oracle = new PriceOracle([feed(2, () => 0)], 60_000, () => 0);
    const t = fakeTimers();
    const sched = new OracleScheduler(oracle, ['ETH/USD', 'BTC/USD'], 60_000, () => 0, t.setIntervalFn, t.clearIntervalFn);
    sched.tick();
    expect(oracle.getRates().map(r => r.pair)).toEqual(['BTC/USD', 'ETH/USD']);
    expect(sched.status().lastRefreshCount).toBe(2);
  });
});
