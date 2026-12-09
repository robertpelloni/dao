/**
 * ProposalList — parity layout pass 2 (PARITY.md §3.2): the Snapshot-style
 * browse experience on top of the existing proposal cards.
 *
 * WHY (the pattern's provenance): Snapshot's Space/Proposals view is the
 * de-facto standard for browsing governance proposals — a Status dropdown,
 * a Labels filter, and a debounced title search, all composing together.
 * A member of any DAO arriving here recognizes the controls instantly.
 *
 * Controls added (mirroring Snapshot's code where it matters):
 *  - Status dropdown: "Any status" + the distinct statuses present in data
 *    (Snapshot filters pending/active/closed; ours filters our lifecycle
 *    enum values — same control, our semantics).
 *  - Label chips: Snapshot's Labels filter, rendered as a chip row. Our
 *    labels derive from the proposal's committee subject — the closest
 *    governance meaning we have to Snapshot's per-space labels.
 *  - Search: debounced 300ms (exactly Snapshot's debounce) over title +
 *    abstract — instant typing, no request-storm behavior.
 *
 * The filters COMPOSE (status AND label AND search), like Snapshot's.
 * Card rendering is unchanged — the proposal-page semantics pass (pass 3)
 * owns the detail view.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Proposal } from '../../../src/models/types.js';
import { BarChart3, Clock, DollarSign, Search } from 'lucide-react';

interface ProposalListProps {
  proposals: Proposal[];
  onSelect: (id: string) => void;
}

/** Label text: committeeId 'Roads-Committee' -> 'Roads' (the governance subject). */
const labelOf = (p: Proposal): string => (p.committeeId ?? '').replace(/-Committee$/, '') || 'General';

export const ProposalList: React.FC<ProposalListProps> = ({ proposals, onSelect }) => {
  const [statusFilter, setStatusFilter] = useState<string>('any');
  const [labelFilter, setLabelFilter] = useState<string>('any');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Snapshot's 300ms debounce: typing stays instant, filtering settles
  // without re-filtering on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const statuses = useMemo(
    () => Array.from(new Set(proposals.map(p => String(p.status)))).sort(),
    [proposals]
  );
  const labels = useMemo(
    () => Array.from(new Set(proposals.map(labelOf))).sort(),
    [proposals]
  );

  const visible = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return proposals.filter(p => {
      if (statusFilter !== 'any' && String(p.status) !== statusFilter) return false;
      if (labelFilter !== 'any' && labelOf(p) !== labelFilter) return false;
      if (q && !(p.title.toLowerCase().includes(q) || (p.abstract ?? '').toLowerCase().includes(q))) return false;
      return true;
    });
  }, [proposals, statusFilter, labelFilter, debouncedSearch]);

  const anyFilterActive = statusFilter !== 'any' || labelFilter !== 'any' || debouncedSearch.trim() !== '';

  return (
    <div>
      {/* Snapshot-style filter bar: status dropdown + label chips + search */}
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          title="Filter proposals by lifecycle status (Snapshot's Status dropdown pattern)"
          className="px-3 py-2 rounded-xl border bg-white text-sm font-semibold text-slate-700"
        >
          <option value="any">Any status</option>
          {statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        <div className="flex flex-wrap items-center gap-1.5" title="Filter by governance subject (Snapshot's Labels filter pattern)">
          <button
            onClick={() => setLabelFilter('any')}
            className={`px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border transition-colors ${
              labelFilter === 'any' ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'
            }`}
          >
            All
          </button>
          {labels.map(l => (
            <button
              key={l}
              onClick={() => setLabelFilter(labelFilter === l ? 'any' : l)}
              className={`px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border transition-colors ${
                labelFilter === l ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Search proposals..."
            title="Search titles and abstracts (300ms debounce, matching Snapshot's search behavior)"
            className="w-full pl-9 pr-3 py-2 rounded-xl border text-sm"
          />
        </div>
      </div>

      {/* Empty state is EXPLICIT: a blank list under active filters reads as a
          bug; this says what happened and how to undo it. */}
      {visible.length === 0 ? (
        <div className="bg-white border rounded-xl p-8 text-center">
          <p className="text-slate-500 font-semibold">No proposals match these filters.</p>
          {anyFilterActive && (
            <button
              onClick={() => { setStatusFilter('any'); setLabelFilter('any'); setSearchInput(''); }}
              className="mt-3 px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-black uppercase tracking-widest"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {visible.map((p) => (
            <div
              key={p.id}
              onClick={() => onSelect(p.id)}
              className="bg-white border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group"
            >
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold text-lg group-hover:text-blue-600 transition-colors">{p.title}</h3>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  p.status === 'ACTIVE_VOTING' ? 'bg-green-100 text-green-700' :
                  p.status === 'FUNDED' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                }`}>
                  {p.status}
                </span>
              </div>
              <p className="text-gray-600 text-sm mb-4 line-clamp-2">{p.abstract}</p>

              <div className="flex gap-6 text-sm text-gray-500">
                <div className="flex items-center gap-1.5">
                  <BarChart3 size={16} />
                  <span>Score: <span className="font-semibold text-gray-900">{p.impactScore ?? 'N/A'}</span></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <DollarSign size={16} />
                  <span>Budget: <span className="font-semibold text-gray-900">{p.totalTargetBudget} {p.tokenSymbol || 'USD'}</span></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock size={16} />
                  <span>{p.milestones.length} Milestones</span>
                </div>
              </div>

              <div className="mt-4 w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-500 h-full transition-all"
                  style={{ width: `${Math.min(100, (p.currentFunding / p.totalTargetBudget) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
