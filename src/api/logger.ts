/**
 * Structured JSON logger (Phase 11 hardening pass 4) — hand-rolled, zero deps,
 * same dep policy as telemetry.ts (prom-client/pino deferred until the surface
 * genuinely outgrows this file).
 *
 * WHY JSON LINES: daemon.log currently mixes free-form console lines from five
 * subsystems; a request can't be traced end-to-end and an error line can't be
 * filtered by level without regex archaeology. JSON lines (one object per
 * line) are grep-able AND machine-parseable, and the `requestId` field ties
 * every line to the `x-request-id` a caller sees — the correlation plumbing
 * from v1.1.132, finally earning its keep.
 *
 * TRANSPORT: stdout only. The tray already redirects the daemon's stdout to
 * daemon.log, so the file format improves without touching the launcher; a
 * container runtime captures the same lines from stdout. No file handles to
 * leak, no rotation logic to duplicate.
 *
 * REDACTION: field values that look like credentials (key names containing
 * token/secret/password/auth, or JWT-shaped strings) are replaced with
 * '[redacted]'. Logs are the classic credential-leak surface — a handler that
 * logs `req.headers` once would otherwise burn the signing keys. Cheap to do
 * at the chokepoint, expensive to retrofit after a leak.
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

/** Minimum level to emit. `LOG_LEVEL` lets production drop to warn-only. */
function minLevel(): number {
  const raw = (process.env.LOG_LEVEL ?? 'info') as LogLevel;
  return LEVEL_ORDER[raw] ?? LEVEL_ORDER.info;
}

const SENSITIVE_KEY = /(token|secret|password|authorization|cookie|apikey|api_key)/i;
const JWT_SHAPED = /^eyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]*$/;

/** The domain type for anything that may appear in a log record: JSON-shaped
 *  values only. Unknown input is PARSED at the boundary (toLogValue), never
 *  returned — so the logger's contract is fully named (anti-slop no-unknown-returns). */
export type LogValue = string | number | boolean | null | LogValue[] | { [key: string]: LogValue };
export type LogFields = { [key: string]: LogValue };

/** Recursively redacts credential-shaped values and coerces unknown input
 *  into the LogValue domain (functions/symbols become their string form).
 *  Depth-capped: log payloads are small by discipline, and an unbounded walk
 *  on an attacker-influenced object is its own DoS. */
function toLogValue(value: unknown, depth: number): LogValue {
  if (typeof value === 'string') return JWT_SHAPED.test(value) ? '[redacted]' : value;
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    return depth > 4 ? ['[depth-limit]'] : value.map(v => toLogValue(v, depth + 1));
  }
  if (typeof value === 'object') {
    if (depth > 4) return { capped: '[depth-limit]' };
    const out: LogFields = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = SENSITIVE_KEY.test(k) ? '[redacted]' : toLogValue(v, depth + 1);
    }
    return out;
  }
  return String(value);
}

/** Boundary entry point for a fields bag: every value passes through
 *  toLogValue's redaction/coercion, so no unknown escapes into a record. */
function redactFields(fields: Record<string, unknown>): LogFields {
  const out: LogFields = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = SENSITIVE_KEY.test(k) ? '[redacted]' : toLogValue(v, 1);
  }
  return out;
}

/** One JSON line to stdout. Overridable sink for tests. */
export type LogSink = (line: string) => void;
let sink: LogSink = (line) => process.stdout.write(line + '\n');

export function setLogSinkForTests(custom: LogSink | null): void {
  sink = custom ?? ((line) => process.stdout.write(line + '\n'));
}

export interface Logger {
  debug(msg: string, fields?: Record<string, unknown>): void;
  info(msg: string, fields?: Record<string, unknown>): void;
  warn(msg: string, fields?: Record<string, unknown>): void;
  error(msg: string, fields?: Record<string, unknown>): void;
  /** Child logger with pinned fields (e.g. a request id). */
  child(bound: Record<string, unknown>): Logger;
}

function emit(level: LogLevel, component: string, bound: Record<string, unknown>, msg: string, fields?: Record<string, unknown>): void {
  if (LEVEL_ORDER[level] < minLevel()) return;
  const record: LogFields = {
    ts: new Date().toISOString(),
    level,
    component,
    msg,
    ...redactFields(bound),
    ...(fields ? redactFields(fields) : {})
  };
  // JSON.stringify can throw on cycles; a logging call must NEVER crash the
  // daemon — fall back to a minimal line.
  try {
    sink(JSON.stringify(record));
  } catch {
    sink(JSON.stringify({ ts: new Date().toISOString(), level, component, msg: '[unserializable log fields]' }));
  }
}

export function createLogger(component: string, bound: Record<string, unknown> = {}): Logger {
  return {
    debug: (msg, fields) => emit('debug', component, bound, msg, fields),
    info: (msg, fields) => emit('info', component, bound, msg, fields),
    warn: (msg, fields) => emit('warn', component, bound, msg, fields),
    error: (msg, fields) => emit('error', component, bound, msg, fields),
    child: (extra) => createLogger(component, { ...bound, ...extra })
  };
}
