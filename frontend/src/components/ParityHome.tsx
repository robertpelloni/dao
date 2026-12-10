/**
 * ParityHome — the Tally-pattern governance Home (PARITY.md §3.1).
 *
 * WHY: the competitive-parity directive wants the default surface to look
 * like what Tally/Snapshot/Boardroom show. Their Home is the same shape in
 * all three: identity header, THREE CLICKABLE STAT BOXES (treasury /
 * delegates / proposals), recent proposals, and rising delegates. This is
 * that element set, in that order — the familiar muscle-memory layout.
 *
 * Visible in BOTH modes (it is the competitor-equivalent surface); power
 * mode adds the ops telemetry BELOW it (HealthDashboard), not instead of it.
 *
 * Element notes (from PARITY.md's inventory):
 *  - Stat boxes: big number cards, each CLICK-TO-NAVIGATE to its section —
 *    Tally's boxes navigate to their pages; ours scroll to their sections.
 *  - Recent proposals: ~8 rows + "View all" (Tally's exact pattern).
 *  - Rising delegates: top holders by voting power. NOTE (from the delegation
 *    research in PARITY.md §3.4): a biggest-first default reinforces a
 *    rich-get-richer dynamic — we rank by voice credits HERE because that is
 *    the parity pattern we are demonstrating, and the compare/sort-by-activity
 *    alternative is tracked as its own parity-gap item.
 */
import React from 'react';
import { CycleTrends } from './CycleTrends.js';
import { CompareDelegates } from './CompareDelegates.js';

interface ParityHomeProps {
  proposals: Array<{ id: string; title: string; abstract?: string; status: string }>;
  allUsers: Array<{ id: string; name?: string; voiceCredits?: number }>;
  treasuryBalances: Array<{ tokenSymbol: string; amount: number }>;
  onSelectProposal: (id: string) => void;
}

/** Status chip: color-coded for the common lifecycle states, neutral otherwise. */
const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-green-100 text-green-700',
  PROPOSED: 'bg-blue-100 text-blue-700',
  EXECUTED: 'bg-slate-200 text-slate-600',
  DEFEATED: 'bg-red-100 text-red-600',
  PENDING: 'bg-amber-100 text-amber-700'
};

export const ParityHome: React.FC<ParityHomeProps> = ({ proposals, allUsers, treasuryBalances, onSelectProposal }) => {
  // Treasury stat: sum of matching-pool amounts across tokens. Honest label —
  // these are token UNIT totals, not a fiat valuation (oracle valuations are a
  // POWER surface and live behind the switch).
  const treasuryTotal = treasuryBalances.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const recent = proposals.slice(0, 8);
  const rising = [...allUsers]
    .sort((a, b) => (b.voiceCredits ?? 0) - (a.voiceCredits ?? 0))
    .slice(0, 4);

  const StatBox: React.FC<{ label: string; value: string | number; hint: string; href: string }> = ({ label, value, hint, href }) => (
    <a
      href={href}
      title={hint}
      className="block bg-white border rounded-3xl p-6 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
    >
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</p>
      <p className="text-3xl font-black text-slate-800 mt-1">{value}</p>
    </a>
  );

  return (
    <div className="space-y-8">
      {/* Three stat boxes — Tally's signature home pattern */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatBox
          label="Treasury"
          value={treasuryTotal.toLocaleString()}
          hint="Total token units held across matching pools. Click to open the treasury section."
          href="#treasury-section"
        />
        <StatBox
          label="Members"
          value={allUsers.length}
          hint="Citizens with voting power. Click to open identity & delegation."
          href="#identity-section"
        />
        <StatBox
          label="Proposals"
          value={proposals.length}
          hint="All governance proposals. Click to open the proposal list."
          href="#proposals-section"
        />
      </div>

      {/* Recent proposals — rows with status chip, "View all" to the full list */}
      <section className="bg-white border rounded-3xl p-8 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-black text-slate-800">Recent Proposals</h3>
          <a href="#proposals-section" className="text-xs font-black uppercase tracking-widest text-blue-600 hover:text-blue-500">
            View all →
          </a>
        </div>
        {recent.length === 0 ? (
          <p className="text-sm text-slate-400">No proposals yet.</p>
        ) : (
          <div className="divide-y">
            {recent.map(p => (
              <button
                key={p.id}
                onClick={() => onSelectProposal(p.id)}
                className="w-full text-left py-3 flex items-start gap-3 hover:bg-slate-50 rounded-xl px-2 -mx-2 transition-colors"
              >
                <span className={`mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${STATUS_STYLES[p.status] ?? 'bg-slate-100 text-slate-500'}`}>
                  {p.status}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-slate-800 truncate">{p.title}</span>
                  {p.abstract && <span className="block text-xs text-slate-400 truncate">{p.abstract}</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Rising delegates — top holders by voting power (see note in header) */}
      <section className="bg-white border rounded-3xl p-8 shadow-sm">
        <h3 className="text-xl font-black text-slate-800 mb-4">Rising Delegates</h3>
        {rising.length === 0 ? (
          <p className="text-sm text-slate-400">No members yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {rising.map(u => (
              <div key={u.id} className="p-4 rounded-2xl border bg-slate-50/50">
                <p className="font-bold text-slate-800 truncate">{u.name ?? u.id}</p>
                <p className="text-xs text-slate-400">@{u.id}</p>
                <p className="text-lg font-black text-blue-600 mt-2">{(u.voiceCredits ?? 0).toLocaleString()}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Voting power</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Delegate comparison (PARITY.md) — Tally's "Compare" side-by-side,
          placed after rising delegates so the flow is rank → compare → act */}
      <CompareDelegates allUsers={allUsers} />

      {/* Participation over time — the governance-health chart (parity: all
          three competitors surface participation on Home) */}
      <section className="bg-white border rounded-3xl p-8 shadow-sm">
        <h3 className="text-xl font-black text-slate-800 mb-4">Participation</h3>
        <CycleTrends />
      </section>
    </div>
  );
};
