# Linked Safes / Custody Map — build spec (PARITY gap, 2026-12-13)

Scope: close the PARITY.md gap — "Linked safes / custody map on treasury"
(PARITY.md §3.5: "Safe rows → detail"). No shell was available in this
cycle, so this is a spec only. No code was changed.

## 1. What exists today (verified by file read)

- `TreasuryManager` (`src/core/treasury.ts:30-42`) holds three maps —
  `treasuryBalances`, `matchingPools`, `subjectPools` — with zero
  custody/safe dimension.
- `src/api/routes/treasury.ts` serves exactly four routes — `/pools`
  (:11), `/balances` (:24), `/intake` (:37), `/allocate` (:60) — with no
  safe endpoints.
- `TreasuryDashboard.tsx:7-98` renders balances + pools + intake/allocate
  with no safe rows; case-insensitive `\bsafes?\b` over `src` +
  `frontend/src` returns only incidental matches. Gap still open.
- `ChainLedger` (`src/chains/ledger.ts`) is `CHAIN_NAMES`-keyed (:41-46:
  Ethereum/Optimism/Base/Arbitrum) and stamps `ledger: 'local'` on every
  result (:37) — the honesty token this spec reuses.

## 2. Proposed shape — custody-as-view (no new source of truth)

One safe per `CHAIN_NAMES` entry plus the Main treasury: the safes list is
a VIEW over data the tree already holds (ledger per-chain balances +
treasury-wide balances), not a new store. Safe rows carry `local:`
address labels (e.g. `local:eth-safe`) and every payload carries
`ledger: 'local'` — simulated custody, labeled as such, never invented
on-chain addresses. Empty states are explicit per safe, never blank.

## 3. Touch list (for the implementing session)

1. `src/core/custody.ts` (new, pure view): build the safe list from
   `ChainLedger` chains + Main treasury balances; `local:` labels.
2. `src/api/routes/treasury.ts`: `GET /treasury/safes` serving the view
   with `ledger: 'local'` on the envelope.
3. `TreasuryDashboard.tsx`: "Linked safes" card (label + chain +
   address rows → detail fold with that safe's ledger balances and
   oracle USD/staleness, reusing the `TreasuryRouting.tsx:19-31` shape).
4. `scripts/smoke-routes.sh`: one `GET /treasury/safes` check (no
   `/health` change — `:1188-1196` already serves `version`).

## 4. Tests + acceptance gate

- View test: one safe per `CHAIN_NAMES` + Main; `local:` labels;
  `ledger: 'local'`; unknown chain never appears (ledger rejects it).
- Router test: `GET /safes` returns the view shape; empty ledger yields
  the explicit empty note, never a silent blank.
- Acceptance: `tsc --noEmit` (root + frontend) clean, `vite build`
  green, full jest suite green, daemon restart on :3137 +
  `./scripts/smoke-routes.sh` → ALL ROUTES OK incl. the safes check.

## 5. Out of scope

Per-safe signing, Safe/Boardroom API import, real chain reads — all need
Robert's milestone call (deploy hardening vs contracts vs audit). This
slice answers "where the money lives" as a labeled local view only.

## 6. Known scope limit (2026-12-16, spec-scoped — no code change)

Chain safes project `ChainLedger.breakdown()` onto the fixed 5-token
universe (ETH/BTC/DAI/USDC/UNI); off-list tokens deposited on a chain
(e.g. USD — also the intake/allocate route default) are stored in the
ledger but invisible in every chain safe, while the Main safe passes
treasury balances through verbatim. `CUSTODY_NOTE` and the `GET
/treasury/safes` route comment now disclose this. Full fix (union the
token universe at the route layer + ledger accessor) is queued for the
shell session with `tsc` + jest + live check.
