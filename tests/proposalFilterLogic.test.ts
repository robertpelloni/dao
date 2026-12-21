/**
 * Proposal filter engine — pure-logic contract (TODO.md useProposalFilters
 * extraction, 1.1.158 in tree).
 *
 * WHY: `src/shared/proposalFilterLogic.ts` (frontend-free; the hook in
 * `frontend/src/hooks/useProposalFilters.ts` delegates to it) is the
 * Snapshot-style filter engine — status AND label AND space AND
 * debounced-search composition plus the option derivations. A future edit
 * that narrows a dimension, drops the data-UNION in `deriveSpaces` (hiding
 * proposals behind a stale option list), or changes the search fields
 * would silently mis-filter the proposal list — these tests pin the
 * semantics so that fails loudly here first.
 *
 * HERMETIC: the engine is pure over plain proposal objects (no JSX, no
 * hooks rendered, no store, no DOM). Fixtures are minimal full `Proposal`
 * shapes built by `mk()` below.
 */
import type { Proposal } from '../src/models/types';
import {
  applyProposalFilters,
  deriveLabels,
  deriveSpaces,
  deriveStatuses,
  isAnyFilterActive,
  labelOf
} from '../src/shared/proposalFilterLogic';

function mk(overrides: Partial<Proposal> & { id: string }): Proposal {
  return {
    title: 'Untitled',
    abstract: '',
    detailedSpecs: '',
    proposerId: 'alice',
    committeeId: 'Roads-Committee',
    status: 'DRAFT',
    milestones: [],
    totalTargetBudget: 100,
    currentFunding: 0,
    tokenSymbol: 'GOV',
    votesFor: 0,
    votesAgainst: 0,
    executionPayload: '{}',
    ...overrides
  };
}

const PROPOSALS: Proposal[] = [
  mk({ id: 'p1', title: 'Fix potholes downtown', abstract: 'Resurface Main St', committeeId: 'Roads-Committee', status: 'ACTIVE_VOTING' }),
  mk({ id: 'p2', title: 'Park irrigation', abstract: 'Drip lines for beds', committeeId: 'Parks-Committee', status: 'DRAFT' }),
  mk({ id: 'p3', title: 'Roads audit', abstract: 'POTHOLES follow-up', committeeId: 'Roads-Committee', status: 'FUNDED' })
];

const NONE = { statusFilter: 'any', labelFilter: 'any', spaceFilter: 'any', search: '' };

describe('labelOf', () => {
  test("committeeId 'Roads-Committee' -> 'Roads'", () => {
    expect(labelOf(mk({ id: 'x', committeeId: 'Roads-Committee' }))).toBe('Roads');
  });

  test('missing committeeId -> General', () => {
    const p = mk({ id: 'x' }) as unknown as { committeeId?: string };
    delete p.committeeId;
    expect(labelOf(p as Proposal)).toBe('General');
  });
});

describe('option derivations', () => {
  test('deriveStatuses: distinct + sorted', () => {
    expect(deriveStatuses(PROPOSALS)).toEqual(['ACTIVE_VOTING', 'DRAFT', 'FUNDED']);
  });

  test('deriveLabels: distinct + sorted', () => {
    expect(deriveLabels(PROPOSALS)).toEqual(['Parks', 'Roads']);
  });

  test('deriveSpaces: explicit list UNION data ids, sorted, empties dropped', () => {
    expect(deriveSpaces(PROPOSALS, ['Empty-Committee', ''])).toEqual([
      'Empty-Committee',
      'Parks-Committee',
      'Roads-Committee'
    ]);
  });

  test('deriveSpaces: data id missing from the explicit list is still included (never hidden)', () => {
    expect(deriveSpaces(PROPOSALS, ['Roads-Committee'])).toContain('Parks-Committee');
  });

  test('deriveSpaces: empty proposals + no list -> empty options', () => {
    expect(deriveSpaces([])).toEqual([]);
  });
});

describe('applyProposalFilters', () => {
  test("'any' on every dimension passes everything through", () => {
    expect(applyProposalFilters(PROPOSALS, NONE).map(p => p.id)).toEqual(['p1', 'p2', 'p3']);
  });

  test('status dimension alone', () => {
    expect(applyProposalFilters(PROPOSALS, { ...NONE, statusFilter: 'DRAFT' }).map(p => p.id)).toEqual(['p2']);
  });

  test('label dimension alone', () => {
    expect(applyProposalFilters(PROPOSALS, { ...NONE, labelFilter: 'Parks' }).map(p => p.id)).toEqual(['p2']);
  });

  test('space dimension alone (committeeId itself)', () => {
    expect(
      applyProposalFilters(PROPOSALS, { ...NONE, spaceFilter: 'Roads-Committee' }).map(p => p.id)
    ).toEqual(['p1', 'p3']);
  });

  test('search hits title OR abstract, case-insensitive', () => {
    expect(applyProposalFilters(PROPOSALS, { ...NONE, search: 'potholes' }).map(p => p.id)).toEqual(['p1', 'p3']);
    expect(applyProposalFilters(PROPOSALS, { ...NONE, search: 'DRIP' }).map(p => p.id)).toEqual(['p2']);
  });

  test('dimensions compose (status AND space AND search)', () => {
    expect(
      applyProposalFilters(
        PROPOSALS,
        { statusFilter: 'FUNDED', labelFilter: 'any', spaceFilter: 'Roads-Committee', search: 'audit' }
      ).map(p => p.id)
    ).toEqual(['p3']);
  });

  test('empty proposal list -> empty result', () => {
    expect(applyProposalFilters([], NONE)).toEqual([]);
  });
});

describe('isAnyFilterActive', () => {
  test('all-any + empty search -> false', () => {
    expect(isAnyFilterActive(NONE)).toBe(false);
  });

  test('whitespace-only search -> false', () => {
    expect(isAnyFilterActive({ ...NONE, search: '   ' })).toBe(false);
  });

  test.each([
    [{ ...NONE, statusFilter: 'DRAFT' }],
    [{ ...NONE, labelFilter: 'Roads' }],
    [{ ...NONE, spaceFilter: 'Roads-Committee' }],
    [{ ...NONE, search: 'potholes' }]
  ])('active dimension %o -> true', (sel) => {
    expect(isAnyFilterActive(sel)).toBe(true);
  });
});
