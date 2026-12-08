import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/client.js';
import { ArrowLeftRight, RefreshCw, Info, AlertTriangle } from 'lucide-react';

/**
 * Cross-chain treasury ROUTING card (Phase 10 follow-up).
 *
 * WHY: the bridge's sync-treasury returned a hardcoded 0 while the real
 * treasury held value. This card shows the cross-chain LEDGER (per-chain
 * balances + oracle USD equivalents) and lets the user route value between
 * chains with real validation (conservation, no negative balances).
 *
 * HONESTY: every number here comes from the LOCAL ledger model — labeled
 * "local ledger" in the header tooltip — not from on-chain reads. USD
 * equivalents carry the oracle's staleness flag so an old price can never
 * look live.
 */

interface TreasuryData {
  ledger: string;
  chains: { chainId: number; chainName: string; balances: Record<string, number> }[];
  aggregates: Record<string, number>;
  usd: Record<string, { value: number; rate: number; stale: boolean; sources: string[] } | null>;
}

const CHAIN_OPTIONS = [
  { id: 1, name: 'Ethereum' },
  { id: 10, name: 'Optimism' },
  { id: 8453, name: 'Base' },
  { id: 42161, name: 'Arbitrum' }
];
const TOKENS = ['ETH', 'BTC', 'DAI', 'USDC', 'UNI'];

const fieldClass = 'flex-1 border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none';
const btnClass = 'flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-bold text-white transition-colors disabled:opacity-50';

export const TreasuryRouting: React.FC = () => {
  const [data, setData] = useState<TreasuryData | null>(null);
  const [error, setError] = useState<string>('');
  const [routeResult, setRouteResult] = useState<string>('');
  const [busy, setBusy] = useState(false);

  // Route form
  const [fromChain, setFromChain] = useState('1');
  const [toChain, setToChain] = useState('10');
  const [token, setToken] = useState('USDC');
  const [amount, setAmount] = useState('1000');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/bridge/treasury');
      setData(res.data);
      setError('');
    } catch (err: any) {
      setError('Failed to load treasury: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const route = async () => {
    setBusy(true);
    setError('');
    setRouteResult('');
    try {
      const res = await api.post('/bridge/route', {
        fromChainId: Number(fromChain),
        toChainId: Number(toChain),
        tokenSymbol: token,
        amount: Number(amount)
      });
      // Show the exact server payload — it carries the ledger:'local' label.
      setRouteResult(`Routed ${res.data.amount} ${res.data.token} (${res.data.ledger} ledger): ` +
        `${res.data.fromChainId} → ${res.data.toChainId} · source now ${res.data.fromRemaining}, dest now ${res.data.toNewBalance}`);
      await load();
    } catch (err: any) {
      // Surface the ledger's exact validation reason (insufficient balance,
      // unknown chain, bad amount…) — never a generic failure.
      setError('Route failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border border-indigo-100 rounded-2xl p-5 mb-6 bg-indigo-50/30">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
          <ArrowLeftRight size={16} className="text-indigo-600" /> Cross-Chain Treasury Routing
          <span title="Balances come from the LOCAL cross-chain ledger model (not on-chain reads). Routing moves value between chain ledgers with conservation + validation — it is not a real bridge transfer. USD equivalents use the price oracle and show its staleness.">
            <Info size={13} className="text-slate-300 cursor-help" />
          </span>
          <span className="text-[10px] font-mono bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">local ledger</span>
        </h4>
        <button onClick={load} title="Reload treasury ledger" disabled={busy}>
          <RefreshCw size={14} className="text-gray-400 hover:text-indigo-600" />
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-3">
          <AlertTriangle size={13} /> {error}
        </div>
      )}
      {routeResult && (
        <div className="text-xs text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 mb-3">{routeResult}</div>
      )}

      {data && (
        <>
          <table className="w-full text-xs mb-3">
            <thead>
              <tr className="text-left text-gray-400">
                <th className="py-1">Chain</th>
                {TOKENS.map(t => <th key={t} className="py-1 text-right">{t}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.chains.map(c => (
                <tr key={c.chainId} className="border-t border-indigo-100">
                  <td className="py-1.5 font-semibold text-slate-700">{c.chainName}</td>
                  {TOKENS.map(t => (
                    <td key={t} className="py-1.5 text-right font-mono text-slate-600">
                      {(c.balances[t] ?? 0).toLocaleString()}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="border-t-2 border-indigo-200 font-bold text-slate-800">
                <td className="py-1.5">Aggregate</td>
                {TOKENS.map(t => {
                  const usd = data.usd[t];
                  return (
                    <td key={t} className="py-1.5 text-right font-mono" title={usd
                      ? `≈ $${usd.value.toLocaleString()} at $${usd.rate.toLocaleString()}/unit · oracle sources: ${usd.sources.join(', ')}${usd.stale ? ' · STALE PRICE' : ''}`
                      : 'No oracle data for this token yet'}>
                      {(data.aggregates[t] ?? 0).toLocaleString()}
                      {usd?.stale && <AlertTriangle size={10} className="inline ml-1 text-amber-500" />}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>

          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase" title="Chain to move value FROM">From</span>
              <select value={fromChain} onChange={e => setFromChain(e.target.value)} className={fieldClass}>
                {CHAIN_OPTIONS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase" title="Chain to move value TO">To</span>
              <select value={toChain} onChange={e => setToChain(e.target.value)} className={fieldClass}>
                {CHAIN_OPTIONS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase" title="Token to route">Token</span>
              <select value={token} onChange={e => setToken(e.target.value)} className={fieldClass}>
                {TOKENS.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-bold text-gray-500 uppercase" title="Amount to move (must be positive and available on the source chain)">Amount</span>
              <input type="number" min="0" step="any" value={amount} onChange={e => setAmount(e.target.value)} className={fieldClass} />
            </label>
            <button onClick={route} disabled={busy || !amount} className={`${btnClass} bg-indigo-600 hover:bg-indigo-700`}>
              {busy ? 'Routing…' : 'Route value'}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            Routing conserves total value (source debited, destination credited) and rejects insufficient balances — see the tooltip above for the local-ledger caveat.
          </p>
        </>
      )}
    </div>
  );
};
