import React, { useState } from 'react';
import { Milestone } from '../../../src/models/types.js';
import { Users, ShieldCheck, Dices, Info } from 'lucide-react';
import api from '../api/client.js';

/**
 * Phase 10: VRF jury display + draw/verify controls (one per milestone).
 *
 * WHY: `assignedJury` existed on Milestone since the dispute phase but nothing
 * let a user see WHO was drawn or audit WHETHER the draw was fair. The draw
 * (POST /select-jury) records a public seed; the verify button (GET
 * /jury-verify) recomputes the selection from that seed in the backend and
 * reports PASS/FAIL. Nothing here trusts the server blindly — the same
 * recomputation is available to anyone with the seed (src/core/vrf.ts).
 */
interface JuryPanelProps {
  proposalId: string;
  milestone: Milestone;
  onAction: () => void;
}

export const JuryPanel: React.FC<JuryPanelProps> = ({ proposalId, milestone, onAction }) => {
  const [busy, setBusy] = useState(false);
  const [verifyResult, setVerifyResult] = useState<string>('');
  const [error, setError] = useState<string>('');

  const run = async (label: string, fn: () => Promise<any>) => {
    try {
      setBusy(true);
      setError('');
      return await fn();
    } catch (err: any) {
      setError(`${label} failed: ` + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setBusy(false);
    }
  };

  const drawJury = () => run('Jury draw', async () => {
    const res = await api.post(`/proposals/${proposalId}/milestones/${milestone.id}/select-jury`, { size: 3 });
    setVerifyResult(`Drawn: ${res.data.jurors.join(', ')} (seed ${res.data.seed.slice(0, 12)}…)`);
    onAction();
  });

  const verifyJury = () => run('Jury verification', async () => {
    const res = await api.get(`/proposals/${proposalId}/milestones/${milestone.id}/jury-verify`);
    if (!res.data.drawn) {
      setVerifyResult('No jury drawn yet.');
    } else {
      setVerifyResult(res.data.verified ? 'VERIFIED — the recorded seed reproduces this exact jury.' : 'FAILED — the jury does not match its recorded seed!');
    }
  });

  return (
    <div className="mt-2">
      {milestone.assignedJury && milestone.assignedJury.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-1 rounded-full"
                title="Jurors drawn by the verifiable VRF-style selector (public seed + HMAC transcript). Anyone can recompute the draw.">
            <Users size={12} /> {milestone.assignedJury.join(', ')}
            <Info size={10} className="text-indigo-300" />
          </span>
          <button
            disabled={busy}
            onClick={verifyJury}
            className="flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
            title="Recompute the selection from its recorded seed and confirm the jury matches"
          >
            <ShieldCheck size={13} /> Verify draw
          </button>
        </div>
      ) : (
        <button
          disabled={busy}
          onClick={drawJury}
          className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
          title="Draw this milestone's jury from the pool of verified citizens using the verifiable random selector"
        >
          <Dices size={13} /> Draw jury (VRF)
        </button>
      )}
      {verifyResult && <p className="mt-1 text-xs text-slate-500 font-mono">{verifyResult}</p>}
      {error && <p className="mt-1 text-xs text-red-600 font-semibold">{error}</p>}
    </div>
  );
};
