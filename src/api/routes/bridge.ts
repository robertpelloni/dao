import { Router, Request, Response } from 'express';
import { Store } from '../../models/Store';
import { MultiChainBridge } from '../../chains/bridge';
import { RelayerSystem } from '../../bridge/relayer';
import { globalChainLedger } from '../../chains/ledger';
import { globalPriceOracle } from '../../core/oracle';

/**
 * Phase 9 cross-chain API surface (bridge + relayer).
 *
 * WHY THIS EXISTS: until 2026-12-08 `src/chains/bridge.ts` and
 * `src/bridge/relayer.ts` were completely unwired — no route, no UI, no test
 * referenced them, so a whole ROADMAP phase was invisible to users. This
 * router exposes every public method of both modules with honest semantics.
 *
 * HONESTY NOTE: most underlying methods are PoC stubs (they log and return
 * canned values). Every response carries `stub: true` where the result is
 * simulated, so the UI can label it and no operator mistakes mock output for
 * a real cross-chain transaction. `relayDelegation` is the exception — it has
 * a real local effect (projects a delegation edge into the unified graph).
 *
 * Mounted at `/bridge` (bare path — the Vite proxy strips the `/api` prefix;
 * supertest hits Express directly, which is exactly why the earlier bare-path
 * bug went unnoticed until CDP testing caught it).
 */
export function createBridgeRouter(store: Store, bridge: MultiChainBridge, relayer: RelayerSystem): Router {
  const router = Router();

  /** Human-readable names for the chains the protocol params declare. */
  const CHAIN_NAMES: Record<number, string> = {
    1: 'Ethereum Mainnet',
    10: 'Optimism',
    8453: 'Base',
    42161: 'Arbitrum'
  };

  /**
   * GET /bridge/status
   * Protocol parameters + supported chains. Read-only introspection used by
   * the dashboard's Cross-Chain panel header.
   */
  router.get('/status', (_req: Request, res: Response) => {
    const params = relayer.getInteroperabilityProtocolParams();
    res.json({
      protocol: params,
      chains: params.supportedChains.map((id: number) => ({ chainId: id, name: CHAIN_NAMES[id] ?? `Chain ${id}` })),
      // Everything except relay-delegation is simulated at this phase.
      stub: true
    });
  });

  /**
   * POST /bridge/connect
   * Connect the bridge to a target chain RPC. Stub: logs and acknowledges.
   */
  router.post('/connect', async (req: Request, res: Response) => {
    const { chainId, rpcUrl } = req.body;
    if (typeof chainId !== 'number' || !rpcUrl) {
      return res.status(400).json({ error: 'chainId (number) and rpcUrl are required' });
    }
    const connected = await bridge.connect(chainId, rpcUrl);
    res.json({ connected, chainId, stub: true });
  });

  /**
   * POST /bridge/sync-reputation
   * Relayer: sync a reputation delta earned on a remote chain into the unified
   * state. 409 when the relayer rejects the payload (multi-sig verification
   * failure in production) — explicit refusal instead of a silent 200.
   */
  router.post('/sync-reputation', async (req: Request, res: Response) => {
    const { userId, chainId, payload } = req.body;
    if (!userId || typeof chainId !== 'number' || !payload) {
      return res.status(400).json({ error: 'userId, chainId (number) and payload are required' });
    }
    const synced = await relayer.syncRemoteReputation(userId, chainId, payload);
    if (!synced) return res.status(409).json({ error: 'Relayer rejected the reputation payload' });
    res.json({ synced: true, userId, chainId, stub: true });
  });

  /**
   * POST /bridge/relay-delegation
   * Relayer: project a cross-chain delegation mandate into the global
   * delegation graph. REAL local effect (writes user.delegates[subject]).
   * The relayer's own "source user unknown" path is a silent return, which the
   * anti-silent-noop policy forbids at the API edge — we pre-check and 404.
   * TODO(production): `signature` is accepted but unverified (the relayer logs
   * it); a real deployment must verify it against delegatorId's cross-chain
   * key before projecting the edge.
   */
  router.post('/relay-delegation', async (req: Request, res: Response) => {
    const { delegatorId, delegateeId, subject, signature } = req.body;
    if (!delegatorId || !delegateeId || !subject || !signature) {
      return res.status(400).json({ error: 'delegatorId, delegateeId, subject and signature are required' });
    }
    const user = store.getUser(delegatorId);
    if (!user) return res.status(404).json({ error: `Unknown delegator "${delegatorId}" — identity sync required first` });
    await relayer.relayDelegation(delegatorId, delegateeId, subject, signature);
    // Return the projected state so the caller can confirm the edge landed.
    res.json({ success: true, delegates: store.getUser(delegatorId)?.delegates ?? {} });
  });

  /**
   * POST /bridge/sync-treasury
   * Aggregate a token's balance across the cross-chain LEDGER (Phase 10: real
   * local-ledger aggregation, replacing the hardcoded 0). Still not an
   * on-chain read — `ledger: 'local'` says so in the payload.
   */
  router.post('/sync-treasury', async (req: Request, res: Response) => {
    const { tokenSymbol } = req.body;
    if (!tokenSymbol) return res.status(400).json({ error: 'tokenSymbol is required' });
    const token = String(tokenSymbol).toUpperCase();
    const aggregatedBalance = globalChainLedger.aggregate(token);
    res.json({ tokenSymbol: token, aggregatedBalance, ledger: 'local' });
  });

  /**
   * GET /bridge/treasury
   * Cross-chain treasury breakdown: per-chain balances, per-token aggregates,
   * and oracle USD equivalents. USD values carry the oracle's freshness and
   * staleness so a stale price can never masquerade as live.
   */
  router.get('/treasury', (_req: Request, res: Response) => {
    const tokens = ['ETH', 'BTC', 'DAI', 'USDC', 'UNI'];
    const chains = globalChainLedger.breakdown(tokens);
    const aggregates = Object.fromEntries(tokens.map(t => [t, globalChainLedger.aggregate(t)]));
    const usd = Object.fromEntries(tokens.map(t => {
      const report = globalPriceOracle.getRate(t, 'USD');
      return [t, report
        ? { value: aggregates[t]! * report.rate, rate: report.rate, stale: report.stale, sources: report.sources }
        : null]; // no oracle data yet — null beats a fabricated zero
    }));
    res.json({ ledger: 'local', chains, aggregates, usd });
  });

  /**
   * POST /bridge/route
   * Move value between two chains' ledgers (Phase 10: real routing with real
   * invariants — conservation of total, no negative balances). This is a
   * LOCAL LEDGER move, labeled as such in the response; it is not an on-chain
   * bridge transfer. Validation errors return 400 with the reason.
   */
  router.post('/route', (req: Request, res: Response) => {
    const { fromChainId, toChainId, tokenSymbol, amount } = req.body;
    if (fromChainId === undefined || toChainId === undefined || !tokenSymbol || amount === undefined) {
      return res.status(400).json({ error: 'fromChainId, toChainId, tokenSymbol and amount are required' });
    }
    try {
      const result = globalChainLedger.route(
        Number(fromChainId),
        Number(toChainId),
        String(tokenSymbol).toUpperCase(),
        Number(amount)
      );
      res.json(result);
    } catch (err) {
      // Every ledger validation failure is a caller error (unknown chain,
      // insufficient balance, bad amount) — surface the exact reason.
      res.status(400).json({ error: err instanceof Error ? err.message : 'Routing failed' });
    }
  });

  /**
   * POST /bridge/execute-payload
   * Broadcast a funded proposal's execution payload to a target chain.
   * 404 for unknown proposals (the stub would happily "execute" anything).
   * Stub: returns a mock transaction hash.
   */
  router.post('/execute-payload', async (req: Request, res: Response) => {
    const { proposalId, targetChainId } = req.body;
    if (!proposalId || typeof targetChainId !== 'number') {
      return res.status(400).json({ error: 'proposalId and targetChainId (number) are required' });
    }
    const proposal = store.getProposal(proposalId);
    if (!proposal) return res.status(404).json({ error: `Unknown proposal "${proposalId}"` });
    const txHash = await bridge.executeCrossChainPayload(proposal, targetChainId);
    res.json({ txHash, proposalId, targetChainId, stub: true });
  });

  /**
   * POST /bridge/verify-identity
   * Validate a cross-chain ZKP identity proof (Sybil prevention across shards).
   * Stub: returns true without cryptographic verification.
   */
  router.post('/verify-identity', async (req: Request, res: Response) => {
    const { userId, proof } = req.body;
    if (!userId || !proof) return res.status(400).json({ error: 'userId and proof are required' });
    const verified = await bridge.verifyCrossChainIdentity(userId, proof);
    res.json({ verified, userId, stub: true });
  });

  /**
   * POST /bridge/bridge-delegation
   * Port a delegation graph from an external jurisdiction/registry using a
   * ZKP attestation. Stub: returns true.
   */
  router.post('/bridge-delegation', async (req: Request, res: Response) => {
    const { userId, sourceJurisdiction, proof } = req.body;
    if (!userId || !sourceJurisdiction || !proof) {
      return res.status(400).json({ error: 'userId, sourceJurisdiction and proof are required' });
    }
    const bridged = await bridge.bridgeDelegationGraph(userId, sourceJurisdiction, proof);
    res.json({ bridged, userId, sourceJurisdiction, stub: true });
  });

  return router;
}
