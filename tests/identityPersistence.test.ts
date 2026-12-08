import { Store } from '../src/models/Store';
import { IdentityManager } from '../src/core/identity';
import fs from 'fs';
import os from 'os';
import path from 'path';

/**
 * Identity profile persistence tests (added 2026-12-08).
 *
 * WHY: IdentityManager kept profiles in a bare in-memory Map while store users
 * persisted in sqlite — a daemon restart silently reset every citizen to
 * unverified (observed live: alice showed "Unverified" after the 1.1.119
 * daemon cycle). These tests pin that profiles now survive across manager AND
 * store instances on a real file-backed database.
 */
describe('Identity profile persistence', () => {
  let dbPath: string;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `identity-persist-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
  });

  afterEach(() => {
    try { fs.unlinkSync(dbPath); } catch { /* best-effort temp cleanup */ }
  });

  test('a verified profile survives a full restart (new Store + IdentityManager)', () => {
    // Session 1: verify a user against a file-backed store.
    const store1 = new Store(dbPath);
    store1.addUser({ id: 'persist-alice', name: 'Alice', voiceCredits: 100, reputation: {}, delegates: {} });
    const id1 = new IdentityManager(store1);
    id1.verifyHuman('persist-alice', 'External');
    expect(id1.isVerified('persist-alice')).toBe(true);

    // Session 2: simulate the daemon restarting — fresh Store and Manager on
    // the same database file. Before the fix the profile was gone here.
    const store2 = new Store(dbPath);
    const id2 = new IdentityManager(store2);
    const profile = id2.getProfile('persist-alice');
    expect(profile).toBeDefined();
    expect(profile!.isVerified).toBe(true);
    expect(profile!.isHuman).toBe(true);
    expect(profile!.pohMethod).toBe('External');
    expect(id2.isVerified('persist-alice')).toBe(true);
  });

  test('verificationScore reflects attestation strength and only upgrades', () => {
    const store = new Store(dbPath);
    const id = new IdentityManager(store);
    id.verifyHuman('score-bob', 'Mock');
    expect(id.getProfile('score-bob')!.verificationScore).toBe(25);

    // Weaker methods must not downgrade a stronger attestation's score.
    id.verifyHuman('score-bob', 'Mock');
    expect(id.getProfile('score-bob')!.verificationScore).toBe(25);

    // Stronger methods upgrade it.
    id.verifyHuman('score-bob', 'ZKP');
    expect(id.getProfile('score-bob')!.verificationScore).toBe(100);

    // verifyManually remains the admin path (score pinned to 100).
    id.verifyManually('score-carol');
    expect(id.getProfile('score-carol')!.verificationScore).toBe(100);
  });

  test('Sybil flags persist and keep blocking isVerified after restart', () => {
    const store1 = new Store(dbPath);
    const id1 = new IdentityManager(store1);
    id1.verifyHuman('bad-actor', 'External');
    expect(id1.isVerified('bad-actor')).toBe(true);
    id1.flagSybil('bad-actor');
    expect(id1.isVerified('bad-actor')).toBe(false);

    const store2 = new Store(dbPath);
    const id2 = new IdentityManager(store2);
    expect(id2.getProfile('bad-actor')!.flaggedAsSybil).toBe(true);
    expect(id2.isVerified('bad-actor')).toBe(false);
  });

  test('endorsements persist across restart', () => {
    const store1 = new Store(dbPath);
    store1.addUser({ id: 'end-alice', name: 'A', voiceCredits: 100, reputation: {}, delegates: {} });
    store1.addUser({ id: 'end-bob', name: 'B', voiceCredits: 100, reputation: {}, delegates: {} });
    const id1 = new IdentityManager(store1);
    id1.verifyManually('end-alice'); // verified endorser
    id1.createProfile('end-bob');
    id1.endorse('end-alice', 'end-bob');
    expect(id1.getProfile('end-bob')!.endorsedBy).toEqual(['end-alice']);

    const store2 = new Store(dbPath);
    const id2 = new IdentityManager(store2);
    expect(id2.getProfile('end-bob')!.endorsedBy).toEqual(['end-alice']);
  });

  test('a corrupt profile blob is treated as missing, not a crash', () => {
    const store = new Store(dbPath);
    // Write garbage directly through the persistence layer's own table.
    (store as any).db.prepare('INSERT OR REPLACE INTO identity_profiles (userId, profile) VALUES (?, ?)')
      .run('corrupt-user', 'not-json{{{');
    expect(store.getIdentityProfile('corrupt-user')).toBeNull();
    expect(store.getAllIdentityProfiles()).toEqual([]);
    // The manager still constructs and operates normally.
    const id = new IdentityManager(store);
    expect(id.getProfile('corrupt-user')).toBeUndefined();
  });
});
