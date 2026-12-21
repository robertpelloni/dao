import express from 'express';
import request from 'supertest';
import { createTreasuryRouter } from '../src/api/routes/treasury';
import { TreasuryManager } from '../src/core/treasury';
import { Store } from '../src/models/Store';

describe('Treasury API', () => {
  let app: express.Application;
  let treasuryManager: TreasuryManager;
  let store: Store;

  beforeEach(() => {
    store = new Store();
    treasuryManager = new TreasuryManager(store);
    app = express();
    app.use(express.json());
    app.use('/api/treasury', createTreasuryRouter(treasuryManager));
  });

  test('POST /api/treasury/intake adds funds to treasury', async () => {
    const res = await request(app)
      .post('/api/treasury/intake')
      .send({ amount: 5000, tokenSymbol: 'DAI' });

    expect(res.status).toBe(200);
    expect(res.body.balance).toBe(5000);
    expect(treasuryManager.getTreasuryBalance('DAI')).toBe(5000);
  });

  test('POST /api/treasury/allocate moves funds to pool', async () => {
    treasuryManager.intakeFunds(2000, 'USDC');

    const res = await request(app)
      .post('/api/treasury/allocate')
      .send({ amount: 1000, tokenSymbol: 'USDC' });

    expect(res.status).toBe(200);
    expect(res.body.poolBalance).toBe(1000);
    expect(res.body.remainingTreasuryBalance).toBe(1000);

    const failRes = await request(app)
      .post('/api/treasury/allocate')
      .send({ amount: 2000, tokenSymbol: 'USDC' });

    expect(failRes.status).toBe(400);
    expect(failRes.body.error).toBe('Insufficient funds in the treasury');
  });

  test('GET /api/treasury/pools returns all pools', async () => {
    treasuryManager.setMatchingPool(100, 'USD');
    treasuryManager.setMatchingPool(50, 'ETH');

    const res = await request(app).get('/api/treasury/pools');
    expect(res.status).toBe(200);
    expect(res.body['USD']).toBe(100);
    expect(res.body['ETH']).toBe(50);
  });

  test('GET /api/treasury/safes returns the custody view (Main first, local: labels)', async () => {
    const res = await request(app).get('/api/treasury/safes');
    expect(res.status).toBe(200);
    expect(res.body.ledger).toBe('local');
    expect(typeof res.body.note).toBe('string');
    expect(Array.isArray(res.body.safes)).toBe(true);
    expect(res.body.safes.length).toBeGreaterThanOrEqual(1);
    // Main treasury is always first.
    expect(res.body.safes[0]).toMatchObject({
      id: 'safe-main',
      chainId: null,
      address: 'local:main-safe'
    });
    // Custody honesty: every address is a local: label, never an on-chain address.
    for (const safe of res.body.safes) {
      expect(typeof safe.address).toBe('string');
      expect(safe.address.startsWith('local:')).toBe(true);
      expect(typeof safe.balances).toBe('object');
      expect(typeof safe.empty).toBe('boolean');
    }
  });

  test('GET /api/treasury/safes reflects treasury intake in the Main safe', async () => {
    treasuryManager.intakeFunds(750, 'USD');
    const res = await request(app).get('/api/treasury/safes');
    expect(res.status).toBe(200);
    const main = res.body.safes[0];
    expect(main.id).toBe('safe-main');
    expect(main.balances['USD']).toBe(750);
    expect(main.empty).toBe(false);
  });
});
