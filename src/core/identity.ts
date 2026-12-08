import { Store, globalStore } from '../models/Store';
import { calculateEffectivePower } from './delegation';
import { globalZKP } from './zkp';
import { createLogger } from '../api/logger';

const log = createLogger('identity');

/**
 * Identity Layer (Mock Sybil Resistance)
 *
 * Simulates a unique human verification system (Proof of Unique Human).
 * Uses a simple verification score based on "endorsements" from other verified users.
 */

export interface IdentityProfile {
  userId: string;
  isVerified: boolean;
  verificationScore: number; // 0 to 100
  endorsedBy: string[]; // List of user IDs
  isHuman: boolean; // Sybil resistance status
  pohMethod?: 'Mock' | 'Endorsement' | 'External' | 'Biometric' | 'ZKP';
  flaggedAsSybil: boolean;
}

export class IdentityManager {
  private profiles: Map<string, IdentityProfile> = new Map();

  constructor(private store: Store) {
    // Load persisted profiles at construction. Before 2026-12-08 this Map was
    // memory-only: a daemon restart silently reset every citizen to unverified
    // while their store user survived in sqlite (observed live in the
    // 1.1.119 CDP session). Now the sqlite-backed store is the source of truth
    // and the Map is a read cache that is write-through via persist().
    for (const profile of this.store.getAllIdentityProfiles()) {
      this.profiles.set(profile.userId, profile as IdentityProfile);
    }
  }

  /** Write-through persistence: every mutation must call this. */
  private persist(profile: IdentityProfile): void {
    this.store.saveIdentityProfile(profile);
  }

  /**
   * Initialize a profile for a new user.
   */
  createProfile(userId: string): IdentityProfile {
    const profile: IdentityProfile = {
      userId,
      isVerified: false,
      verificationScore: 0,
      endorsedBy: [],
      isHuman: false,
      flaggedAsSybil: false
    };
    this.profiles.set(userId, profile);
    this.persist(profile);
    return profile;
  }

  /**
   * Calculates the voting power breakdown across all subjects for a given user.
   * This helps identify where a user's liquid power comes from.
   */
  getPowerBreakdown(userId: string): Record<string, number> {
    const user = this.store.getUser(userId);
    if (!user) return {};

    // In a real system, we would query the subjects table.
    // For now, we aggregate across the subjects currently present in all users' delegations
    // and committees.
    const subjects = new Set<string>(['General']);
    this.store.getUsers().forEach(u => {
      Object.keys(u.delegates).forEach(s => subjects.add(s));
    });
    this.store.getCommittees().forEach(c => subjects.add(c.subject));

    const breakdown: Record<string, number> = {};
    subjects.forEach(subject => {
      const powerBreakdown = calculateEffectivePower(this.store, userId, subject);
      if (powerBreakdown.total > 0) {
        breakdown[subject] = powerBreakdown.total;
      }
    });

    return breakdown;
  }

  /**
   * Endorse a user. If the endorser is verified, it increases the score significantly.
   */
  endorse(endorserId: string, subjectId: string): void {
    const endorserProfile = this.profiles.get(endorserId);
    const subjectProfile = this.profiles.get(subjectId);

    if (!endorserProfile || !subjectProfile) throw new Error('Profile not found');
    if (endorserId === subjectId) throw new Error('Cannot endorse self');
    if (subjectProfile.endorsedBy.includes(endorserId)) return; // Already endorsed

    subjectProfile.endorsedBy.push(endorserId);

    // Simple logic: Each endorsement from a verified user adds 25 points.
    // Unverified endorsement adds 5 points.
    if (endorserProfile.isVerified) {
      subjectProfile.verificationScore += 25;
    } else {
      subjectProfile.verificationScore += 5;
    }

    // Auto-verify at 50 points
    if (subjectProfile.verificationScore >= 50) {
      subjectProfile.isVerified = true;
    }

    this.profiles.set(subjectId, subjectProfile);
    this.persist(subjectProfile);
  }

  getProfile(userId: string): IdentityProfile | undefined {
    return this.profiles.get(userId);
  }

  isVerified(userId: string): boolean {
    const profile = this.profiles.get(userId);
    if (profile?.flaggedAsSybil) return false;
    return profile?.isVerified || false;
  }

  /**
   * Admin-level verification (e.g., WorldID, Passport integration mock)
   */
  verifyManually(userId: string): void {
    // Auto-create the profile when missing (same as verifyHuman/flagSybil).
    // Previously this silently no-oped for profile-less users — which is
    // exactly how the 2026-12-08 demo seed failed to make alice votable.
    const profile = this.profiles.get(userId) || this.createProfile(userId);
    if (profile) {
      profile.isVerified = true;
      profile.verificationScore = 100;
      this.verifyHuman(userId, 'External');
      this.persist(profile);
    }
  }

  verifyHuman(userId: string, method: 'Mock' | 'Endorsement' | 'External' | 'Biometric' | 'ZKP' = 'Mock'): void {
    // Auto-create the profile when missing (same pattern as verifyZKP below).
    // Previously a missing profile made this a silent no-op and the API route
    // returned an empty 200 body — caught by the 2026-12-07 live smoke test.
    const profile = this.profiles.get(userId) || this.createProfile(userId);
    if (profile) {
      // Priority-based upgrade: only update if new method is stronger.
      // Biometric (WebAuthn device factor, Phase 10) sits between External
      // admin attestation and ZKP unique-humanity proofs.
      const priorities = { 'Mock': 0, 'Endorsement': 1, 'External': 2, 'Biometric': 3, 'ZKP': 4 };
      const currentPriority = priorities[profile.pohMethod || 'Mock'];
      const newPriority = priorities[method];

      if (newPriority >= currentPriority) {
        profile.isHuman = true;
        profile.pohMethod = method;
        profile.flaggedAsSybil = false;
        // A completed humanness attestation grants verified-citizen status.
        // Without this the whole UI verification flow was a dead end: the vote
        // gate checks isVerified, but only verifyManually/endorse ever set it,
        // so users who verified via PoH/ZKP could never vote (surfaced
        // 2026-12-08). isVerified() still hard-blocks Sybil-flagged users.
        profile.isVerified = true;
        // verificationScore semantics (fixed 2026-12-08): the score reflects
        // attestation strength — Mock 25, Endorsement 50, External 75, ZKP 100.
        // Previously verifyHuman left the score at 0 while verifyManually set
        // 100, so identical verified users showed different scores for no
        // reason. Like the method priority, the score only upgrades.
        const POH_SCORES = { 'Mock': 25, 'Endorsement': 50, 'External': 75, 'Biometric': 90, 'ZKP': 100 };
        profile.verificationScore = Math.max(profile.verificationScore, POH_SCORES[method]);
        this.profiles.set(userId, profile);
        this.persist(profile);
      }
    }
  }

  flagSybil(userId: string): void {
    const profile = this.profiles.get(userId) || this.createProfile(userId);
    profile.flaggedAsSybil = true;
    profile.isHuman = false;
    this.profiles.set(userId, profile);
    this.persist(profile);
  }

  async verifyZKP(userId: string, proof: any): Promise<boolean> {
    const profile = this.profiles.get(userId);
    if (!profile) return false;

    // Sandbox/Demo Bypass: Accept mock proofs for demonstration in non-production environments
    let isValid = false;
    if (proof?.isMock && process.env.NODE_ENV !== 'production') {
      isValid = true;
    } else {
      isValid = await globalZKP.verify(proof);
    }

    if (isValid) {
      // Use verifyHuman to handle priority and consistency
      this.verifyHuman(userId, 'ZKP');
    }
    return isValid;
  }

  /**
   * Rewards a user with reputation for positive governance actions.
   */
  rewardReputation(userId: string, subject: string, amount: number): void {
    const user = this.store.getUser(userId);
    if (!user) return;

    user.reputation[subject] = (user.reputation[subject] || 0) + amount;
    this.store.addUser(user);
    log.info(`User ${userId} earned ${amount} rep in ${subject}`, { userId, amount, subject });
  }
}

export const globalIdentity = new IdentityManager(globalStore);
