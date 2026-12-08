import { selectJury, verifyJurySelection, generateJurySeed, scoreCandidate, JurySelection } from '../src/core/vrf';

/**
 * Phase 10: Verifiable jury selection tests.
 *
 * WHY: the old jury draw was `[...pool].sort(() => 0.5 - Math.random()).slice(0,3)`
 * — biased, unverifiable, un-reproducible. These tests pin the properties the
 * replacement exists for: determinism, rank fidelity, tamper-evidence, and
 * total-order stability. If any of these regress, juries become unauditable.
 */
describe('VRF-style jury selection', () => {
  const candidates = ['alice', 'bob', 'charlie', 'dave', 'erin', 'frank'];

  test('is deterministic: same seed + candidates always yield the same jury', () => {
    const seed = generateJurySeed('p1', 'm1', 'fixed');
    const a = selectJury(candidates, seed, 3);
    const b = selectJury(candidates, seed, 3);
    expect(a.jurors).toEqual(b.jurors);
    expect(a.proof.scores).toEqual(b.proof.scores);
  });

  test('different seeds give different juries across draws (no stuck selection)', () => {
    const draws = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const seed = generateJurySeed('p1', 'm1', `entropy-${i}`);
      draws.add(selectJury(candidates, seed, 3).jurors.join(','));
    }
    // With 20 random draws of 3-of-6, all-identical outcomes would be a bug.
    expect(draws.size).toBeGreaterThan(1);
  });

  test('output size is clamped to the pool and never contains duplicates', () => {
    const seed = generateJurySeed('p2', 'm1');
    const oversized = selectJury(candidates, seed, 99);
    expect(oversized.jurors).toHaveLength(candidates.length);
    expect(new Set(oversized.jurors).size).toBe(oversized.jurors.length);

    const withDupes = selectJury(['x', 'x', 'y'], seed, 3);
    expect(new Set(withDupes.jurors).size).toBe(withDupes.jurors.length);
  });

  test('empty pool yields an empty jury without throwing', () => {
    const sel = selectJury([], generateJurySeed('p3', 'm1'), 3);
    expect(sel.jurors).toEqual([]);
  });

  test('verifyJurySelection accepts a faithful transcript', () => {
    const sel = selectJury(candidates, generateJurySeed('p4', 'm1'), 3);
    expect(verifyJurySelection(candidates, sel)).toBe(true);
  });

  test('tampering with the jury list is detected', () => {
    const sel = selectJury(candidates, generateJurySeed('p5', 'm1'), 3);
    const tampered: JurySelection = { ...sel, jurors: [...sel.jurors].reverse() };
    // Only fail if the reverse actually changed something (3 distinct jurors).
    if (tampered.jurors.join() !== sel.jurors.join()) {
      expect(verifyJurySelection(candidates, tampered)).toBe(false);
    }
    const smuggled: JurySelection = { ...sel, jurors: [candidates.find(c => !sel.jurors.includes(c))!, ...sel.jurors.slice(1)] };
    expect(verifyJurySelection(candidates, smuggled)).toBe(false);
  });

  test('tampering with the transcript scores is detected', () => {
    const sel = selectJury(candidates, generateJurySeed('p6', 'm1'), 3);
    const forged: JurySelection = {
      ...sel,
      proof: { ...sel.proof, scores: { ...sel.proof.scores, [sel.jurors[0]!]: 'deadbeef' } }
    };
    expect(verifyJurySelection(candidates, forged)).toBe(false);
  });

  test('a missing or malformed proof fails closed instead of throwing', () => {
    const sel = selectJury(candidates, generateJurySeed('p7', 'm1'), 3);
    const noProof = { jurors: sel.jurors, proof: null } as unknown as JurySelection;
    expect(verifyJurySelection(candidates, noProof)).toBe(false);
  });

  test('ranking is a total order and matches the recorded scores', () => {
    const seed = generateJurySeed('p8', 'm1');
    const sel = selectJury(candidates, seed, 4);
    // Every juror's recorded score must equal the public recomputation.
    for (const j of sel.jurors) {
      expect(sel.proof.scores[j]).toBe(scoreCandidate(seed, j));
    }
    // And the selected jurors must be the globally lowest scores.
    const all = candidates.map(c => ({ c, s: scoreCandidate(seed, c) }))
      .sort((a, b) => (a.s < b.s ? -1 : a.s > b.s ? 1 : a.c < b.c ? -1 : 1));
    expect(sel.jurors).toEqual(all.slice(0, 4).map(x => x.c));
  });
});
