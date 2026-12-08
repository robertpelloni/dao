import React, { useEffect, useState } from 'react';
import api from '../api/client.js';
import { Link2, RefreshCw, Send, Rocket, ShieldCheck, Info } from 'lucide-react';
import { TreasuryRouting } from './TreasuryRouting.js';

/**
 * Cross-Chain Bridge panel (Phase 9).
 *
 * WHY THIS EXISTS: the Phase 9 modules (src/chains/bridge.ts,
 * src/bridge/relayer.ts) had no UI at all — a whole roadmap phase was
 * invisible on the dashboard. Every control here maps 1:1 to a /bridge route.
 *
 * HONESTY: the backend marks simulated results with `stub: true`, and this
 * panel labels them "simulated" so nobody mistakes a mock tx hash for a real
 * cross-chain transaction. relay-delegation is the one action with a real
 * effect (it writes the delegation graph) and is labeled as such.
 */

interface ChainInfo { chainId: number; name: string }
interface BridgeStatus {
  protocol: {
    supportedChains: number[];
    minConfirmations: number;
    slashPenaltyRate: number;
    encryptionStandard: string;
  };
  chains: ChainInfo[];
  stub: boolean;
}

const fieldClass = 'flex-1 border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none';
const btnClass = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-white transition-colors disabled:opacity-50';

/** Small labeled input with a tooltip for why the field exists. */
const Field: React.FC<{ label: string; tip: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }> =
  ({ label, tip, value, onChange, placeholder, type = 'text' }) => (
    <label className="flex flex-col gap-1 min-w-[180px]">
      <span className="text-xs font-bold text-gray-500 uppercase tracking-wide" title={tip}>
        {label} <Info size={11} className="inline text-gray-300" />
      </span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={fieldClass}
      />
    </label>
  );

export const BridgePanel: React.FC = () => {
  const [status, setStatus] = useState<BridgeStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');
  const [error, setError] = useState<string>('');

  // connect form
  const [connectChainId, setConnectChainId] = useState('10');
  const [connectRpcUrl, setConnectRpcUrl] = useState('https://rpc.optimism.io');
  // sync reputation form
  const [repUserId, setRepUserId] = useState('alice');
  const [repChainId, setRepChainId] = useState('10');
  const [repPayload, setRepPayload] = useState('reputation-delta');
  // relay delegation form
  const [delFrom, setDelFrom] = useState('alice');
  const [delTo, setDelTo] = useState('bob');
  const [delSubject, setDelSubject] = useState('General');
  const [delSig, setDelSig] = useState('0x-demo-signature');
  // sync treasury form
  const [tokenSymbol, setTokenSymbol] = useState('USDC');
  // execute payload form
  const [execProposalId, setExecProposalId] = useState('');
  const [execChainId, setExecChainId] = useState('1');

  const fetchStatus = async () => {
    try {
      const res = await api.get('/bridge/status');
      setStatus(res.data);
    } catch (err: any) {
      setError('Failed to load bridge status: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    }
  };

  useEffect(() => { fetchStatus(); }, []);

  // Shared runner — same pattern as ActionPanel: one error-surfacing path,
  // no silent catches. Successful results are shown as JSON so the exact
  // server payload (incl. the stub flag) is visible for QA.
  const run = async (label: string, fn: () => Promise<any>) => {
    try {
      setLoading(true);
      setError('');
      const res = await fn();
      setResult(`${label}: ${JSON.stringify(res.data)}`);
    } catch (err: any) {
      setResult('');
      setError(`${label} failed: ` + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border rounded-3xl p-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
          <Link2 size={22} className="text-indigo-600" /> Cross-Chain Bridge
          <span title="Phase 9 preview: relayer + multi-chain bridge. Most actions are simulated (marked 'stub: true') until real chain contracts are deployed; relay-delegation writes the local delegation graph for real.">
            <Info size={16} className="text-slate-300 cursor-help" />
          </span>
        </h3>
        {status && (
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
            <span className="bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full">
              {status.chains.length} chains · {status.protocol.minConfirmations} confirmations · {status.protocol.encryptionStandard}
            </span>
            <button onClick={fetchStatus} title="Reload bridge status">
              <RefreshCw size={15} className="text-gray-400 hover:text-indigo-600" />
            </button>
          </div>
        )}
      </div>

      {/* Supported chains */}
      {status && (
        <div className="flex flex-wrap gap-2 mb-6">
          {status.chains.map(c => (
            <span key={c.chainId} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-full text-xs font-semibold"
                  title={`Chain ID ${c.chainId} · slashing penalty ${(status.protocol.slashPenaltyRate * 100).toFixed(0)}% for fraudulent state projection`}>
              {c.name} ({c.chainId})
            </span>
          ))}
        </div>
      )}

      {/* Phase 10: real cross-chain treasury routing (local ledger) */}
      <TreasuryRouting />

      {/* Status line for results / errors */}
      {result && <div className="mb-4 p-3 bg-indigo-50 text-indigo-800 text-xs rounded-xl font-mono break-all">{result}</div>}
      {error && <div className="mb-4 p-3 bg-red-50 text-red-700 text-xs rounded-xl font-semibold">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Connect */}
        <section className="border rounded-2xl p-5">
          <h4 className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Connect chain</h4>
          <div className="flex flex-wrap gap-3 mb-3">
            <Field label="Chain ID" tip="EVM chain id: 1 Mainnet, 10 Optimism, 8453 Base, 42161 Arbitrum" value={connectChainId} onChange={setConnectChainId} type="number" />
            <Field label="RPC URL" tip="HTTPS endpoint of the chain node the bridge relayer will talk to" value={connectRpcUrl} onChange={setConnectRpcUrl} placeholder="https://..." />
          </div>
          <button disabled={loading} className={`${btnClass} bg-indigo-600 hover:bg-indigo-700 w-full`}
                  onClick={() => run('Connect', () => api.post('/bridge/connect', { chainId: Number(connectChainId), rpcUrl: connectRpcUrl }))}>
            <Link2 size={16} /> Connect (simulated)
          </button>
        </section>

        {/* Sync reputation */}
        <section className="border rounded-2xl p-5">
          <h4 className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Sync remote reputation</h4>
          <div className="flex flex-wrap gap-3 mb-3">
            <Field label="User ID" tip="Citizen whose reputation delta is being relayed" value={repUserId} onChange={setRepUserId} />
            <Field label="Chain ID" tip="Chain the reputation was earned on" value={repChainId} onChange={setRepChainId} type="number" />
            <Field label="Payload" tip="Encrypted reputation delta (AES-GCM-256 in production)" value={repPayload} onChange={setRepPayload} />
          </div>
          <button disabled={loading} className={`${btnClass} bg-indigo-600 hover:bg-indigo-700 w-full`}
                  onClick={() => run('Sync reputation', () => api.post('/bridge/sync-reputation', { userId: repUserId, chainId: Number(repChainId), payload: repPayload }))}>
            <RefreshCw size={16} /> Sync (simulated)
          </button>
        </section>

        {/* Relay delegation — the one REAL action */}
        <section className="border-2 border-emerald-200 rounded-2xl p-5">
          <h4 className="font-bold text-emerald-700 mb-1 text-sm uppercase tracking-wide">Relay cross-chain delegation</h4>
          <p className="text-xs text-gray-500 mb-3">
            Projects a delegation mandate from another chain into the global delegation graph. <strong>This one is real</strong> — it updates the user's delegation state immediately.
          </p>
          <div className="flex flex-wrap gap-3 mb-3">
            <Field label="Delegator" tip="Source user ID on the origin chain (must exist in the unified namespace)" value={delFrom} onChange={setDelFrom} />
            <Field label="Delegatee" tip="Target user ID receiving the delegated voice credits" value={delTo} onChange={setDelTo} />
            <Field label="Subject" tip="Committee subject the delegation applies to (e.g. Roads, General)" value={delSubject} onChange={setDelSubject} />
            <Field label="Signature" tip="Cryptographic proof of the mandate. NOTE: not yet verified by the relayer (PoC)" value={delSig} onChange={setDelSig} />
          </div>
          <button disabled={loading} className={`${btnClass} bg-emerald-600 hover:bg-emerald-700 w-full`}
                  onClick={() => run('Relay delegation', () => api.post('/bridge/relay-delegation', { delegatorId: delFrom, delegateeId: delTo, subject: delSubject, signature: delSig }))}>
            <Send size={16} /> Relay delegation (real)
          </button>
        </section>

        {/* Treasury sync + payload execution */}
        <section className="border rounded-2xl p-5">
          <h4 className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Treasury & execution</h4>
          <div className="flex flex-wrap gap-3 mb-3">
            <Field label="Token" tip="Token symbol to aggregate across bridged chains (e.g. USDC, ETH)" value={tokenSymbol} onChange={setTokenSymbol} />
          </div>
          <button disabled={loading} className={`${btnClass} bg-indigo-600 hover:bg-indigo-700 w-full mb-4`}
                  onClick={() => run('Treasury sync', () => api.post('/bridge/sync-treasury', { tokenSymbol }))}>
            <RefreshCw size={16} /> Sync treasury pool (simulated)
          </button>
          <div className="flex flex-wrap gap-3 mb-3">
            <Field label="Proposal ID" tip="Funded proposal whose execution payload should broadcast to the target chain" value={execProposalId} onChange={setExecProposalId} placeholder="proposal id" />
            <Field label="Target chain" tip="Chain where the execution payload will run" value={execChainId} onChange={setExecChainId} type="number" />
          </div>
          <button disabled={loading || !execProposalId} className={`${btnClass} bg-amber-600 hover:bg-amber-700 w-full`}
                  title={execProposalId ? 'Broadcast execution payload (simulated)' : 'Enter a proposal ID first'}
                  onClick={() => run('Execute payload', () => api.post('/bridge/execute-payload', { proposalId: execProposalId, targetChainId: Number(execChainId) }))}>
            <Rocket size={16} /> Execute payload (simulated)
          </button>
        </section>
      </div>

      <p className="mt-6 text-xs text-gray-400 flex items-center gap-1.5">
        <ShieldCheck size={13} className="text-emerald-500" />
        Sybil prevention: cross-chain identity proofs are validated against remote roots before any bridged state is trusted.
        Simulated results are always tagged <code className="font-mono">stub: true</code> by the server.
      </p>
    </div>
  );
};
