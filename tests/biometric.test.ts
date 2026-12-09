import { BiometricVerifier } from '../src/core/biometric';

/**
 * Biometric ceremony tests.
 *
 * WHY: this module's real work is challenge binding + replay protection —
 * the parts a production WebAuthn verifier and this PoC share. These tests
 * pin the THREAT MODEL COVERED: replayed/expired/reused challenges, cross-user
 * confusion, wrong ceremony types, malformed payloads. The simulated
 * signature step is asserted to stay honestly disclosed.
 */
describe('BiometricVerifier', () => {
  const b64url = (obj: unknown) => Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');

  const attestationFor = (challenge: string, type = 'webauthn.get') => ({
    credentialId: 'cred-1',
    clientDataJSON: b64url({ type, challenge, origin: 'http://localhost:5173' }),
    authenticatorData: Buffer.from('auth-data').toString('base64url'),
    signature: Buffer.from('sig').toString('base64url')
  });

  test('happy path: issued challenge + matching attestation validates and discloses the stub', async () => {
    let now = 1000;
    const v = new BiometricVerifier(() => now);
    const c = v.issueChallenge('alice');
    const result = await v.verify('alice', attestationFor(c.challenge));
    expect(result.valid).toBe(true);
    expect(result.signatureVerified).toBe(false); // honest: signature not really verified
    expect(result.disclosure).toContain('SIMULATED');
  });

  test('single-use: the same attestation cannot verify twice (replay rejected)', async () => {
    const v = new BiometricVerifier(() => 0);
    const c = v.issueChallenge('alice');
    const att = attestationFor(c.challenge);
    expect((await v.verify('alice', att)).valid).toBe(true);
    const replay = await v.verify('alice', att);
    expect(replay.valid).toBe(false);
    expect(replay.reason).toContain('already used');
  });

  test('expired challenge is rejected and cleared', async () => {
    let now = 0;
    const v = new BiometricVerifier(() => now);
    const c = v.issueChallenge('alice');
    now = 2 * 60 * 1000 + 1; // past the 2-minute TTL
    const result = await v.verify('alice', attestationFor(c.challenge));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('expired');
  });

  test('challenge mismatch is rejected (attestation must echo the issued challenge)', async () => {
    const v = new BiometricVerifier(() => 0);
    v.issueChallenge('alice');
    const result = await v.verify('alice', attestationFor('some-other-challenge'));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('mismatch');
  });

  test('a new issue invalidates the previous challenge (cross-issue replay)', async () => {
    const v = new BiometricVerifier(() => 0);
    const first = v.issueChallenge('alice');
    v.issueChallenge('alice'); // second issue supersedes
    const result = await v.verify('alice', attestationFor(first.challenge));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('mismatch');
  });

  test('challenges are bound to their user', async () => {
    const v = new BiometricVerifier(() => 0);
    const c = v.issueChallenge('alice');
    const result = await v.verify('mallory', attestationFor(c.challenge));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('No outstanding');
  });

  test('wrong ceremony type is rejected (confused-deputy protection)', async () => {
    const v = new BiometricVerifier(() => 0);
    const c = v.issueChallenge('alice');
    const result = await v.verify('alice', attestationFor(c.challenge, 'webauthn.create'));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('ceremony type');
  });

  test('malformed payloads fail with exact reasons, never throw', async () => {
    const v = new BiometricVerifier(() => 0);
    const c = v.issueChallenge('alice');
    const good = attestationFor(c.challenge);

    // (await ...).reason — the parens matter: await binds looser than member
    // access, so `await v.verify(...).reason` would read a property OFF the Promise.
    expect((await v.verify('alice', null as never)).reason).toContain('must be an object');
    expect((await v.verify('alice', { ...good, credentialId: '' })).reason).toContain('credentialId');
    expect((await v.verify('alice', { ...good, clientDataJSON: '' })).reason).toContain('clientDataJSON');
    expect((await v.verify('alice', { ...good, authenticatorData: '' })).reason).toContain('authenticatorData');
    expect((await v.verify('alice', { ...good, signature: '' })).reason).toContain('signature');
    expect((await v.verify('alice', { ...good, clientDataJSON: '!!!not-base64url-json!!!' })).reason).toContain('not valid base64url');

    // None of the failures may have consumed the challenge — it must still work.
    expect((await v.verify('alice', good)).valid).toBe(true);
  });

  test('verify without an outstanding challenge fails cleanly', async () => {
    const v = new BiometricVerifier(() => 0);
    const result = await v.verify('alice', attestationFor('anything'));
    expect(result.valid).toBe(false);
    expect(result.reason).toContain('No outstanding');
    expect(result.signatureVerified).toBe(false);
    expect(result.disclosure).toBeTruthy();
  });
});
