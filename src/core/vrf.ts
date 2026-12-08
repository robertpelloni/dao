import crypto from 'crypto';

/**
 * Phase 10: Verifiable Jury Selection (VRF-style).
 *
 * WHY THIS EXISTS: jury selection in crowdfunding.ts used
 * `[...candidates].sort(() => 0.5 - Math.random())` — a biased, unverifiable,
 * non-reproducible shuffle. Anyone could re-roll the dice until a favorable
 * jury appeared, and no observer could prove the selection was fair. This
 * module replaces it with a deterministic, publicly verifiable selection.
 *
 * SCHEME (mock VRF): each candidate is scored with
 *   score_i = HMAC-SHA256(key = seed, msg = candidateId)
 * and the top-N scores win. Properties:
 *  - Deterministic: same (candidates, seed, size) -> same jury, always.
 *  - Verifiable: the transcript (seed + scores) is public; anyone can
 *    recompute every score and confirm the ranking — verifyJurySelection().
 *  - Unbiasable-in-hindsight: the seed must be committed BEFORE the candidate
 *    set is known to the selector (commit-reveal at the API layer), so grinding
 *    requires re-rolling the public seed, which is detectable.
 *
 * PRODUCTION NOTE: this is a cryptographic mock. A real deployment would use
 * Chainlink VRF / an on-chain RANDAO beacon; the interface (seed -> ranked
 * selection with verifiable transcript) is identical, so the swap is local to
 * generateJurySeed/selectJury.
 */

export interface JurySelectionProof {
  seed: string;           // Public randomness seed (hex)
  size: number;           // Number of jurors requested
  scores: Record<string, string>; // candidateId -> HMAC hex (the transcript)
}

export interface JurySelection {
  jurors: string[];
  proof: JurySelectionProof;
}

/**
 * Derive the public selection seed. Mixes the target identifiers with
 * optional caller entropy and a server nonce so consecutive selections for
 * the same proposal differ, while remaining fully reproducible from the
 * recorded seed alone.
 */
export function generateJurySeed(proposalId: string, milestoneId: string, extraEntropy: string = ''): string {
  return crypto
    .createHash('sha256')
    .update(`${proposalId}:${milestoneId}:${extraEntropy}:${crypto.randomBytes(16).toString('hex')}`)
    .digest('hex');
}

/** Score one candidate under the seed. Public: anyone can recompute. */
export function scoreCandidate(seed: string, candidateId: string): string {
  return crypto.createHmac('sha256', seed).update(candidateId).digest('hex');
}

/**
 * Select `size` jurors from `candidates` under `seed`.
 * Ranking is by score ascending (lexicographic hex order of the HMAC), which
 * is a total order except for measure-zero HMAC collisions; ties break by
 * candidateId to keep determinism total. Duplicate candidate ids are
 * de-duplicated first (a duplicate would otherwise win two seats).
 */
export function selectJury(candidates: string[], seed: string, size: number): JurySelection {
  const unique = [...new Set(candidates)].sort(); // stable input order
  const scores: Record<string, string> = {};
  for (const c of unique) scores[c] = scoreCandidate(seed, c);

  const ranked = unique.sort((a, b) => (scores[a]! < scores[b]! ? -1 : scores[a]! > scores[b]! ? 1 : a < b ? -1 : 1));
  const jurors = ranked.slice(0, Math.max(0, Math.min(size, ranked.length)));

  return { jurors, proof: { seed, size, scores } };
}

/**
 * Recompute a selection and confirm the claimed jury is faithful.
 * Used by the API/UI "verify" affordance: the stored proof is data, not
 * authority — anyone can audit it. A missing/mismatched transcript fails
 * closed (returns false, never throws on hostile input).
 */
export function verifyJurySelection(candidates: string[], selection: JurySelection): boolean {
  const { jurors, proof } = selection;
  if (!proof || typeof proof.seed !== 'string') return false;

  const recomputed = selectJury(candidates, proof.seed, proof.size);
  // 1. Transcript integrity: every recorded score must match the recomputed one.
  for (const [cand, score] of Object.entries(proof.scores)) {
    if (recomputed.proof.scores[cand] !== score) return false;
  }
  // 2. Jury fidelity: exact set AND order (order encodes rank).
  if (jurors.length !== recomputed.jurors.length) return false;
  return jurors.every((j, i) => recomputed.jurors[i] === j);
}
