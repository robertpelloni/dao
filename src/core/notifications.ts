/**
 * notifications — proposal subscriptions + unseen activity (PARITY.md §3.2,
 * the Tally "never miss a proposal" bell).
 *
 * SCOPE (since 1.1.155 — PERSISTENT): state is write-through to sqlite
 * (`notification_state` in models/Store, JSON blob per user) and loads on
 * construction, so the bell survives a daemon restart. Before 1.1.155 this
 * was an in-memory PoC registry; the wire contract was always the durable
 * part and is unchanged.
 *
 * MODEL: per-user { subscribed, lastSeenAt, events[] }. Only 'proposal.created'
 * events exist today; the kind field keeps the door open for milestone/jury
 * events (power-mode surfaces) without a schema change.
 * CLOCK NOTE: tests inject a fixed `now` (frozen tests inline the literal;
 * advancing tests mutate a const holder object).
 */
import { randomBytes } from 'crypto';
import { Store, globalStore } from '../models/Store';

export interface NotificationRecord {
  id: string;
  kind: 'proposal.created';
  /** Human-readable summary — the bell shows exactly this. */
  title: string;
  /** The thing that happened (proposal id today). */
  refId: string;
  createdAt: number; // epoch ms
}

interface UserNotifications {
  subscribed: boolean;
  lastSeenAt: number;
  events: NotificationRecord[];
}

export class NotificationRegistry {
  private users: Map<string, UserNotifications> = new Map();

  /**
   * `store` is optional so unit tests can run pure in-memory; when present,
   * state loads at construction and every mutation writes through (the
   * identity_profiles pattern — see models/Store).
   */
  constructor(
    private now: () => number = () => Date.now(),
    private store?: Store
  ) {
    if (store) {
      for (const { userId, state } of store.getAllNotificationStates()) {
        // Shape-guard a restored blob: one corrupt row must degrade to a fresh
        // bucket, not poison the registry.
        if (state && typeof state === 'object' && Array.isArray(state.events)) {
          this.users.set(userId, state as UserNotifications);
        }
      }
    }
  }

  /** Write-through persistence — every mutation must call this. */
  private persist(userId: string): void {
    if (this.store) {
      this.store.saveNotificationState(userId, this.bucket(userId));
    }
  }

  private bucket(userId: string): UserNotifications {
    let u = this.users.get(userId);
    if (!u) {
      // NOT subscribed by default (same opt-in posture as the competitors'
      // Follow button) and never-seen.
      u = { subscribed: false, lastSeenAt: 0, events: [] };
      this.users.set(userId, u);
    }
    return u;
  }

  /** Opt in/out of new-proposal notifications. */
  setSubscription(userId: string, subscribed: boolean): void {
    this.bucket(userId).subscribed = subscribed;
    this.persist(userId);
  }

  isSubscribed(userId: string): boolean {
    return this.bucket(userId).subscribed;
  }

  /**
   * Fan out a proposal-created event to every SUBSCRIBED user. The event
   * carries its own timestamp (the Proposal model has no createdAt — this
   * registry is the source of truth for "when the bell rang").
   */
  recordProposalCreated(proposal: { id: string; title: string }): void {
    for (const [userId, u] of this.users.entries()) {
      if (!u.subscribed) continue;
      u.events.push({
        id: randomBytes(8).toString('hex'),
        kind: 'proposal.created',
        title: proposal.title,
        refId: proposal.id,
        createdAt: this.now()
      });
      this.persist(userId); // fan-out is a mutation per subscriber
    }
  }

  /** Unseen notifications, oldest first. */
  unseen(userId: string): NotificationRecord[] {
    const u = this.bucket(userId);
    return u.events.filter(e => e.createdAt > u.lastSeenAt);
  }

  /** Mark everything seen up to now (the bell's "mark all read"). */
  markSeen(userId: string): void {
    this.bucket(userId).lastSeenAt = this.now();
    this.persist(userId);
  }
}

/**
 * Singleton — the API routes share it. Backed by globalStore, so bell state
 * survives daemon restarts (verified in tests/notificationsPersistence.test.ts).
 */
export const globalNotifications = new NotificationRegistry(() => Date.now(), globalStore);
