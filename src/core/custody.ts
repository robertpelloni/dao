import type { ChainBalance } from '../chains/ledger';

/**
 * Linked safes / custody map — custody AS A VIEW (PARITY gap, 1.1.158 in tree).
 *
 * WHY THIS EXISTS: the treasury held balances and the cross-chain ledger held
 * per-chain balances, but the dashboard answered "where is the money?" with
 * two disconnected tables and no custody dimension. This module builds the
 * safe list as a VIEW over data the tree already holds — ledger per-chain
 * balances plus Main treasury balances — not a new source of truth.
 *
 * HONESTY MODEL: every address here is a `local:` custody label (e.g.
 * `local:eth-safe`), never an on-chain address. Every payload carries
 * `ledger: 'local'`. When real chain connectivity lands, this view becomes
 * the reconciliation target for on-chain reads.
 */

export interface SafeView {
  /** 'safe-main' for the Main treasury, `safe-<chainId>` per chain. */
  id: string;
  /** 'Main Treasury' or `<chainName> Safe`. */
  label: string;
  /** Null for Main, the EVM chain id for chain safes. */
  chainId: number | null;
  /** 'Main' or the chain name. */
  chainName: string;
  /** Simulated custody label — NEVER an on-chain address. */
  address: string;
  /** Token -> amount for this safe (zero when absent — absence is zero). */
  balances: Record<string, number>;
  /** True when every balance is zero — drives the explicit empty state. */
  empty: boolean;
}

export interface CustodyView {
  ledger: 'local';
  safes: SafeView[];
  /** Honest disclosure carried in the payload so the UI shows it, not hides it. */
  note: string;
}

/** Short slugs for the `local:` custody labels. Unknown chains fall back to `chain-<id>`. */
const SHORT_SLUGS: Record<number, string> = {
  1: 'eth',
  10: 'optimism',
  8453: 'base',
  42161: 'arbitrum'
};

export const CUSTODY_NOTE =
  'Simulated custody: one safe per known chain plus the Main treasury. ' +
  'Addresses are local: labels, not on-chain addresses. Balances come from the ' +
  'local ledger model (ledger: local), not from on-chain reads. ' +
  'Chain safes project the ledger onto ETH/BTC/DAI/USDC/UNI; off-list tokens ' +
  '(e.g. USD/GOV) held on a chain are stored but not shown in chain safes, ' +
  'while the Main safe passes treasury balances through verbatim.';

/**
 * Build the safe list: Main treasury first, then one safe per chain in the
 * breakdown (sorted by chainId). Unknown chains can never appear — the
 * ledger rejects them at deposit/route time, so they never reach this view.
 */
export function buildCustodyView(
  chains: ChainBalance[],
  mainBalances: Record<string, number>
): CustodyView {
  const main: SafeView = {
    id: 'safe-main',
    label: 'Main Treasury',
    chainId: null,
    chainName: 'Main',
    address: 'local:main-safe',
    balances: { ...mainBalances },
    empty: Object.values(mainBalances).every(v => v === 0)
  };

  const chainSafes: SafeView[] = [...chains]
    .sort((a, b) => a.chainId - b.chainId)
    .map(c => {
      const slug = SHORT_SLUGS[c.chainId] ?? `chain-${c.chainId}`;
      const balances = { ...c.balances };
      return {
        id: `safe-${c.chainId}`,
        label: `${c.chainName} Safe`,
        chainId: c.chainId,
        chainName: c.chainName,
        address: `local:${slug}-safe`,
        balances,
        empty: Object.values(balances).every(v => v === 0)
      };
    });

  return { ledger: 'local', safes: [main, ...chainSafes], note: CUSTODY_NOTE };
}
