/**
 * attestationX5c tests — Phase 12.3c: a SIGNED packed-x5c ceremony fixture
 * driven through registerCredential's pin policy and strict mode.
 *
 * Why this file exists (beyond unit tests in attestationCbor.test.ts): the
 * unit tests prove the POLICY; this proves the whole path — a real ES256
 * attestation signature over authenticatorData||clientDataHash, verified by
 * @simplewebauthn against the LEAF certificate's key, with the chain
 * extracted, fingerprinted, and judged by our policy BEFORE anything is
 * stored. A policy that never meets real bytes is decoration.
 *
 * FIXTURE CHAIN (generated once with openssl, TEST-ONLY throwaway keys, same
 * posture as the ceremony fixtures in biometricReal.test.ts):
 *   Root CA  "CN=LiquidGov Test Root (TEST-ONLY)"
 *   Leaf     "CN=LiquidGov Test Attestation Leaf (TEST-ONLY)"  (the ATTESTATION
 *            keypair — distinct from the CREDENTIAL keypair, exactly like real
 *            authenticators: the attestation key signs the ceremony, the
 *            credential key lives in authData for future assertions)
 *   SHA-256(DER): leaf d7c604e1de75f7abf29a35efc5c4fde1609ac067156094f9e56dc1c65eff300c
 *                 ca   707776e13491aa650a37e86ea46dec23c77ca0f96b400c1458f0b7934478fc01
 * GOTCHA (learned live): simplewebauthn validates the attestation leaf
 * against the WebAuthn cert profile — OU must be literally "Authenticator
 * Attestation" AND O must be non-empty (and C valid) — a perfectly valid
 * chain missing those is rejected before any signature check runs.
 */
import { createHash, createPrivateKey, generateKeyPairSync, sign as cryptoSign, X509Certificate, type KeyObject } from 'node:crypto';
import { BiometricVerifier } from '../src/core/biometric.js';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';

// ---------------------------------------------------------------------------
// TEST-ONLY fixture material. These keys exist ONLY to exercise verification;
// they protect nothing and must never be reused outside tests.
// ---------------------------------------------------------------------------
const CA_PEM = `-----BEGIN CERTIFICATE-----
MIIBiDCCAS6gAwIBAgIUEd6xYnBKUCxLpeOzZ0ZHhoVul0EwCgYIKoZIzj0EAwIw
KjEoMCYGA1UEAwwfTGlxdWlkR292IFRlc3QgUm9vdCAoVEVTVC1PTkxZKTAeFw0y
NjEyMDkxMjAyMzVaFw0zNjEyMDYxMjAyMzVaMCoxKDAmBgNVBAMMH0xpcXVpZEdv
diBUZXN0IFJvb3QgKFRFU1QtT05MWSkwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNC
AARCIxpaQBCy+0wG8WNv52SZrMUJ/wLBop83zfIdlj9SO8ymfgnonulrxrRw1to8
S2pE4NngyoR3Et0Wc3grtjUoozIwMDAdBgNVHQ4EFgQUi/eL0NEs+fyOa9yeDgc+
VCZxD2YwDwYDVR0TAQH/BAUwAwEB/zAKBggqhkjOPQQDAgNIADBFAiAMc6zT21Ar
06oq6WBMwW2+/nZkDUrxU/gTUWzzundN7wIhAIkz2EEDwwd6uQAoE9zx43lNivvr
HfloIEYCCmFsWRtc
-----END CERTIFICATE-----`;

const LEAF_PEM = `-----BEGIN CERTIFICATE-----
MIIB/zCCAaWgAwIBAgIURss1WAMJVOrv93bJvi/BqPQsH0gwCgYIKoZIzj0EAwIw
KjEoMCYGA1UEAwwfTGlxdWlkR292IFRlc3QgUm9vdCAoVEVTVC1PTkxZKTAeFw0y
NjEyMDkxMjA4NTZaFw0zNjEyMDYxMjA4NTZaMIGQMQswCQYDVQQGEwJVUzEnMCUG
A1UECgweTGlxdWlkR292IFRlc3QgT3JnIChURVNULU9OTFkpMSIwIAYDVQQLDBlB
dXRoZW50aWNhdG9yIEF0dGVzdGF0aW9uMTQwMgYDVQQDDCtMaXF1aWRHb3YgVGVz
dCBBdHRlc3RhdGlvbiBMZWFmIChURVNULU9OTFkpMFkwEwYHKoZIzj0CAQYIKoZI
zj0DAQcDQgAEJD88HrpjBvzvUdN/om+R1M37z8jae9+3J8N81+lrXOqaItA8ZyxV
muSL/PoLvI0JfkU1OIVChOJTwH6yEIPw/aNCMEAwHQYDVR0OBBYEFPfv6+zPHnf6
/RrixMyYPG3RSKfgMB8GA1UdIwQYMBaAFIv3i9DRLPn8jmvcng4HPlQmcQ9mMAoG
CCqGSM49BAMCA0gAMEUCIFcg6PlcHSaOM3nx/tRg9oi0MJSnnTlkBZDD8ejK6xsG
AiEAxtBWsJmYxfRPVJYbG1Al9t8V3SDP3KCLGABdMymcV0s=
-----END CERTIFICATE-----`;

const LEAF_KEY_PEM = `-----BEGIN EC PRIVATE KEY-----
MHcCAQEEIA2zzJsuLC/6nFC3UeNfESeeEsSx2zKCa2kb8Ij6A17coAoGCCqGSM49
AwEHoUQDQgAEJD88HrpjBvzvUdN/om+R1M37z8jae9+3J8N81+lrXOqaItA8ZyxV
muSL/PoLvI0JfkU1OIVChOJTwH6yEIPw/Q==
-----END EC PRIVATE KEY-----`;

const LEAF_FP = 'd7c604e1de75f7abf29a35efc5c4fde1609ac067156094f9e56dc1c65eff300c';
const ORIGIN = 'http://localhost:5173'; // matches EXPECTED_ORIGINS dev default in biometric.ts

// ---------------------------------------------------------------------------
// Minimal CBOR encoder (self-contained on purpose: the fixture in
// biometricReal.test.ts has its own encoder, and sharing would mean one bug
// blinds both suites — the a2/a3 map-header bug in 1.1.146 proved the point).
// ---------------------------------------------------------------------------
// Recursive alias so arrays (x5c list, COSE values) and map entries both fit;
// the earlier CborEntry[]-only array case made tuples and lists collide.
type CborValue = number | string | Uint8Array | CborValue[] | { map: Array<[CborValue, CborValue]> };
const cborHead = (major: number, n: number): number[] =>
  n < 24 ? [major << 5 | n] : n < 256 ? [major << 5 | 24, n] : [major << 5 | 25, n >> 8, n & 0xff];
const cborUint = (n: number): number[] => cborHead(0, n);
const cborNint = (n: number): number[] => cborHead(1, n); // encodes -1-n
const cborBytes = (b: Uint8Array): number[] => [...cborHead(2, b.length), ...b];
const cborText = (s: string): number[] => {
  const b = [...Buffer.from(s, 'utf8')];
  return [...cborHead(3, s.length), ...b];
};
const cborValue = (v: CborValue): number[] => {
  if (typeof v === 'number') return v >= 0 ? cborUint(v) : cborNint(-1 - v);
  if (typeof v === 'string') return cborText(v);
  if (v instanceof Uint8Array) return cborBytes(v);
  if (Array.isArray(v)) return [...cborHead(4, v.length), ...v.flatMap(cborValue)];
  return [...cborHead(5, v.map.length), ...v.map.flatMap(([k, val]) => [...cborValue(k), ...cborValue(val)])];
};
const cborMap = (entries: Array<[CborValue, CborValue]>): Uint8Array => new Uint8Array(cborValue({ map: entries }));

// ---------------------------------------------------------------------------
// Ceremony fixture pieces
// ---------------------------------------------------------------------------
const rpIdHash = createHash('sha256').update('localhost').digest(); // RP_ID default in biometric.ts

/** COSE EC2 public key (the credential key in authData), from a JWK export. */
function coseEC2Key(publicKey: KeyObject): Uint8Array {
  const jwk = publicKey.export({ format: 'jwk' }) as { x: string; y: string };
  const d = (s: string) => new Uint8Array(Buffer.from(s, 'base64url'));
  return cborMap([
    [1, 2], [3, -7], [-1, 1],
    [-2, d(jwk.x!)], [-3, d(jwk.y!)]
  ]);
}

function authenticatorData(credId: Uint8Array, coseKey: Uint8Array): Uint8Array {
  const head = Buffer.alloc(32 + 1 + 4);
  rpIdHash.copy(head, 0);
  head[32] = 0x41; // UP | AT — same posture as the real fixtures
  head.writeUInt32BE(0, 33);
  const len = Buffer.alloc(2);
  len.writeUInt16BE(credId.length);
  return new Uint8Array(Buffer.concat([head, Buffer.alloc(16), len, Buffer.from(credId), Buffer.from(coseKey)]));
}

describe('Phase 12.3c: signed packed-x5c ceremony through the pin policy', () => {
  const leafCert = new X509Certificate(LEAF_PEM);
  const leafDER = leafCert.raw;
  const caDER = new X509Certificate(CA_PEM).raw;
  const attestationKey = createPrivateKey(LEAF_KEY_PEM); // the ATTESTATION keypair
  const { publicKey: credPub } = generateKeyPairSync('ec', { namedCurve: 'P-256' }); // the CREDENTIAL keypair
  const credId = Buffer.from('x5c-cred-0001', 'utf8');

  /** Packed attestation with x5c: sig over authData||clientDataHash by the LEAF key. */
  function registrationPackedFor(challenge: string): RegistrationResponseJSON {
    const clientDataJSON = Buffer.from(JSON.stringify({ type: 'webauthn.create', challenge, origin: ORIGIN }), 'utf8').toString('base64url');
    const authData = authenticatorData(credId, coseEC2Key(credPub));
    const clientDataHash = createHash('sha256').update(Buffer.from(clientDataJSON, 'base64url')).digest();
    // DER dsaEncoding — simplewebauthn DER-decodes packed sigs (the raw r||s
    // ieee-p1363 form fails its decoder; the lesson from biometricReal.test.ts).
    const sig = cryptoSign('sha256', Buffer.concat([Buffer.from(authData), clientDataHash]), {
      key: attestationKey, dsaEncoding: 'der'
    });
    const attestationObject = cborMap([
      ['fmt', 'packed'],
      ['attStmt', { map: [
        ['alg', -7],
        ['sig', new Uint8Array(sig)],
        ['x5c', [new Uint8Array(leafDER), new Uint8Array(caDER)]]
      ] }],
      ['authData', authData]
    ]);
    return {
      id: credId.toString('base64url'),
      rawId: credId.toString('base64url'),
      type: 'public-key',
      response: {
        clientDataJSON,
        attestationObject: Buffer.from(attestationObject).toString('base64url'),
        transports: ['internal']
      },
      clientExtensionResults: {}
    };
  }

  const verifyWith = (pins: Set<string>, strict: boolean) => {
    const v = new BiometricVerifier(() => 0, undefined, false, pins, strict);
    return { v, run: () => v.registerCredential('alice', registrationPackedFor(v.issueChallenge('alice', 'create').challenge)) };
  };

  test('pinned leaf -> accepted, chain fingerprints + pin-matched recorded', async () => {
    const { v, run } = verifyWith(new Set([LEAF_FP]), true);
    const result = await run();
    // Diagnostic-friendly form: on failure jest prints the reason verbatim
    // (a bare toBe(true) hides WHY the fixture was rejected).
    expect([result.valid, result.reason ?? null]).toEqual([true, null]);
    const trust = v.credentialTrust('alice');
    expect(trust?.trustDecision).toBe('pin-matched');
    expect(trust?.certs?.map(c => c.fingerprintSha256)).toContain(LEAF_FP);
    expect(trust?.fmt).toBe('packed');
  });

  test('STRICT + no pin match -> rejected fail-closed, NOTHING stored', async () => {
    const { v, run } = verifyWith(new Set(['ab'.repeat(32)]), true);
    const result = await run();
    expect(result.valid).toBe(false);
    expect(result.reason ?? '').toContain('Attestation chain rejected');
    expect(v.hasCredential('alice')).toBe(false); // fail BEFORE storing
    expect(v.credentialTrust('alice')).toBeNull();
  });

  test('non-strict + no pin match -> accepted with pinned-miss DISCLOSED', async () => {
    const { v, run } = verifyWith(new Set(['ab'.repeat(32)]), false);
    const result = await run();
    expect(result.valid).toBe(true);
    expect(v.credentialTrust('alice')?.trustDecision).toBe('pinned-miss');
  });

  test('no pins configured -> accepted as unpinned (reported, not enforced)', async () => {
    const { v, run } = verifyWith(new Set(), false);
    const result = await run();
    expect(result.valid).toBe(true);
    expect(v.credentialTrust('alice')?.trustDecision).toBe('unpinned');
    // The chain is still TRANSPARENT even when unenforced.
    expect(v.credentialTrust('alice')?.certs).toHaveLength(2);
  });
});
