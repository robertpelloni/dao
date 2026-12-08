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
});
