import { Store } from '../models/Store';

/**
 * Liquid Delegation Logic
 *
 * Users can delegate their voting power for specific subjects to other users.
 * Delegation can be transitive (A -> B -> C), meaning C votes with A and B's power.
 * Delegation can be revoked instantly.
 */

/**
 * Resolves the ultimate delegate for a user on a specific subject.
 * Handles transitive delegation and detects circularity.
 *
 * @param store The data store
 * @param userId The user starting the delegation chain
 * @param subject The subject node (e.g., "Infrastructure -> Roads")
 * @returns The final user ID in the delegation chain.
 */
export function resolveDelegate(
  store: Store,
  userId: string,
  subject: string
): string {
  let currentId = userId;
  const visited = new Set<string>();

  while (true) {
    if (visited.has(currentId)) {
      // Cycle detected.
      return userId;
    }

    visited.add(currentId);
    const user = store.getUser(currentId);
    if (!user) return currentId;

    const delegateId = user.delegates[subject];
    if (!delegateId) {
      return currentId;
    }

    currentId = delegateId;
  }
}

export interface EffectivePower {
  total: number;
  personal: number;
  delegated: number;
  delegators: { userId: string, voiceCredits: number }[];
}

/**
 * Calculates the total voting power (voice credits) concentrated in a user for a subject.
 * This includes the user's own credits plus all credits delegated to them.
 *
 * @param store The data store
 * @param targetUserId The user whose power we are calculating
 * @param subject The subject node
 * @returns An object containing the power breakdown and list of delegators.
 */
export function calculateEffectivePower(
  store: Store,
  targetUserId: string,
  subject: string
): EffectivePower {
  let personal = 0;
  let delegated = 0;
  const delegators: { userId: string, voiceCredits: number }[] = [];

  // Iterate through all users to see who delegates to targetUserId
  const allUsers = store.getUsers();
  for (const user of allUsers) {
    if (resolveDelegate(store, user.id, subject) === targetUserId) {
      if (user.id === targetUserId) {
        personal = user.voiceCredits;
      } else {
        delegated += user.voiceCredits;
        delegators.push({ userId: user.id, voiceCredits: user.voiceCredits });
      }
    }
  }

  return {
    total: personal + delegated,
    personal,
    delegated,
    delegators
  };
}

/**
 * Compare delegates side-by-side (PARITY.md — Tally's delegate "Compare").
 *
 * WHY: the rising-delegates list ranks by power but gives no way to weigh two
 * delegates against each other on the dimensions that actually decide a
 * delegation: concentrated power, breadth of trust (delegators), and
 * governance activity (reputation subjects).
 *
 * HONEST SEMANTICS: `personal` is the subject-specific OWN power — a delegate
 * who delegated the subject away themselves shows personal=0 on it (liquid
 * democracy: their own vote follows their own delegate). `reputationTotal`
 * is a plain sum across subjects; it signals activity breadth, not merit.
 */
export interface DelegateComparison {
  userId: string;
  name: string;
  /** Own voice credits on THIS subject (0 if they delegated it away). */
  personal: number;
  /** Sum of voice credits delegated TO them on this subject. */
  delegated: number;
  /** personal + delegated. */
  total: number;
  delegatorCount: number;
  /** Sum of reputation across all subjects (activity proxy). */
  reputationTotal: number;
  reputationSubjects: number;
}

export interface DelegateComparisonResult {
  subject: string;
  delegates: DelegateComparison[];
  /** Requested ids with no such user — reported honestly, never silently dropped. */
  missing: string[];
}

/** UI cap: a comparison wider than this stops being readable. Enforced here,
 *  not just in the UI, so the API cannot be made to fan out unbounded work. */
export const MAX_COMPARE_DELEGATES = 5;

export function compareDelegates(
  store: Store,
  ids: string[],
  subject: string
): DelegateComparisonResult {
  const delegates: DelegateComparison[] = [];
  const missing: string[] = [];

  for (const id of ids.slice(0, MAX_COMPARE_DELEGATES)) {
    const user = store.getUser(id);
    if (!user) {
      missing.push(id);
      continue;
    }
    const power = calculateEffectivePower(store, id, subject);
    const reputationValues = Object.values(user.reputation || {});
    delegates.push({
      userId: id,
      name: user.name,
      personal: power.personal,
      delegated: power.delegated,
      total: power.total,
      delegatorCount: power.delegators.length,
      reputationTotal: reputationValues.reduce((a, b) => a + b, 0),
      reputationSubjects: reputationValues.length
    });
  }

  return { subject, delegates, missing };
}

/**
 * Sets a delegation for a user.
 *
 * @param store The data store
 * @param userId The user who is delegating
 * @param delegateId The user who will receive the power
 * @param subject The subject node
 */
export function delegate(
  store: Store,
  userId: string,
  delegateId: string,
  subject: string
): void {
  const user = store.getUser(userId);
  if (user) {
    user.delegates[subject] = delegateId;
    store.addUser(user); // Persist update
  }
}

/**
 * Revokes a delegation for a user.
 *
 * @param store The data store
 * @param userId The user who is revoking
 * @param subject The subject node
 */
export function revokeDelegation(
  store: Store,
  userId: string,
  subject: string
): void {
  const user = store.getUser(userId);
  if (user) {
    delete user.delegates[subject];
    store.addUser(user); // Persist update
  }
}
