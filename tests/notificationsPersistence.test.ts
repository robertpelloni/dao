/**
 * Notification registry persistence (added 2026-12-09, 1.1.155).
 *
 * WHY: the bell registry started in-memory — a daemon restart silently dropped
 * subscriptions and unseen state (the 1.1.154 disclosure said exactly that).
 * These tests pin the write-through contract the same way
 * tests/identityPersistence.test.ts pins identity profiles: real file-backed
 * sqlite, simulated restart via a fresh Store + Registry on the same file.
 */
import { Store } from '../src/models/Store';
import { NotificationRegistry } from '../src/core/notifications';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('Notification registry persistence', () => {
  let dbPath: string;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `notif-persist-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
  });

  afterEach(() => {
    try { fs.unlinkSync(dbPath); } catch { /* best-effort temp cleanup */ }
  });

  test('subscriptions + notifications survive a full restart (new Store + Registry)', () => {
    // Session 1: subscribe and receive an event.
    const store1 = new Store(dbPath);
    const reg1 = new NotificationRegistry(() => 1000, store1);
    reg1.setSubscription('alice', true);
    reg1.recordProposalCreated({ id: 'p1', title: 'Fund Public Goods' });
    expect(reg1.unseen('alice')).toHaveLength(1);

    // Session 2: simulate the daemon restarting — fresh Store + Registry on the
    // same database file. Before 1.1.155 the bell was empty here.
    const store2 = new Store(dbPath);
    const reg2 = new NotificationRegistry(() => 2000, store2);
    expect(reg2.isSubscribed('alice')).toBe(true);
    const unseen = reg2.unseen('alice');
    expect(unseen).toHaveLength(1);
    expect(unseen[0]!).toMatchObject({ kind: 'proposal.created', refId: 'p1', title: 'Fund Public Goods' });
  });

  test('markSeen bookkeeping survives a restart', () => {
    const store1 = new Store(dbPath);
    const reg1 = new NotificationRegistry(() => 1000, store1);
    reg1.setSubscription('alice', true);
    reg1.recordProposalCreated({ id: 'p1', title: 'One' });
    reg1.markSeen('alice'); // read it before the crash

    const store2 = new Store(dbPath);
    const reg2 = new NotificationRegistry(() => 5000, store2);
    // p1 was already seen — the restored registry must not resurrect it.
    expect(reg2.unseen('alice')).toHaveLength(0);
    // …but NEW events after the restart still show up.
    reg2.recordProposalCreated({ id: 'p2', title: 'Two' });
    expect(reg2.unseen('alice').map(e => e.refId)).toEqual(['p2']);
  });

  test('unsubscribed users stay opted out across restart (opt-in is durable)', () => {
    const store1 = new Store(dbPath);
    const reg1 = new NotificationRegistry(() => 1000, store1);
    reg1.setSubscription('bob', true);
    reg1.setSubscription('bob', false); // opted back out

    const store2 = new Store(dbPath);
    const reg2 = new NotificationRegistry(() => 2000, store2);
    expect(reg2.isSubscribed('bob')).toBe(false);
  });

  test('a corrupt state row degrades to a fresh bucket, never crashes', () => {
    const store1 = new Store(dbPath);
    const reg1 = new NotificationRegistry(() => 1000, store1);
    reg1.setSubscription('carol', true);
    reg1.recordProposalCreated({ id: 'p1', title: 'One' });

    // Corrupt the blob directly (test-only cast: raw row access).
    (store1 as any).db.prepare('UPDATE notification_state SET state = ? WHERE userId = ?').run('{not json', 'carol');

    const store2 = new Store(dbPath);
    const reg2 = new NotificationRegistry(() => 2000, store2);
    // Corrupt row skipped at load: carol is a fresh, opted-out bucket.
    expect(reg2.isSubscribed('carol')).toBe(false);
    expect(reg2.unseen('carol')).toHaveLength(0);
    // …and the registry is fully usable afterwards.
    reg2.setSubscription('carol', true);
    reg2.recordProposalCreated({ id: 'p2', title: 'Two' });
    expect(reg2.unseen('carol')).toHaveLength(1);
  });

  test('registry without a store stays pure in-memory (unit-test path)', () => {
    // No store arg → no persistence, same semantics as 1.1.154.
    const reg = new NotificationRegistry(() => 1000);
    reg.setSubscription('alice', true);
    reg.recordProposalCreated({ id: 'p1', title: 'One' });
    expect(reg.unseen('alice')).toHaveLength(1);
  });
});