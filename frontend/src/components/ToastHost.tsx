/**
 * ToastHost — renders notify() toasts (see utils/notify.ts). Mounted once in
 * App.tsx. Non-blocking by construction: no dialogs, auto-dismiss after 8s,
 * per-toast dismiss button for manual close.
 */
import { useEffect, useState } from 'react';
import { Toast, onToast } from '../utils/notify.js';

const STYLE: Record<Exclude<Toast['kind'], never>, string> = {
  error: 'bg-red-600 text-white',
  success: 'bg-slate-800 text-white',
  info: 'bg-blue-600 text-white',
};

export default function ToastHost() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const off = onToast(t => {
      setToasts(prev => [...prev.slice(-4), t]); // cap the stack at 5
      // Auto-dismiss: setTimeout here is fire-and-forget UI hygiene, not a
      // lifecycle we need to cancel per-toast (worst case: setState no-ops).
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 8000);
    });
    return off;
  }, []);

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2 max-w-sm">
      {toasts.map(t => (
        <div
          key={t.id}
          data-toast={t.kind}
          className={`px-4 py-3 rounded-2xl shadow-xl text-sm font-bold flex items-start gap-3 ${STYLE[t.kind]}`}
        >
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            title="Dismiss"
            onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
            className="opacity-70 hover:opacity-100 font-black"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
}
