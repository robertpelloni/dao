/**
 * Telemetry primitives (Phase 11 hardening pass 3): request IDs + Prometheus
 * text metrics, hand-rolled with zero new dependencies.
 *
 * WHY HAND-ROLLED: `prom-client` would be idiomatic, but this repo's dep
 * policy is "add nothing that isn't pulling real weight" — the surface we need
 * (a few counters, one gauge, one histogram bucket set) fits in this file and
 * avoids a dependency whose version churn would land in the daemon's supply
 * chain for a scraping endpoint. If the metrics surface grows past a handful
 * of series, revisit and adopt prom-client then.
 *
 * SECURITY NOTE on /metrics exposure: the route is served UNAUTHENTICATED
 * (like /health) because Prometheus scrapers cannot present Bearer tokens
 * without heroic config. The payload is deliberately low-sensitivity:
 * process health and request tallies — no user ids, no proposal contents,
 * no token material. If that ever changes, gate it behind the scrape network.
 */

import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { createLogger } from './logger';

// Access-log lines ride the SAME finish hook as the counters: one timer, one
// closure, and the log line's fields are guaranteed to match what /metrics
// tallied (they cannot drift apart because they are computed together).
const httpLog = createLogger('http');

/** In-flight + cumulative request bookkeeping. Module-level by design: one
 *  process = one registry, and the daemon is a single process. */
const counters = {
  requestsTotal: 0,
  byStatusClass: { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 } as Record<string, number>,
  byRoute: new Map<string, number>(),
  errorsTotal: 0,
  inFlight: 0,
  startedAt: Date.now()
};

/** Buckets for a latency histogram. Coarse on purpose — these exist to spot
 *  "something got slow", not to price tail latency. */
const latencyBucketsMs = [5, 25, 100, 250, 1000, 5000];
// Literal-array fill (not new Array(n)): no-array-constructor lint + the
// length-based constructor is the classic sparse-array footgun.
const latencyCounts: number[] = [0, 0, 0, 0, 0, 0, 0]; // buckets + +Inf

/** Reset all counters — exported for tests (and ONLY tests; a live reset
 *  would silently blind the scrape). */
export function resetTelemetryForTests(): void {
  counters.requestsTotal = 0;
  counters.byStatusClass = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
  counters.byRoute.clear();
  counters.errorsTotal = 0;
  counters.inFlight = 0;
  counters.startedAt = Date.now();
  latencyCounts.fill(0);
}

/**
 * Express middleware: assigns/propagates a request id, tallies the response.
 *
 * WHY INBOUND-AWARE: a caller (gateway, curl -H, another service) that sends
 * `x-request-id` is doing correlation on purpose — adopting their id costs
 * nothing and makes cross-service traces line up. Otherwise mint a UUID.
 */
export function telemetryMiddleware(req: Request, res: Response, next: NextFunction): void {
  const inbound = req.header('x-request-id');
  const requestId = inbound && /^[\w.:-]{1,128}$/.test(inbound) ? inbound : randomUUID();
  res.setHeader('x-request-id', requestId);
  // Expose to downstream handlers/logs without touching express internals.
  (req as Request & { requestId?: string }).requestId = requestId;

  const started = process.hrtime.bigint();
  counters.requestsTotal++;
  counters.inFlight++;

  res.on('finish', () => {
    counters.inFlight--;
    const statusClass = `${Math.floor(res.statusCode / 100)}xx`;
    if (statusClass in counters.byStatusClass) {
      // ?? 0 guard: tsconfig's noUncheckedIndexedAccess makes Record access
      // T | undefined — an increment expression can't be optional-chained.
      counters.byStatusClass[statusClass] = (counters.byStatusClass[statusClass] ?? 0) + 1;
    }
    if (res.statusCode >= 500) counters.errorsTotal++;

    // Route LABEL cardinality guard: use req.route.path when express matched
    // a route (stable, parameterized-free), else bucket as 'unmatched' —
    // raw URLs would explode the series on ids/uuids.
    const routeLabel = (req.route?.path && req.baseUrl !== undefined)
      ? `${req.baseUrl}${req.route.path}`
      : 'unmatched';
    counters.byRoute.set(routeLabel, (counters.byRoute.get(routeLabel) ?? 0) + 1);

    const elapsedMs = Number(process.hrtime.bigint() - started) / 1e6;
    let bucketIndex = latencyBucketsMs.findIndex(bound => elapsedMs <= bound);
    if (bucketIndex === -1) bucketIndex = latencyBucketsMs.length; // +Inf
    // ?? 0: typed arrays are T | undefined on indexed read under
    // noUncheckedIndexedAccess (the old new Array().fill() returned any[] and
    // silently dodged this check — the typed literal surfaced all three sites).
    latencyCounts[bucketIndex] = (latencyCounts[bucketIndex] ?? 0) + 1;

    // One structured access line per request, correlated by requestId with
    // whatever the handler logged. Path is the MATCHED ROUTE pattern, not the
    // raw URL: raw URLs carry tokens/ids in query strings (the classic log
    // leak) and poison log cardinality for the same reason they'd poison
    // metrics.
    httpLog.info('request', {
      requestId,
      method: req.method,
      route: routeLabel,
      status: res.statusCode,
      durationMs: Math.round(elapsedMs * 10) / 10
    });
  });

  next();
}

/**
 * Prometheus text exposition (v0.0.4) for GET /metrics.
 * Kept as a pure function of the counters so tests assert exact output.
 */
export function renderPrometheusMetrics(): string {
  const lines: string[] = [];
  const up = Math.round((Date.now() - counters.startedAt) / 1000);

  lines.push('# HELP liquidgov_process_uptime_seconds Seconds since the daemon started.');
  lines.push('# TYPE liquidgov_process_uptime_seconds gauge');
  lines.push(`liquidgov_process_uptime_seconds ${up}`);

  lines.push('# HELP liquidgov_requests_in_flight Current in-flight requests.');
  lines.push('# TYPE liquidgov_requests_in_flight gauge');
  lines.push(`liquidgov_requests_in_flight ${counters.inFlight}`);

  lines.push('# HELP liquidgov_requests_total Total HTTP requests by status class.');
  lines.push('# TYPE liquidgov_requests_total counter');
  for (const [cls, n] of Object.entries(counters.byStatusClass)) {
    lines.push(`liquidgov_requests_total{status_class="${cls}"} ${n}`);
  }

  lines.push('# HELP liquidgov_errors_total Responses with status >= 500.');
  lines.push('# TYPE liquidgov_errors_total counter');
  lines.push(`liquidgov_errors_total ${counters.errorsTotal}`);

  lines.push('# HELP liquidgov_requests_by_route_total Requests by matched route.');
  lines.push('# TYPE liquidgov_requests_by_route_total counter');
  for (const [route, n] of [...counters.byRoute.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    lines.push(`liquidgov_requests_by_route_total{route="${route}"} ${n}`);
  }

  // Histogram: cumulative buckets (Prometheus semantics) + sum/count.
  lines.push('# HELP liquidgov_request_duration_ms Request duration histogram.');
  lines.push('# TYPE liquidgov_request_duration_ms histogram');
  let cumulative = 0;
  latencyBucketsMs.forEach((bound, i) => {
    cumulative += latencyCounts[i] ?? 0;
    lines.push(`liquidgov_request_duration_ms_bucket{le="${bound}"} ${cumulative}`);
  });
  cumulative += latencyCounts[latencyBucketsMs.length] ?? 0;
  lines.push(`liquidgov_request_duration_ms_bucket{le="+Inf"} ${cumulative}`);
  lines.push(`liquidgov_request_duration_ms_count ${cumulative}`);

  return lines.join('\n') + '\n';
}
