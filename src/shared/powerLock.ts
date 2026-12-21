/**
 * powerLock — the whitelabel power-mode lock (see PARITY.md for the doctrine).
 *
 * WHY THIS MODULE EXISTS (and why it is react-free): `isPowerLocked()` is
 * the single gate that forces parity mode and hides the mode toggle on
 * whitelabeled deployments. The gate used to live in
 * `frontend/src/displayMode.tsx`, whose top-level `react` import made the
 * root-jest suite depend on `frontend/node_modules` resolution, so it moved
 * to `frontend/src/utils/powerLock.ts` — but that still failed under root
 * jest: `frontend/package.json` carries `"type": "module", and the root
 * tsconfig uses `module: nodenext`, so per-file format detection emits ESM
 * for anything under `frontend/` while root jest loads CJS (`SyntaxError:
 * Unexpected token 'export'`, 2 suites red, 2026-12-20). This module is the
 * frontend-free home (same remedy as `proposalTransitions.ts` in this
 * directory): `frontend/src/displayMode.tsx` re-exports it, so both import
 * paths keep working and root jest pins the gate with no new dependency.
 *
 * LOCK SOURCES (either suffices):
 *  - the `window.__LIQUIDGOV_POWER_LOCKED__` deployment flag (set before
 *    the app boots, e.g. via an inline script in a branded `index.html`);
 *  - the `?power=off` query param (also accepts `?power=0` / `?power=locked`).
 */

declare global {
  interface Window {
    /** Deployment flag: when true, power mode is locked off (whitelabel). */
    __LIQUIDGOV_POWER_LOCKED__?: boolean;
  }
}

/**
 * True when this deployment locks power mode off. Never throws —
 * storage/location access can be blocked (private mode, SSR-ish paths).
 */
export function isPowerLocked(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (window.__LIQUIDGOV_POWER_LOCKED__ === true) return true;
    const v = new URLSearchParams(window.location.search).get('power');
    return v === 'off' || v === '0' || v === 'locked';
  } catch {
    return false;
  }
}
