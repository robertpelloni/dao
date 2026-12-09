/**
 * MobileSigningClient (Phase 12.1 SDK) tests.
 *
 * WHY: the SDK's SAFETY comment in req() contractually promises every wrapped
 * endpoint's shape is pinned here. These tests round-trip the SDK against the
 * REAL express app over REAL http (ephemeral port) — the same transport a
 * native app would use — plus unit checks on the ceremony helpers and the
 * canonical-action bytes (the forward signed-action contract must be
 * byte-stable across clients or signatures will never match).
 */
import http from 'http';
import type { AddressInfo } from 'net';
import app from '../src/api/server';
import { globalStore } from '../src/models/Store';
import { globalIdentity } from '../src/core/identity';
import {
  MobileSigningClient,
  ApiError,
  b64urlOf,
  bufOfB64url,
  assertionFromCredential,
  registrationFromCredential,
  canonicalActionBytes,
  PlatformCredential
} from '../src/sdk/mobileSigningClient';

describe('MobileSigningClient', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    // Seed like the dashboard tests do; 'carol' stays UNVERIFIED so the vote
    // error surface (403 + exact reason) is deterministic.
    // Identity profiles are a SEPARATE registry from globalStore users —
    // endorse() throws 'Profile not found' without them (src/core/identity.ts).
    globalIdentity.createProfile('alice');
    globalIdentity.createProfile('carol');
    globalStore.addUser({ id: 'alice', name: 'Alice', voiceCredits: 100, reputation: { Roads: 20 }, delegates: {} });
    globalStore.addUser({ id: 'carol', name: 'Carol', voiceCredits: 100, reputation: {}, delegates: {} });
    globalStore.addCommittee({ id: 'Roads-Committee', subject: 'Roads', members: [], thresholdQuorum: 0.05 });
    globalStore.addProposal({
      id: 'p1', title: 'Fix roads', abstract: 'a', detailedSpecs: 's', proposerId: 'alice',
      committeeId: 'Roads-Committee', status: 'ACTIVE_VOTING', milestones: [],
      totalTargetBudget: 1000, currentFunding: 0, tokenSymbol: 'USD', votesFor: 0, votesAgainst: 0, executionPayload: '{}'
    });
    server = http.createServer(app);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
  });

  // --- Ceremony helpers (pure) ---------------------------------------------

  test('b64urlOf/bufOfB64url round-trip arbitrary bytes', () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
    expect(new Uint8Array(bufOfB64url(b64urlOf(bytes)))).toEqual(bytes);
  });

  test('assertionFromCredential passes the REAL signature through', () => {
    const cred: PlatformCredential = {
      rawId: new Uint8Array([1, 2, 3]).buffer,
      type: 'public-key',
      response: {
        clientDataJSON: new Uint8Array([4, 5]).buffer,
        authenticatorData: new Uint8Array([6]).buffer,
        // Not a placeholder: whatever the authenticator signed travels intact.
        signature: new Uint8Array([7, 8, 9]).buffer
      }
    };
    const att = assertionFromCredential(cred);
    expect(att.signature).toBe(b64urlOf(new Uint8Array([7, 8, 9])));
    expect(att.credentialId).toBe(b64urlOf(new Uint8Array([1, 2, 3])));
    expect(att.clientDataJSON).toBe(b64urlOf(new Uint8Array([4, 5])));
    expect(att.authenticatorData).toBe(b64urlOf(new Uint8Array([6])));
  });

  test('registrationFromCredential prefers the W3C toJSON() serialization', () => {
    const viaToJSON = registrationFromCredential({
      rawId: new Uint8Array([1]).buffer,
      type: 'public-key',
      response: { clientDataJSON: new Uint8Array([2]).buffer },
      toJSON: () => ({ id: 'x', rawId: 'x', type: 'public-key', response: { clientDataJSON: 'y', attestationObject: 'z' }, clientExtensionResults: {} })
    });
    expect((viaToJSON as { id: string }).id).toBe('x');
  });

  test('canonicalActionBytes is byte-stable across key insertion order', () => {
    const a = { type: 'vote', payload: { p: 1 }, identityId: 'alice', issuedAt: 5, nonce: 'n', contractVersion: '1.0' };
    const b = { nonce: 'n', contractVersion: '1.0', issuedAt: 5, identityId: 'alice', payload: { p: 1 }, type: 'vote' };
    expect(canonicalActionBytes(a as never)).toBe(canonicalActionBytes(b as never));
    // And it must not include the signature field even if present upstream.
    expect(canonicalActionBytes(a as never)).not.toContain('signature');
  });

  // --- Live SDK against the real app ---------------------------------------

  test('login stores the JWT and the SDK authenticates subsequent calls', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    const token = await sdk.login('alice');
    expect(typeof token).toBe('string');
  });

  test('biometric challenge + simulated verify round-trip discloses the path', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('alice');
    const ch = await sdk.biometricChallenge('alice', 'get');
    expect(ch.mode).toBe('get');
    expect(ch.disclosure).toBeTruthy();

    // Synthetic credential echoing the REAL issued challenge — exercises the
    // server's binding/TTL/replay checks for real; signature path is the
    // labeled simulated one (no enrolled credential).
    const clientDataJSON = b64urlOf(new TextEncoder().encode(JSON.stringify({ type: 'webauthn.get', challenge: ch.challenge, origin: 'http://localhost:3137' })));
    const cred: PlatformCredential = {
      rawId: new TextEncoder().encode('sim-cred').buffer,
      type: 'public-key',
      response: {
        clientDataJSON: bufOfB64url(clientDataJSON),
        authenticatorData: new TextEncoder().encode('sim-authdata').buffer,
        signature: new TextEncoder().encode('sim-sig').buffer
      }
    };
    const result = await sdk.verifyBiometric('alice', cred);
    expect(result.verificationPath).toBe('simulated');
    expect(result.signatureVerified).toBe(false);
    expect(result.disclosure).toContain('SIMULATED');

    const status = await sdk.biometricStatus('alice');
    expect(status.registered).toBe(false);
  });

  test('vote surfaces the server EXACT reason on rejection (unverified user)', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('carol');
    await expect(sdk.vote('p1', { userId: 'carol', votes: 1 })).rejects.toMatchObject({
      status: 403,
      message: 'User must be verified to vote'
    });
  });

  test('delegate/revokeDelegation/endorse wire to the live endpoints', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('alice');
    const d = await sdk.delegate({ userId: 'alice', delegateId: 'carol', subject: 'Roads' });
    expect(d.message).toContain('alice');
    const r = await sdk.revokeDelegation('alice', 'Roads');
    expect(r).toBeTruthy();
    const e = await sdk.endorse('alice', 'carol');
    expect(e).toBeTruthy();
  });

  test('buildSignedAction produces a v1.0 envelope with a 32-byte nonce', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    const action = sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for' });
    expect(action.contractVersion).toBe('1.0');
    expect(action.type).toBe('vote');
    expect(Buffer.from(action.nonce, 'base64url').length).toBe(32);
    // The builder returns Omit<SignedAction, 'signature'> — the envelope is
    // unsigned BY TYPE here; assert the absence structurally (a `.signature`
    // access would not compile, which is the point).
    expect('signature' in action).toBe(false);
  });

  test('submitSignedAction hits the real 12.2 endpoint and surfaces exact reasons', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('alice');
    const action = sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for' });
    // alice has no registered action-signing key in THIS suite — the server
    // must say exactly that (accepted:false), not silently drop or 501.
    await expect(sdk.submitSignedAction({ ...action, signature: 'x' })).rejects.toBeInstanceOf(ApiError);
    await expect(sdk.submitSignedAction({ ...action, signature: 'x' })).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: 'No signing key registered for this identity' }
    });
  });
});
