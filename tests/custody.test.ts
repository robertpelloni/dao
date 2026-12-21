/**
 * Linked safes / custody map — custody AS A VIEW (PARITY gap, 1.1.158 in tree).
 *
 * WHY: the treasury held balances and the cross-chain ledger held per-chain
 * balances, but nothing answered "where is the money?" with a custody
 * dimension. buildCustodyView builds the safe list as a VIEW over data the
 * tree already holds — never a new source of truth. These tests pin the
 * view semantics: Main first, per-chain safes sorted, `local:` labels only,
 * explicit empty flags, unknown-chain fallback.
 */
import { buildCustodyView, CUSTODY_NOTE } from '../src/core/custody';

describe('buildCustodyView', () => {
  test('Main treasury comes first with ledger local + disclosure note', () => {
    const view = buildCustodyView([], { USD: 100 });
    expect(view.ledger).toBe('local');
    expect(view.note).toBe(CUSTODY_NOTE);
    expect(view.safes).toHaveLength(1);
    expect(view.safes[0]).toMatchObject({
      id: 'safe-main',
      label: 'Main Treasury',
      chainId: null,
      chainName: 'Main',
      address: 'local:main-safe',
      empty: false
    });
    expect(view.safes[0]!.balances).toEqual({ USD: 100 });
  });

  test('one safe per chain, sorted by chainId, with local: labels', () => {
    const view = buildCustodyView(
      [
        { chainId: 42161, chainName: 'Arbitrum', balances: { USD: 5 } },
        { chainId: 1, chainName: 'Ethereum', balances: { USD: 10 } }
      ],
      {}
    );
    expect(view.safes.map(s => s.id)).toEqual(['safe-main', 'safe-1', 'safe-42161']);
    expect(view.safes[1]).toMatchObject({
      label: 'Ethereum Safe',
      address: 'local:eth-safe',
      empty: false
    });
    expect(view.safes[2]).toMatchObject({
      label: 'Arbitrum Safe',
      address: 'local:arbitrum-safe',
      empty: false
    });
  });

  test('unknown chains fall back to chain-<id> slug, never an on-chain address', () => {
    const view = buildCustodyView(
      [{ chainId: 9999, chainName: 'Mystery', balances: { USD: 1 } }],
      {}
    );
    const safe = view.safes.find(s => s.id === 'safe-9999')!;
    expect(safe.address).toBe('local:chain-9999-safe');
    expect(safe.address.startsWith('local:')).toBe(true);
    for (const s of view.safes) expect(s.address.startsWith('local:')).toBe(true);
  });

  test('all-zero balances mark the safe empty (explicit empty state)', () => {
    const view = buildCustodyView(
      [{ chainId: 1, chainName: 'Ethereum', balances: { USD: 0 } }],
      { USD: 0 }
    );
    expect(view.safes[0]!.empty).toBe(true);
    expect(view.safes[1]!.empty).toBe(true);
  });

  test('empty input yields Main-only view, empty when no balances', () => {
    const view = buildCustodyView([], {});
    expect(view.safes).toHaveLength(1);
    expect(view.safes[0]!.id).toBe('safe-main');
    expect(view.safes[0]!.empty).toBe(true);
  });

  test('balances are copied, not aliased — mutating input does not move the view', () => {
    const main = { USD: 50 };
    const chains = [{ chainId: 1, chainName: 'Ethereum', balances: { USD: 20 } }];
    const view = buildCustodyView(chains, main);
    main.USD = 0;
    chains[0]!.balances.USD = 0;
    expect(view.safes[0]!.balances).toEqual({ USD: 50 });
    expect(view.safes[1]!.balances).toEqual({ USD: 20 });
  });
});
