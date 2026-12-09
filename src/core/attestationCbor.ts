/**
 * attestationCbor — minimal CBOR decode for WebAuthn attestationObjects +
 * the pin-what-you-see trust policy (Phase 12.3b).
 *
 * WHY HAND-ROLLED (repo precedent: the Chainlink/Uniswap ABI codec):
 * @simplewebauthn verifies the attestation SIGNATURE but returns the
 * attestationObject only as raw bytes — reading the x5c certificate chain
 * needs a decode. Adding a CBOR dependency for one fixed structure (a 3-key
 * map) would outweigh the ~90 lines below, and this decoder is exercised
 * against the REAL fixture bytes in tests/biometricReal.test.ts.
 *
 * SCOPE (deliberate, disclosed): this is PIN-WHAT-YOU-SEE trust — the SHA-256
 * fingerprints of the certificates the authenticator actually presented are
 * compared against configured pins. This does NOT build or validate a chain
 * to a root CA store; a truncated chain that ends at a pinned intermediate
 * passes. That is a legitimate enterprise posture (cert pinning), stated as
 * exactly that — not dressed up as full PKI validation.
 */
import { createHash } from 'node:crypto';

// ---------------------------------------------------------------------------
// Minimal CBOR decoder. WebAuthn attestation objects are well-formed CBOR
// (indefinite lengths are forbidden by the spec), so only definite-length
// major types 0-7 are implemented. Anything else throws loudly rather than
// guessing — a silent misparse in a TRUST decision would be worse than a 400.
// ---------------------------------------------------------------------------
export type CborValue = number | bigint | string | Uint8Array | CborValue[] | Map<CborValue, CborValue> | boolean | null;

class Cursor {
  constructor(public b: Uint8Array, public i = 0) {}
  u8(): number {
    if (this.i >= this.b.length) throw new Error('CBOR: truncated');
    // Explicit undefined guard: noUncheckedIndexedAccess types element access
    // as number | undefined even though the bounds check above guarantees a
    // value — the throw keeps the invariant honest instead of casting.
    const v = this.b[this.i++];
    if (v === undefined) throw new Error('CBOR: truncated');
    return v;
  }
}

/** Read the major-type/length head: returns [major, value]. */
function readHead(c: Cursor): [number, number | bigint] {
  const ib = c.u8();
  const major = ib >> 5;
  const info = ib & 0x1f;
  if (info < 24) return [major, info];
  if (info === 24) return [major, c.u8()];
  if (info === 25) { const v = (c.u8() << 8) | c.u8(); return [major, v]; }
  if (info === 26) {
    let v = 0;
    for (let k = 0; k < 4; k++) v = v * 256 + c.u8();
    return [major, v];
  }
  if (info === 27) {
    let v = 0n;
    for (let k = 0; k < 8; k++) v = v * 256n + BigInt(c.u8());
    return [major, v];
  }
  throw new Error(`CBOR: unsupported length/info ${info} (indefinite or reserved)`);
}

function readValue(c: Cursor): CborValue {
  const [major, arg] = readHead(c);
  switch (major) {
    case 0: return typeof arg === 'bigint' ? arg : arg;            // unsigned
    case 1: return typeof arg === 'bigint' ? -1n - arg : -1 - arg; // negative
    case 2: {                                                      // byte string
      const len = Number(arg);
      const out = c.b.slice(c.i, c.i + len);
      if (out.length !== len) throw new Error('CBOR: truncated bytes');
      c.i += len;
      return out;
    }
    case 3: {                                                      // text string
      const len = Number(arg);
      const out = new TextDecoder().decode(c.b.slice(c.i, c.i + len));
      c.i += len;
      return out;
    }
    case 4: {                                                      // array
      const len = Number(arg);
      const out: CborValue[] = [];
      for (let k = 0; k < len; k++) out.push(readValue(c));
      return out;
    }
    case 5: {                                                      // map
      const len = Number(arg);
      const out = new Map<CborValue, CborValue>();
      for (let k = 0; k < len; k++) {
        const key = readValue(c);
        out.set(key, readValue(c));
      }
      return out;
    }
    case 7: {                                                      // simple/float
      const n = Number(arg);
      if (n === 20) return false;
      if (n === 21) return true;
      if (n === 22) return null;
      return n; // floats decode as their raw value — not needed here
    }
    default: throw new Error(`CBOR: unsupported major type ${major}`);
  }
}

export function decodeCbor(bytes: Uint8Array): CborValue {
  return readValue(new Cursor(bytes));
}

// ---------------------------------------------------------------------------
// Attestation trust
// ---------------------------------------------------------------------------

export interface AttestationCertInfo {
  /** SHA-256 over the cert's DER — the pin identity (lowercase hex). */
  fingerprintSha256: string;
  /** Byte length of the presented cert — cheap disclosure of chain shape. */
  derLength: number;
}

export interface AttestationTrust {
  decision: 'no-attestation' | 'pin-matched' | 'unpinned' | 'pinned-miss';
  certs: AttestationCertInfo[];
  /** Human-readable truth about what this decision means (goes into disclosures). */
  disclosure: string;
}

export const sha256Hex = (data: Uint8Array): string => createHash('sha256').update(data).digest('hex');

/** Extract the x5c certificate chain (DER bytes) from a decoded attestationObject. */
export function extractX5c(attestationObject: Uint8Array): Uint8Array[] {
  const decoded = decodeCbor(attestationObject);
  if (!(decoded instanceof Map)) throw new Error('attestationObject: not a CBOR map');
  const attStmt = decoded.get('attStmt');
  if (!(attStmt instanceof Map)) return []; // fmt:'none' carries an empty attStmt
  const x5c = attStmt.get('x5c');
  if (!Array.isArray(x5c)) return [];       // self/packed-without-x5c has no chain
  return x5c.filter((c): c is Uint8Array => c instanceof Uint8Array);
}

/**
 * Pin-what-you-see policy. Pure and unit-testable — the trust DECISION never
 * depends on I/O or hidden state:
 *  - no certs presented        -> 'no-attestation' (fmt none/self — nothing to pin)
 *  - no pins configured        -> 'unpinned' (accepted, gap DISCLOSED)
 *  - any presented cert pinned -> 'pin-matched'
 *  - else                      -> 'pinned-miss' (caller decides: strict rejects)
 */
export function evaluateAttestationTrust(
  certs: AttestationCertInfo[],
  pins: Set<string>
): AttestationTrust['decision'] {
  if (certs.length === 0) return 'no-attestation';
  if (pins.size === 0) return 'unpinned';
  return certs.some(c => pins.has(c.fingerprintSha256)) ? 'pin-matched' : 'pinned-miss';
}

const TRUST_DISCLOSURES: Record<AttestationTrust['decision'], string> = {
  'no-attestation': 'Attestation trust: no certificate chain presented (none/self attestation) — nothing to pin.',
  'unpinned': 'Attestation trust: a certificate chain WAS presented but no pins are configured, so it was reported, not enforced.',
  'pin-matched': 'Attestation trust: the presented certificate chain contains a PINNED certificate.',
  'pinned-miss': 'Attestation trust: the presented certificate chain contains NO pinned certificate.'
};

/** Full trust assessment for a raw attestationObject + configured pins. */
export function assessAttestation(attestationObject: Uint8Array, pins: Set<string>): AttestationTrust {
  const certs = extractX5c(attestationObject).map(der => ({
    fingerprintSha256: sha256Hex(der),
    derLength: der.length
  }));
  const decision = evaluateAttestationTrust(certs, pins);
  return { decision, certs, disclosure: TRUST_DISCLOSURES[decision] };
}
