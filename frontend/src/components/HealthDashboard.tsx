import React, { useState, useEffect } from 'react';
import { Proposal, Committee, User, GovernanceCycle } from '../../../src/models/types.js';
import { Activity, Landmark, TrendingUp, Users, PieChart, AlertCircle, FastForward, Clock, Coins, ShieldAlert, Sparkles, Building2, History } from 'lucide-react';
import api from '../api/client.js';
import ConfirmActionButton from './ConfirmActionButton.js';
import { CycleTrends } from './CycleTrends.js';
import { notify } from '../utils/notify.js';

interface HealthDashboardProps {
  proposals: Proposal[];
  committees: Committee[];
  allUsers: User[];
  treasuryBalances: any[];
  currentCycle: GovernanceCycle | null;
  onAction: () => void;
}

export const HealthDashboard: React.FC<HealthDashboardProps> = ({ proposals, committees, allUsers, treasuryBalances, currentCycle, onAction }) => {
  const [loading, setLoading] = useState(false);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [flaggedUsers, setFlaggedUsers] = useState<User[]>([]);
  // Live backend intelligence previously unreachable from the UI:
  // GET /api/governance/security-metrics, /api/governance/identity-analytics,
  // /governance/cycles and /summary (server.ts). Kept as small typed-ish shapes
  // because the endpoints return computed aggregates, not model types.
  const [secMetrics, setSecMetrics] = useState<any>(null);
  const [idAnalytics, setIdAnalytics] = useState<any>(null);
  const [cycleHistory, setCycleHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [toolBusy, setToolBusy] = useState<string | null>(null);
  const [autoTopic, setAutoTopic] = useState('');
  const [provisionThreshold, setProvisionThreshold] = useState(2);

  useEffect(() => {
    const fetchFlagged = async () => {
      try {
        const res = await api.get('/security/flagged');
        setFlaggedUsers(res.data);
      } catch (err) {
        console.error('Failed to fetch flagged users', err);
      }
    };
    // These are independent reads — fire them together and fail soft per-call so
    // one 500 cannot blank the whole dashboard.
    const fetchIntelligence = async () => {
      const safe = async (p: Promise<any>) => { try { return (await p).data; } catch { return null; } };
      const [sm, ia, ch, sum] = await Promise.all([
        safe(api.get('/governance/security-metrics')),
        safe(api.get('/governance/identity-analytics')),
        safe(api.get('/governance/cycles')),
        safe(api.get('/summary'))
      ]);
      setSecMetrics(sm);
      setIdAnalytics(ia);
      setCycleHistory(ch ?? []);
      setSummary(sum);
    };
    fetchFlagged();
    fetchIntelligence();
  }, [currentCycle]);

  // Autonomous tooling: POST /api/governance/auto-generate-proposal (topic-driven
  // proposal synthesis with Sybil threat gating on the server side) and
  // POST /committees/auto-provision (spawns committees for high-activity subjects).
  const handleAutoGenerate = async () => {
    if (!autoTopic.trim()) { notify('Enter a topic for the generated proposal.'); return; }
    try {
      setToolBusy('generate');
      const res = await api.post('/governance/auto-generate-proposal', { topic: autoTopic.trim() });
      notify(`Proposal generated: ${res.data?.id ?? 'ok'}`);
      setAutoTopic('');
      onAction();
    } catch (err) {
      notify('Auto-generation failed: ' + (err as any).response?.data?.error);
    } finally {
      setToolBusy(null);
    }
  };

  const handleAutoProvision = async () => {
    try {
      setToolBusy('provision');
      const res = await api.post('/committees/auto-provision', { threshold: provisionThreshold });
      notify(res.data?.message ?? 'Auto-provisioning complete.');
      onAction();
    } catch (err) {
      notify('Auto-provisioning failed: ' + (err as any).response?.data?.error);
    } finally {
      setToolBusy(null);
    }
  };

  const totalFunding = proposals.reduce((acc, p) => acc + p.currentFunding, 0);
  const activeProposals = proposals.filter(p => p.status !== 'COMPLETED' && p.status !== 'REJECTED' && p.status !== 'DRAFT').length;
  const totalBudgetRequired = proposals.reduce((acc, p) => acc + p.totalTargetBudget, 0);

  const subjects = committees.map(c => c.subject);
  const uniqueSubjects = new Set(subjects).size;

  const handleTransition = async () => {
    // Confirmation UX lives in ConfirmActionButton (inline arm->confirm).
    // window.confirm() here blocked the JS thread and froze headless audits.
    try {
      setLoading(true);
      // api baseURL is already /api and the Vite proxy strips it; a leading
      // /api here produced /api/api/... and 404'd. Server route: POST /governance/transition-cycle.
      await api.post('/governance/transition-cycle');
      setTransitionError(null);
      onAction();
    } catch (err: any) {
      // Inline error (not window.alert()): dialogs block the page and stall automation.
      setTransitionError('Transition failed' + (err?.response?.data?.error ? ': ' + err.response.data.error : ''));
    } finally {
      setLoading(false);
    }
  };

  const timeLeft = currentCycle ? Math.max(0, currentCycle.endTime - Date.now()) : 0;
  const daysLeft = Math.floor(timeLeft / (1000 * 60 * 60 * 24));

  const totalUSDMatching = treasuryBalances
    .filter(b => b.tokenSymbol === 'USD')
    .reduce((acc, b) => acc + b.amount, 0);

  const matchingUtilization = totalFunding > 0 ? Math.min(100, Math.round((totalFunding / (totalUSDMatching || 1)) * 100)) : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Cycle Control Card */}
      <section className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-8 shadow-xl text-white relative overflow-hidden">
         <Clock className="absolute -right-8 -bottom-8 text-white/10" size={240} />
         <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
            <div>
               <div className="flex items-center gap-2 mb-2">
                  <span className="bg-white/20 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/10">Active Cycle</span>
                  <span className="text-blue-200 text-xs font-bold uppercase tracking-widest italic">• Epoch {currentCycle?.number}</span>
               </div>
               <h3 className="text-4xl font-black tracking-tight">Phase {currentCycle?.number}: Expansion</h3>
               <p className="text-blue-100 mt-2 font-medium max-w-xl text-sm leading-relaxed opacity-80">
                  The current governance epoch is scheduled to conclude in {daysLeft} days. All reputation scores will decay by 10% to ensure active expertise remains current.
               </p>
            </div>
            <ConfirmActionButton
              onConfirm={handleTransition}
              label="End Current Cycle"
              confirmLabel="Yes, end cycle"
              disabled={loading}
              title="Transition to the next governance cycle (triggers 10% reputation decay)"
              className="bg-white text-blue-600 px-8 py-4 rounded-2xl font-black text-sm hover:bg-blue-50 transition-all shadow-xl flex items-center gap-3 shrink-0 group"
            >
               <FastForward size={18} className="group-hover:translate-x-1 transition-transform" />
            </ConfirmActionButton>
            {transitionError && (
               <span className="text-red-200 text-xs font-bold px-3 py-2 rounded-xl bg-red-500/20 shrink-0">{transitionError}</span>
            )}
         </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={<Landmark className="text-emerald-500" />}
          label="Total Treasury"
          value={`$${totalFunding.toLocaleString()}`}
          subtext={summary ? `$${summary.totalFunding?.toLocaleString()} funded across ${summary.proposalCount} proposals` : `of $${totalBudgetRequired.toLocaleString()} goal`}
        />
        <StatCard
          icon={<Activity className="text-blue-500" />}
          label="Active Proposals"
          value={activeProposals.toString()}
          subtext="Requiring attention"
        />
        <StatCard
          icon={<Users className="text-indigo-500" />}
          label="Citizen Participation"
          value={allUsers.length.toString()}
          subtext={`${allUsers.filter(u => u.voiceCredits < 100).length} active voters`}
        />
        <StatCard
          icon={<PieChart className="text-amber-500" />}
          label="Governance Scope"
          value={uniqueSubjects.toString()}
          subtext="Active committees"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <CycleTrends />

        <section className="bg-slate-900 text-white border rounded-3xl p-8 shadow-xl relative overflow-hidden">
          <Coins className="absolute -right-8 -bottom-8 text-blue-500/10" size={200} />
          <div className="relative z-10">
            <h3 className="text-xl font-black mb-6 flex items-center gap-2">
              <Landmark className="text-blue-400" />
              Matching Pool Status
            </h3>
            <div className="space-y-6">
               <div>
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-1">Available Matching Funds</p>
                  <p className="text-4xl font-black text-blue-400">${totalUSDMatching.toLocaleString()}</p>
               </div>
               <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                  <p className="text-xs font-bold text-slate-300 leading-relaxed italic">
                    "Quadratic Funding matches individual contributions, amplifying the reach of projects supported by a broad base of citizens."
                  </p>
               </div>
               <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                    <span>Pool Utilization</span>
                    <span>{matchingUtilization}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.5)]" style={{ width: `${matchingUtilization}%` }} />
                  </div>
               </div>
            </div>
          </div>
        </section>

        <section className="bg-white border rounded-3xl p-8 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <TrendingUp className="text-blue-600" />
            Funding Progress
          </h3>
          <div className="space-y-6">
            {proposals.filter(p => p.totalTargetBudget > 0).slice(0, 5).map(p => {
              const percent = Math.round((p.currentFunding / p.totalTargetBudget) * 100);
              return (
                <div key={p.id}>
                  <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                    <span>{p.title}</span>
                    <span>{percent}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all duration-1000"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white border rounded-3xl p-8 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <ShieldAlert className="text-red-600" />
            Security & Trust
          </h3>
          <div className="space-y-6 mb-8">
             <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-1">Flagged Sybil Sinks</p>
                <p className="text-4xl font-black text-red-600">{flaggedUsers.length}</p>
             </div>
             {/* Graph-security metrics from SecurityEngine (GET /api/governance/security-metrics) */}
             {secMetrics && (
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-2">
                   <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">Graph Security Metrics</p>
                   <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>Sybil clusters detected</span>
                      <span className={secMetrics.sybilClusters?.length ? 'text-red-600' : 'text-emerald-600'}>{secMetrics.sybilClusters?.length ?? 0}</span>
                   </div>
                   <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>Graph resistance score</span>
                      <span>{typeof secMetrics.graphResistance === 'number' ? secMetrics.graphResistance : JSON.stringify(secMetrics.graphResistance ?? '—')}</span>
                   </div>
                   <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>Delegation subjects analyzed</span>
                      <span>{Object.keys(secMetrics.delegationDepth ?? {}).length}</span>
                   </div>
                   {idAnalytics && (
                     <div className="flex justify-between text-xs font-bold text-slate-700 pt-2 border-t">
                        <span>Verified humans / flagged sybils</span>
                        <span className="text-slate-900">{idAnalytics.verifiedHumans} / <span className="text-red-600">{idAnalytics.flaggedSybils}</span></span>
                     </div>
                   )}
                </div>
             )}
             {flaggedUsers.length > 0 && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl">
                   <p className="text-xs font-bold text-red-900 mb-2 italic leading-relaxed">
                     Automated detection has identified suspicious delegation clusters. Flagged accounts are restricted from voting.
                   </p>
                   <ul className="text-[10px] font-black text-red-700 uppercase tracking-widest space-y-1">
                      {flaggedUsers.slice(0, 3).map(u => <li key={u.id}>• {u.name} ({u.id})</li>)}
                      {flaggedUsers.length > 3 && <li>• ...and {flaggedUsers.length - 3} more</li>}
                   </ul>
                </div>
             )}
             <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-2xl flex gap-3">
                <TrendingUp className="text-emerald-600 shrink-0" size={20} />
                <div>
                   <p className="text-sm font-bold text-emerald-900">Expertise Decay Active</p>
                   <p className="text-xs text-emerald-700">10% per cycle erosion is ensuring expertise remains fresh and active.</p>
                </div>
             </div>
          </div>

          <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <AlertCircle className="text-amber-600" />
            System Alerts
          </h3>
          <div className="space-y-4">
            {activeProposals > committees.length * 2 && (
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3">
                <AlertCircle className="text-amber-600 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-amber-900">Committee Bottleneck</p>
                  <p className="text-xs text-amber-700">Proposal volume exceeds current committee capacity. Consider auto-provisioning.</p>
                </div>
              </div>
            )}
            {allUsers.length < 5 && (
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex gap-3">
                <Users className="text-blue-600 shrink-0" size={20} />
                <div>
                  <p className="text-sm font-bold text-blue-900">Low Participation</p>
                  <p className="text-xs text-blue-700">Citizen count is below threshold for robust Quadratic Voting. Run recruitment.</p>
                </div>
              </div>
            )}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex gap-3">
              <TrendingUp className="text-slate-600 shrink-0" size={20} />
              <div>
                <p className="text-sm font-bold text-slate-900">Health Check: Optimal</p>
                <p className="text-xs text-slate-700">All core modules responding. Executive Protocol sync successful.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Autonomous Governance Tooling — wires POST /api/governance/auto-generate-proposal
            and POST /committees/auto-provision into the dashboard. */}
        <section className="bg-white border rounded-3xl p-8 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
            <Sparkles className="text-purple-600" />
            Autonomous Governance Tools
          </h3>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            Let the governance oracle draft proposals from trend analysis, and let the system provision committees for subjects with high citizen activity.
          </p>
          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] block mb-2">Generate Proposal from Topic</label>
              <div className="flex gap-2">
                <input
                  value={autoTopic}
                  onChange={(e) => setAutoTopic(e.target.value)}
                  placeholder="e.g. Community tooling grant round"
                  className="flex-1 border rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                />
                <button
                  disabled={toolBusy !== null}
                  onClick={handleAutoGenerate}
                  className="bg-purple-600 text-white font-bold px-4 py-2 rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 text-sm whitespace-nowrap"
                >
                  {toolBusy === 'generate' ? 'Generating…' : 'Generate'}
                </button>
              </div>
              <p className="text-[10px] text-slate-400 mt-2">Creates a DRAFT proposal with milestones. Server applies Sybil threat gating before auto-advancing it.</p>
            </div>
            <div className="border-t pt-6">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] block mb-2">Auto-Provision Committees</label>
              <div className="flex gap-2 items-center">
                <input
                  type="number"
                  min="1"
                  value={provisionThreshold}
                  onChange={(e) => setProvisionThreshold(parseInt(e.target.value) || 1)}
                  className="w-24 border rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 outline-none"
                />
                <span className="text-xs text-slate-500 font-medium flex-1">min. active citizens per subject</span>
                <button
                  disabled={toolBusy !== null}
                  onClick={handleAutoProvision}
                  className="bg-slate-800 text-white font-bold px-4 py-2 rounded-xl hover:bg-slate-900 transition-colors disabled:opacity-50 text-sm whitespace-nowrap flex items-center gap-2"
                >
                  <Building2 size={15} /> {toolBusy === 'provisioning' ? 'Provisioning…' : 'Provision'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Cycle history — GET /governance/cycles */}
        <section className="bg-white border rounded-3xl p-8 shadow-sm">
          <h3 className="text-xl font-black text-slate-800 mb-6 flex items-center gap-2">
            <History className="text-slate-600" />
            Cycle History
          </h3>
          {cycleHistory.length === 0 ? (
            <p className="text-xs text-slate-400 font-medium italic">No completed cycles recorded yet.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cycleHistory.slice().reverse().slice(0, 8).map((c: any) => (
                <div key={c.number} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                  <div>
                    <p className="text-sm font-bold text-slate-800">Cycle {c.number}</p>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black">{c.totalVotesCast ?? 0} votes cast</p>
                  </div>
                  <p className="text-xs font-black text-emerald-600">${(c.totalFundingAllocated ?? 0).toLocaleString()} allocated</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value, subtext }: { icon: React.ReactNode, label: string, value: string, subtext: string }) => (
  <div className="bg-white border rounded-3xl p-6 shadow-sm flex flex-col gap-4">
    <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center">
      {icon}
    </div>
    <div>
      <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{label}</p>
      <p className="text-2xl font-black text-slate-800">{value}</p>
      <p className="text-[10px] font-bold text-slate-400 mt-1">{subtext}</p>
    </div>
  </div>
);
