/**
 * Canonical proposal lifecycle transitions — shared-module contract
 * (TODO.md VALID_TRANSITIONS_UI dedup, 1.1.158 in tree).
 *
 * WHY: `src/shared/proposalTransitions.ts` is the single source of truth
 * previously duplicated between `src/core/proposalStateMachine.ts`
 * (server, aliased as VALID_TRANSITIONS) and `ActionPanel.tsx` (UI,
 * imported as VALID_TRANSITIONS_UI). These tests pin the map both sides
 * share plus the pure `canTransitionStatus` predicate, so a future edit
 * that silently widens or narrows the lifecycle fails loudly here first.
 * The module is sqlite-free (types-only import), so this suite stays fast
 * and hermetic — no store, no treasury, no DAO fixtures needed.
 */
import {
  PROPOSAL_TRANSITIONS,
  canTransitionStatus
} from '../src/shared/proposalTransitions';
import type { ProposalStatus } from '../src/models/types';

const ALL_STATUSES: ProposalStatus[] = [
  'DRAFT',
  'EMERGENCY',
  'FAST_TRACKED',
  'SPONSORED',
  'ACTIVE_VOTING',
  'FUNDED',
  'REJECTED',
  'IN_PROGRESS',
  'COMPLETED'
];

describe('PROPOSAL_TRANSITIONS', () => {
  test('covers every ProposalStatus exactly once — no missing or extra keys', () => {
    expect(Object.keys(PROPOSAL_TRANSITIONS).sort()).toEqual(
      [...ALL_STATUSES].sort()
    );
  });

  test('pins the canonical edges (server enforcement + UI dropdown share this map)', () => {
    expect(PROPOSAL_TRANSITIONS).toEqual({
      'DRAFT': ['SPONSORED', 'EMERGENCY'],
      'EMERGENCY': ['ACTIVE_VOTING', 'FAST_TRACKED', 'REJECTED'],
      'FAST_TRACKED': ['FUNDED', 'REJECTED'],
      'SPONSORED': ['ACTIVE_VOTING', 'REJECTED'],
      'ACTIVE_VOTING': ['FUNDED', 'REJECTED'],
      'FUNDED': ['IN_PROGRESS', 'REJECTED'],
      'REJECTED': [],
      'IN_PROGRESS': ['COMPLETED', 'REJECTED'],
      'COMPLETED': []
    });
  });

  test('terminal states have no outgoing transitions', () => {
    expect(PROPOSAL_TRANSITIONS['REJECTED']).toEqual([]);
    expect(PROPOSAL_TRANSITIONS['COMPLETED']).toEqual([]);
  });
});

describe('canTransitionStatus', () => {
  test.each([
    ['DRAFT', 'SPONSORED'],
    ['DRAFT', 'EMERGENCY'],
    ['EMERGENCY', 'FAST_TRACKED'],
    ['SPONSORED', 'ACTIVE_VOTING'],
    ['ACTIVE_VOTING', 'FUNDED'],
    ['FUNDED', 'IN_PROGRESS'],
    ['IN_PROGRESS', 'COMPLETED'],
    ['ACTIVE_VOTING', 'REJECTED']
  ] as Array<[ProposalStatus, ProposalStatus]>)(
    'allows %s -> %s',
    (from, to) => {
      expect(canTransitionStatus(from, to)).toBe(true);
    }
  );

  test.each([
    ['DRAFT', 'FUNDED'],
    ['DRAFT', 'COMPLETED'],
    ['SPONSORED', 'FUNDED'],
    ['FUNDED', 'COMPLETED'],
    ['REJECTED', 'DRAFT'],
    ['COMPLETED', 'IN_PROGRESS'],
    ['ACTIVE_VOTING', 'DRAFT']
  ] as Array<[ProposalStatus, ProposalStatus]>)(
    'rejects %s -> %s (skips and backward moves stay illegal)',
    (from, to) => {
      expect(canTransitionStatus(from, to)).toBe(false);
    }
  );

  test('unknown current state degrades to false, never throws', () => {
    expect(
      canTransitionStatus('NOT_A_STATUS' as ProposalStatus, 'FUNDED')
    ).toBe(false);
  });
});
