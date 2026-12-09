/**
 * Notification registry — proposal subscriptions + unseen accounting (PoC in-memory).
 * WHY: the parity bell ("never miss a proposal") needs verified semantics: opt-in
 * subscriptions, event fan-out on creation, and seen/unseen bookkeeping.
 */
import { NotificationRegistry } from '../src/core/notifications';

describe('NotificationRegistry (proposal subscriptions)', () => {
  test('not subscribed by default; opt-in via setSubscription', () => {
    const reg = new NotificationRegistry();
    expect(reg.isSubscribed('alice')).toBe(false);
    reg.setSubscription('alice', true);
    expect(reg.isSubscribed('alice')).toBe(true);
    reg.setSubscription('alice', false);
    expect(reg.isSubscribed('alice')).toBe(false);
  });

  // prefer-const proof-by-construction: no clock variable at all in the frozen
  // tests — the injected `now` is a literal (1000).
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
    let nowMs = 1000;
    const reg = new NotificationRegistry(() => nowMs);
    reg.setSubscription('alice', true);

    reg.recordProposalCreated({ id: 'p1', title: 'One' });
    expect(reg.unseen('alice')).toHaveLength(1);

    nowMs = 2000;
    reg.markSeen('alice');
    expect(reg.unseen('alice')).toHaveLength(0); // p1 is history now

    nowMs = 3000;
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
    let nowMs = 0;
    const reg = new NotificationRegistry(() => nowMs);
    reg.setSubscription('alice', true);
    for (const id of ['a', 'b', 'c']) {
      nowMs += 10;
      reg.recordProposalCreated({ id, title: id.toUpperCase() });
    }
    const unseen = reg.unseen('alice');
    expect(unseen.map(e => e.refId)).toEqual(['a', 'b', 'c']);
    expect(new Set(unseen.map(e => e.id)).size).toBe(3);
  });
});