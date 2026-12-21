/**
 * displayMode — the Parity/Power switch (see PARITY.md for the doctrine).
 *
 * WHY: our default surface must look like what competing governance products
 * show (parity), while everything we do BETTER stays built, tested, and one
 * switch away (power). The mode is user-level and persisted; whitelabeled
 * deployments lock it via `isPowerLocked()` (`?power=off` or the
 * `window.__LIQUIDGOV_POWER_LOCKED__` deployment flag).
 *
 * Semantics:
 *  - 'parity' (DEFAULT): only competitor-equivalent elements render. Power
 *    surfaces are not merely dimmed — they are absent, so the first impression
 *    is exactly the familiar governance layout.
 *  - 'power': everything renders — parity elements PLUS the unique stack
 *    (juries, oracles, cross-chain, device signing, telemetry).
 *  - 'locked' (whitelabel): a deployment forces parity and hides the toggle.
 *    Lock sources (either suffices): the `?power=off` query param (also
 *    accepts `?power=0` / `?power=locked`), or the deployment flag
 *    `window.__LIQUIDGOV_POWER_LOCKED__ = true` set before the app boots
 *    (e.g. via an inline script in a branded `index.html`).
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { isPowerLocked } from '../../src/shared/powerLock.js';

// Re-exported so existing importers keep working; the canonical home is
// `src/shared/powerLock.ts` (frontend-free, so root jest loads the gate as
// CJS like every other src module — see tests/powerLock.test.ts).
export { isPowerLocked };

export type DisplayMode = 'parity' | 'power';

const STORAGE_KEY = 'liquidgov-display-mode';

interface DisplayModeValue {
  mode: DisplayMode;
  setMode: (m: DisplayMode) => void;
  isPower: boolean;
}

// Default context value matches the DEFAULT mode so a missing provider still
// behaves correctly (parity-safe rather than throwing in tests/SSR-ish paths).
const DisplayModeContext = createContext<DisplayModeValue>({
  mode: 'parity',
  setMode: () => {},
  isPower: false
});

export const DisplayModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<DisplayMode>(() => {
    // A locked deployment always boots parity, ignoring a stored 'power'.
    if (isPowerLocked()) return 'parity';
    try {
      return localStorage.getItem(STORAGE_KEY) === 'power' ? 'power' : 'parity';
    } catch {
      return 'parity'; // storage blocked (private mode) -> honest default
    }
  });

  const setMode = useCallback((m: DisplayMode) => {
    // Locked deployments ignore mode changes (the toggle is hidden, but a
    // programmatic call must also be a no-op so parity cannot leak).
    if (isPowerLocked()) {
      setModeState('parity');
      return;
    }
    setModeState(m);
    try {
      localStorage.setItem(STORAGE_KEY, m);
    } catch { /* persistence is a nicety; the session still switches */ }
  }, []);

  return (
    <DisplayModeContext.Provider value={{ mode, setMode, isPower: mode === 'power' }}>
      {children}
    </DisplayModeContext.Provider>
  );
};

export const useDisplayMode = (): DisplayModeValue => useContext(DisplayModeContext);

/**
 * Renders its children ONLY in power mode. Parity mode renders `fallback`
 * (default: nothing) — power surfaces are absent, not disabled-looking.
 */
export const PowerOnly: React.FC<{ children: ReactNode; fallback?: ReactNode }> = ({ children, fallback = null }) => {
  const { isPower } = useDisplayMode();
  return <>{isPower ? children : fallback}</>;
};

/**
 * The header toggle. Deliberately plain-language: the labels sell the
 * architecture ("what everyone else shows" vs "everything we've got").
 */
export const ModeToggle: React.FC = () => {
  const { mode, setMode } = useDisplayMode();
  // Whitelabeled deployments hide the toggle entirely (absent, not dimmed —
  // same doctrine as power surfaces in parity mode). The hook stays above
  // the early return so hook order is stable across renders.
  if (isPowerLocked()) return null;
  const power = mode === 'power';
  return (
    <button
      onClick={() => setMode(power ? 'parity' : 'power')}
      title={
        power
          ? 'Power view: every capability is shown, including features beyond competing products (juries, oracles, cross-chain, device signing, telemetry). Click to return to the parity view.'
          : 'Parity view: shows exactly what competing governance products show — the familiar layout. Click to reveal everything we can do beyond them.'
      }
      className={
        'px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all border ' +
        (power
          ? 'bg-amber-500 text-white border-amber-600 shadow-lg'
          : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200')
      }
      data-testid="display-mode-toggle"
      aria-pressed={power}
    >
      {power ? '⚡ Power view' : '◎ Parity view'}
    </button>
  );
};
