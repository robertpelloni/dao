import { Router, Request, Response } from 'express';
import { TreasuryManager } from '../../core/treasury';
import { globalChainLedger } from '../../chains/ledger';
import { buildCustodyView } from '../../core/custody';

export function createTreasuryRouter(treasuryManager: TreasuryManager): Router {
  const router = Router();

  /**
   * GET /api/treasury/pools
   * Get all matching pools
   */
  router.get('/pools', (req: Request, res: Response) => {
    try {
      const pools = treasuryManager.getAllPools();
      res.json(pools);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /api/treasury/balances
   * Get total treasury balances
   */
  router.get('/balances', (req: Request, res: Response) => {
    try {
      const balances = treasuryManager.getAllTreasuryBalances();
      res.json(balances);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/treasury/intake
   * Intake funds into the treasury
   */
  router.post('/intake', (req: Request, res: Response) => {
    try {
      const { amount, tokenSymbol } = req.body;
      if (!amount || typeof amount !== 'number' || amount <= 0) {
        return res.status(400).json({ error: 'Valid amount is required' });
      }

      const token = tokenSymbol || 'USD';
      treasuryManager.intakeFunds(amount, token);

      res.json({
        message: 'Funds received successfully',
        balance: treasuryManager.getTreasuryBalance(token)
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * POST /api/treasury/allocate
   * Allocate funds from the treasury to a matching pool
   */
  router.post('/allocate', (req: Request, res: Response) => {
    try {
      const { amount, tokenSymbol } = req.body;
      if (!amount || typeof amount !== 'number' || amount <= 0) {
        return res.status(400).json({ error: 'Valid amount is required' });
      }

      const token = tokenSymbol || 'USD';
      const success = treasuryManager.allocateToMatchingPool(amount, token);

      if (!success) {
        return res.status(400).json({ error: 'Insufficient funds in the treasury' });
      }

      res.json({
        message: 'Funds allocated to matching pool successfully',
        poolBalance: treasuryManager.getPoolBalance(token),
        remainingTreasuryBalance: treasuryManager.getTreasuryBalance(token)
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  /**
   * GET /treasury/safes — linked safes / custody map (PARITY gap).
   * Custody AS A VIEW: one safe per known chain (local-ledger balances) plus
   * the Main treasury. Addresses are `local:` labels, never on-chain
   * addresses; the envelope stamps `ledger: 'local'`. Empty safes are listed
   * explicitly (empty: true), never silently dropped.
   * SCOPE: chain safes project onto ETH/BTC/DAI/USDC/UNI via breakdown()'s
   * default universe — off-list chain deposits are stored but not shown;
   * Main passes treasury balances through verbatim (see CUSTODY_NOTE).
   */
  router.get('/safes', (_req: Request, res: Response) => {
    try {
      const chains = globalChainLedger.breakdown();
      const main = treasuryManager.getAllTreasuryBalances();
      res.json(buildCustodyView(chains, main));
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
