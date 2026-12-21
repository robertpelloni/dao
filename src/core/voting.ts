/**
 * castVote — the ONE vote-execution path, shared by the REST route
 * (POST /proposals/:id/vote) and the SignedAction dispatcher (Phase 12.2,
 * POST /actions/signed). Extracted 2026-12-08 so a signed envelope and a REST
 * call can never drift apart in behavior (the "combine redundant code paths"
 * rule in AGENTS.md — two copies of vote logic WILL diverge).
 *
 * RESULT SHAPE: a discriminated union carrying the HTTP status the route
 * should use, so error mapping stays identical on both entry points. Never
 * throws — like every other core API in this project, rejection is a value.
 */
import { globalStore } from '../models/Store';
import { globalIdentity } from '../core/identity';
import { calculateVoteCost } from '../core/qv';
import { calculateEffectivePower } from '../core/delegation';

export type CastVoteResult =
  | { ok: true; proposal: unknown }
  | { ok: false; status: number; error: string };

export function castVote(params: {
  userId: string;
  proposalId: string;
  votes: number;
  // `| undefined` explicit: callers legitimately pass extraction results that
  // may be absent (exactOptionalPropertyTypes forbids that on `subject?: string`).
  subject?: string | undefined;
}): CastVoteResult {
  const { userId, proposalId, votes } = params;
  const subject = params.subject || 'General';

  // Shape-first validation (found live 2026-12-21: a REST body with no
  // `votes` field answered 200 and wrote NaN into the counters — JSON null
  // on the next read — which then crashed the dashboard detail view).
  // Malformed input is malformed regardless of proposal/user state, so this
  // runs before any store read or mutation on both entry points (REST route
  // and SignedAction dispatcher share this function).
  if (typeof votes !== 'number' || !Number.isFinite(votes) || !Number.isInteger(votes) || votes === 0) {
    return { ok: false, status: 400, error: 'votes must be a non-zero integer (positive = for, negative = against)' };
  }

  const proposal = globalStore.getProposal(proposalId);
  if (!proposal) return { ok: false, status: 404, error: 'Proposal not found' };

  if (!globalIdentity.isVerified(userId)) {
    return { ok: false, status: 403, error: 'User must be verified to vote' };
  }

  const user = globalStore.getUser(userId);
  if (!user) return { ok: false, status: 404, error: 'User not found' };

  const cost = calculateVoteCost(votes);
  const power = calculateEffectivePower(globalStore, userId, subject);

  // calculateEffectivePower returns a breakdown object; compare its total (CHANGELOG 1.1.4).
  if (power.total < cost) {
    return { ok: false, status: 400, error: `Insufficient power. Required: ${cost}, Available: ${power.total}` };
  }

  // Deduct cost from the user's personal credits.
  // Note: In Phase 2/3, we will refine how delegated power is "spent".
  user.voiceCredits -= cost;

  if (votes > 0) {
    proposal.votesFor += votes;
  } else {
    proposal.votesAgainst += Math.abs(votes);
  }

  // Persist vote record for security analysis
  globalStore.addVote({
    userId,
    proposalId,
    amount: votes,
    subject,
    timestamp: Date.now()
  });

  globalStore.updateProposal(proposalId, proposal);
  return { ok: true, proposal };
}
