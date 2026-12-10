/**
 * executionPayload — parse/format a proposal's execution payload for display
 * (PARITY.md §3.3 informed-consent: a voter must be able to see WHAT will run
 * if the proposal passes, not just prose about it).
 *
 * WHY HERE: App.tsx already carries the complexity advisory; parsing stays a
 * pure function in one place and the component renders a dumb shape.
 *
 * HONEST SHAPE: the payload is a free-form JSON string set at proposal
 * creation (`executionPayload: data.executionPayload || '{}'` in the API).
 * Real payloads will be chain-call objects (target/value/calldata); until
 * chain contracts deploy, execution itself is SIMULATED (same disclosure as
 * the bridge section). We therefore never invent structure that isn't there:
 * recognized fields get a readable breakdown, everything else falls through
 * to a raw view. Empty payload says so plainly.
 */

export interface PayloadField {
  key: string;
  value: string;
}

export interface ParsedPayload {
  kind: 'empty' | 'json' | 'raw';
  /** Recognized call fields first, then any remaining keys (json kind only). */
  fields: PayloadField[];
  /** The untouched original string — always available for the raw view. */
  raw: string;
}

/** Chain-call keys we can present with domain meaning. Order = display order. */
const CALL_KEYS = ['target', 'to', 'value', 'calldata', 'data', 'signature', 'selector'];

export function parseExecutionPayload(raw: string | undefined): ParsedPayload {
  const text = (raw ?? '').trim();
  if (!text || text === '{}') {
    return { kind: 'empty', fields: [], raw: text };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    // Not JSON at all (e.g. plain hex or a signature string) — show as-is.
    return { kind: 'raw', fields: [], raw: text };
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { kind: 'raw', fields: [], raw: text };
  }

  const record = parsed as Record<string, unknown>;
  const fields: PayloadField[] = [];

  // Recognized call fields first so the breakdown reads like a transaction…
  for (const key of CALL_KEYS) {
    if (key in record) {
      fields.push({ key, value: stringifyValue(record[key]) });
    }
  }
  // …then everything else, so nothing is hidden just because we didn't name it.
  for (const [key, value] of Object.entries(record)) {
    if (!CALL_KEYS.includes(key)) {
      fields.push({ key, value: stringifyValue(value) });
    }
  }

  return { kind: 'json', fields, raw: text };
}

function stringifyValue(value: unknown): string {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

/**
 * Ethereum function selector = first 4 bytes of the calldata hex. Returns null
 * unless the value is a plausible hex blob — we never guess.
 */
export function calldataSelector(calldata: string | undefined): string | null {
  const trimmed = (calldata ?? '').trim();
  if (/^0x[0-9a-fA-F]{8,}$/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  return null;
}