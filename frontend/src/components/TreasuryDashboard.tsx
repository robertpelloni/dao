
import React, { useState, useEffect } from 'react';
import api from '../api/client';
import { Shield, ArrowRightCircle, Layers, PlusCircle, SendToBack } from 'lucide-react';
import { notify } from '../utils/notify.js';
import { LinkedSafes } from './LinkedSafes';

export const TreasuryDashboard: React.FC = () => {
  const [balances, setBalances] = useState<Record<string, number>>({});
  // Matching pools incl. subject-scoped pools (Voluntary Tax Routing) —
  // GET /treasury/pools. Shape: array of { token, subject?, balance }.
  const [pools, setPools] = useState<any[]>([]);
  const [depositAmount, setDepositAmount] = useState<number>(0);
  const [depositToken, setDepositToken] = useState('USD');
  // Optional subject pool (Voluntary Tax Routing): when set, the deposit funds
  // that subject's matching pool instead of the general token pool.
  const [depositSubject, setDepositSubject] = useState('');
  const [loading, setLoading] = useState(false);
  // Direct treasury intake / allocation (POST /treasury/intake, /treasury/allocate)
  // — previously backend-only; intake brings external funds into the treasury,
  // allocate moves treasury funds into the general matching pool.
  const [intakeAmount, setIntakeAmount] = useState<number>(0);
  const [intakeToken, setIntakeToken] = useState('USD');
  const [allocateAmount, setAllocateAmount] = useState<number>(0);
  const [allocateToken, setAllocateToken] = useState('USD');

  const fetchBalances = async () => {
    try {
      const res = await api.get('/treasury/balances');
      setBalances(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPools = async () => {
    try {
      const res = await api.get('/treasury/pools');
      setPools(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      // Non-fatal: pools panel degrades to empty while balances still render.
      console.error('Failed to fetch matching pools', err);
    }
  };

  useEffect(() => {
    fetchBalances();
    fetchPools();
  }, []);

  const handleDeposit = async () => {
    if (depositAmount <= 0) return;
    setLoading(true);
    try {
      await api.post('/treasury/deposit', {
        amount: depositAmount,
        tokenSymbol: depositToken,
        ...(depositSubject.trim() ? { subject: depositSubject.trim() } : {})
      });
      setDepositAmount(0);
      fetchBalances();
      fetchPools();
    } catch (err: any) {
      notify('Deposit failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // POST /treasury/intake — record external funds arriving in the treasury.
  const handleIntake = async () => {
    if (intakeAmount <= 0) return;
    setLoading(true);
    try {
      await api.post('/treasury/intake', { amount: intakeAmount, tokenSymbol: intakeToken });
      setIntakeAmount(0);
      fetchBalances();
    } catch (err: any) {
      notify('Intake failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  // POST /treasury/allocate — move treasury funds into the general matching pool.
  const handleAllocate = async () => {
    if (allocateAmount <= 0) return;
    setLoading(true);
    try {
      await api.post('/treasury/allocate', { amount: allocateAmount, tokenSymbol: allocateToken });
      setAllocateAmount(0);
      fetchBalances();
      fetchPools();
    } catch (err: any) {
      notify('Allocation failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border rounded-3xl p-8 shadow-sm">
      <h3 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2">
        <Shield className="text-emerald-500" size={24} />
        Treasury & Multi-Token Matching Pools
        <div className="group relative inline-block">
           <div className="w-4 h-4 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px] font-black cursor-help">?</div>
           <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
             The treasury holds matching funds across various tokens. These are used to amplify individual contributions via Quadratic Funding.
           </div>
        </div>
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
           <h4 className="text-sm font-black uppercase text-slate-500 tracking-widest mb-4">Current Balances</h4>
           <div className="space-y-3">
             {Object.entries(balances).map(([token, amount]) => (
               <div key={token} className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                 <span className="font-bold text-slate-700">{token}</span>
                 <span className="font-black text-lg text-emerald-600">{amount.toLocaleString()}</span>
               </div>
             ))}
             {Object.keys(balances).length === 0 && (
               <p className="text-slate-400 text-sm italic font-medium">Treasury is empty.</p>
             )}
           </div>
        </div>

        <div className="bg-emerald-50/50 p-6 rounded-3xl border border-emerald-100">
           <h4 className="text-sm font-black uppercase text-emerald-800 tracking-widest mb-4 flex items-center gap-2">
             <ArrowRightCircle size={16} />
             Deposit Matching Funds
           </h4>
           <div className="space-y-4">
             <div className="flex gap-2">
               <input
                 type="number"
                 min="0"
                 placeholder="Amount"
                 className="flex-1 bg-white border border-emerald-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                 value={depositAmount || ''}
                 onChange={e => setDepositAmount(Number(e.target.value))}
               />
               <select
                 className="w-28 bg-white border border-emerald-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 font-bold appearance-none"
                 value={depositToken}
                 onChange={e => setDepositToken(e.target.value)}
               >
                 <option value="USD">USD</option>
                 <option value="ETH">ETH</option>
                 <option value="USDC">USDC</option>
                 <option value="BTC">BTC</option>
               </select>
             </div>
             <input
               type="text"
               placeholder="Subject pool (optional, e.g. Roads)"
               title="Voluntary Tax Routing: name a subject to fund only that subject's matching pool. Leave blank for the general pool."
               className="w-full bg-white border border-emerald-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
               value={depositSubject}
               onChange={e => setDepositSubject(e.target.value)}
             />
             <button
               onClick={handleDeposit}
               disabled={loading || depositAmount <= 0}
               className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black py-3 rounded-xl shadow-lg shadow-emerald-200 transition-all"
             >
               Confirm Deposit
             </button>
           </div>
        </div>
      </div>

      {/* Matching pools view + direct intake/allocate controls — these wire the
          treasury router endpoints that previously had no dashboard surface. */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8 pt-8 border-t">
        <div>
          <h4 className="text-sm font-black uppercase text-slate-500 tracking-widest mb-4 flex items-center gap-2">
            <Layers size={16} className="text-emerald-600" /> Matching Pools
            <div className="group relative inline-block">
              <div className="w-4 h-4 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px] font-black cursor-help">?</div>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                Subject-scoped matching pools (Voluntary Tax Routing). Deposits naming a subject land here instead of the general pool.
              </div>
            </div>
          </h4>
          <div className="space-y-3">
            {pools.length === 0 ? (
              <p className="text-slate-400 text-sm italic font-medium">No matching pools yet.</p>
            ) : pools.map((p: any, i: number) => (
              <div key={`${p.tokenSymbol ?? p.token}-${p.subject ?? 'general'}-${i}`} className="flex justify-between items-center p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div>
                  <span className="font-bold text-slate-700">{p.tokenSymbol ?? p.token}</span>
                  {p.subject && <span className="ml-2 text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{p.subject}</span>}
                </div>
                <span className="font-black text-lg text-emerald-600">{(p.balance ?? p.amount ?? 0).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
          <h4 className="text-sm font-black uppercase text-slate-500 tracking-widest mb-4 flex items-center gap-2">
            <PlusCircle size={16} className="text-blue-600" /> Treasury Intake
            <div className="group relative inline-block">
              <div className="w-4 h-4 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center text-[10px] font-black cursor-help">?</div>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                Record external funds arriving in the treasury (grants, donations, protocol revenue).
              </div>
            </div>
          </h4>
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                placeholder="Amount"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                value={intakeAmount || ''}
                onChange={e => setIntakeAmount(Number(e.target.value))}
              />
              <select
                className="w-24 bg-white border border-slate-200 rounded-xl px-2 py-3 outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                value={intakeToken}
                onChange={e => setIntakeToken(e.target.value)}
              >
                <option value="USD">USD</option>
                <option value="ETH">ETH</option>
                <option value="USDC">USDC</option>
                <option value="BTC">BTC</option>
              </select>
            </div>
            <button
              onClick={handleIntake}
              disabled={loading || intakeAmount <= 0}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-black py-3 rounded-xl transition-all"
            >
              Record Intake
            </button>
          </div>
        </div>

        <div className="bg-indigo-50/60 p-6 rounded-3xl border border-indigo-100">
          <h4 className="text-sm font-black uppercase text-indigo-800 tracking-widest mb-4 flex items-center gap-2">
            <SendToBack size={16} /> Allocate to Matching Pool
            <div className="group relative inline-block">
              <div className="w-4 h-4 rounded-full bg-indigo-200 text-indigo-600 flex items-center justify-center text-[10px] font-black cursor-help">?</div>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-2 bg-slate-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                Move treasury funds into the general matching pool used for Quadratic Funding amplification.
              </div>
            </div>
          </h4>
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                type="number"
                min="0"
                placeholder="Amount"
                className="flex-1 bg-white border border-indigo-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                value={allocateAmount || ''}
                onChange={e => setAllocateAmount(Number(e.target.value))}
              />
              <select
                className="w-24 bg-white border border-indigo-200 rounded-xl px-2 py-3 outline-none focus:ring-2 focus:ring-indigo-500 font-bold"
                value={allocateToken}
                onChange={e => setAllocateToken(e.target.value)}
              >
                <option value="USD">USD</option>
                <option value="ETH">ETH</option>
                <option value="USDC">USDC</option>
                <option value="BTC">BTC</option>
              </select>
            </div>
            <button
              onClick={handleAllocate}
              disabled={loading || allocateAmount <= 0}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black py-3 rounded-xl transition-all"
            >
              Allocate Funds
            </button>
          </div>
        </div>
      </div>

      {/* Linked safes / custody map (PARITY gap): custody-as-view over the
          local ledger — one safe per known chain plus the Main treasury. */}
      <div className="mt-8 pt-8 border-t">
        <LinkedSafes />
      </div>
    </div>
  );
};
