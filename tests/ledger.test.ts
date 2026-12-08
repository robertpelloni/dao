import { ChainLedger, CHAIN_NAMES } from '../src/chains/ledger';

/**
 * Cross-chain treasury ledger tests.
 *
 * WHY: `/bridge/sync-treasury` used to return a hardcoded 0. This ledger is
 * real local logic, so its invariants are load-bearing for the dashboard:
 * routing must CONSERVE total value (can never mint or burn), balances can
 * never go negative, and every bad input must be rejected with a reason
 * instead of corrupting the ledger.
 */
describe('ChainLedger', () => {
  test('deposit credits a chain; balance and aggregate reflect it', () => {
    const ledger = new ChainLedger();
    ledger.deposit(1, 'ETH', 10);
    ledger.deposit(10, 'ETH', 5);
    expect(ledger.balance(1, 'ETH')).toBe(10);
    expect(ledger.aggregate('ETH')).toBe(15);
    // Absence is zero, not unknown.
    expect(ledger.balance(8453, 'ETH')).toBe(0);
  });

  test('route conserves total value across chains (never mints or burns)', () => {
    const ledger = new ChainLedger();
    ledger.deposit(1, 'USDC', 100);
    ledger.deposit(10, 'USDC', 20);
    const before = ledger.aggregate('USDC');

    const result = ledger.route(1, 10, 'USDC', 30);

    expect(ledger.aggregate('USDC')).toBe(before); // conservation
    expect(result.fromRemaining).toBe(70);
    expect(result.toNewBalance).toBe(50);
    expect(result.ledger).toBe('local'); // explicit: local move, not an on-chain tx
  });

  test('route rejects insufficient balance without partially applying', () => {
    const ledger = new ChainLedger();
    ledger.deposit(1, 'ETH', 1);
    expect(() => ledger.route(1, 10, 'ETH', 2)).toThrow('Insufficient ETH');
    // Nothing moved — the failed route must leave the ledger untouched.
    expect(ledger.balance(1, 'ETH')).toBe(1);
    expect(ledger.balance(10, 'ETH')).toBe(0);
  });

  test('route rejects same-chain, unknown-chain, and bad amounts', () => {
    const ledger = new ChainLedger();
    ledger.deposit(1, 'ETH', 5);
    expect(() => ledger.route(1, 1, 'ETH', 1)).toThrow('must differ');
    expect(() => ledger.route(1, 999999, 'ETH', 1)).toThrow('Unknown chain 999999');
    expect(() => ledger.route(999999, 1, 'ETH', 1)).toThrow('Unknown chain 999999');
    expect(() => ledger.route(1, 10, 'ETH', -5)).toThrow('finite positive');
    expect(() => ledger.route(1, 10, 'ETH', NaN)).toThrow('finite positive');
    expect(() => ledger.route(1, 10, 'ETH', Infinity)).toThrow('finite positive');
  });

  test('deposit rejects bad amounts and unknown chains', () => {
    const ledger = new ChainLedger();
    expect(() => ledger.deposit(1, 'ETH', 0)).toThrow('finite positive');
    expect(() => ledger.deposit(1, 'ETH', -1)).toThrow('finite positive');
    expect(() => ledger.deposit(123456, 'ETH', 1)).toThrow('Unknown chain 123456');
  });

  test('breakdown reports every registered chain with zero-defaulted tokens', () => {
    const ledger = new ChainLedger();
    ledger.deposit(10, 'UNI', 3);
    const rows = ledger.breakdown(['ETH', 'UNI']);
    expect(rows.map(r => r.chainId)).toEqual([1, 10, 8453, 42161]);
    expect(rows.every(r => r.chainName === CHAIN_NAMES[r.chainId])).toBe(true);
    const optimism = rows.find(r => r.chainId === 10)!;
    expect(optimism.balances).toEqual({ ETH: 0, UNI: 3 });
  });

  test('multi-hop routing chains conserves value at every hop', () => {
    const ledger = new ChainLedger();
    ledger.deposit(1, 'DAI', 100);
    const total = ledger.aggregate('DAI');
    ledger.route(1, 10, 'DAI', 40);
    ledger.route(10, 8453, 'DAI', 15);
    ledger.route(8453, 42161, 'DAI', 5);
    expect(ledger.aggregate('DAI')).toBe(total);
    expect(ledger.balance(1, 'DAI')).toBe(60);
    expect(ledger.balance(10, 'DAI')).toBe(25);
    expect(ledger.balance(8453, 'DAI')).toBe(10);
    expect(ledger.balance(42161, 'DAI')).toBe(5);
  });
});
