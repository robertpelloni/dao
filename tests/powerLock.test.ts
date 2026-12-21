/**
 * Whitelabel power lock — isPowerLocked contract (TODO.md whitelabel lock,
 * 1.1.158 in tree).
 *
 * WHY: `isPowerLocked()` in `src/shared/powerLock.ts` (frontend-free;
 * re-exported by `frontend/src/displayMode.tsx`) is the single
 * gate that forces parity mode and hides the mode toggle on whitelabeled
 * deployments (deployment flag `window.__LIQUIDGOV_POWER_LOCKED__` or the
 * `?power=off` / `?power=0` / `?power=locked` query param). A future edit
 * that narrows the accepted param values or drops a lock source would
 * silently re-expose power surfaces on locked deployments — these tests
 * pin the full lock matrix so that fails loudly here first.
 *
 * HERMETIC: `isPowerLocked` is pure over `window` (no JSX rendered, no
 * store, no DOM). Each case stubs `globalThis.window` and the afterEach
 * restores the node default (no window), so suites running in the same
 * worker are unaffected.
 */
import { isPowerLocked } from '../src/shared/powerLock';

function setWindow(win: unknown): void {
  (globalThis as unknown as { window: unknown }).window = win;
}

function windowWith(search: string, lockedFlag?: boolean): unknown {
  return {
    __LIQUIDGOV_POWER_LOCKED__: lockedFlag,
    location: { search }
  };
}

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window;
});

describe('isPowerLocked', () => {
  test('no window (node / SSR default) -> unlocked, never throws', () => {
    delete (globalThis as unknown as { window?: unknown }).window;
    expect(isPowerLocked()).toBe(false);
  });

  test('deployment flag true -> locked regardless of query', () => {
    setWindow(windowWith('', true));
    expect(isPowerLocked()).toBe(true);
    setWindow(windowWith('?power=on', true));
    expect(isPowerLocked()).toBe(true);
  });

  test.each(['?power=off', '?power=0', '?power=locked'])(
    'query %s -> locked (flag absent)',
    (search) => {
      setWindow(windowWith(search));
      expect(isPowerLocked()).toBe(true);
    }
  );

  test.each(['', '?power=on', '?power=1', '?power=false', '?other=off'])(
    'query %s -> unlocked (flag absent)',
    (search) => {
      setWindow(windowWith(search));
      expect(isPowerLocked()).toBe(false);
    }
  );

  test('flag explicitly false with no param -> unlocked', () => {
    setWindow(windowWith('', false));
    expect(isPowerLocked()).toBe(false);
  });

  test('window without location -> unlocked, never throws', () => {
    setWindow({});
    expect(isPowerLocked()).toBe(false);
  });
});
