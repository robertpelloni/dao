import React, { useState } from 'react';
import { Proposal, ProposalStatus, User } from '../../../src/models/types.js';
import { ThumbsUp, ThumbsDown, DollarSign, CheckCircle2, UserPlus, Info, GitBranch, Banknote } from 'lucide-react';
import api from '../api/client.js';
import { notify } from '../utils/notify.js';

// Mirror of VALID_TRANSITIONS in src/core/proposalStateMachine.ts. That module
// imports the sqlite-backed globalStore, so it cannot be bundled into the
// frontend; the server remains the enforcement authority and rejects illegal
// transitions with 400 regardless of what this map says.
const VALID_TRANSITIONS_UI: Record<ProposalStatus, ProposalStatus[]> = {
  'DRAFT': ['SPONSORED', 'EMERGENCY'],
  'EMERGENCY': ['ACTIVE_VOTING', 'FAST_TRACKED', 'REJECTED'],
  'FAST_TRACKED': ['FUNDED', 'REJECTED'],
  'SPONSORED': ['ACTIVE_VOTING', 'REJECTED'],
  'ACTIVE_VOTING': ['FUNDED', 'REJECTED'],
  'FUNDED': ['IN_PROGRESS', 'REJECTED'],
  'REJECTED': [],
  'IN_PROGRESS': ['COMPLETED', 'REJECTED'],
  'COMPLETED': []
};

interface ActionPanelProps {
  proposal: Proposal;
  user: User | null;
  // Real verification state from the identity profile (useDashboard). The
  // server rejects votes from unverified citizens (403 "User must be verified
  // to vote"), so the vote buttons are gated here instead of letting users hit
  // a guaranteed rejection.
  isVerified: boolean;
  onAction: () => void;
}

export const ActionPanel: React.FC<ActionPanelProps> = ({ proposal, user, isVerified, onAction }) => {
  const [voteCount, setVoteCount] = useState(1);
  const [contribution, setContribution] = useState(10);
  const [tokenSymbol, setTokenSymbol] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [targetStatus, setTargetStatus] = useState<ProposalStatus | ''>('');

  if (!user) return null;

  // Shared action runner for every button handler in this panel: one
  // loading/error-surfacing path instead of six near-identical try/catch/finally
  // blocks. Alert text always carries the server's error message when present,
  // so no failure is silently swallowed. Refetches in finally so the dashboard
  // reflects the server's true state after both accepted and rejected actions.
  const runAction = async (label: string, fn: () => Promise<any>) => {
    try {
      setLoading(true);
      return await fn();
    } catch (err: any) {
      notify(`${label}: ` + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
      onAction();
    }
  };

  const handleVote = (isFor: boolean) => runAction('Voting failed', () =>
    api.post(`/proposals/${proposal.id}/vote`, {
      userId: user.id,
      votes: isFor ? voteCount : -voteCount,
      subject: proposal.committeeId // Simplified
    })
  );

  const handleContribute = () => runAction('Contribution failed', () =>
    api.post(`/proposals/${proposal.id}/contribute`, {
      userId: user.id,
      amount: contribution,
      tokenSymbol
    })
  );

  const handleFinalize = async () => {
    const res = await runAction('Finalization failed', () =>
      api.post(`/proposals/${proposal.id}/finalize-funding`)
    );
    // finalizeFunding returns success:false (HTTP 200) when the funding
    // threshold is not met — without this check the button silently did
    // nothing (caught by the 2026-12-08 CDP audit).
    if (res && !res.data?.success) {
      notify(`Funding not yet finalized: raised ${res.data?.proposal?.currentFunding ?? '?'} of ${res.data?.proposal?.totalTargetBudget ?? '?'} target. Contributions must meet the target budget before funds lock in.`);
    }
  };

  const handleJuryVote = (milestoneId: string) => runAction('Jury vote failed', () =>
    api.post(`/proposals/${proposal.id}/milestones/${milestoneId}/jury-vote`, {
      userId: user.id
    })
  );

  // Releases verified milestone funds via the crowdfunding engine
  // (POST /proposals/:id/release-milestone). Previously unreachable from the UI:
  // milestones could be jury-verified but their funds never released.
  const handleReleaseMilestone = async (milestoneId: string) => {
    const res = await runAction('Milestone release failed', () =>
      api.post(`/proposals/${proposal.id}/release-milestone`, { milestoneId })
    );
    if (res && !res.data?.success) notify('Release refused: milestone quorum not yet met or already released.');
  };

  // Manual lifecycle transition (POST /proposals/:id/transition). The server
  // validates against the same state machine and returns 400 on illegal moves.
  const handleTransition = () => {
    if (!targetStatus) return;
    return runAction('Transition failed', () =>
      api.post(`/proposals/${proposal.id}/transition`, { status: targetStatus })
        .then((res) => { setTargetStatus(''); return res; })
    );
  };

  const legalTargets = VALID_TRANSITIONS_UI[proposal.status] ?? [];
  const showJurySection = proposal.status === 'FUNDED' || proposal.status === 'IN_PROGRESS';

  return (
    <div className="bg-white border rounded-2xl shadow-sm overflow-hidden">
      <div className="p-6 border-b bg-gray-50">
        <h3 className="font-black uppercase text-xs tracking-widest text-gray-500">Governance Actions</h3>
      </div>

      <div className="p-6 space-y-8">
        {/* Voting Section */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold flex items-center gap-2 text-slate-800">
              <CheckCircle2 size={18} className="text-blue-500" />
              Quadratic Voting
            </h4>
            <span className="text-xs font-mono bg-blue-50 text-blue-700 px-2 py-1 rounded">
              Cost: {voteCount * voteCount} credits
            </span>
          </div>
          <div className="flex gap-2 mb-4">
            <input
              type="number"
              min="1"
              value={voteCount}
              onChange={(e) => setVoteCount(parseInt(e.target.value) || 1)}
              className="flex-1 border rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              disabled={loading || !isVerified}
              title={isVerified ? 'Cast a support vote' : 'Verification required: complete identity verification (Identity & Power) before voting'}
              onClick={() => handleVote(true)}
              className="flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ThumbsUp size={18} /> Support
            </button>
            <button
              disabled={loading || !isVerified}
              title={isVerified ? 'Cast an oppose vote' : 'Verification required: complete identity verification (Identity & Power) before voting'}
              onClick={() => handleVote(false)}
              className="flex items-center justify-center gap-2 bg-red-600 text-white font-bold py-2.5 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <ThumbsDown size={18} /> Oppose
            </button>
          </div>
          {!isVerified && (
            <p className="mt-2 text-xs text-amber-600 font-semibold">
              Voting is disabled until your identity is verified — the server rejects unverified votes. Verify under Identity & Power.
            </p>
          )}
        </section>

        {/* AI Impact Scoring */}
        <section className="border-t pt-6">
          <div className="flex justify-between items-center mb-4">
             <h4 className="font-bold flex items-center gap-2 text-slate-800">
               <CheckCircle2 size={18} className="text-blue-500" />
               Impact Analysis
             </h4>
             <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-1 rounded">AI Heuristic</span>
          </div>
          <p className="text-xs text-slate-500 mb-4 font-medium italic">Current Impact Score: <span className="font-black text-slate-800">{proposal.impactScore ?? 'Pending'}</span></p>
          <button
            disabled={loading}
            onClick={() => runAction('Scoring failed', () =>
              api.post(`/proposals/${proposal.id}/score`)
            )}
            className="w-full bg-slate-100 text-slate-600 font-bold py-2.5 rounded-xl hover:bg-slate-200 transition-colors disabled:opacity-50 text-sm"
          >
            Recalculate Impact Score
          </button>
        </section>

        {/* Crowdfunding Section */}
        <section>
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold flex items-center gap-2 text-slate-800">
              <DollarSign size={18} className="text-emerald-500" />
              Crowdfunding
            </h4>
            <div className="group relative">
               <Info size={14} className="text-slate-300 cursor-help" />
               <div className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                  Quadratic Funding Matching is active. Your contribution will be amplified.
               </div>
            </div>
          </div>
          <div className="flex gap-2 mb-4">
            <input
              type="number"
              min="1"
              value={contribution}
              onChange={(e) => setContribution(parseInt(e.target.value) || 1)}
              className="flex-1 border rounded-xl px-4 py-2 focus:ring-2 focus:ring-emerald-500 outline-none"
            />
            <select
              value={tokenSymbol}
              onChange={(e) => setTokenSymbol(e.target.value)}
              className="w-24 border rounded-xl px-2 py-2 focus:ring-2 focus:ring-emerald-500 outline-none bg-white font-semibold text-slate-700"
            >
              <option value="USD">USD</option>
              <option value="ETH">ETH</option>
              <option value="USDC">USDC</option>
              <option value="BTC">BTC</option>
              <option value="DAI">DAI</option>
            </select>
          </div>
          <button
            disabled={loading}
            onClick={handleContribute}
            className="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50"
          >
            Contribute Funds
          </button>
        </section>

        {proposal.status === 'ACTIVE_VOTING' && (
           <button
            onClick={handleFinalize}
            className="w-full border-2 border-slate-200 text-slate-600 font-black text-xs uppercase tracking-widest py-3 rounded-xl hover:bg-slate-50 transition-colors"
           >
             Finalize Voting Period
           </button>
        )}

        {/* Lifecycle Transition Section — drives the proposal state machine directly */}
        <section className="border-t pt-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="font-bold flex items-center gap-2 text-slate-800">
              <GitBranch size={18} className="text-amber-500" />
              Lifecycle Transition
            </h4>
            <div className="group relative">
              <Info size={14} className="text-slate-300 cursor-help" />
              <div className="absolute bottom-full right-0 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                Moves the proposal through the governance state machine (DRAFT → SPONSORED → ACTIVE_VOTING → FUNDED → IN_PROGRESS → COMPLETED). Illegal jumps are rejected by the server.
              </div>
            </div>
          </div>
          {legalTargets.length === 0 ? (
            <p className="text-xs text-center text-slate-400 font-medium italic">No further transitions from {proposal.status}.</p>
          ) : (
            <div className="flex gap-2">
              <select
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value as ProposalStatus | '')}
                className="flex-1 border rounded-xl px-3 py-2 bg-white text-sm font-semibold text-slate-700 focus:ring-2 focus:ring-amber-500 outline-none"
              >
                <option value="">Select target state…</option>
                {legalTargets.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <button
                disabled={loading || !targetStatus}
                onClick={handleTransition}
                className="bg-amber-500 text-white font-bold px-4 py-2 rounded-xl hover:bg-amber-600 transition-colors disabled:opacity-50 text-sm"
              >
                Apply
              </button>
            </div>
          )}
        </section>

        {showJurySection && (
          <section className="border-t pt-6">
            <h4 className="font-bold flex items-center gap-2 text-slate-800 mb-4">
              <UserPlus size={18} className="text-indigo-500" />
              Jury Verification
            </h4>
            <div className="space-y-3">
              {proposal.milestones.filter(m => !m.isCompleted).map(m => (
                <div key={m.id} className="p-3 bg-indigo-50 rounded-xl border border-indigo-100">
                  <p className="text-sm font-bold text-indigo-900">{m.description}</p>
                  <div className="flex justify-between items-center mt-2">
                    <span className="text-[10px] font-black uppercase text-indigo-400">
                      Votes: {(m as any).juryVotes?.length || 0} / {(m as any).requiredJuryQuorum || 1}
                    </span>
                    <button
                      disabled={loading || (m as any).juryVotes?.includes(user.id)}
                      onClick={() => handleJuryVote(m.id)}
                      className="text-xs bg-indigo-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {(m as any).juryVotes?.includes(user.id) ? 'Voted' : 'Verify'}
                    </button>
                  </div>
                  {/* Release pays out this milestone's target budget once jury quorum is met */}
                  <button
                    disabled={loading}
                    onClick={() => handleReleaseMilestone(m.id)}
                    title="Release this milestone's funds from escrow once jury quorum is met"
                    className="w-full mt-2 flex items-center justify-center gap-1.5 text-xs bg-white border border-indigo-200 text-indigo-700 px-3 py-1.5 rounded-lg font-bold hover:bg-indigo-100 disabled:opacity-50"
                  >
                    <Banknote size={13} /> Release Funds
                  </button>
                </div>
              ))}
              {proposal.milestones.every(m => m.isCompleted) && (
                <p className="text-xs text-center text-slate-400 font-medium italic">All milestones verified.</p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
