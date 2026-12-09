/**
 * attestationCbor tests — Phase 12.3b.
 *
 * Two layers, per the module's design:
 *  1. DECODER: round-trip against hand-encoded CBOR bytes (deterministic,
 *     independent of the fixture encoder in biometricReal.test.ts so a bug in
 *     one does not hide a bug in the other).
 *  2. POLICY: `evaluateAttestationTrust` is pure — every decision branch gets
 *     an explicit test, because a wrong trust decision is a SECURITY outcome,
 *     not a cosmetic one.
 *
 * NOT covered here (TODO 12.3b part 2): a full signed packed-x5c ceremony
 * fixture through registerCredential's strict mode — that needs a generated
 * cert chain + ES256 attestation signature. The policy and decoder it depends
 * on are exactly what IS covered here.
 */
import {
  decodeCbor,
  extractX5c,
  evaluateAttestationTrust,
  assessAttestation,
  sha256Hex,
  type AttestationCertInfo
} from '../src/core/attestationCbor.js';

/** Hex string -> bytes; lets the CBOR fixtures below read as annotated hex. */
const hex = (s: string): Uint8Array =>
  Uint8Array.from(s.replace(/\s+/g, '').match(/../g)!.map(h => parseInt(h, 16)));

describe('attestationCbor decoder', () => {
  // attestationObject { "fmt": "none", "attStmt": {}, "authData": h'010203' }
  // a3                  map(3)
  //   63 666d74           "fmt"
  //   64 6e6f6e65         "none"
  //   67 61747453746d74   "attStmt"
  //   a0                  map(0)
  //   68 6175746844617461 "authData"
  //   43 010203           bytes(3)
  const NONE_OBJECT = hex(
    'a3 63666d74 646e6f6e65 67 61747453746d74 a0 68 6175746844617461 43 010203'
  );

  test('decodes a fmt:none attestationObject (the shape our fixtures produce)', () => {
    const decoded = decodeCbor(NONE_OBJECT);
    expect(decoded).toBeInstanceOf(Map);
    const map = decoded as Map<any, any>;
    expect(map.get('fmt')).toBe('none');
    expect(map.get('authData')).toEqual(hex('010203'));
    expect((map.get('attStmt') as Map<any, any>).size).toBe(0);
  });

  test('extractX5c: fmt:none yields an empty chain (nothing to pin)', () => {
    expect(extractX5c(NONE_OBJECT)).toEqual([]);
  });

  // attestationObject { "fmt": "packed",
  //   "attStmt": { "alg": -7, "sig": h'aabb', "x5c": [h'010203', h'0405'] },
  //   "authData": h'010203' }
  const PACKED_OBJECT = hex(
    'a3' +
    ' 63666d74 667061636b6564' +          // "fmt": "packed"
    ' 67 61747453746d74 a3' +              // "attStmt": map(3)
    ' 63 616c67 26' +                      //   "alg": -7   (0x20|6)
    ' 63 736967 42 aabb' +                 //   "sig": h'aabb'
    ' 63 783563 82 43 010203 42 0405' +    //   "x5c": [h'010203', h'0405']
    ' 68 6175746844617461 43 010203'       // "authData": h'010203'
  );

  test('extractX5c: pulls the presented DER chain in order', () => {
    const chain = extractX5c(PACKED_OBJECT);
    expect(chain).toEqual([hex('010203'), hex('0405')]);
  });

  test('decoder throws loudly on truncated input (no silent misparse in trust paths)', () => {
    expect(() => decodeCbor(NONE_OBJECT.slice(0, 5))).toThrow(/truncated/);
    // Indefinite-length encoding (0x5f...) is unsupported by design — must
    // throw, never guess.
    expect(() => decodeCbor(hex('5f 42 0000'))).toThrow(/unsupported/);
  });
});

describe('evaluateAttestationTrust policy (pure)', () => {
  const cert = (fingerprintSha256: string): AttestationCertInfo => ({ fingerprintSha256, derLength: 3 });
  const pins = (...hs: string[]) => new Set(hs);

  test('no certs presented -> no-attestation (fmt none/self)', () => {
    expect(evaluateAttestationTrust([], pins('aa'))).toBe('no-attestation');
    expect(evaluateAttestationTrust([], pins())).toBe('no-attestation');
  });

  test('certs but no pins configured -> unpinned (reported, not enforced)', () => {
    expect(evaluateAttestationTrust([cert('aa')], pins())).toBe('unpinned');
  });

  test('any presented cert matching a pin -> pin-matched', () => {
    expect(evaluateAttestationTrust([cert('aa'), cert('bb')], pins('bb'))).toBe('pin-matched');
  });

  test('pins configured but none presented -> pinned-miss (strict mode rejects this)', () => {
    expect(evaluateAttestationTrust([cert('cc')], pins('aa', 'bb'))).toBe('pinned-miss');
  });
});

describe('assessAttestation (decoder + policy + fingerprints)', () => {
  const PACKED_OBJECT = hex(
    'a3' +
    ' 63666d74 667061636b6564' +
    ' 67 61747453746d74 a3' +
    ' 63 616c67 26' +
    ' 63 736967 42 aabb' +
    ' 63 783563 82 43 010203 42 0405' +
    ' 68 6175746844617461 43 010203'
  );

  test('fingerprints are SHA-256 of the presented DER and the decision follows the pins', () => {
    const leaf = sha256Hex(hex('010203'));
    const trust = assessAttestation(PACKED_OBJECT, new Set([leaf]));
    expect(trust.certs).toHaveLength(2);
    expect(trust.certs[0]).toEqual({ fingerprintSha256: leaf, derLength: 3 });
    expect(trust.decision).toBe('pin-matched');
    expect(trust.disclosure).toContain('PINNED');

    const miss = assessAttestation(PACKED_OBJECT, new Set(['0'.repeat(64)]));
    expect(miss.decision).toBe('pinned-miss');
    expect(miss.disclosure).toContain('NO pinned certificate');
  });

  test('fmt:none assessment is honest: no chain, nothing to pin', () => {
    const NONE_OBJECT = hex('a3 63666d74 646e6f6e65 67 61747453746d74 a0 68 6175746844617461 43 010203');
    const trust = assessAttestation(NONE_OBJECT, new Set(['ab'.repeat(32)]));
    expect(trust.decision).toBe('no-attestation');
    expect(trust.certs).toEqual([]);
  });
});
