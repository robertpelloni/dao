import { Proposal, ProposalStatus } from '../models/types';
import { globalStore } from '../models/Store';
import { TreasuryManager } from './treasury';
import { createLogger } from '../api/logger';

// [AUTONOMOUS EXECUTION], [PAYLOAD], [ACTION], [EXECUTION AUDIT] literals
// preserved verbatim in msg — audit tooling greps daemon.log for them.
const log = createLogger('proposal');

/**
 * Valid state transitions for a Proposal.
 */
// NOTE: deliberately not exported — the frontend cannot import this module (it
// pulls in the sqlite-backed globalStore), so ActionPanel keeps a mirrored copy
// of this map for its lifecycle dropdown; the server stays the enforcement point.
const VALID_TRANSITIONS: Record<ProposalStatus, ProposalStatus[]> = {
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

/**
 * Error thrown when an invalid transition is attempted.
 */
export class InvalidStateTransitionError extends Error {
  constructor(from: ProposalStatus, to: ProposalStatus) {
    super(`Invalid state transition from ${from} to ${to}`);
    this.name = 'InvalidStateTransitionError';
  }
}

/**
 * Transition a proposal to a new status.
 *
 * @param proposal The proposal to transition
 * @param newStatus The target status
 * @returns The updated proposal
 * @throws InvalidStateTransitionError if the transition is not allowed
 */
export function transitionProposal(proposal: Proposal, newStatus: ProposalStatus): Proposal {
  const allowed = VALID_TRANSITIONS[proposal.status];

  if (!allowed.includes(newStatus)) {
    throw new InvalidStateTransitionError(proposal.status, newStatus);
  }

  // Autonomous Execution Simulation
  if (newStatus === 'COMPLETED') {
    executeAutonomousPayload(proposal);
  }

  return {
    ...proposal,
    status: newStatus
  };
}

/**
 * Simulates the autonomous execution of a proposal's payload.
 * In a production system, this would be a trustless on-chain execution hook.
 */
function executeAutonomousPayload(proposal: Proposal): void {
  log.info(`[AUTONOMOUS EXECUTION] Triggering payload for Proposal: ${proposal.id}`, { proposalId: proposal.id });
  // The payload is public governance data; the logger redacts JWT-shaped
  // values automatically if one ever rides along.
  log.info(`[PAYLOAD]: ${proposal.executionPayload}`, { proposalId: proposal.id });

  try {
    const payload = JSON.parse(proposal.executionPayload);

    // Handle Special Actions
    if (payload.action === 'REALLOCATE_FUNDS') {
      const treasury = new TreasuryManager(globalStore);
      treasury.reallocate(
        payload.amount,
        payload.tokenSymbol || 'USD',
        payload.fromSubject || 'General',
        payload.toSubject,
        `Proposal ${proposal.id} Reallocation`
      );
      log.info(`[ACTION] Funds reallocated via Proposal ${proposal.id}`, { proposalId: proposal.id });
    }
  } catch (err) {
    log.warn(`[AUTONOMOUS EXECUTION] Payload parsing failed or action not found for ${proposal.id}`, { proposalId: proposal.id });
  }

  // Simulated audit log
  const auditEntry = {
    proposalId: proposal.id,
    timestamp: Date.now(),
    status: 'SUCCESS',
    details: 'Autonomous state transition hook executed successfully.'
  };

  log.info(`[EXECUTION AUDIT]: ${JSON.stringify(auditEntry)}`, { auditEntry });
}

/**
 * Checks if a proposal can transition to a new status.
 */
export function canTransition(currentStatus: ProposalStatus, newStatus: ProposalStatus): boolean {
  return VALID_TRANSITIONS[currentStatus].includes(newStatus);
}
