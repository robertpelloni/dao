/**
 * Canonical proposal lifecycle transitions — the single source of truth for
 * the VALID_TRANSITIONS map previously duplicated between
 * `src/core/proposalStateMachine.ts` (server) and `ActionPanel.tsx` (UI).
 *
 * This module is intentionally types-only + pure data: it imports nothing but
 * `ProposalStatus` from `../models/types` (itself sqlite-free), so the Vite
 * frontend can bundle it safely. The server remains the enforcement
 * authority and rejects illegal transitions with 400 regardless of what the
 * UI derives from this map.
 */
import type { ProposalStatus } from '../models/types';

export const PROPOSAL_TRANSITIONS: Record<ProposalStatus, ProposalStatus[]> = {
  'DRAFT': ['SPONSORED', 'EMERGENCY'],
  'EMERGENCY': ['ACTIVE_VOTING', 'FAST_TRACKED', 'REJECTED'],
  // Fast-track path (docs/production-v1.md §4): an EMERGENCY proposal escalated by
  // the watchdog enters FAST_TRACKED, bypasses the QV period, and is resolved by
  // weighted jury directly to FUNDED (then IN_PROGRESS via the normal path) or REJECTED.
  'FAST_TRACKED': ['FUNDED', 'REJECTED'],
  'SPONSORED': ['ACTIVE_VOTING', 'REJECTED'],
  'ACTIVE_VOTING': ['FUNDED', 'REJECTED'],
  'FUNDED': ['IN_PROGRESS', 'REJECTED'], // Can be rejected if found fraudulent before starting
  'REJECTED': [],
  'IN_PROGRESS': ['COMPLETED', 'REJECTED'], // Can be rejected if it fails mid-progress
  'COMPLETED': []
};

/** Pure predicate shared by server and UI: is `next` a legal move from `current`? */
export function canTransitionStatus(current: ProposalStatus, next: ProposalStatus): boolean {
  return (PROPOSAL_TRANSITIONS[current] ?? []).includes(next);
}
