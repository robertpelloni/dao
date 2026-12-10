/**
 * CompareDelegates — Tally's delegate "Compare" (PARITY.md delegate surface).
 *
 * WHY: the rising-delegates grid ranks by power but there was no way to weigh
 * candidates against each other. This puts the decision dimensions side by
 * side: subject-scoped power (own vs delegated), trust breadth (delegator
 * count), and activity (reputation spread). The server is the enforcement
 * authority for the math (core/delegation.compareDelegates) and the cap
 * (MAX_COMPARE_DELEGATES = 5 there); the local cap here mirrors it purely for
 * UX so the picker refuses to select what the API would trim.
 *
 * HONEST SEMANTICS (shown in the UI hints): "Own power" is subject-scoped — a
 * member who delegated that subject away shows 0. Reputation is an activity
 * proxy, not a merit score.
 */
import { useState } from 'react';
import api from '../api/client.js';

// Mirrors MAX_COMPARE_DELEGATES in src/core/delegation.ts (server enforces).
const MAX_COMPARE = 5;

interface CompareUser {
  id: string;
  name?: string;
  voiceCredits?: number;
}

interface DelegateComparison {
  userId: string;
  name: string;
  personal: number;
  delegated: number;
  total: number;
  delegatorCount: number;
  reputationTotal: number;
  reputationSubjects: number;
}

interface CompareResult {
  subject: string;
  delegates: DelegateComparison[];
  missing: string[];
}

/** One comparison row: label + hint + per-delegate value getter. */
const ROWS: Array<{ key: keyof DelegateComparison; label: string; hint: string }> = [
  { key: 'personal', label: 'Own power', hint: 'Their own voice credits on this subject (0 if they delegated it away)' },
  { key: 'delegated', label: 'Delegated to them', hint: 'Sum of voice credits delegated to them on this subject' },
  { key: 'total', label: 'Total power', hint: 'Own + delegated — the number that actually counts in a vote' },
  { key: 'delegatorCount', label: 'Delegators', hint: 'How many members trust them on this subject' },
  { key: 'reputationTotal', label: 'Reputation (total)', hint: 'Activity proxy summed across subjects — not a merit score' },
  { key: 'reputationSubjects', label: 'Active subjects', hint: 'How many subjects they hold reputation in' }
];

export function CompareDelegates({ allUsers }: { allUsers: CompareUser[] }) {
  const [subject, setSubject] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const toggle = (id: string) => {
    setResult(null); // a selection change invalidates the old table
    setSelected(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= MAX_COMPARE) return prev; // cap mirrored from the server
      return [...prev, id];
    });
  };

  const run = async () => {
    const trimmed = subject.trim();
    if (!trimmed) {
      setErr('Enter a subject to compare on (e.g. dev).');
      return;
    }
    if (selected.length < 2) {
      setErr('Pick at least two members to compare.');
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const res = await api.get('/delegates/compare', {
        params: { ids: selected.join(','), subject: trimmed }
      });
      setResult(res.data as CompareResult);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'comparison failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="bg-white border rounded-3xl p-8 shadow-sm">
      <h3 className="text-xl font-black text-slate-800 mb-1">Compare Delegates</h3>
      <p className="text-xs text-slate-400 mb-4">
        Pick up to {MAX_COMPARE} members and compare them on a subject. "Own power" is
        subject-scoped — a member who delegated that subject away shows 0.
      </p>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <label className="text-xs font-black uppercase tracking-widest text-slate-400" htmlFor="compare-subject">
          Subject
        </label>
        <input
          id="compare-subject"
          type="text"
          value={subject}
          onChange={e => { setSubject(e.target.value); setResult(null); }}
          placeholder="e.g. dev"
          title="The governance subject to compare power on (e.g. dev, docs)"
          className="border rounded-xl px-3 py-2 text-sm w-40"
        />
        <button
          type="button"
          onClick={run}
          disabled={busy}
          title="Fetch the side-by-side comparison for the selected members on this subject"
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold px-4 py-2 rounded-xl"
        >
          {busy ? 'Comparing…' : 'Compare'}
        </button>
        <span className="text-xs text-slate-400">{selected.length}/{MAX_COMPARE} selected</span>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {allUsers.length === 0 && <p className="text-sm text-slate-400">No members yet.</p>}
        {allUsers.map(u => {
          const active = selected.includes(u.id);
          const atCap = !active && selected.length >= MAX_COMPARE;
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => toggle(u.id)}
              disabled={atCap}
              title={atCap ? `You can compare up to ${MAX_COMPARE} members at once` : `Include ${u.name ?? u.id} in the comparison`}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                active
                  ? 'bg-blue-600 text-white border-blue-600'
                  : atCap
                    ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400'
              }`}
            >
              {u.name ?? u.id}
            </button>
          );
        })}
      </div>

      {err && (
        <p role="alert" className="text-sm text-red-600 mb-4">{err}</p>
      )}

      {result && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th className="text-left text-xs font-black uppercase tracking-widest text-slate-400 py-2 pr-4">Metric</th>
                {result.delegates.map(d => (
                  <th key={d.userId} className="text-left py-2 px-3">
                    <span className="font-bold text-slate-800">{d.name}</span>
                    <span className="block text-[10px] text-slate-400">@{d.userId}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(row => (
                <tr key={row.key} className="border-t">
                  <td className="py-2 pr-4">
                    <span className="text-slate-700 font-medium">{row.label}</span>
                    <span className="block text-[10px] text-slate-400 max-w-[220px]">{row.hint}</span>
                  </td>
                  {result.delegates.map(d => (
                    <td key={d.userId} className="py-2 px-3 font-black text-slate-800">
                      {(d[row.key] as number).toLocaleString()}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {result.missing.length > 0 && (
            <p className="text-xs text-amber-600 mt-3">
              Not found (skipped): {result.missing.join(', ')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default CompareDelegates;