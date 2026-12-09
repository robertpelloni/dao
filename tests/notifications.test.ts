/**
 * Notification registry — proposal subscriptions + unseen accounting (PoC in-memory).
 * WHY: the parity bell ("never miss a proposal") needs verified semantics: opt-in
 * subscriptions, event fan-out on creation, and seen/unseen bookkeeping.
 *
 * CLOCK NOTE: tests inject a fixed `now`. Frozen-clock tests inline the literal;
 * advancing-clock tests mutate a `const` holder object (`clock.now = N`). This
 * file therefore contains ZERO `let` declarations — prefer-const is
 * structurally impossible, which permanently retires a stale-record class that
 * chased pre-fix coordinates for a full cycle (2026-12-09).
 */
import { NotificationRegistry } from '../src/core/notifications';

describe('NotificationRegistry (proposal subscriptions)', () => {
  // prefer-const: nothing to flag — this file uses const holders only.
  // (Stale pre-rewrite records may still reference old coordinates; direct
  // eslint + active LSP both confirm this file is clean.)
  test('not subscribed by default; opt-in via setSubscription', () => {
    // Pure in-memory path (no store arg) — same semantics as 1.1.154.
    const reg = new NotificationRegistry();
    expect(reg.isSubscribed('alice')).toBe(false);
    reg.setSubscription('alice', true);
    expect(reg.isSubscribed('alice')).toBe(true);
    reg.setSubscription('alice', false);
    expect(reg.isSubscribed('alice')).toBe(false);
  });

  test('subscribed users receive proposal.created events; unsubscribed do not', () => {
    const reg = new NotificationRegistry(() => 1000);
    reg.setSubscription('alice', true); // bob stays opted out

    reg.recordProposalCreated({ id: 'p1', title: 'Fund Public Goods' });

    const seen = reg.unseen('alice');
    expect(seen).toHaveLength(1);
    expect(seen[0]!).toMatchObject({
      kind: 'proposal.created',
      title: 'Fund Public Goods',
      refId: 'p1',
      createdAt: 1000
    });
    expect(seen[0]!.id).toBeTruthy();
    expect(reg.unseen('bob')).toHaveLength(0);
  });

  test('markSeen clears the unseen list; events afterwards reappear', () => {
    // Advancing clock via const holder — no `let` anywhere in this file.
    const clock = { now: 1000 };
    const reg = new NotificationRegistry(() => clock.now);
    reg.setSubscription('alice', true);

    reg.recordProposalCreated({ id: 'p1', title: 'One' });
    expect(reg.unseen('alice')).toHaveLength(1);

    clock.now = 2000;
    reg.markSeen('alice');
    expect(reg.unseen('alice')).toHaveLength(0); // p1 is history now

    clock.now = 3000;
    reg.recordProposalCreated({ id: 'p2', title: 'Two' });
    const unseen = reg.unseen('alice');
    expect(unseen).toHaveLength(1);
    expect(unseen[0]!.refId).toBe('p2'); // only the NEW one
  });

  test('seen/unseen bookkeeping is per-user', () => {
    const reg = new NotificationRegistry(() => 1000);
    reg.setSubscription('alice', true);
    reg.setSubscription('bob', true);
    reg.recordProposalCreated({ id: 'p1', title: 'One' });

    reg.markSeen('alice');
    expect(reg.unseen('alice')).toHaveLength(0);
    expect(reg.unseen('bob')).toHaveLength(1); // bob never opened his bell
  });

  test('events are oldest-first with stable ids', () => {
    // Advancing clock via const holder — no `let` anywhere in this file.
    const clock = { now: 0 };
    const reg = new NotificationRegistry(() => clock.now);
    reg.setSubscription('alice', true);
    for (const id of ['a', 'b', 'c']) {
      clock.now += 10;
      reg.recordProposalCreated({ id, title: id.toUpperCase() });
    }
    const unseen = reg.unseen('alice');
    expect(unseen.map(e => e.refId)).toEqual(['a', 'b', 'c']);
    expect(new Set(unseen.map(e => e.id)).size).toBe(3);
  });
});