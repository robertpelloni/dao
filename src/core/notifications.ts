/**
 * notifications — proposal subscriptions + unseen activity (PARITY.md §3.2,
 * the Tally "never miss a proposal" bell).
 *
 * SCOPE (disclosed, same posture as the signed-action nonce registry): this
 * is an IN-MEMORY PoC registry — a restart drops subscriptions and unseen
 * state. Persistence is a deliberate later step once the wire contract
 * settles. What IS real: the event flow (creation fans out to subscribers),
 * the seen/unseen accounting, and the API contract the UI is built against.
 *
 * MODEL: per-user { subscribed, lastSeenAt, events[] }. Only 'proposal.created'
 * events exist today; the kind field keeps the door open for milestone/jury
 * events (power-mode surfaces) without a schema change.
 * CLOCK NOTE: tests inject a fixed `now` (frozen = const, advancing = let).
 */
import { randomBytes } from 'crypto';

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

  constructor(private now: () => number = () => Date.now()) {}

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
    for (const u of this.users.values()) {
      if (!u.subscribed) continue;
      u.events.push({
        id: randomBytes(8).toString('hex'),
        kind: 'proposal.created',
        title: proposal.title,
        refId: proposal.id,
        createdAt: this.now()
      });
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
  }
}

/** Singleton — the API routes share it. */
export const globalNotifications = new NotificationRegistry();
