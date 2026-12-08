/**
 * Telemetry tests (Phase 11 pass 3) — request-id propagation and the
 * Prometheus exposition. These pin the SCRAPE CONTRACT: a metrics rename or
 * counter-semantics drift here would silently break any dashboard built on
 * top, so exact text assertions are deliberate.
 */
import { telemetryMiddleware, renderPrometheusMetrics, resetTelemetryForTests } from '../src/api/telemetry';

function mockRes() {
  const headers: Record<string, string> = {};
  const listeners: Record<string, () => void> = {};
  return {
    statusCode: 200,
    headers,
    setHeader(k: string, v: string) { headers[k] = v; },
    header(k: string) { return headers[k]; },
    on(event: string, cb: () => void) { listeners[event] = cb; },
    finish() { listeners['finish']?.(); }
  };
}

function mockReq(headerValue?: string, routePath?: string) {
  return {
    header: () => headerValue,
    route: routePath ? { path: routePath } : undefined,
    baseUrl: ''
  };
}

describe('telemetry middleware', () => {
  beforeEach(() => resetTelemetryForTests());

  it('mints a request id and echoes it in x-request-id', () => {
    const res = mockRes();
    telemetryMiddleware(mockReq() as any, res as any, () => undefined);
    expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('ADOPTS a caller-supplied x-request-id (cross-service correlation)', () => {
    const res = mockRes();
    telemetryMiddleware(mockReq('gateway-abc.123') as any, res as any, () => undefined);
    expect(res.headers['x-request-id']).toBe('gateway-abc.123');
  });

  it('rejects hostile inbound ids (injection into headers/logs)', () => {
    const res = mockRes();
    telemetryMiddleware(mockReq('bad id\r\nX-Injected: 1') as any, res as any, () => undefined);
    expect(res.headers['x-request-id']).not.toContain('\r');
    expect(res.headers['x-request-id']).not.toContain('Injected');
  });

  it('tallies status classes, in-flight, and route labels on finish', () => {
    const req = mockReq(undefined, '/proposals');
    const res = mockRes();
    telemetryMiddleware(req as any, res as any, () => undefined);
    res.statusCode = 500;
    res.finish();
    const out = renderPrometheusMetrics();
    expect(out).toContain('liquidgov_requests_total{status_class="5xx"} 1');
    expect(out).toContain('liquidgov_errors_total 1');
    expect(out).toContain('liquidgov_requests_by_route_total{route="/proposals"} 1');
    expect(out).toContain('liquidgov_requests_in_flight 0');
  });

  it('buckets unmatched routes (no raw-URL cardinality explosion)', () => {
    const req = mockReq(); // no route matched
    const res = mockRes();
    telemetryMiddleware(req as any, res as any, () => undefined);
    res.finish();
    expect(renderPrometheusMetrics()).toContain('route="unmatched"');
  });
});

describe('renderPrometheusMetrics', () => {
  beforeEach(() => resetTelemetryForTests());

  it('emits valid exposition with histogram cumulative buckets', () => {
    const req = mockReq(undefined, '/health');
    const res = mockRes();
    telemetryMiddleware(req as any, res as any, () => undefined);
    res.finish();
    const out = renderPrometheusMetrics();
    expect(out).toContain('# TYPE liquidgov_request_duration_ms histogram');
    expect(out).toContain('liquidgov_request_duration_ms_bucket{le="+Inf"} 1');
    // Cumulative semantics: every le bucket must be >= the previous one.
    // `?? 0` on the previous element: noUncheckedIndexedAccess makes array
    // access T | undefined (same trap as the middleware counter increment).
    const mids = [...out.matchAll(/le="(\d+)"\} (\d+)/g)].map(m => Number(m[2]));
    expect(mids.every((v, i) => i === 0 || v >= (mids[i - 1] ?? 0))).toBe(true);
    expect(out.endsWith('\n')).toBe(true); // text exposition ends with newline
  });

  it('reports uptime as a gauge', () => {
    const out = renderPrometheusMetrics();
    expect(out).toMatch(/liquidgov_process_uptime_seconds \d+/);
  });
});
