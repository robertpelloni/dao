/**
 * useProposalFilters — the Snapshot-style composable proposal filters
 * (PARITY.md §3.1 filter bar), extracted from ProposalList.tsx.
 *
 * WHY EXTRACTED: the filter state machine (status + label + space +
 * 300ms-debounced search, all composing) is self-contained logic; pulling
 * it out of the component keeps ProposalList a dumb renderer and retires
 * the cyclomatic complexity advisory that targeted the inline block. It
 * also gives the multi-space merge one filter implementation instead of two.
 *
 * Pure engine lives in src/shared/proposalFilterLogic.ts (frontend-free,
 * root-jest pinned) — this hook keeps only the useState/debounce shell and
 * delegates.
 *
 * SEMANTICS (unchanged from the inline version, plus the space dimension):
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
import { useEffect, useMemo, useState } from 'react';
import { Proposal } from '../../../src/models/types.js';
import {
  applyProposalFilters,
  deriveLabels,
  deriveSpaces,
  deriveStatuses,
  isAnyFilterActive,
  labelOf
} from '../../../src/shared/proposalFilterLogic.js';

/** Re-exported so existing importers keep working — the implementation lives in src/shared/proposalFilterLogic.ts. */
export { labelOf };

export interface ProposalFilters {
  /** 'any' | one of the statuses present in the data */
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  /** 'any' | one of the labels present in the data */
  labelFilter: string;
  setLabelFilter: (v: string) => void;
  /** 'any' | one of the space (committee) ids */
  spaceFilter: string;
  setSpaceFilter: (v: string) => void;
  /** Raw input value (instant), search runs on the debounced value. */
  searchInput: string;
  setSearchInput: (v: string) => void;
  /** Distinct sorted statuses present in the data (dropdown options). */
  statuses: string[];
  /** Distinct sorted labels present in the data (chip row). */
  labels: string[];
  /**
   * Distinct sorted space ids: the explicit option list (so empty
   * committees still appear) UNION any committeeId present in the data
   * (so no proposal is ever hidden by a stale option list).
   */
  spaces: string[];
  /** The composed result: status AND label AND space AND search. */
  visible: Proposal[];
  /** True when any dimension filters — drives the "clear" affordance. */
  anyFilterActive: boolean;
}

export function useProposalFilters(proposals: Proposal[], spaceIds?: string[]): ProposalFilters {
  const [statusFilter, setStatusFilter] = useState<string>('any');
  const [labelFilter, setLabelFilter] = useState<string>('any');
  const [spaceFilter, setSpaceFilter] = useState<string>('any');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Snapshot's 300ms debounce: typing stays instant, filtering settles
  // without re-filtering on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const statuses = useMemo(
    () => deriveStatuses(proposals),
    [proposals]
  );
  const labels = useMemo(
    () => deriveLabels(proposals),
    [proposals]
  );

  const spaces = useMemo(
    () => deriveSpaces(proposals, spaceIds),
    [proposals, spaceIds]
  );

  const visible = useMemo(
    () => applyProposalFilters(proposals, { statusFilter, labelFilter, spaceFilter, search: debouncedSearch }),
    [proposals, statusFilter, labelFilter, spaceFilter, debouncedSearch]
  );

  const anyFilterActive =
    isAnyFilterActive({ statusFilter, labelFilter, spaceFilter, search: debouncedSearch });

  return {
    statusFilter,
    setStatusFilter,
    labelFilter,
    setLabelFilter,
    spaceFilter,
    setSpaceFilter,
    searchInput,
    setSearchInput,
    statuses,
    labels,
    spaces,
    visible,
    anyFilterActive
  };
}

export default useProposalFilters;