import request from 'supertest';
import app from '../src/api/server';
import { globalStore } from '../src/models/Store';

// Regression tests for defects found by the 2026-12-07 live smoke test and
// lint audit:
//  1. POST /identity/:id/verify-human silently no-oped for users without a
//     profile (empty 200 body) and silently ignored unknown attestation
//     methods (undefined priority in verifyHuman's map).
//  2. CORS was wildcard (`origin: '*'`) on the socket.io server and default-allow
//     on express — any website could invoke the API since Bearer tokens are not
//     cookie-gated. Now an allowlist (LIQUIDGOV_CORS_ORIGINS override).
describe('API hardening (verify-human contract + CORS allowlist)', () => {
  let token: string;

  beforeAll(async () => {
    globalStore.addUser({ id: 'h-alice', name: 'Alice', voiceCredits: 100, reputation: {}, delegates: {} });
    const login = await request(app).post('/auth/login').send({ userId: 'h-alice' });
    token = login.body.token;
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  test('verify-human creates a profile when none exists and returns it', async () => {
    // h-bob has a store user but no identity profile at all.
    globalStore.addUser({ id: 'h-bob', name: 'Bob', voiceCredits: 100, reputation: {}, delegates: {} });
    const res = await request(app)
      .post('/identity/h-bob/verify-human')
      .set(auth())
      .send({ method: 'Endorsement' });

    expect(res.status).toBe(200);
    // Previously: empty body (res.json(undefined)) and a silent no-op.
    expect(res.body).toBeDefined();
    expect(res.body.userId).toBe('h-bob');
    expect(res.body.isHuman).toBe(true);
    expect(res.body.pohMethod).toBe('Endorsement');
    // A completed attestation also grants verified-citizen status (voting
    // eligibility). Previously verifyHuman never set isVerified, so the UI
    // verification flow could never unlock the vote gate.
    expect(res.body.isVerified).toBe(true);
  });

  test('verify-human rejects unknown attestation methods with 400', async () => {
    const res = await request(app)
      .post('/identity/h-alice/verify-human')
      .set(auth())
      .send({ method: 'Web-of-Trust' });

    // Previously: 200 with no state change (unknown method resolved to an
    // undefined priority and the update was silently skipped).
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('Unknown PoH method');
  });

  test('verify-human still accepts the documented methods', async () => {
    for (const method of ['Mock', 'Endorsement', 'External', 'ZKP']) {
      const res = await request(app)
        .post('/identity/h-alice/verify-human')
        .set(auth())
        .send({ method });
      expect(res.status).toBe(200);
    }
  });

  test('CORS: disallowed origin receives no Access-Control-Allow-Origin header', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'http://evil.example');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('CORS: allowlisted dev origin is echoed back', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173');

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  test('CORS: no Origin header (curl/supertest/server-to-server) passes through', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
  });

  test('governance intel routes are reachable at the bare path the Vite proxy delivers', async () => {
    // The Vite proxy strips the dashboard client's /api baseURL prefix, so the
    // dashboard hits these at /governance/* — not the historical
    // /api/governance/* registration (which supertest-style direct calls use).
    // Both must answer or the wired dashboard panels 404 in dev/deploy.
    for (const path of ['/governance/security-metrics', '/governance/identity-analytics']) {
      const res = await request(app).get(path).set(auth());
      expect(res.status).toBe(200);
    }
    const auto = await request(app)
      .post('/governance/auto-generate-proposal')
      .set(auth())
      .send({ topic: '[QA-AUDIT-TEST] bare-path pin' });
    // 201 Created — the handler creates a proposal record.
    expect(auto.status).toBe(201);
    expect(auto.body.proposal?.id).toBeDefined();
  });

  test('POST /proposals rejects missing required fields with 400 (was: silently created garbage)', async () => {
    // Regression: the route used to accept any body; a test sending generic
    // field names got 201 with id: undefined — an unaddressable proposal.
    const res = await request(app).post('/proposals').set(auth())
      .send({ title: 'Only a title' });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('abstract');
    expect(res.body.error).toContain('proposerId');
  });

  test('POST /proposals rejects a non-positive budget with 400', async () => {
    const res = await request(app).post('/proposals').set(auth())
      .send({ title: 'T', abstract: 'A', detailedSpecs: 'S', proposerId: 'h-alice',
              committeeId: 'General', totalTargetBudget: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('totalTargetBudget');
  });

  test('POST /proposals generates a server-side id when omitted', async () => {
    const res = await request(app).post('/proposals').set(auth())
      .send({ title: 'No id given', abstract: 'A', detailedSpecs: 'S', proposerId: 'h-alice',
              committeeId: 'General', totalTargetBudget: 100 });
    expect(res.status).toBe(201);
    expect(res.body.id).toMatch(/^prop-/);
    expect(res.body.status).toBe('DRAFT');
  });
});
