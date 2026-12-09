import React, { useState, useEffect } from 'react';
import { User, Committee, Proposal } from '../../../src/models/types.js';
import { IdentityProfile } from '../../../src/core/identity.js';
import { ShieldCheck, UserPlus, Fingerprint, Award, GitGraph, Users, UserCheck, Key } from 'lucide-react';
import api from '../api/client.js';
import ConfirmActionButton from './ConfirmActionButton.js';
import { DelegationGraph } from './DelegationGraph.js';
import { SigningKeyCard } from './SigningKeyCard.js';
import { notify } from '../utils/notify.js';

interface IdentityViewProps {
  currentUser: User | null;
  allUsers: User[];
  powerBreakdown: Record<string, number>;
  userTransactions: any[];
  suggestedCommittees: Committee[];
  suggestedProposals: Proposal[];
  onAction: () => void;
  onSelectProposal: (id: string) => void;
}

export const IdentityView: React.FC<IdentityViewProps> = ({ currentUser, allUsers, powerBreakdown, userTransactions, suggestedCommittees, suggestedProposals, onAction, onSelectProposal }) => {
  const [profiles, setProfiles] = useState<Record<string, IdentityProfile>>({});
  // Delegator entries are { userId, voiceCredits } (calculateEffectivePower in
  // src/core/delegation.ts), NOT full User objects — the old User[] typing here
  // rendered key={d.id}/{d.name} as undefined, blanking the chips and firing
  // React's missing-key warning (caught 2026-12-07 CDP console audit).
  const [delegators, setDelegators] = useState<Record<string, { userId: string; voiceCredits: number }[]>>({});
  const [loading, setLoading] = useState(false);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const [searchTerm, setSearchBar] = useState('');
  const [filterSubject, setFilterSubject] = useState('All');

  const fetchProfiles = async () => {
    try {
      const results = await Promise.all(allUsers.map(u => api.get(`/identity/${u.id}`)));
      const profileMap: Record<string, IdentityProfile> = {};
      results.forEach(r => {
        if (r.data) profileMap[r.data.userId] = r.data;
      });
      setProfiles(profileMap);
    } catch (err) {
      console.error('Failed to fetch identity profiles', err);
    }
  };

  useEffect(() => {
    fetchProfiles();

    // Fetch delegators for each subject in power breakdown
    const fetchDelegators = async () => {
       if (!currentUser) return;
       const results: Record<string, { userId: string; voiceCredits: number }[]> = {};
       await Promise.all(Object.keys(powerBreakdown).map(async subject => {
          try {
             const res = await api.get(`/delegators/${currentUser.id}/${subject}`);
             results[subject] = res.data;
          } catch (e) {
             // Degrade per subject: one failed delegator fetch leaves that
             // subject's list empty instead of blanking the whole panel, but the
             // failure is surfaced in logs rather than swallowed silently.
             console.warn(`Failed to fetch delegators for subject "${subject}"`, e);
             results[subject] = [];
          }
       }));
       setDelegators(results);
    };
    fetchDelegators();
  }, [allUsers, powerBreakdown, currentUser]);

  const handleVerifyZKP = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);

      // PERSISTENT IDENTITY PATTERN:
      // Try to load existing identity from localStorage
      let identityString = localStorage.getItem(`lg_identity_${currentUser.id}`);
      if (!identityString) {
        // Generate new if not exists (simulated client-side)
        console.log('[ZKP] Generating new Semaphore identity...');
        identityString = `lg_id_${Math.random().toString(36).substring(7)}`;
        localStorage.setItem(`lg_identity_${currentUser.id}`, identityString);
      }

      // In a real app, this would involve generating a Semaphore proof on the client.
      // Here we simulate the successful verification via API using Demo Mode.
      const mockProof = {
        isMock: true,
        merkleTreeRoot: '0',
        signal: '1',
        nullifierHash: '2',
        externalNullifier: '3',
        proof: ['0', '1', '2', '3', '4', '5', '6', '7']
      };

      // Offload proof processing simulation
      await new Promise(resolve => setTimeout(resolve, 1500));

      await api.post(`/identity/${currentUser.id}/verify-zkp`, { proof: mockProof });
      await fetchProfiles();
      onAction();
    } catch (err: any) {
      notify('ZKP Verification failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // Proof-of-Humanity attestation (POST /identity/:id/verify-human). Separate
  // from the ZKP path: this records the attestation method (mock/web-of-trust/
  // biometric) on the profile and was previously unreachable from the UI.
  const handleVerifyHuman = async (method: string) => {
    if (!currentUser) return;
    try {
      setLoading(true);
      await api.post(`/identity/${currentUser.id}/verify-human`, { method });
      await fetchProfiles();
      onAction();
    } catch (err: any) {
      notify('Humanity verification failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // WebAuthn-style biometric ceremony (Phase 10): issue a real single-use
  // challenge, run navigator.credentials.get when a platform authenticator
  // exists, else fall back to a LABELED simulated attestation. Either way the
  // server enforces the real security checks (challenge binding, TTL,
  // single-use replay protection) and discloses that the signature check is
  // simulated in the PoC.
  const handleVerifyBiometric = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const chRes = await api.get(`/identity/${currentUser.id}/biometric-challenge`);
      const challengeB64: string = chRes.data.challenge;

      let attestation: any;
      let usedRealDevice = false;
      // Feature-detect a platform authenticator FIRST and race a hard timeout
      // around the ceremony. Found live (2026-12-08): navigator.credentials.get
      // PENDS indefinitely in headless browsers (and can on real devices),
      // leaving the button stuck on "Verifying..." with no way out.
      let hasPlatformAuth = false;
      try {
        hasPlatformAuth = window.PublicKeyCredential
          ? await (window.PublicKeyCredential as any).isUserVerifyingPlatformAuthenticatorAvailable?.() ?? false
          : false;
      } catch { /* feature-detect failure = no authenticator */ }

      // Phase 12.0: base64url helpers shared by the ceremony payloads. The old
      // inline btoa/fromCharCode expressions are unreadable and were copy-pasted
      // 4x — one implementation here.
      const b64urlOf = (buf: ArrayBuffer | Uint8Array) =>
        btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const bufOfB64url = (s: string) =>
        Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer;

      // Phase 12.0 ENROLLMENT: if this identity has no enrolled credential and a
      // platform authenticator exists, register one FIRST. From that point on the
      // server verifies assertion signatures FOR REAL against the stored public
      // key (signatureVerified: true). Without enrollment the old labeled
      // simulated path still works — the disclosure says exactly which ran.
      if (hasPlatformAuth && navigator.credentials?.create) {
        try {
          const status = await api.get(`/identity/${currentUser.id}/biometric-status`);
          if (!status.data?.registered) {
            const createCh = await api.get(`/identity/${currentUser.id}/biometric-challenge?mode=create`);
            const createCred: any = await Promise.race([
              navigator.credentials.create({
                publicKey: {
                  challenge: bufOfB64url(createCh.data.challenge),
                  rp: { id: window.location.hostname, name: 'LiquidGov' },
                  user: {
                    id: new TextEncoder().encode(String(currentUser.id)),
                    name: String(currentUser.id),
                    displayName: String(currentUser.name ?? currentUser.id)
                  },
                  pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
                  timeout: 30_000,
                  authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }
                }
              } as any),
              new Promise((_, reject) => setTimeout(() => reject(new Error('Enrollment ceremony timed out')), 12_000))
            ]);
            // toJSON() is the W3C serialization; older engines need the manual map.
            const regJSON = typeof createCred.toJSON === 'function' ? createCred.toJSON() : {
              id: b64urlOf(createCred.rawId),
              rawId: b64urlOf(createCred.rawId),
              type: createCred.type,
              response: {
                clientDataJSON: b64urlOf(createCred.response.clientDataJSON),
                attestationObject: b64urlOf(createCred.response.attestationObject)
              },
              clientExtensionResults: {}
            };
            await api.post(`/identity/${currentUser.id}/biometric-register`, { response: regJSON });
            notify('Device biometrics enrolled — future verifications use REAL signature verification.');
          }
        } catch {
          // Enrollment is best-effort: a failure falls through to the assertion
          // ceremony below, which still exercises the real challenge/TTL/replay
          // checks (simulated signature, labeled as such).
        }
      }

      if (hasPlatformAuth && navigator.credentials?.get) {
        try {
          const ceremony = navigator.credentials.get({
            publicKey: {
              challenge: Uint8Array.from(atob(challengeB64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer,
              timeout: 30_000,
              userVerification: 'required'
            }
          });
          // Belt-and-braces: even a "supported" authenticator can hang.
          const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('WebAuthn ceremony timed out')), 12_000));
          const cred: any = await Promise.race([ceremony, timeout]);
          attestation = {
            credentialId: btoa(String.fromCharCode(...new Uint8Array(cred.rawId))).replace(/\+/g, '-').replace(/\//g, '_'),
            clientDataJSON: btoa(String.fromCharCode(...new Uint8Array(cred.response.clientDataJSON))).replace(/\+/g, '-').replace(/\//g, '_'),
            authenticatorData: btoa(String.fromCharCode(...new Uint8Array(cred.response.authenticatorData ?? new Uint8Array(0)))).replace(/\+/g, '-').replace(/\//g, '_'),
            // Phase 12.0: pass the authenticator's REAL signature through — the
            // old 'device-signature' placeholder worked only while the server
            // simulated signature checks. An enrolled credential now verifies
            // cryptographically and would (correctly) reject a placeholder.
            signature: b64urlOf(cred.response.signature)
          };
          usedRealDevice = true;
        } catch {
          // No authenticator / user cancelled / headless browser — fall
          // through to the simulated path. This is EXPECTED in dev tooling.
        }
      }

      if (!usedRealDevice) {
        // Simulated attestation: still echoes the REAL server challenge, so
        // the server-side binding/TTL/replay checks are genuinely exercised.
        attestation = {
          credentialId: 'simulated-credential',
          clientDataJSON: btoa(JSON.stringify({ type: 'webauthn.get', challenge: challengeB64, origin: window.location.origin })),
          authenticatorData: btoa('simulated-authenticator-data'),
          signature: 'simulated-signature'
        };
      }

      const res = await api.post(`/identity/${currentUser.id}/verify-biometric`, { attestation });
      await fetchProfiles();
      onAction();
      notify((usedRealDevice ? 'Biometric verification succeeded via your device authenticator.' : 'Biometric verification succeeded via SIMULATED attestation (no authenticator found).')
        + '\n\nServer disclosure: ' + (res.data?.disclosure ?? 'none'));
    } catch (err: any) {
      notify('Biometric verification failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const handleEndorse = async (targetId: string) => {
    if (!currentUser) return;
    try {
      setLoading(true);
      await api.post(`/users/${targetId}/endorse`, { endorserId: currentUser.id });
      await fetchProfiles();
      onAction();
    } catch (err: any) {
      notify('Endorsement failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const totalContributed = userTransactions
    .filter(tx => tx.type === 'DEPOSIT')
    .reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div className="space-y-8">
      {/* Fiscal Impact Summary */}
      {currentUser && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
           <div className="bg-emerald-600 text-white rounded-3xl p-6 shadow-lg flex items-center justify-between overflow-hidden relative">
              <Award className="absolute -right-4 -bottom-4 text-white/10" size={120} />
              <div className="relative z-10">
                 <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200 mb-1">Lifetime Contribution</p>
                 <p className="text-4xl font-black">${totalContributed.toLocaleString()}</p>
                 <p className="text-[10px] font-bold mt-2 text-emerald-100">Across {userTransactions.filter(t => t.type === 'DEPOSIT').length} initiatives</p>
              </div>
              <div className="text-right relative z-10">
                 <div className="bg-white/20 rounded-2xl p-3 backdrop-blur-md">
                    <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200 mb-1">Systemic Impact</p>
                    <p className="text-2xl font-black">${(totalContributed * 4.2).toLocaleString()}</p>
                    <p className="text-[8px] font-bold mt-1 text-emerald-100 italic">Estimated QF Multiplier: 4.2x</p>
                 </div>
              </div>
           </div>
           <div className="bg-white border rounded-3xl p-6 shadow-sm flex items-center gap-6">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                 <GitGraph size={32} />
              </div>
              <div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Delegation Reach</p>
                 <p className="text-2xl font-black text-slate-800">
                    {Object.values(delegators).flat().length} Citizens
                 </p>
                 <p className="text-xs font-medium text-slate-500 mt-1">Trust you to represent their interests in {Object.keys(powerBreakdown).length} subjects.</p>
              </div>
           </div>
        </section>
      )}

      {/* Current User Profile Card */}
      {currentUser && profiles[currentUser.id] && (
        <section className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl relative overflow-hidden">
           <Fingerprint className="absolute -right-8 -bottom-8 text-slate-800 opacity-50" size={240} />
           <div className="relative z-10">
              <div className="flex justify-between items-start mb-12">
                <div>
                   <h3 className="text-3xl font-black tracking-tight">{currentUser.name}</h3>
                   <p className="text-slate-400 font-bold uppercase text-xs tracking-widest mt-1">Global Citizen ID: {currentUser.id}</p>
                </div>
                <div className="flex gap-2">
                  {profiles[currentUser.id]!.isHuman && (
                    <div className="bg-indigo-500/20 text-indigo-400 px-4 py-2 rounded-full flex items-center gap-2 border border-indigo-500/30">
                      <UserCheck size={20} />
                      <span className="font-black text-sm uppercase">Human</span>
                    </div>
                  )}
                  {profiles[currentUser.id]!.isVerified ? (
                    <div className="bg-green-500/20 text-green-400 px-4 py-2 rounded-full flex items-center gap-2 border border-green-500/30">
                      <ShieldCheck size={20} />
                      <span className="font-black text-sm uppercase">Citizen</span>
                    </div>
                  ) : (
                    <div className="bg-amber-500/20 text-amber-400 px-4 py-2 rounded-full flex items-center gap-2 border border-amber-500/30">
                      <Fingerprint size={20} />
                      <span className="font-black text-sm uppercase">Resident</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-8">
                 <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">Trust Score</p>
                    <p className="text-4xl font-black">{profiles[currentUser.id]!.verificationScore}%</p>
                    <div className="mt-4 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                       <div className="h-full bg-blue-500" style={{ width: `${profiles[currentUser.id]!.verificationScore}%` }} />
                    </div>
                 </div>
                 <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">Endorsements</p>
                    <p className="text-4xl font-black">{profiles[currentUser.id]!.endorsedBy.length}</p>
                    <div className="flex mt-3 -space-x-2">
                       {profiles[currentUser.id]!.endorsedBy.map((e: any, i: number) => (
                          <div key={i} className="w-6 h-6 rounded-full border border-slate-900 bg-slate-700 flex items-center justify-center text-[8px] font-black">{e[0]}</div>
                       ))}
                    </div>
                 </div>
                 <div className="bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10">
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-[0.2em] mb-2">Voting Subjects</p>
                    <p className="text-4xl font-black">{Object.keys(powerBreakdown).length}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                       {Object.keys(powerBreakdown).slice(0, 3).map((s, i) => (
                          <span key={i} className="text-[8px] font-black uppercase bg-white/10 px-2 py-1 rounded-md">{s}</span>
                       ))}
                    </div>
                 </div>
              </div>

                  <div className="mt-8 pt-8 border-t border-white/10 flex flex-wrap gap-4">
                    {!profiles[currentUser.id]!.isHuman && (
                      <div className="flex-1 min-w-[200px]">
                        <button
                          onClick={handleVerifyZKP}
                          disabled={loading}
                          className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 transition-all font-black text-sm uppercase tracking-widest disabled:opacity-50 shadow-lg shadow-indigo-900/20"
                        >
                          <Key size={18} />
                          {loading ? 'Verifying...' : 'Verify Human Identity (ZKP)'}
                        </button>
                        <p className="text-[10px] text-slate-500 font-bold mt-3 uppercase tracking-wider">
                          Privacy-preserving proof of humanity using Semaphore.
                        </p>
                        {/* Alternate attestation path: direct PoH with a recorded
                            method, for users without a ZKP-capable wallet.
                            'Endorsement' is the server's web-of-trust method name
                            (the API rejects unknown method strings with 400). */}
                        <button
                          onClick={() => handleVerifyHuman('Endorsement')}
                          disabled={loading}
                          title="Attest humanity via community web-of-trust endorsement instead of ZKP"
                          className="w-full mt-3 flex items-center justify-center gap-3 px-6 py-3 rounded-2xl bg-white/10 border border-white/10 hover:bg-white/20 transition-all font-black text-xs uppercase tracking-widest disabled:opacity-50"
                        >
                          <Users size={15} />
                          Verify via Web-of-Trust
                        </button>
                      </div>
                    )}

                    <div className="flex-1 min-w-[200px]">
                       <button
                         disabled={loading}
                         onClick={handleVerifyBiometric}
                         title="WebAuthn-style device biometric ceremony: a real single-use challenge with replay protection. Uses your platform authenticator (Face ID / fingerprint / Windows Hello) when available; otherwise a clearly labeled simulated attestation."
                         className="w-full flex items-center justify-center gap-3 px-6 py-3 rounded-2xl bg-slate-800 border border-white/10 hover:bg-slate-700 transition-all font-black text-sm uppercase tracking-widest disabled:opacity-50"
                       >
                          <Fingerprint size={18} className="text-blue-400" />
                          {loading ? 'Verifying...' : 'Verify via Device Biometrics'}
                       </button>
                       <p className="text-[10px] text-slate-500 font-bold mt-3 uppercase tracking-wider">
                          FaceID/TouchID/Windows Hello — real challenge + replay protection; signature check simulated in the PoC.
                       </p>
                </div>
                  </div>
           </div>
        </section>
      )}

      {/* Phase 12.2: action-signing key management (always shown for the
          current user — the key is per-identity, not per-delegation). */}
      {currentUser && <SigningKeyCard userId={currentUser.id} />}

      {/* Active Delegations Management */}
      {currentUser && Object.keys(currentUser.delegates).length > 0 && (
        <section className="bg-white border rounded-3xl p-8 shadow-sm">
           <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                 <GitGraph size={24} className="text-blue-600" />
                 Active Delegations
              </h3>
              <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">{Object.keys(currentUser.delegates).length} ACTIVE</span>
           </div>
           {revokeError && (
              <div className="mb-3 px-4 py-2 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs font-bold">{revokeError}</div>
           )}
           <div className="grid gap-3">
              {Object.entries(currentUser.delegates).map(([subject, delegateId]) => {
                 const delegateUser = allUsers.find(u => u.id === delegateId);
                 return (
                    <div key={subject} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100 group hover:border-blue-200 transition-all">
                       <div>
                          <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-0.5">{subject}</p>
                          <p className="font-bold text-slate-800">Delegated to: <span className="text-blue-600">{delegateUser?.name || delegateId}</span></p>
                       </div>
                       <ConfirmActionButton
                         onConfirm={async () => {
                            try {
                               setLoading(true);
                               await api.delete(`/delegate/${currentUser.id}/${subject}`);
                               setRevokeError(null);
                               onAction();
                            } catch (err: any) {
                               // Inline error banner (not window.alert()): dialogs block the JS thread
                               // and froze our headless audit sweeps mid-run.
                               setRevokeError('Revocation failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
                            } finally {
                               setLoading(false);
                            }
                         }}
                         label="Revoke"
                         confirmLabel="Confirm revoke"
                         disabled={loading}
                         title={`Revoke the ${subject} delegation`}
                         className="px-4 py-2 rounded-xl bg-white border border-red-100 text-red-600 text-[10px] font-black uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm"
                       />
                    </div>
                 );
              })}
           </div>
        </section>
      )}

      {/* Discovery Section */}
      {(suggestedCommittees.length > 0 || suggestedProposals.length > 0) && (
        <section className="bg-blue-600 rounded-3xl p-8 shadow-xl text-white relative overflow-hidden">
           <Users className="absolute -right-8 -bottom-8 text-white/10" size={200} />
           <div className="relative z-10 space-y-8">
              {suggestedProposals.length > 0 && (
                 <div>
                    <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                       <ShieldCheck size={24} />
                       Recommended Proposals
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {suggestedProposals.map(p => (
                          <div key={p.id} className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl hover:bg-white/20 transition-all">
                             <div className="flex justify-between items-start mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest text-blue-200">{p.committeeId}</span>
                                <span className="text-[10px] font-black bg-blue-400 text-white px-2 py-0.5 rounded">High Rep Match</span>
                             </div>
                             <h4 className="font-bold text-lg mb-2">{p.title}</h4>
                             <p className="text-sm text-blue-100 line-clamp-2 mb-4">{p.abstract}</p>
                             <button
                                onClick={() => onSelectProposal(p.id)}
                                className="w-full bg-white text-blue-600 font-black py-2 rounded-xl text-xs uppercase tracking-widest hover:bg-blue-50 transition-colors"
                             >
                                Review & Vote
                             </button>
                          </div>
                       ))}
                    </div>
                 </div>
              )}

              {suggestedCommittees.length > 0 && (
                 <div>
                    <h3 className="text-xl font-black mb-6 flex items-center gap-2">
                       <Users size={24} />
                       Suggested Committees
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                       {suggestedCommittees.map(c => (
                          <div key={c.id} className="bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-2xl hover:bg-white/20 transition-all cursor-pointer">
                             <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-200 mb-1">{c.subject}</p>
                             <h4 className="font-bold text-sm">{c.id}</h4>
                             <div className="flex justify-between items-center mt-3">
                                <span className="text-[10px] font-black">{c.members.length} Members</span>
                          <button
                             onClick={async (e) => {
                                e.stopPropagation();
                                try {
                                   await api.post(`/committees/${c.id}/join`);
                                   onAction();
                                } catch (err: any) {
                                   notify('Join failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
                                }
                             }}
                             className="text-[10px] font-black bg-white text-blue-600 px-2 py-0.5 rounded hover:bg-blue-50 transition-colors"
                          >
                             Join
                          </button>
                             </div>
                          </div>
                       ))}
                    </div>
                 </div>
              )}
           </div>
        </section>
      )}

      {/* Power Breakdown Table */}
      <section className="bg-white border rounded-3xl p-8 shadow-sm">
        <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
           <ShieldCheck className="text-blue-600" />
           Liquid Power Breakdown
        </h3>
        <p className="text-xs text-slate-500 font-medium mb-6 leading-relaxed">
           Your voting power is subject-specific. It represents the sum of your voice credits and any power delegated to you by other citizens who trust your expertise.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(powerBreakdown).map(([subject, power]) => (
            <div key={subject} className="p-5 rounded-2xl border bg-gray-50/50 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                 <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">{subject}</p>
                    <p className="text-2xl font-black text-slate-800">{power}</p>
                 </div>
                 <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                    <GitGraph size={20} />
                 </div>
              </div>

              {delegators[subject] && delegators[subject].length > 0 && (
                <div className="pt-3 border-t border-gray-100">
                   <p className="text-[8px] font-black uppercase text-slate-400 tracking-widest mb-2">Trusting Citizens ({delegators[subject].length})</p>
                   <div className="flex flex-wrap gap-1">
                      {delegators[subject].map(d => (
                         <span key={d.userId} className="bg-white px-2 py-0.5 rounded border text-[9px] font-bold text-slate-600" title={`${d.userId} — ${d.voiceCredits} voice credits`}>
                            {d.userId}
                         </span>
                      ))}
                   </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Delegation Graph */}
      <section>
        <h3 className="text-xl font-black text-slate-800 mb-2 flex items-center gap-2">
           <GitGraph className="text-blue-600" />
           Voting Power Delegation flow
        </h3>
        <p className="text-xs text-slate-500 font-medium mb-6 leading-relaxed">
           Visualize how trust flows through the network. Delegation allows specialized knowledge to scale without central authority.
        </p>
        <DelegationGraph users={allUsers} subject="Roads" />
      </section>

      {/* Citizens List */}
      <section>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
           <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <UserPlus className="text-blue-600" />
              Citizen Registry
           </h3>
           <div className="flex gap-2 w-full md:w-auto">
              <input
                 type="text"
                 placeholder="Search by name..."
                 value={searchTerm}
                 onChange={(e) => setSearchBar(e.target.value)}
                 className="bg-gray-50 border rounded-xl px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none flex-1 md:w-64"
              />
              <select
                 value={filterSubject}
                 onChange={(e) => setFilterSubject(e.target.value)}
                 className="bg-gray-50 border rounded-xl px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
              >
                 <option value="All">All Experts</option>
                 {Array.from(new Set(allUsers.flatMap(u => Object.keys(u.reputation)))).sort().map(s => (
                    <option key={s} value={s}>{s}</option>
                 ))}
              </select>
           </div>
        </div>

        <div className="grid gap-4">
          {allUsers
            .filter((u: User) => u.id !== currentUser?.id)
            .filter((u: User) => {
               const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase());
               const matchesSubject = filterSubject === 'All' || (u.reputation[filterSubject] || 0) > 0;
               return matchesSearch && matchesSubject;
            })
            .sort((a, b) => {
               // Sort by reputation in filtered subject if selected, otherwise total reputation
               if (filterSubject !== 'All') {
                  return (b.reputation[filterSubject] || 0) - (a.reputation[filterSubject] || 0);
               }
               const totalA = Object.values(a.reputation).reduce((sum, r) => sum + r, 0);
               const totalB = Object.values(b.reputation).reduce((sum, r) => sum + r, 0);
               return totalB - totalA;
            })
            .map((u: User) => (
            <div key={u.id} className="bg-white border rounded-2xl p-6 flex items-center justify-between shadow-sm hover:shadow-md transition-all">
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center font-black text-slate-400 text-xl uppercase">
                     {u.name[0]}
                  </div>
                  <div>
                     <div className="flex items-center gap-2">
                        <h4 className="font-black text-slate-800">{u.name}</h4>
                        {profiles[u.id]?.isVerified && <ShieldCheck size={14} className="text-green-500" />}
                        {profiles[u.id]?.isHuman && <UserCheck size={14} className="text-indigo-500" />}
                     </div>
                     <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        Trust Score: {profiles[u.id]?.verificationScore || 0}%
                        {profiles[u.id]?.isHuman && ` • ${profiles[u.id]?.pohMethod} PoH`}
                     </p>
                  </div>
               </div>

               <div className="flex gap-2">
                  <button
                    disabled={loading}
                    onClick={async () => {
                       const subject = prompt('Delegate power for which subject?', 'General');
                       if (!subject || !currentUser) return;
                       try {
                          setLoading(true);
                          await api.post('/delegate', {
                             userId: currentUser.id,
                             delegateId: u.id,
                             subject
                          });
                          onAction();
                       } catch (err: any) {
                          notify('Delegation failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
                       } finally {
                          setLoading(false);
                       }
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white transition-all disabled:opacity-30"
                  >
                     <GitGraph size={14} />
                     Delegate
                  </button>

                  <button
                    disabled={loading || (profiles[u.id]?.endorsedBy.includes(currentUser?.id || '') ?? false)}
                    onClick={() => handleEndorse(u.id)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest bg-white border-2 border-slate-100 text-slate-600 hover:border-blue-600 hover:text-blue-600 transition-all disabled:opacity-30 disabled:hover:border-slate-100 disabled:hover:text-slate-600"
                  >
                      <Award size={14} />
                      {profiles[u.id]?.endorsedBy.includes(currentUser?.id || '') ? 'Endorsed' : 'Endorse'}
                  </button>
               </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
