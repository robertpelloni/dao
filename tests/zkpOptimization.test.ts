import { generateProofOptimized, groupCacheStats } from '../src/core/zkp-worker';
import { ZKPManager } from '../src/core/zkp';
import { Identity } from '@semaphore-protocol/identity';

/**
 * ZKP pipeline optimization tests (Phase 10).
 *
 * WHY: the worker rebuilt the whole Merkle tree from scratch on EVERY proof —
 * O(n) per call even when membership hadn't changed. These tests pin the
 * caching contract: identical membership reuses the built Group (cache hit,
 * no rebuild), ANY membership change rebuilds, and proofs stay VALID across
 * cache states. They also pin warmUp()'s non-fatal contract (it must never
 * throw — it runs fire-and-forget at server boot).
 *
 * The Semaphore roundtrips here are REAL proofs on tiny groups (artifacts are
 * warm after the first, ~0.5s each — measured), so the crypto is exercised
 * without the 15s cold-download penalty.
 */
describe('ZKP pipeline optimization', () => {
  jest.setTimeout(120_000); // covers one cold artifact download if the cache is empty

  const request = (seed: string, members: string[], externalNullifier = 'scope-1') => ({
    identitySeed: seed,
    members,
    externalNullifier,
    signal: '1'
  });

  // REAL commitments — a proof is only valid when the prover's own commitment
  // is a group member (the first draft used fake strings and generateProof
  // correctly rejected them). Derive members from actual identities.
  const commitmentOf = (seed: string) => new Identity(seed).commitment.toString();
  const SEEDS = ['member-x', 'member-y', 'member-z'];
  const [cX, cY, cZ] = SEEDS.map(commitmentOf);

  test('identical membership hits the cache instead of rebuilding the group', async () => {
    const before = groupCacheStats();
    const members = [cX!, cY!];

    const first = await generateProofOptimized(request('member-x', members));
    expect(first.error).toBeUndefined();
    const afterFirst = groupCacheStats();
    expect(afterFirst.builds).toBe(before.builds + 1); // one build

    const second = await generateProofOptimized(request('member-x', members));
    expect(second.error).toBeUndefined();
    const afterSecond = groupCacheStats();
    // The point of the optimization: no second build for unchanged membership.
    expect(afterSecond.builds).toBe(afterFirst.builds);
    expect(afterSecond.hits).toBe(afterFirst.hits + 1);
  });

  test('changed membership rebuilds (a stale tree would produce invalid proofs)', async () => {
    const before = groupCacheStats();
    await generateProofOptimized(request('member-x', [cX!, cY!])); // cache hit on this set
    const mid = groupCacheStats();
    await generateProofOptimized(request('member-x', [cX!, cZ!])); // different set
    const after = groupCacheStats();
    expect(after.builds).toBe(mid.builds + 1); // new fingerprint = rebuild
    expect(before.builds).toBeLessThanOrEqual(mid.builds); // sanity: counters never go backwards
  });

  test('cached-group proofs actually verify (cache must not corrupt the tree)', async () => {
    const members = [cX!, cY!];
    // Two proofs on the same membership — the second uses the cached group.
    const p1 = await generateProofOptimized(request('member-x', members, 'scope-x'));
    const p2 = await generateProofOptimized(request('member-x', members, 'scope-x'));
    expect(p1.error).toBeUndefined();
    expect(p2.error).toBeUndefined();

    const zkp = new ZKPManager();
    for (const p of [p1.proof, p2.proof]) {
      expect(await zkp.verify(p)).toBe(true);
    }
  });

  test('warmUp never throws and reports honest timing (fire-and-forget at boot)', async () => {
    const result = await new ZKPManager().warmUp();
    // Either outcome is fine; what matters: a plain object, no exception, and
    // an honest error field when warming failed.
    expect(typeof result.warmed).toBe('boolean');
    expect(typeof result.ms).toBe('number');
    expect(result.ms).toBeGreaterThanOrEqual(0);
    if (!result.warmed) expect(typeof result.error).toBe('string');
    else expect(result.error).toBeUndefined();
  });
});
