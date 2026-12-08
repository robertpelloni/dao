/**
 * Structured-logger tests (Phase 11 pass 4).
 *
 * WHY THIS DEPTH: logs are the incident-response surface. Two properties are
 * load-bearing and pinned here: (1) credential redaction — a future handler
 * that logs headers must not leak tokens; (2) the request line's field names
 * are the grep contract for everything downstream.
 */
import { createLogger, setLogSinkForTests, LogValue } from '../src/api/logger';

function capture(): { lines: string[]; record: (i: number) => Record<string, LogValue> } {
  const lines: string[] = [];
  setLogSinkForTests(l => lines.push(l));
  return {
    lines,
    // `?? '{}'`: noUncheckedIndexedAccess makes array reads T | undefined —
    // JSON.parse wants a definite string (same trap as the metrics test).
    record: (i: number) => JSON.parse(lines[i] ?? '{}') as Record<string, LogValue>
  };
}

afterEach(() => setLogSinkForTests(null));

describe('createLogger', () => {
  it('emits one JSON line per call with ts/level/component/msg', () => {
    const out = capture();
    createLogger('api').info('hello', { port: 3137 });
    expect(out.lines).toHaveLength(1);
    const r = out.record(0);
    expect(r.level).toBe('info');
    expect(r.component).toBe('api');
    expect(r.msg).toBe('hello');
    expect(r.port).toBe(3137);
    expect(String(r.ts)).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('respects LOG_LEVEL filtering', () => {
    process.env.LOG_LEVEL = 'error';
    const out = capture();
    const log = createLogger('api');
    log.info('suppressed');
    log.error('kept');
    expect(out.lines).toHaveLength(1);
    expect(out.record(0).msg).toBe('kept');
    delete process.env.LOG_LEVEL;
  });

  it('child loggers pin bound fields into every line', () => {
    const out = capture();
    createLogger('http').child({ requestId: 'abc' }).warn('slow');
    expect(out.record(0).requestId).toBe('abc');
    expect(out.record(0).level).toBe('warn');
  });

  describe('redaction (the leak-proofing contract)', () => {
    it('redacts credential-shaped KEYS anywhere in the tree', () => {
      const out = capture();
      createLogger('api').info('auth attempt', {
        headers: { authorization: 'Bearer whatever', 'x-request-id': 'keep-me' },
        nested: { apiKey: 'sk-123', deep: { password: 'p' } }
      });
      const r = out.record(0);
      const headers = r.headers as Record<string, LogValue>;
      const nested = r.nested as Record<string, LogValue>;
      const deep = nested.deep as Record<string, LogValue>;
      expect(headers.authorization).toBe('[redacted]');
      expect(headers['x-request-id']).toBe('keep-me'); // correlation id is NOT sensitive
      expect(nested.apiKey).toBe('[redacted]');
      expect(deep.password).toBe('[redacted]');
    });

    it('redacts JWT-shaped VALUES even under innocent keys', () => {
      const out = capture();
      createLogger('api').info('token check', {
        v: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJhbGljZSJ9.sig'
      });
      expect(out.record(0).v).toBe('[redacted]');
    });

    it('caps runaway object depth (attacker-influenced payloads)', () => {
      const out = capture();
      let deep: Record<string, unknown> = { leaf: 'ok' };
      for (let i = 0; i < 10; i++) deep = { wrap: deep };
      createLogger('api').info('deep', deep);
      expect(out.lines[0]).toContain('[depth-limit]');
    });

    it('never throws on unserializable fields (logging must not crash the daemon)', () => {
      const out = capture();
      const cyclic: Record<string, unknown> = {};
      cyclic.self = cyclic;
      expect(() => createLogger('api').info('cycle', cyclic)).not.toThrow();
      expect(out.lines.length).toBeGreaterThanOrEqual(1); // fallback line emitted
    });
  });
});
