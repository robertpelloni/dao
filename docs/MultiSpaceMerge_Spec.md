# Multi-Space Proposal Merge + Space Dropdown — build spec (PARITY gap, 2026-12-13)

Scope: close the PARITY.md gap — "Multi-space proposal merge + space dropdown
(Snapshot multi-governor pattern)" (PARITY.md line 152; TODO.md parity board).
No shell was available in this cycle, so this is a spec only. No code was changed.

## 1. What exists today (verified by file read)

- There is NO space concept in the tree: `spaceId` appears nowhere in `src/` or
  `frontend/src` (literal search, zero matches). The space analogue is the
  committee: `Proposal.committeeId: string` (required, `src/models/types.ts:64`).
- `GET /proposals` (`src/api/server.ts:541-543`) returns ALL proposals
  unfiltered. `GET /committees` (`server.ts:329-330`) returns all committees
  from `globalStore` — the space list already has an endpoint, the UI just does
  not use it.
- `frontend/src/components/ProposalForm.tsx:139-147` — the committee picker is
  a HARDCODED 3-option select (Infrastructure / Education / Healthcare), not
  fed by `GET /committees`. A committee created via `POST /committees` can
  never be picked at creation time.
- `frontend/src/components/ProposalList.tsx` + `frontend/src/hooks/useProposalFilters.ts`
  — one flat list with status/label/search filters composing (Snapshot pass 2).
  No space scoping at all. The hook header names this exact future explicitly:
  "It also gives the future multi-space merge one filter implementation to
  reuse instead of two."
- `frontend/src/components/IdentityView.tsx:443` already renders per-proposal
  `committeeId` badges — the label vocabulary exists in the UI.

## 2. What the gap needs (Snapshot pattern, PARITY.md line 60)

Snapshot on multi-governor orgs: a space dropdown scoping the proposal list,
merged cross-space browsing, and a governor/space picker on the new-proposal
button ("Primary button (+ governor picker on multi-space orgs)").

## 3. Proposed shape (minimal, committees-as-spaces)

- Space = committee. No `spaceId` migration, no model change: the dropdown
  options are `GET /committees` rows; the merge key stays `committeeId`.
- UI (ParityHome / ProposalList):
  - Space dropdown: "All spaces" + one entry per committee (live from
    `GET /committees`, NOT a hardcoded list — the ProposalForm hardcoding is
    the anti-pattern to avoid repeating).
  - Selecting a space scopes `visible` (ANDs with status/label/search inside
    `useProposalFilters` — one new dimension, reusing the hook per its header).
  - ProposalForm committee select feeds from the same committee list.
- Backend: NO new endpoint required for v1. `GET /proposals` already returns
  everything; merge + scoping are client-side. Optional v2: `GET /proposals?committeeId=X`
  server-side filter if the list grows unbounded.
- Honesty: committees with zero proposals show an explicit empty state
  ("No proposals in {space} yet"), never a silent blank. Counts per space
  come from the same fetched proposal array — no invented totals.

## 4. Touch list (for the implementing session)

1. `frontend/src/hooks/useProposalFilters.ts` — add `spaceFilter`/`setSpaceFilter`
   dimension + `spaces` derivation (same pattern as `statuses`/`labels`).
2. `frontend/src/components/ProposalList.tsx` — render the space dropdown,
   wire it to the hook (component stays a pure renderer).
3. `frontend/src/components/ProposalForm.tsx` — replace hardcoded options with
   `GET /committees` (keep the 3 current ids as fallback if the fetch fails,
   labeled honestly).
4. `useDashboard` (or wherever proposals/committees fetch) — fetch committees
   alongside proposals; pass both down.
5. `scripts/smoke-routes.sh` — `GET /committees` already smoked? Check §3–6
   list: proposals, committees YES (`/committees` line 38). No script change
   needed for v1 (no new routes).

## 5. Tests + acceptance gate

- Hook unit tests: space scoping composes with status/label/search; unknown
  space id yields empty (never throws); "all spaces" is identity.
- Note the coverage gap this cycle found: NEITHER `useProposalFilters` NOR
  `isPowerLocked` has any test referencing it (literal search over `tests/`
  for both names = zero matches). The 1.1.158 release session should add hook
  tests then, not just for the new dimension.
- Acceptance: pick space X → only X-committee proposals listed; "All spaces"
  → full list; create proposal in space Y → appears under Y; `tsc --noEmit`
  (root + frontend) clean; `vite build` green; full jest suite green.
