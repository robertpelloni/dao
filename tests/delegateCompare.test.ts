/**
 * Delegate comparison (PARITY.md — Tally's delegate "Compare").
 *
 * WHY: the comparison math (subject-scoped power, trust breadth, activity)
 * decides what the UI shows side-by-side; these tests pin the liquid-democracy
 * semantics — a delegate who delegated the subject away shows personal=0.
 */
import { Store } from '../src/models/Store';
import { compareDelegates, delegate, MAX_COMPARE_DELEGATES } from '../src/core/delegation';
import fs from 'fs';
import os from 'os';
import path from 'path';

describe('compareDelegates', () => {
  let dbPath: string;
  let store: Store;

  beforeEach(() => {
    dbPath = path.join(os.tmpdir(), `delegate-compare-${Date.now()}-${Math.random().toString(36).slice(2)}.db`);
    store = new Store(dbPath);
    // bob holds; alice + carol delegate dev -> bob.
    store.addUser({ id: 'bob', name: 'Bob', voiceCredits: 50, reputation: { dev: 7 }, delegates: {} });
    store.addUser({ id: 'alice', name: 'Alice', voiceCredits: 100, reputation: { dev: 5, docs: 3 }, delegates: {} });
    store.addUser({ id: 'carol', name: 'Carol', voiceCredits: 30, reputation: {}, delegates: {} });
    delegate(store, 'alice', 'bob', 'dev');
    delegate(store, 'carol', 'bob', 'dev');
  });

  afterEach(() => {
    try { fs.unlinkSync(dbPath); } catch { /* best-effort temp cleanup */ }
  });

  test('reports power breakdown and trust breadth per delegate', () => {
    const result = compareDelegates(store, ['bob', 'carol'], 'dev');
    expect(result.subject).toBe('dev');
    expect(result.missing).toEqual([]);

    const bob = result.delegates.find(d => d.userId === 'bob')!;
    expect(bob).toMatchObject({
      name: 'Bob',
      personal: 50,
      delegated: 130, // alice 100 + carol 30
      total: 180,
      delegatorCount: 2,
      reputationTotal: 7,
      reputationSubjects: 1
    });

    // Liquid democracy: carol delegated dev away, so her OWN power on dev is 0.
    const carol = result.delegates.find(d => d.userId === 'carol')!;
    expect(carol).toMatchObject({ personal: 0, delegated: 0, total: 0, delegatorCount: 0 });
  });

  test('reputation totals sum across subjects', () => {
    const result = compareDelegates(store, ['alice'], 'dev');
    const alice = result.delegates[0]!;
    expect(alice).toMatchObject({ reputationTotal: 8, reputationSubjects: 2 });
  });

  test('unknown ids are reported in missing, never silently dropped', () => {
    const result = compareDelegates(store, ['bob', 'ghost', 'phantom'], 'dev');
    expect(result.delegates.map(d => d.userId)).toEqual(['bob']);
    expect(result.missing).toEqual(['ghost', 'phantom']);
  });

  test('comparison is capped at MAX_COMPARE_DELEGATES', () => {
    const ids = ['bob', 'alice', 'carol', 'ghost1', 'ghost2', 'ghost3', 'ghost4'];
    const result = compareDelegates(store, ids, 'dev');
    // 3 found + 2 ghosts = the cap; the 6th and 7th requested ids are trimmed.
    expect(result.delegates.length + result.missing.length).toBe(MAX_COMPARE_DELEGATES);
  });

  test('empty id list yields an empty comparison (not an error)', () => {
    const result = compareDelegates(store, [], 'dev');
    expect(result).toEqual({ subject: 'dev', delegates: [], missing: [] });
  });
});