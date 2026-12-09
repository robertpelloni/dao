/**
 * Phase 12.0 REAL WebAuthn verification tests.
 *
 * WHY HAND-BUILT VECTORS: verifyRegistrationResponse/verifyAuthenticationResponse
 * need real ceremony bytes — attestationObject (CBOR), authenticatorData
 * (fixed binary layout), and a real ES256 signature over
 * authenticatorData || sha256(clientDataJSON). Browser virtual authenticators
 * (CDP WebAuthn domain) would work too but drag a whole browser into unit
 * tests. Instead we assemble the exact wire bytes here with Node crypto: a
 * real P-256 keypair signs real data. If these pass, the cryptographic path
 * is genuinely exercised end-to-end — including forged-signature REJECTION,
 * the exact threat the Phase 10 disclosure said was uncovered.
 */
import { createHash, generateKeyPairSync, KeyObject, sign as cryptoSign } from 'crypto';
import { BiometricVerifier } from '../src/core/biometric';
import type { RegistrationResponseJSON } from '@simplewebauthn/server';

// ---------------------------------------------------------------------------
// Minimal CBOR encoder — just the subset the WebAuthn wire format needs:
// unsigned/negative ints, byte strings, text strings, and count-delimited maps.
// (~40 lines instead of a test-only dependency.) Major types per RFC 8949 §3.
// ---------------------------------------------------------------------------
function cborUint(n: number): number[] {
  if (n < 24) return [n];
  if (n < 256) return [0x18, n];
  if (n < 65536) return [0x19, (n >> 8) & 0xff, n & 0xff];
  throw new Error('cbormUint: too large for this fixture encoder');
}
function cborNint(n: number): number[] {
  // Negative: major type 1 stores (-1 - n), so -7 encodes as value 6.
  return cborUint(0x20 | 0).slice(0, 0).concat(((): number[] => {
    const v = -1 - n;
    return v < 24 ? [0x20 | v] : [0x38, v];
  })());
}
function cborBytes(b: Uint8Array): number[] {
  const head = b.length < 24 ? [0x40 | b.length] : [0x58, b.length]; // major 2
  return [...head, ...b];
}
function cborText(s: string): number[] {
  const bytes = [...Buffer.from(s, 'utf8')];
  const head = bytes.length < 24 ? [0x60 | bytes.length] : [0x78, bytes.length]; // major 3
  return [...head, ...bytes];
}
type CborMapEntry = [key: number[] | string, value: unknown];
function cborMap(entries: CborMapEntry[]): number[] {
  const out = [...(entries.length < 24 ? [0xa0 | entries.length] : [0xb8, entries.length])]; // major 5
  for (const [k, v] of entries) {
    out.push(...(typeof k === 'string' ? cborText(k) : k));
    out.push(...encode(v));
  }
  return out;
}
function encode(v: unknown): number[] {
  if (typeof v === 'number') return Number.isInteger(v) && v >= 0 ? cborUint(v) : cborNint(v);
  if (v instanceof Uint8Array) return cborBytes(v);
  if (typeof v === 'string') return cborText(v);
  if (Array.isArray(v)) return v.flatMap(encode);
  if (v && typeof v === 'object') {
    // COSE keys use integer keys; attestationObject uses text keys — CborMapEntry
    // carries the pre-encoded key form for exactly this reason.
    return cborMap(Object.entries(v).map(([k, val]) => [
      /^-?\d+$/.test(k) ? cborUintOrNint(Number(k)) : k, val
    ] as CborMapEntry));
  }
  throw new Error('cbor: unsupported type ' + typeof v);
}
function cborUintOrNint(n: number): number[] {
  return n >= 0 ? cborUint(n) : cborNint(n);
}

// ---------------------------------------------------------------------------
// WebAuthn binary helpers
// ---------------------------------------------------------------------------
const RP_ID = 'localhost';
const ORIGIN = 'http://localhost:5173';
const rpIdHash = createHash('sha256').update(RP_ID).digest(); // 32 bytes

/** COSE EC2/P-256 public key encoding (RFC 8152 §13.1.1): {1:2, 3:-7, -1:1, -2:x, -3:y}. */
function coseEC2Key(publicKey: KeyObject): Uint8Array {
  const jwk = publicKey.export({ format: 'jwk' }) as { x: string; y: string };
  return new Uint8Array(cborMap([
    [cborUint(1), 2],           // kty: EC2
    [cborUint(3), -7],          // alg: ES256
    [cborUintOrNint(-1), 1],    // crv: P-256
    [cborUintOrNint(-2), new Uint8Array(Buffer.from(jwk.x, 'base64url'))],
    [cborUintOrNint(-3), new Uint8Array(Buffer.from(jwk.y, 'base64url'))]
  ]));
}

/**
 * authenticatorData = rpIdHash(32) || flags(1) || counter(4 BE)
 * [|| attestedCredentialData when the AT flag is set].
 * attestedCredentialData = aaguid(16) || credIdLen(2 BE) || credId || COSE key.
 */
function authenticatorData(opts: { flags: number; counter: number; credId?: Uint8Array; coseKey?: Uint8Array }): Uint8Array {
  const head = Buffer.alloc(32 + 1 + 4);
  rpIdHash.copy(head, 0);
  head[32] = opts.flags;
  head.writeUInt32BE(opts.counter, 33);
  if (opts.credId && opts.coseKey) {
    const aaguid = Buffer.alloc(16); // zeros — fmt:'none' has no AAGUID story
    const len = Buffer.alloc(2);
    len.writeUInt16BE(opts.credId.length);
    return new Uint8Array(Buffer.concat([head, aaguid, len, opts.credId, Buffer.from(opts.coseKey)]));
  }
  return new Uint8Array(head);
}

/** ES256 assertion signature in ASN.1 DER form — the format WebAuthn
 *  authenticators actually return on the wire (simplewebauthn DER-decodes it;
 *  raw r||s from dsaEncoding:'ieee-p1363' fails its decoder with 'Too big
 *  integer' / 'End of input' — learned the hard way). */
function signES256(data: Buffer, privateKey: KeyObject): string {
  const sig = cryptoSign('sha256', data, { key: privateKey, dsaEncoding: 'der' });
  return sig.toString('base64url');
}

const b64urlJSON = (obj: unknown) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');

// ---------------------------------------------------------------------------
// Fixtures: one real P-256 credential, registered then used to assert.
// ---------------------------------------------------------------------------
describe('Phase 12.0 real WebAuthn verification', () => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  // Buffer (not bare Uint8Array): Buffer.toString('base64url') carries the
  // encoding argument TS's Uint8Array.toString() signature does not have.
  const credId = Buffer.from('real-cred-0001', 'utf8');

  // Registration ceremony bytes -------------------------------------------------
  // Parameterized by the issued challenge: issueChallenge() mints a RANDOM
  // nonce per ceremony, and the verifier binds clientData.challenge to it —
  // a fixture with a constant challenge can never satisfy that check (this
  // exact mistake failed all 7 real-path tests once).
  function registrationFor(challenge: string): RegistrationResponseJSON {
    const clientDataJSON = b64urlJSON({ type: 'webauthn.create', challenge, origin: ORIGIN });
    const authData = authenticatorData({ flags: 0x41, counter: 0, credId, coseKey: coseEC2Key(publicKey) });
    const attestationObject = Buffer.from(cborMap([
      ['fmt', 'none'],
      ['attStmt', {}],
      ['authData', authData]
    ]));
    return {
      id: credId.toString('base64url'),
      rawId: credId.toString('base64url'),
      type: 'public-key',
      response: {
        clientDataJSON,
        attestationObject: attestationObject.toString('base64url'),
        transports: ['internal']
      },
      clientExtensionResults: {}
    };
  }

  // Assertion ceremony bytes ----------------------------------------------------
  function assertionFor(challenge: string, opts: { counter?: number; tamper?: 'signature' | 'authdata' } = {}) {
    const clientDataJSON = b64urlJSON({ type: 'webauthn.get', challenge, origin: ORIGIN });
    const authData = authenticatorData({ flags: 0x05, counter: opts.counter ?? 1 });
    const signed = Buffer.concat([Buffer.from(authData), createHash('sha256').update(Buffer.from(clientDataJSON, 'base64url')).digest()]);
    let signature = signES256(signed, privateKey);
    if (opts.tamper === 'signature') {
      const raw = Buffer.from(signature, 'base64url');
      raw[0] = (raw[0] ?? 0) ^ 0xff; // flip bits in r — a forged signature
      signature = raw.toString('base64url');
    }
    let authDataOut = authData;
    if (opts.tamper === 'authdata') {
      authDataOut = new Uint8Array(authData);
      authDataOut[33] = (authDataOut[33] ?? 0) ^ 0xff; // corrupt the counter bytes post-signing
    }
    return {
      credentialId: credId.toString('base64url'),
      clientDataJSON,
      authenticatorData: Buffer.from(authDataOut).toString('base64url'),
      signature
    };
  }

  // A fresh verifier per test, with a clock we control and the singleton's
  // default in-memory credential store.
  const makeVerifier = () => {
    let now = 0;
    const v = new BiometricVerifier(() => now);
    return { v, advance: (ms: number) => { now += ms; } };
  };

  test('registration: real create() ceremony stores the credential and reports real verification', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    const result = await v.registerCredential('alice', registrationFor(rc.challenge));
    expect(result.valid).toBe(true);
    expect(result.signatureVerified).toBe(true);
    expect(result.verificationPath).toBe('webauthn');
    expect(result.disclosure).toContain('enrolled');
  });

  test('Phase 12.3: attestation trust metadata is captured and reported honestly', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    const trust = v.credentialTrust('alice');
    // The fixture ceremony carries flags 0x41 (UP + AT) — no UV — so the
    // metadata must say EXACTLY that, not a flattering story.
    expect(trust).not.toBeNull();
    expect(trust?.fmt).toBe('none');
    expect(trust?.userVerified).toBe(false);
    expect(trust?.backedUp).toBe(false);
    // Unenrolled identities report nothing.
    expect(v.credentialTrust('nobody')).toBeNull();
    // The disclosure states the ACTIVE posture, not a hardcoded promise.
    expect((await v.verify('alice', assertionFor(v.issueChallenge('alice', 'get').challenge))).disclosure)
      .toContain('NOT enforced');
  });

  test('Phase 12.3: UV enforcement option rejects a UP-only ceremony with a clear reason', async () => {
    // Positional ctor args: (now, credentials, requireUV). Passing undefined
    // keeps the default in-memory store.
    const v = new BiometricVerifier(() => 0, undefined, true);
    const rc = v.issueChallenge('alice', 'create');
    const result = await v.registerCredential('alice', registrationFor(rc.challenge));
    expect(result.valid).toBe(false);
    // The rejection must be EXPLAINED (our NEVER-THROWS contract), naming the
    // verification failure — never a silent boolean.
    expect(result.reason ?? '').toContain('verification');
    // Nothing may be enrolled behind a failed ceremony.
    expect(v.hasCredential('alice')).toBe(false);
  });

  test('assertion on an enrolled credential: signature verified FOR REAL', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    const c = v.issueChallenge('alice', 'get');
    const result = await v.verify('alice', assertionFor(c.challenge));
    expect(result.valid).toBe(true);
    expect(result.signatureVerified).toBe(true);
    expect(result.verificationPath).toBe('webauthn');
    expect(result.disclosure).toContain('REAL');
  });

  test('FORGED signature is rejected — the Phase 10 uncovered threat is now covered', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    const c = v.issueChallenge('alice', 'get');
    const result = await v.verify('alice', assertionFor(c.challenge, { tamper: 'signature' }));
    expect(result.valid).toBe(false);
    expect(result.signatureVerified).toBe(false);
  });

  test('authenticatorData tampered after signing is rejected', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    const c = v.issueChallenge('alice', 'get');
    const result = await v.verify('alice', assertionFor(c.challenge, { tamper: 'authdata' }));
    expect(result.valid).toBe(false);
  });

  test('assertion signed by a DIFFERENT key (stolen credential id, own key) is rejected', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    const c = v.issueChallenge('alice', 'get');
    const att = assertionFor(c.challenge);
    // Re-sign with the attacker's key, keeping everything else identical.
    const other = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const clientDataHash = createHash('sha256').update(Buffer.from(att.clientDataJSON, 'base64url')).digest();
    const signed = Buffer.concat([Buffer.from(att.authenticatorData, 'base64url'), clientDataHash]);
    att.signature = cryptoSign('sha256', signed, { key: other.privateKey, dsaEncoding: 'der' }).toString('base64url');
    const result = await v.verify('alice', att);
    expect(result.valid).toBe(false);
  });

  test('counter rollback (cloned authenticator) is rejected', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    await v.registerCredential('alice', registrationFor(rc.challenge));
    // First assertion advances the counter to 1.
    const c1 = v.issueChallenge('alice', 'get');
    const first = await v.verify('alice', assertionFor(c1.challenge, { counter: 1 }));
    expect(first.valid).toBe(true);
    // A clone replaying counter=0 must fail even with a valid signature.
    const c2 = v.issueChallenge('alice', 'get');
    const result = await v.verify('alice', assertionFor(c2.challenge, { counter: 0 }));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('counter');
  });

  test('unenrolled credential keeps the labeled SIMULATED path (demo UX preserved)', async () => {
    const { v } = makeVerifier();
    const c = v.issueChallenge('alice', 'get');
    const result = await v.verify('alice', assertionFor(c.challenge));
    // Different credentialId than the enrolled fixture? No — same id, but we
    // never registered on THIS verifier instance, so it must take the
    // simulated path and say so.
    expect(result.valid).toBe(true);
    expect(result.signatureVerified).toBe(false);
    expect(result.verificationPath).toBe('simulated');
    expect(result.disclosure).toContain('SIMULATED');
  });

  test('registration requires a create-mode challenge (mode binding)', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'get'); // wrong mode on purpose
    const result = await v.registerCredential('alice', registrationFor(rc.challenge));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('create');
  });

  test('registration replay: the same create ceremony cannot enroll twice', async () => {
    const { v } = makeVerifier();
    const rc = v.issueChallenge('alice', 'create');
    expect((await v.registerCredential('alice', registrationFor(rc.challenge))).valid).toBe(true);
    const result = await v.registerCredential('alice', registrationFor(rc.challenge));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('already used');
  });
});
