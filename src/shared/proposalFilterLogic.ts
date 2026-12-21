/**
 * proposalFilterLogic — the pure filter engine behind useProposalFilters
 * (PARITY.md §3.1 Snapshot-style filter bar).
 *
 * WHY THIS MODULE EXISTS (and why it is react-free): the status + label +
 * space + debounced-search composition is pure data logic, but it used to
 * live inside `frontend/src/hooks/useProposalFilters.ts`, whose top-level
 * `react` import (plus the missing hook renderer in this repo — no
 * @testing-library/react, no react-test-renderer, node-env root jest)
 * made it untestable without a new devDependency. It then moved to
 * `frontend/src/utils/proposalFilterLogic.ts` — but that still failed under
 * root jest: `frontend/package.json` carries `"type": "module"`, and the
 * root tsconfig uses `module: nodenext`, so per-file format detection emits
 * ESM for anything under `frontend/` while root jest loads CJS
 * (`SyntaxError: Unexpected token 'export'`, 2 suites red, 2026-12-20).
 * This directory is the frontend-free home (same remedy as
 * `proposalTransitions.ts` beside it): the hook keeps the useState/debounce
 * shell and delegates here, so root jest pins the semantics with no new
 * dependency.
 *
 * SEMANTICS (identical to the inline version the hook carried):
 *  - 'any' sentinel = no filter on that dimension.
 *  - Filters COMPOSE (status AND label AND space AND search), like Snapshot's.
 *  - Label = committeeId 'Roads-Committee' -> 'Roads' (the governance subject).
 *  - Space = committeeId itself (committees ARE the spaces — no spaceId
 *    migration; the options come from GET /committees, the merge key stays
 *    committeeId). An explicit space list may be passed in so committees
 *    with zero proposals still appear as options; any committeeId present
 *    in the data is always included too, so no proposal is ever hidden by
 *    a stale option list.
 *  - Search hits title OR abstract, case-insensitive, on the DEBOUNCED value.
 */
import type { Proposal } from '../models/types';

/** Label text: committeeId 'Roads-Committee' -> 'Roads' (the governance subject). */
export const labelOf = (p: Proposal): string =>
  (p.committeeId ?? '').replace(/-Committee$/, '') || 'General';

/** Distinct sorted statuses present in the data (dropdown options). */
export function deriveStatuses(proposals: Proposal[]): string[] {
  return Array.from(new Set(proposals.map(p => String(p.status)))).sort();
}

/** Distinct sorted labels present in the data (chip row). */
export function deriveLabels(proposals: Proposal[]): string[] {
  return Array.from(new Set(proposals.map(labelOf))).sort();
}

/**
 * Distinct sorted space ids: the explicit option list (so empty
 * committees still appear) UNION any committeeId present in the data
 * (so no proposal is ever hidden by a stale option list).
 */
export function deriveSpaces(proposals: Proposal[], spaceIds?: string[]): string[] {
  return Array.from(new Set([...(spaceIds ?? []), ...proposals.map(p => p.committeeId ?? '')])).filter(s => s !== '').sort();
}

/** One dimension bundle for the composed filter. `search` is the debounced input (trimming/casing handled here). */
export interface FilterSelection {
  statusFilter: string;
  labelFilter: string;
  spaceFilter: string;
  search: string;
}

/** The composed result: status AND label AND space AND search. */
export function applyProposalFilters(proposals: Proposal[], sel: FilterSelection): Proposal[] {
  const q = sel.search.trim().toLowerCase();
  return proposals.filter(p => {
    if (sel.statusFilter !== 'any' && String(p.status) !== sel.statusFilter) return false;
    if (sel.labelFilter !== 'any' && labelOf(p) !== sel.labelFilter) return false;
    if (sel.spaceFilter !== 'any' && (p.committeeId ?? '') !== sel.spaceFilter) return false;
    if (q && !(p.title.toLowerCase().includes(q) || (p.abstract ?? '').toLowerCase().includes(q))) return false;
    return true;
  });
}

/** True when any dimension filters — drives the "clear" affordance. */
export function isAnyFilterActive(sel: FilterSelection): boolean {
  return sel.statusFilter !== 'any' || sel.labelFilter !== 'any' || sel.spaceFilter !== 'any' || sel.search.trim() !== '';
}
