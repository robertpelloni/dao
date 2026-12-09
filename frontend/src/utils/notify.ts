/**
 * notify() — non-blocking toast replacement for window.alert() across the
 * dashboard.
 *
 * WHY (2026-12-08): alert() blocks the page's JS thread. In headless CDP audit
 * sweeps nobody clicks OK, so any button whose handler alerts (even on
 * SUCCESS — see the old biometric "verification succeeded" alert) wedges the
 * page permanently. Toasts keep the feedback visible without freezing anyone.
 *
 * KIND: 'auto' (default) picks the style from the message text — 'failed',
 * 'error', 'refused', 'not yet' => red error style; everything else => success
 * style. One heuristic here replaces 19 per-call-site style decisions without
 * a risky 19-site semantic rewrite; pass 'error' | 'success' | 'info' to
 * override where the heuristic would misfire.
 *
 * DELIVERY: module-level emitter + <ToastHost/> (mounted once in App.tsx).
 * Multiple rapid toasts stack; each auto-dismisses after 8s.
 */
type Kind = 'auto' | 'error' | 'success' | 'info';

export interface Toast {
  id: number;
  message: string;
  kind: Exclude<Kind, 'auto'>;
}

type Listener = (toast: Toast) => void;

let seq = 0;
const listeners = new Set<Listener>();

function classify(message: string): Exclude<Kind, 'auto'> {
  return /failed|error|refused|not yet|cannot|unable/i.test(message) ? 'error' : 'success';
}

export function notify(message: string, kind: Kind = 'auto'): void {
  const toast: Toast = { id: ++seq, message, kind: kind === 'auto' ? classify(message) : kind };
  listeners.forEach(l => l(toast));
}

/** Subscribe a host component to toast emission; returns an unsubscribe fn. */
export function onToast(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
