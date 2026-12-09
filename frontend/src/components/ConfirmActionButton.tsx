/**
 * ConfirmActionButton — two-step inline confirmation replacing blocking
 * window.confirm() dialogs.
 *
 * WHY (2026-12-08): window.confirm() blocks the page's JS thread. In headless
 * automation (our own CDP audit sweeps) there is nobody to click OK, so the
 * whole audit froze mid-sweep twice. Blocking dialogs are also just dated UX:
 * an inline arm->confirm step shows the consequence right where the user's
 * eyes already are.
 *
 * BEHAVIOR: idle --click--> armed ("Confirm? Yes/Cancel") --confirm--> onConfirm()
 * Auto-disarms after 6s or on Cancel, so a half-armed button can't be triggered
 * minutes later by a stray click. Keyboard: both steps are real <button>s.
 *
 * STYLING: className passthrough keeps each call site's visual identity; the
 * armed state gets a red border treatment so the mode change is unmistakable.
 */
import { useEffect, useRef, useState } from 'react';

interface ConfirmActionButtonProps {
  /** Runs after the user confirms the armed state. May be async. */
  onConfirm: () => void | Promise<void>;
  /** Idle-state label, e.g. "Revoke" or "End Current Cycle". */
  label: string;
  /** Armed-state label for the confirm click (default "Confirm"). */
  confirmLabel?: string;
  /** Extra classes for the idle/confirm button (call site's look). */
  className?: string;
  /** Disabled passthrough (e.g. while a request is in flight). */
  disabled?: boolean;
  /** Tooltip shown on the idle button. */
  title?: string;
  /** Optional icon/content rendered inside the idle button. */
  children?: React.ReactNode;
}

export default function ConfirmActionButton({
  onConfirm,
  label,
  confirmLabel = 'Confirm',
  className = '',
  disabled = false,
  title,
  children,
}: ConfirmActionButtonProps) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-disarm: a half-armed destructive button must not stay hot forever.
  useEffect(() => {
    if (!armed) return;
    timer.current = setTimeout(() => setArmed(false), 6000);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [armed]);

  if (!armed) {
    return (
      <button
        type="button"
        onClick={() => setArmed(true)}
        disabled={disabled}
        title={title ?? `${label} (asks for confirmation)`}
        className={className}
        data-armed="false"
      >
        {children}
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2" data-armed="true">
      <button
        type="button"
        onClick={async () => {
          setArmed(false);
          await onConfirm();
        }}
        disabled={disabled}
        title={`Confirm: ${label}`}
        className={`${className} ring-2 ring-red-400`}
        data-confirm="true"
      >
        {confirmLabel}?
      </button>
      <button
        type="button"
        onClick={() => setArmed(false)}
        title="Cancel"
        className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-slate-500 text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all"
        data-cancel="true"
      >
        Cancel
      </button>
    </span>
  );
}
