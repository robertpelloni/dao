import request from 'supertest';
import app from '../src/api/server';
import { globalStore } from '../src/models/Store';

/**
 * Vote-payload validation (found live 2026-12-21, Edge CDP E2E QA pass).
 *
 * WHY: POST /proposals/:id/vote accepted a body with NO `votes` field and
 * answered 200 while writing NaN into the proposal counters (JSON: null).
 * One malformed call permanently corrupted the record, and the dashboard
 * detail view then crashed the whole app (`toLocaleString` of null at
 * App.tsx) — no error boundary, blank page. The fix rejects non-numeric
 * votes loudly (400) before touching the store, on the ONE shared path
 * (castVote) both the REST route and the SignedAction dispatcher use.
 */
describe('vote payload validation (NaN-corruption guard)', () => {
  let token: string;
  const pid = 'vv-prop-1';

  beforeAll(async () => {
    globalStore.addUser({ id: 'vv-alice', name: 'Alice', voiceCredits: 1000, reputation: {}, delegates: {} });
    const preLogin = await request(app).post('/auth/login').send({ userId: 'vv-alice' });
    // Verified status unlocks the vote gate (verifyHuman grants it).
    await request(app).post('/identity/vv-alice/verify-human')
      .set({ Authorization: `Bearer ${preLogin.body.token}` })
      .send({ method: 'Endorsement' });
    globalStore.addProposal({
      id: pid,
      title: 'Validation probe',
      abstract: 'abstract',
      detailedSpecs: 'specs',
      proposerId: 'vv-alice',
      committeeId: 'General-Committee',
      status: 'DRAFT',
      milestones: [],
      totalTargetBudget: 100,
      currentFunding: 0,
      tokenSymbol: 'USD',
      votesFor: 0,
      votesAgainst: 0,
      votingEndsAt: Date.now() + 86400000,
      executionPayload: '{}'
    } as any);
    const login = await request(app).post('/auth/login').send({ userId: 'vv-alice' });
    token = login.body.token;
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });
  const counters = () => {
    const p: any = globalStore.getProposal(pid);
    return { votesFor: p.votesFor, votesAgainst: p.votesAgainst };
  };

  test('missing votes field is rejected with 400 and corrupts nothing', async () => {
    const before = counters();
    const res = await request(app)
      .post(`/proposals/${pid}/vote`)
      .set(auth())
      .send({ userId: 'vv-alice', vote: 'for', credits: 1 }); // wrong shape: no `votes`
    expect(res.status).toBe(400);
    expect(counters()).toEqual(before);
  });

  test('null, zero, and fractional votes are rejected with 400', async () => {
    for (const votes of [null, 0, 1.5, 'three']) {
      const before = counters();
      const res = await request(app)
        .post(`/proposals/${pid}/vote`)
        .set(auth())
        .send({ userId: 'vv-alice', votes, subject: 'General-Committee' });
      expect(res.status).toBe(400);
      expect(counters()).toEqual(before);
    }
  });

  test('valid for/against votes still apply (control cases)', async () => {
    const forRes = await request(app)
      .post(`/proposals/${pid}/vote`)
      .set(auth())
      .send({ userId: 'vv-alice', votes: 3, subject: 'General-Committee' });
    expect(forRes.status).toBe(200);
    expect(counters()).toMatchObject({ votesFor: 3, votesAgainst: 0 });

    const againstRes = await request(app)
      .post(`/proposals/${pid}/vote`)
      .set(auth())
      .send({ userId: 'vv-alice', votes: -2, subject: 'General-Committee' });
    expect(againstRes.status).toBe(200);
    expect(counters()).toMatchObject({ votesFor: 3, votesAgainst: 2 });
  });
});
