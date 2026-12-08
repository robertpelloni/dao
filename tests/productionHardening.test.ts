/**
 * Production-hardening tests (Phase 11).
 *
 * WHY: the auth layer signs Bearer tokens; if production silently falls back
 * to the publicly-known dev secrets, every token is forgeable and the whole
 * layer is theater. Same spirit for CORS: a production server must not
 * silently allowlist localhost dev origins. These tests pin the STARTUP
 * REFUSALS (fail loud, not silently insecure) and the graceful-shutdown
 * contract.
 */
describe('Production hardening', () => {
  const ORIGINAL_ENV = { ...process.env };

  afterEach(() => {
    // Env is process-global: restore EXACTLY, or later suites inherit leaks.
    process.env = { ...ORIGINAL_ENV };
    jest.resetModules();
  });

  describe('JWT secrets', () => {
    it('refuses to load auth in production when secrets are missing', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      delete process.env.JWT_REFRESH_SECRET;
      jest.resetModules();
      expect(() => require('../src/utils/auth')).toThrow(/JWT_SECRET/);
    });

    it('refuses the known dev values in production (they are public)', () => {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'dev-secret-do-not-use-in-production';
      process.env.JWT_REFRESH_SECRET = 'dev-refresh-secret-do-not-use-in-production';
      jest.resetModules();
      expect(() => require('../src/utils/auth')).toThrow(/JWT_SECRET/);
    });

    it('loads and signs in production when real secrets are set', () => {
      process.env.NODE_ENV = 'production';
      process.env.JWT_SECRET = 'a-strong-test-secret';
      process.env.JWT_REFRESH_SECRET = 'another-strong-test-secret';
      jest.resetModules();
      const auth = require('../src/utils/auth');
      const token = auth.signToken({ userId: 'alice' });
      expect(auth.verifyToken(token).userId).toBe('alice');
    });

    it('dev fallback still works outside production (no workflow breakage)', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.JWT_SECRET;
      delete process.env.JWT_REFRESH_SECRET;
      jest.resetModules();
      const auth = require('../src/utils/auth');
      expect(auth.verifyToken(auth.signToken({ userId: 'bob' })).userId).toBe('bob');
    });
  });

  describe('CORS allowlist', () => {
    it('refuses to start in production without explicit origins', () => {
      process.env.NODE_ENV = 'production';
      delete process.env.LIQUIDGOV_CORS_ORIGINS;
      // Satisfy the auth guard FIRST — it runs at module load too, and with
      // missing JWT secrets it throws before the CORS guard is ever reached
      // (the first draft of this test hit exactly that and asserted the wrong
      // error). Both guards must be independently reachable.
      process.env.JWT_SECRET = 'a-strong-test-secret';
      process.env.JWT_REFRESH_SECRET = 'another-strong-test-secret';
      jest.resetModules();
      // The guard runs at server module load (before any listen).
      expect(() => require('../src/api/server')).toThrow(/LIQUIDGOV_CORS_ORIGINS/);
    });

    it('dev default allowlist remains for non-production', () => {
      process.env.NODE_ENV = 'test';
      delete process.env.LIQUIDGOV_CORS_ORIGINS;
      jest.resetModules();
      expect(() => require('../src/api/server')).not.toThrow();
    });
  });

  describe('graceful shutdown', () => {
    it('exposes a shutdown handler that drains and exits (signature contract)', () => {
      process.env.NODE_ENV = 'test';
      jest.resetModules();
      const server = require('../src/api/server');
      // The handler is exported for testability AND used for SIGTERM/SIGINT
      // in the boot block. Invoking it here would exit the test process, so
      // we only pin the shape — the LIVE verification (kill + clean log line)
      // is in the runbook/CHANGELOG.
      expect(typeof server.gracefulShutdown).toBe('function');
    });
  });
});
