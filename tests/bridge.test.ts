import request from 'supertest';
import app from '../src/api/server';
import { globalStore, Store } from '../src/models/Store';
import { globalBridge } from '../src/chains/bridge';
import { globalRelayer } from '../src/bridge/relayer';
import { createBridgeRouter } from '../src/api/routes/bridge';
import express from 'express';

/**
 * Phase 9 cross-chain API contract tests (bridge + relayer).
 *
 * WHY: until 2026-12-08 these modules were entirely unwired — zero routes,
 * zero UI, zero tests. These tests pin the API contract: validation (400),
 * honest refusals where the stubs would silently no-op (404/409), the single
 * real side effect (relayDelegation projecting into the delegation graph),
 * and the `stub: true` disclosure flag that keeps mock output from being
 * mistaken for real cross-chain results.
 */
describe('Cross-chain Bridge & Relayer API', () => {
  let token: string;
  // The /bridge routes sit behind authenticateToken (only /health, /summary,
  // /proposals, etc. are skipped), so every call needs a Bearer token like the
  // real dashboard client sends.
  const auth = () => ({ Authorization: `Bearer ${token}` });
  const agent = request(app);

  beforeAll(async () => {
    // Seed a store user for the delegation projection tests.
    if (!globalStore.getUser('cc-alice')) {
      globalStore.addUser({ id: 'cc-alice', name: 'Alice', voiceCredits: 100, reputation: {}, delegates: {} });
    }
    if (!globalStore.getUser('cc-bob')) {
      globalStore.addUser({ id: 'cc-bob', name: 'Bob', voiceCredits: 100, reputation: {}, delegates: {} });
    }
    const login = await agent.post('/auth/login').send({ userId: 'cc-alice' });
    token = login.body.token;
    expect(token).toBeTruthy();
  });

  describe('GET /bridge/status', () => {
    it('exposes protocol params, chain names, and discloses stub semantics', async () => {
      const res = await agent.get('/bridge/status').set(auth());
      expect(res.status).toBe(200);
      expect(res.body.protocol.supportedChains).toEqual([1, 10, 8453, 42161]);
      expect(res.body.protocol.minConfirmations).toBe(64);
      expect(res.body.protocol.encryptionStandard).toBe('AES-GCM-256');
      expect(res.body.chains).toHaveLength(4);
      expect(res.body.chains[0]).toEqual({ chainId: 1, name: 'Ethereum Mainnet' });
      expect(res.body.stub).toBe(true);
    });
  });

  describe('POST /bridge/connect', () => {
    it('rejects missing fields with 400', async () => {
      const res = await agent.post('/bridge/connect').set(auth()).send({ chainId: 1 });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('rpcUrl');
    });

    it('connects and discloses stub semantics', async () => {
      const res = await agent.post('/bridge/connect').set(auth()).send({ chainId: 10, rpcUrl: 'https://mock.optimism.io' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ connected: true, chainId: 10, stub: true });
    });
  });

  describe('POST /bridge/sync-reputation', () => {
    it('rejects missing fields with 400', async () => {
      const res = await agent.post('/bridge/sync-reputation').set(auth()).send({ userId: 'cc-alice' });
      expect(res.status).toBe(400);
    });

    it('syncs a reputation payload and discloses stub semantics', async () => {
      const res = await agent.post('/bridge/sync-reputation').set(auth()).send({ userId: 'cc-alice', chainId: 10, payload: 'enc-delta' });
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ synced: true, userId: 'cc-alice', chainId: 10, stub: true });
    });

    it('returns 409 when the relayer rejects the payload', async () => {
      // Simulate a production multi-sig rejection by stubbing the relayer.
      const original = globalRelayer.syncRemoteReputation;
      globalRelayer.syncRemoteReputation = jest.fn().mockResolvedValue(false);
      const res = await agent.post('/bridge/sync-reputation').set(auth()).send({ userId: 'cc-alice', chainId: 1, payload: 'bad' });
      expect(res.status).toBe(409);
      globalRelayer.syncRemoteReputation = original;
    });
  });

  describe('POST /bridge/relay-delegation (real side effect)', () => {
    it('rejects missing fields with 400', async () => {
      const res = await agent.post('/bridge/relay-delegation').set(auth()).send({ delegatorId: 'cc-alice', delegateeId: 'cc-bob' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('subject');
    });

    it('404s for an unknown delegator instead of silently no-oping', async () => {
      const res = await agent.post('/bridge/relay-delegation').set(auth()).send({
        delegatorId: 'ghost', delegateeId: 'cc-bob', subject: 'Roads', signature: '0xsig'
      });
      expect(res.status).toBe(404);
      expect(res.body.error).toContain('identity sync');
    });

    it('projects the delegation into the unified graph and returns the edge', async () => {
      const res = await agent.post('/bridge/relay-delegation').set(auth()).send({
        delegatorId: 'cc-alice', delegateeId: 'cc-bob', subject: 'Roads', signature: '0xsig'
      });
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.delegates).toEqual({ Roads: 'cc-bob' });
      // The effect is real state, not a stub — assert it landed in the store.
      expect(globalStore.getUser('cc-alice')?.delegates['Roads']).toBe('cc-bob');
    });
  });

  describe('POST /bridge/sync-treasury', () => {
    it('rejects missing token with 400', async () => {
      const res = await agent.post('/bridge/sync-treasury').set(auth()).send({});
      expect(res.status).toBe(400);
    });

    it('returns the REAL cross-chain ledger aggregate with the local-ledger disclosure (Phase 10: replaced the stub 0)', async () => {
      const res = await agent.post('/bridge/sync-treasury').set(auth()).send({ tokenSymbol: 'USDC' });
      expect(res.status).toBe(200);
      // The seeded demo ledger holds USDC on Ethereum (250k) + Optimism (80k)
      // + Base (45k) = 375k. ledger:'local' is the honesty label — this is a
      // local ledger aggregation, not an on-chain read (was: stub 0).
      expect(res.body).toEqual({ tokenSymbol: 'USDC', aggregatedBalance: 375_000, ledger: 'local' });
    });

    it('aggregation is case-insensitive on the token symbol', async () => {
      const res = await agent.post('/bridge/sync-treasury').set(auth()).send({ tokenSymbol: 'usdc' });
      expect(res.status).toBe(200);
      expect(res.body.tokenSymbol).toBe('USDC');
      expect(res.body.aggregatedBalance).toBe(375_000);
    });
  });

  describe('POST /bridge/execute-payload', () => {
    it('rejects missing fields with 400', async () => {
      const res = await agent.post('/bridge/execute-payload').set(auth()).send({ proposalId: 'p1' });
      expect(res.status).toBe(400);
    });

    it('404s for an unknown proposal instead of "executing" it', async () => {
      const res = await agent.post('/bridge/execute-payload').set(auth()).send({ proposalId: 'does-not-exist', targetChainId: 10 });
      expect(res.status).toBe(404);
    });

    it('returns a mock tx hash with disclosure for a real proposal', async () => {
      // POST /proposals schema: id/title/abstract/detailedSpecs/proposerId/
      // committeeId/totalTargetBudget (not the generic names this test first
      // used — that created an id-less proposal and failed downstream).
      const created = await agent.post('/proposals').set(auth()).send({
        id: 'cc-prop-1', title: 'CC test', abstract: 'bridge test proposal', detailedSpecs: 'spec',
        proposerId: 'cc-alice', committeeId: 'General', totalTargetBudget: 100
      });
      expect(created.status).toBe(201);
      const res = await agent.post('/bridge/execute-payload').set(auth()).send({ proposalId: created.body.id, targetChainId: 8453 });
      expect(res.status).toBe(200);
      expect(res.body.txHash).toBe('0x...');
      expect(res.body.stub).toBe(true);
    });
  });

  describe('POST /bridge/verify-identity and /bridge/bridge-delegation', () => {
    it('validates input and reports verification (stub semantics disclosed)', async () => {
      const bad = await agent.post('/bridge/verify-identity').set(auth()).send({ userId: 'cc-alice' });
      expect(bad.status).toBe(400);
      const ok = await agent.post('/bridge/verify-identity').set(auth()).send({ userId: 'cc-alice', proof: { fake: 'zkp' } });
      expect(ok.status).toBe(200);
      expect(ok.body).toEqual({ verified: true, userId: 'cc-alice', stub: true });
    });

    it('ports a delegation graph from an external jurisdiction', async () => {
      const bad = await agent.post('/bridge/bridge-delegation').set(auth()).send({ userId: 'cc-alice' });
      expect(bad.status).toBe(400);
      const ok = await agent.post('/bridge/bridge-delegation').set(auth()).send({
        userId: 'cc-alice', sourceJurisdiction: 'Optimism-Registry', proof: { fake: 'zkp' }
      });
      expect(ok.status).toBe(200);
      expect(ok.body).toEqual({ bridged: true, userId: 'cc-alice', sourceJurisdiction: 'Optimism-Registry', stub: true });
    });
  });

  describe('router isolation', () => {
    it('mounts cleanly on a bare /bridge prefix with an injected store', async () => {
      const isolated = express();
      isolated.use(express.json());
      isolated.use('/bridge', createBridgeRouter(new Store(':memory:'), globalBridge, globalRelayer));
      const res = await request(isolated).get('/bridge/status');
      expect(res.status).toBe(200);
    });
  });
});
