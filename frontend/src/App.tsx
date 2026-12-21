import { useState } from 'react'
import { Layout, Globe, FileText, RefreshCw, ChevronLeft, Plus, X, Info } from 'lucide-react'
import { IdentityWidget } from './components/IdentityWidget.js'
import { ProposalList } from './components/ProposalList.js'
import { TreasuryDashboard } from './components/TreasuryDashboard'
import { OraclePanel } from './components/OraclePanel'
import { ActionPanel } from './components/ActionPanel.js'
import { ProposalForm } from './components/ProposalForm.js'
import { CommitteeList } from './components/CommitteeList.js'
import { IdentityView } from './components/IdentityView.js'
import { HealthDashboard } from './components/HealthDashboard.js'
import TaskMonitor from './components/TaskMonitor.js'
import ToastHost from './components/ToastHost.js';
import { BridgePanel } from './components/BridgePanel.js'
import { JuryPanel } from './components/JuryPanel.js'
import { PwaStatus } from './components/PwaStatus.js'
import { PowerOnly, ModeToggle } from './displayMode.js'
import { ParityHome } from './components/ParityHome.js'
import { NotificationBell } from './components/NotificationBell.js'
import { ExecutionPayloadFold } from './components/ExecutionPayloadFold.js'
import { useDashboard } from './hooks/useDashboard.js'

function App() {
  // activeTab is read below (guards the legacy proposals block) but never
  // written since the dashboard consolidated to single-page sections.
  const [activeTab] = useState('proposals')
  const [showForm, setShowForm] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const {
    user,
    isVerified,
    proposals,
    committees,
    suggestedCommittees,
    suggestedProposals,
    allUsers,
    treasuryBalances,
    currentCycle,
    powerBreakdown,
    userTransactions,
    selectedProposal,
    setSelectedProposalId,
    loading,
    refresh,
    userId,
    switchUser
  } = useDashboard('alice')

  return (
    <div className="min-h-screen flex flex-col">
      <ToastHost />
      {/* Header */}
      <header className="bg-white border-b px-4 md:px-6 py-4 flex justify-between items-center sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-gray-100 rounded-lg md:hidden text-gray-500"
          >
            <Layout size={20} />
          </button>
          <div className="bg-blue-600 p-1.5 rounded-lg text-white shadow-lg shadow-blue-100">
            <Globe size={20} className="md:w-6 md:h-6" />
          </div>
          {/* Brand title is sm-and-up: at 390px the title + pill + switcher
              jointly exceed the viewport even after the refresh/identity
              items collapse. The logo mark stays on mobile. */}
          <h1 className="hidden sm:block text-lg md:text-xl font-black tracking-tight text-slate-800 uppercase text-shadow-sm">LiquidGov</h1>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          <PwaStatus />
          {/* Parity bell (PARITY.md §3.2) — sits beside the mode toggle: always
              reachable, never dominant (GitHub-notification mental model). */}
          <NotificationBell userId={userId} />
          <ModeToggle />
          {/* Manual refresh is desktop-only: at 390px the right cluster
              (PWA status, bell, mode toggle, refresh, identity, switcher)
              overflows and clips this button. Nothing is lost on mobile —
              the dashboard already re-syncs on socket.io PROPOSAL_UPDATED,
              and mobile browsers have native pull-to-refresh. */}
          <button
            onClick={() => refresh()}
            className="hidden md:block p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-blue-600"
            title="Refresh dashboard data"
            aria-label="Refresh dashboard data"
          >
            <RefreshCw size={20} className={loading ? 'animate-spin' : ''} />
          </button>
          <div className="text-right border-r pr-4 mr-2 hidden md:block">
            <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Current Era</p>
            <p className="text-sm font-black text-blue-600">Epoch {currentCycle?.number || 1}</p>
          </div>
          {/* Identity text is desktop-only (same precedent as the Era block
              below): at 390px the name + switcher jointly overflow. The
              switcher stays functional on mobile, and verified status
              remains visible in the profile card. */}
          <div className="text-right hidden md:block">
            <p className="text-sm font-bold text-slate-800">{user?.name || 'Guest User'}</p>
            <p className={`text-[10px] font-black uppercase tracking-widest ${isVerified ? 'text-green-600' : 'text-amber-600'}`}>
              {isVerified ? 'Verified' : 'Unverified'}
            </p>
          </div>
          {/* User switcher: the dashboard runs as one citizen at a time; this
              select swaps the whole dashboard context (profile, votes,
              delegations, transactions) so the unverified -> verified journey
              is demoable interactively instead of API-only. */}
          <select
            value={userId}
            onChange={(e) => switchUser(e.target.value)}
            title="Switch the acting user — the entire dashboard (identity, voting rights, delegations) reloads for the selected citizen"
            aria-label="Switch acting user"
            className="w-28 bg-white border border-slate-200 text-slate-700 text-xs font-bold px-2 py-2 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer"
          >
            {(allUsers.length > 0 ? allUsers.map(u => u.id) : [userId]).map(id => (
              <option key={id} value={id}>{id}</option>
            ))}
          </select>
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white shadow-sm font-black border-2 border-white">
            {user?.name?.[0] || 'G'}
          </div>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* Sidebar */}
        <aside className={`
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          md:translate-x-0 fixed md:relative z-30 w-64 h-full bg-white border-r flex flex-col gap-2 p-4 transition-transform duration-300 ease-in-out
        `}>
          <div className="flex items-center justify-between mb-8 px-2 mt-2">
            <h1 className="font-black text-2xl tracking-tighter bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">LiquidGov</h1>
            <button className="md:hidden text-gray-400 hover:text-gray-600" onClick={() => setIsSidebarOpen(false)}>
              <X size={24} />
            </button>
          </div>

          <button
            onClick={() => { setShowForm(false); setIsSidebarOpen(false); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all bg-blue-600 text-white shadow-blue-200 shadow-lg`}
          >
            <Layout size={18} />
            <span>Dashboard</span>
          </button>

          <button
            onClick={() => { setShowForm(true); setIsSidebarOpen(false); }}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-bold text-sm transition-all hover:bg-gray-50 text-gray-500`}
          >
            <Plus size={18} />
            <span>Create Proposal</span>
          </button>

          {/* Single-page section nav: the dashboard is one consolidated page, so
              the sidebar jumps to sections instead of switching pages. Order
              mirrors the page: overview, money, identity/power, proposals,
              committees, then system tasks last. */}
          <nav className="mt-6 px-2 space-y-1" aria-label="Dashboard sections">
            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">On this page</p>
            {[
              ['overview-section', 'System Overview', 'Cycle, health, security, and funding progress'],
              ['treasury-section', 'Treasury', 'Matching pools and deposits, incl. subject-targeted (voluntary tax) routing'],
              ['identity-section', 'Identity & Power', 'Verification, reputation, delegations, and your effective voting power'],
              ['proposals-section', 'Active Proposals', 'Vote, fund, and track live proposals'],
              ['committees-section', 'Committees', 'Subject committees that review and own proposals'],
              ['tasks-section', 'Autonomous Tasks', 'Background protocol tasks. Warning: Execute runs git sync/merge/publish on this repo'],
              ['bridge-section', 'Cross-Chain Bridge', 'Phase 9 preview: cross-chain delegation relay, treasury sync, and payload execution (mostly simulated)'],
            ].map(([id, label, tip]) => (
              <a
                key={id}
                href={`#${id}`}
                title={tip}
                onClick={() => setIsSidebarOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-bold text-gray-500 hover:bg-gray-50 hover:text-slate-800 transition-colors"
              >
                {label}
              </a>
            ))}
          </nav>
        </aside>

        {/* Overlay for mobile sidebar */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-20 md:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto bg-gray-50/30">
          <div className="max-w-5xl mx-auto">
            {showForm ? (
              <ProposalForm
                userId={user?.id || 'alice'}
                committees={committees}
                onSuccess={() => { setShowForm(false); refresh(); }}
                onCancel={() => setShowForm(false)}
              />
            ) : selectedProposal ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <button
                  onClick={() => setSelectedProposalId(null)}
                  className="flex items-center gap-2 text-sm font-bold text-gray-400 hover:text-blue-600 transition-colors mb-4"
                >
                  <ChevronLeft size={16} /> Back to List
                </button>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    <header>
                       <span className="text-xs font-black uppercase text-blue-600 bg-blue-50 px-2 py-1 rounded mb-4 inline-block tracking-widest border border-blue-100">
                         {selectedProposal.committeeId}
                       </span>
                       <h2 className="text-2xl md:text-4xl font-black text-slate-800 tracking-tight">{selectedProposal.title}</h2>
                       <p className="text-lg md:text-xl text-slate-500 mt-4 leading-relaxed font-medium">{selectedProposal.abstract}</p>
                       {/* Parity (PARITY.md §3.3): "who proposed it" — provenance
                           comes before the decision. */}
                       <p className="text-sm text-slate-400 mt-3">Proposed by <span className="font-bold text-slate-600">@{selectedProposal.proposerId}</span></p>
                    </header>

                    {/* Pass 3 (PARITY.md §3.3): the informed-consent order —
                        FIRST "what changes if it passes" in words, THEN the
                        raw specifications behind a fold (members shouldn't
                        need to read source text to make a decision). */}
                    <section className="bg-white border rounded-3xl p-6 md:p-8 shadow-sm">
                      <h3 className="text-lg font-black text-slate-800 mb-4 border-b pb-4 flex items-center gap-2">
                         <FileText className="text-blue-500" size={20} />
                         What Changes If It Passes
                      </h3>
                      <ul className="space-y-2 text-slate-600 font-medium">
                        <li>• Budget released: <span className="font-black text-slate-800">${(selectedProposal.totalTargetBudget ?? 0).toLocaleString()} {selectedProposal.tokenSymbol || 'USD'}</span> across {selectedProposal.milestones.length} milestone(s)</li>
                        <li>• Managed by: <span className="font-black text-slate-800">{selectedProposal.committeeId}</span></li>
                        <li>• Current funding: <span className="font-black text-slate-800">${(selectedProposal.currentFunding ?? 0).toLocaleString()}</span> ({Math.round(((selectedProposal.currentFunding ?? 0) / (selectedProposal.totalTargetBudget || 1)) * 100)}% of goal)</li>
                      </ul>
                      <details className="mt-6 group">
                        <summary className="cursor-pointer text-xs font-black uppercase tracking-widest text-blue-600 hover:text-blue-500">
                          Show full specifications
                        </summary>
                        <div className="prose prose-slate max-w-none text-slate-600 font-medium mt-4">
                          {selectedProposal.detailedSpecs}
                        </div>
                      </details>
                      {/* Calldata fold (PARITY.md §3.3): what RUNS if this passes —
                          its own fold below the prose specs, honest empty state. */}
                      <ExecutionPayloadFold payload={selectedProposal.executionPayload} />
                    </section>

                    <section className="bg-white border rounded-3xl p-6 md:p-8 shadow-sm">
                      <h3 className="text-lg font-black text-slate-800 mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex items-center gap-2">
                           <Layout className="text-blue-500" size={20} />
                           Project Milestones
                        </div>
                        <span className="text-sm font-black text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                          {selectedProposal.milestones.filter((m) => m.isCompleted).length} / {selectedProposal.milestones.length} Done
                        </span>
                      </h3>
                      <div className="space-y-4">
                        {selectedProposal.milestones.map((m, idx: number) => (
                          <div key={m.id} className="flex items-center gap-4 p-4 rounded-2xl border bg-gray-50/50">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black ${m.isCompleted ? 'bg-green-500 text-white' : 'bg-white border-2 text-gray-400'}`}>
                              {m.isCompleted ? '✓' : idx + 1}
                            </div>
                            <div className="flex-1">
                              <p className={`font-bold ${m.isCompleted ? 'text-gray-400 line-through' : 'text-slate-800'}`}>{m.description}</p>
                              <p className="text-xs text-slate-400 font-black uppercase tracking-widest mt-0.5">Budget: ${m.targetBudget}</p>
                              {/* Phase 10: VRF jury draw + public verifiability — POWER-only
                                  (Parity view shows exactly what competitors show; PARITY.md) */}
                              <PowerOnly><JuryPanel proposalId={selectedProposal.id} milestone={m} onAction={refresh} /></PowerOnly>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  </div>

                  <div className="col-span-1">
                    {/* Informed consent (PARITY.md §3.3): status + results FIRST,
                        vote controls LAST — a member reads before they click. */}
                    <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl relative overflow-hidden group">
                       <Globe className="absolute -right-8 -bottom-8 text-blue-500/10 group-hover:scale-110 transition-transform duration-700" size={200} />
                       <div className="relative z-10">
                          <h4 className="font-black uppercase text-[10px] tracking-[0.2em] text-blue-400 mb-2">Proposal Status</h4>
                          <div className="text-2xl font-black mb-6 flex items-center gap-2">
                             {selectedProposal.status}
                             <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                          </div>
                          {/* Parity (PARITY.md §3.3): current sentiment + deadline —
                              the research's "what's the sentiment / how long is left",
                              visible BEFORE the vote controls below. */}
                          <div className="flex gap-6 mb-6 text-sm">
                            <div>
                              <p className="text-2xl font-black text-green-400">{(selectedProposal.votesFor ?? 0).toLocaleString()}</p>
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">For</p>
                            </div>
                            <div>
                              <p className="text-2xl font-black text-red-400">{(selectedProposal.votesAgainst ?? 0).toLocaleString()}</p>
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Against</p>
                            </div>
                            <div>
                              <p className="text-2xl font-black text-blue-400">
                                {selectedProposal.votingEndsAt
                                  ? (() => {
                                      const ms = selectedProposal.votingEndsAt - Date.now();
                                      if (ms <= 0) return 'Ended';
                                      const d = Math.floor(ms / 86_400_000);
                                      const h = Math.floor((ms % 86_400_000) / 3_600_000);
                                      return `${d}d ${h}h`;
                                    })()
                                  : '—'}
                              </p>
                              <p
                                className="text-[10px] font-black uppercase tracking-widest text-slate-400"
                                title={selectedProposal.votingEndsAt ? 'Voting deadline for this proposal.' : 'No voting window is configured for this proposal.'}
                              >
                                Time left
                              </p>
                            </div>
                          </div>
                          <div className="space-y-3">
                             <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                               <span>Funding Goal</span>
                               <span>{Math.round(((selectedProposal.currentFunding ?? 0) / (selectedProposal.totalTargetBudget || 1)) * 100)}%</span>
                             </div>
                             <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                               <div className="h-full bg-blue-500 transition-all duration-1000 shadow-[0_0_12px_rgba(59,130,246,0.6)]" style={{ width: `${((selectedProposal.currentFunding ?? 0) / (selectedProposal.totalTargetBudget || 1)) * 100}%` }} />
                             </div>
                             <div className="flex justify-between items-center pt-2">
                                <p className="text-xs font-bold text-slate-300">
                                   ${(selectedProposal.currentFunding ?? 0).toLocaleString()} <span className="text-slate-500">/ ${(selectedProposal.totalTargetBudget ?? 0).toLocaleString()}</span>
                                </p>
                             </div>
                          </div>
                       </div>
                    </div>
                    <ActionPanel proposal={selectedProposal} user={user} isVerified={isVerified} onAction={refresh} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="animate-in fade-in duration-500">
                <IdentityWidget user={user} isVerified={isVerified} />

                <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 border-b border-gray-100 pb-8 gap-4">
                  <div>
                    <h2 className="text-3xl md:text-4xl font-black text-slate-800 capitalize tracking-tight">Global Dashboard</h2>
                    <p className="text-slate-500 mt-2 font-medium">Manage and participate in distributed governance.</p>
                  </div>
                  {activeTab === 'proposals' && (
                    <button
                      onClick={() => setShowForm(true)}
                      className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 hover:-translate-y-1 active:translate-y-0 w-full md:w-auto"
                    >
                      Create Proposal
                    </button>
                  )}
                </div>

                {loading ? (
                  <div className="grid gap-6 opacity-50">
                    {[1,2,3].map(i => <div key={i} className="h-44 bg-gray-200 animate-pulse rounded-3xl" />)}
                  </div>
                ) : (
                  <div className="space-y-16">
                     <section id="overview-section" className="scroll-mt-24">
                       {/* Parity layout pass 1 (PARITY.md §3.1): the Tally-pattern
                           Home — stat boxes / recent proposals / rising delegates /
                           participation. Visible in BOTH modes; power mode adds the
                           ops telemetry below it. */}
                       <ParityHome
                         proposals={proposals}
                         allUsers={allUsers}
                         treasuryBalances={treasuryBalances}
                         onSelectProposal={setSelectedProposalId}
                       />
                       {/* Ops telemetry — POWER-only (competitors show governance stats,
                           not daemon/route diagnostics; PARITY.md §3.1) */}
                       <PowerOnly><HealthDashboard proposals={proposals} committees={committees} allUsers={allUsers} treasuryBalances={treasuryBalances} currentCycle={currentCycle} onAction={refresh} /></PowerOnly>
                     </section>

                     <section id="treasury-section" className="scroll-mt-24">
                       <TreasuryDashboard />
                       <div className="mt-6">
                         {/* Oracle feeds — POWER-only (unique to us; PARITY.md §3.5) */}
                         <PowerOnly><OraclePanel /></PowerOnly>
                       </div>
                     </section>

                     <section id="identity-section" className="scroll-mt-24">
                       <div className="flex justify-between items-center mb-6">
                         <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            My Identity & Power
                            <div className="group relative inline-block">
                              <Info size={16} className="text-slate-300 cursor-help" />
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                This section displays your verification status and total voting power, including delegated voice credits.
                              </div>
                            </div>
                         </h3>
                       </div>
                       <IdentityView
                         currentUser={user}
                         allUsers={allUsers}
                         powerBreakdown={powerBreakdown}
                         suggestedCommittees={suggestedCommittees}
                         suggestedProposals={suggestedProposals}
                         userTransactions={userTransactions}
                         onSelectProposal={setSelectedProposalId}
                         onAction={refresh}
                       />
                     </section>

                     <section id="proposals-section" className="scroll-mt-24">
                       <div className="flex justify-between items-center mb-6">
                         <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            Active Proposals
                            <div className="group relative inline-block">
                              <Info size={16} className="text-slate-300 cursor-help" />
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                View and interact with currently active governance proposals.
                              </div>
                            </div>
                         </h3>
                       </div>
                       <ProposalList proposals={proposals} committees={committees} onSelect={setSelectedProposalId} />
                     </section>

                     <section id="committees-section" className="scroll-mt-24">
                       <div className="flex justify-between items-center mb-6">
                         <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            Committees
                            <span title="Subject committees own topics (e.g. Roads, Education), review proposals in their area, and supply milestone juries. Join one from Identity & Power.">
                              <Info size={16} className="text-slate-300 cursor-help" />
                            </span>
                         </h3>
                       </div>
                       <CommitteeList committees={committees} />
                     </section>

                     <section id="tasks-section" className="scroll-mt-24">
                       <div className="flex justify-between items-center mb-6">
                         <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            Autonomous Tasks
                            <span title="Background Executive Protocol tasks. Warning: executing a task runs git sync, branch reconciliation, version bump, and push against this repository.">
                              <Info size={16} className="text-slate-300 cursor-help" />
                            </span>
                         </h3>
                       </div>
                       {/* Task queue ops — POWER-only */}
                       <PowerOnly><TaskMonitor /></PowerOnly>
                     </section>

                     <section id="bridge-section" className="scroll-mt-24">
                       <div className="flex justify-between items-center mb-6">
                         <h3 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                            Cross-Chain Bridge
                            <span title="Phase 9 preview: relay cross-chain delegations into the global graph (real), sync treasury pools and broadcast execution payloads (simulated until chain contracts deploy).">
                              <Info size={16} className="text-slate-300 cursor-help" />
                            </span>
                         </h3>
                       </div>
                       {/* Cross-chain routing — POWER-only (unique to us; PARITY.md §3.5) */}
                       <PowerOnly><BridgePanel /></PowerOnly>
                     </section>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

export default App
