import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { Shield, RefreshCw, Info, AlertTriangle } from 'lucide-react';

/**
 * Linked safes / custody map (PARITY gap — Safe rows → detail).
 *
 * WHY: the treasury held balances and the cross-chain ledger held per-chain
 * balances, but nothing answered "where is the money?" in one place. This
 * card lists one safe per known chain plus the Main treasury, each row
 * expanding to that safe's ledger balances with oracle USD equivalents.
 *
 * HONESTY: safes come from GET /treasury/safes (custody-as-view over the
 * local ledger). Addresses are `local:` labels, never on-chain addresses.
 * USD equivalents come from GET /bridge/treasury and carry the oracle's
 * staleness flag so an old price can never look live.
 */

interface SafeView {
  id: string;
  label: string;
  chainId: number | null;
  chainName: string;
  address: string;
  balances: Record<string, number>;
  empty: boolean;
}

interface SafesData {
  ledger: string;
  safes: SafeView[];
  note: string;
}

interface TreasuryData {
  usd: Record<string, { value: number; rate: number; stale: boolean; sources: string[] } | null>;
}

export const LinkedSafes: React.FC = () => {
  const [safes, setSafes] = useState<SafesData | null>(null);
  const [usd, setUsd] = useState<TreasuryData['usd']>({});
  const [error, setError] = useState<string>('');

  const load = useCallback(async () => {
    try {
      const [safesRes, treasuryRes] = await Promise.all([
        api.get('/treasury/safes'),
        api.get('/bridge/treasury')
      ]);
      setSafes(safesRes.data);
      setUsd(treasuryRes.data.usd ?? {});
      setError('');
    } catch (err: any) {
      setError('Failed to load linked safes: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="border border-emerald-100 rounded-2xl p-5 bg-emerald-50/30">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
          <Shield size={16} className="text-emerald-600" /> Linked Safes
          <span title="Custody-as-view: one safe per known chain plus the Main treasury. Addresses are local: labels (not on-chain addresses); balances come from the local ledger model, not on-chain reads.">
            <Info size={13} className="text-slate-300 cursor-help" />
          </span>
          <span className="text-[10px] font-mono bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">local ledger</span>
        </h4>
        <button onClick={load} title="Reload linked safes">
          <RefreshCw size={14} className="text-gray-400 hover:text-emerald-600" />
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 rounded-xl px-3 py-2 mb-3">
          <AlertTriangle size={13} /> {error}
        </div>
      )}

      {safes && (
        <div className="space-y-2">
          {safes.safes.map(safe => {
            const tokens = Object.keys(safe.balances).sort();
            const total = Object.values(safe.balances).reduce((a, b) => a + b, 0);
            return (
              <details key={safe.id} className="bg-white border border-emerald-100 rounded-xl px-4 py-3">
                <summary className="cursor-pointer flex items-center justify-between gap-3">
                  <span className="font-bold text-slate-700 text-sm">{safe.label}</span>
                  <span className="text-[10px] font-mono text-gray-400" title="Simulated custody label — not an on-chain address">
                    {safe.address}
                  </span>
                  <span className="text-xs text-slate-500 ml-auto">
                    {safe.empty ? (
                      <em className="text-slate-400">empty — no funds routed here yet</em>
                    ) : (
                      <span className="font-mono">{total.toLocaleString()} total units</span>
                    )}
                  </span>
                </summary>
                <div className="mt-3 pt-3 border-t border-emerald-50">
                  {safe.empty ? (
                    <p className="text-xs text-slate-400 italic">
                      This safe holds nothing yet — routing funds here via the Cross-Chain Treasury card will list them.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <tbody>
                        {tokens.filter(t => (safe.balances[t] ?? 0) !== 0).map(t => {
                          const amount = safe.balances[t] ?? 0;
                          const quote = usd[t];
                          return (
                            <tr key={t} className="border-t border-gray-50">
                              <td className="py-1 font-bold text-slate-600">{t}</td>
                              <td className="py-1 text-right font-mono text-slate-700">{amount.toLocaleString()}</td>
                              <td className="py-1 text-right text-slate-400" title={quote
                                ? `≈ $${(amount * quote.rate).toLocaleString()} at $${quote.rate.toLocaleString()}/unit · oracle sources: ${quote.sources.join(', ')}${quote.stale ? ' · STALE PRICE' : ''}`
                                : 'No oracle data for this token yet'}>
                                {quote ? (
                                  <>≈ ${(amount * quote.rate).toLocaleString()}
                                    {quote.stale && <AlertTriangle size={10} className="inline ml-1 text-amber-500" />}
                                  </>
                                ) : '—'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </details>
            );
          })}
          <p className="text-[10px] text-slate-400">{safes.note}</p>
        </div>
      )}
    </div>
  );
};
