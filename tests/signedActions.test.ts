/**
 * Phase 12.2 SignedAction verification tests — the security battery for the
 * envelope path. Each test names the ATTACK it proves is stopped:
 * forgery, tampering, replay, expiry, future-dating, dialect confusion,
 * identity mismatch, and unattributable signatures. The happy path proves
 * signed actions EXECUTE (not just verify) through the same code as REST.
 */
import http from 'http';
import type { AddressInfo } from 'net';
import app from '../src/api/server';
import { globalStore } from '../src/models/Store';
import { globalIdentity } from '../src/core/identity';
import { MobileSigningClient } from '../src/sdk/mobileSigningClient';
import { generateActionKeyPair, signAction } from '../src/sdk/nodeSigner';

describe('SignedAction verification (Phase 12.2)', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    globalStore.addUser({ id: 'alice', name: 'Alice', voiceCredits: 100, reputation: { Roads: 20 }, delegates: {} });
    globalStore.addUser({ id: 'carol', name: 'Carol', voiceCredits: 100, reputation: {}, delegates: {} });
    // 'dave' exists ONLY for the signing-key status test — the unattributable
    // test depends on carol having NO key, and test-order pollution would
    // silently break that invariant (learned the hard way this cycle).
    globalStore.addUser({ id: 'dave', name: 'Dave', voiceCredits: 100, reputation: {}, delegates: {} });
    globalStore.addCommittee({ id: 'Roads-Committee', subject: 'Roads', members: [], thresholdQuorum: 0.05 });
    globalStore.addProposal({
      id: 'p1', title: 'Fix roads', abstract: 'a', detailedSpecs: 's', proposerId: 'alice',
      committeeId: 'Roads-Committee', status: 'ACTIVE_VOTING', milestones: [],
      totalTargetBudget: 1000, currentFunding: 0, tokenSymbol: 'USD', votesFor: 0, votesAgainst: 0, executionPayload: '{}'
    });
    // Alice is VERIFIED so the happy-path vote executes; carol acts as the
    // wrong-session attacker in the identity-mismatch test.
    globalIdentity.createProfile('alice');
    globalIdentity.verifyHuman('alice', 'Biometric');
    globalIdentity.createProfile('carol');

    server = http.createServer(app);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
  });

  /** Register a fresh key for alice and return the SDK + keypair. */
  const enrolledAlice = async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('alice');
    const keys = generateActionKeyPair();
    await sdk.registerSigningKey('alice', keys.publicKeyRawB64url);
    return { sdk, keys };
  };

  test('signing-key status endpoint: false before registration, true after', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('dave');
    expect((await sdk.signingKeyStatus('dave')).registered).toBe(false);
    const keys = generateActionKeyPair();
    await sdk.registerSigningKey('dave', keys.publicKeyRawB64url);
    expect((await sdk.signingKeyStatus('dave')).registered).toBe(true);
  });

  test('happy path: signed vote verifies AND executes (same code as REST)', async () => {
    const { sdk, keys } = await enrolledAlice();
    const action = signAction(sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 2 }), keys.privateKey);
    const ack = await sdk.submitSignedAction(action);
    expect(ack.accepted).toBe(true);
    // Prove EXECUTION, not just verification: the proposal tally moved.
    const p = globalStore.getProposal('p1') as unknown as { votesFor: number };
    expect(p.votesFor).toBe(2);
  });

  test('FORGED payload (flipped after signing) is rejected', async () => {
    const { sdk, keys } = await enrolledAlice();
    const action = signAction(sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), keys.privateKey);
    // Tamper: switch the choice AFTER signing — canonical bytes no longer match.
    const tampered = { ...action, payload: { proposalId: 'p1', choice: 'against', voiceCredits: 1 } };
    await expect(sdk.submitSignedAction(tampered as never)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: 'Signature verification failed' }
    });
  });

  test('signature from a DIFFERENT key than registered is rejected', async () => {
    const { sdk } = await enrolledAlice();
    const attackerKeys = generateActionKeyPair();
    const action = signAction(sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), attackerKeys.privateKey);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: 'Signature verification failed' }
    });
  });

  test('REPLAY: the same envelope cannot be accepted twice', async () => {
    const { sdk, keys } = await enrolledAlice();
    const action = signAction(sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), keys.privateKey);
    expect((await sdk.submitSignedAction(action)).accepted).toBe(true);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('nonce already used') }
    });
  });

  test('EXPIRED envelope (backdated past the replay window) is rejected', async () => {
    const { sdk, keys } = await enrolledAlice();
    const unsigned = sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 });
    const stale = { ...unsigned, issuedAt: Date.now() - 10 * 60 * 1000 };
    const action = signAction(stale, keys.privateKey);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('Envelope expired') }
    });
  });

  test('FUTURE-dated envelope (clock-skew abuse) is rejected', async () => {
    const { sdk, keys } = await enrolledAlice();
    const unsigned = sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 });
    const future = { ...unsigned, issuedAt: Date.now() + 10 * 60 * 1000 };
    const action = signAction(future, keys.privateKey);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('Envelope issuedAt is in the future') }
    });
  });

  test('INCOMPATIBLE contract dialect (2.x envelope) is rejected', async () => {
    const { sdk, keys } = await enrolledAlice();
    const unsigned = { ...sdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), contractVersion: '2.0' };
    const action = signAction(unsigned, keys.privateKey);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('Incompatible contractVersion') }
    });
  });

  test('IDENTITY MISMATCH: a validly signed envelope from another identity is not submittable through your session', async () => {
    const { sdk: aliceSdk, keys } = await enrolledAlice();
    const action = signAction(aliceSdk.buildSignedAction('vote', 'alice', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), keys.privateKey);
    // Carol submits Alice's perfectly valid envelope with CAROL's token.
    const carolSdk = new MobileSigningClient(baseUrl);
    await carolSdk.login('carol');
    await expect(carolSdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 403,
      body: { accepted: false, reason: 'Token identity does not match the envelope signer' }
    });
  });

  test('unattributable action (no registered key) is rejected', async () => {
    const sdk = new MobileSigningClient(baseUrl);
    await sdk.login('carol'); // carol never registered a signing key
    const keys = generateActionKeyPair();
    const action = signAction(sdk.buildSignedAction('vote', 'carol', { proposalId: 'p1', choice: 'for', voiceCredits: 1 }), keys.privateKey);
    await expect(sdk.submitSignedAction(action)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('No signing key registered') }
    });
  });

  test('delegate/revoke_delegation/endorse execute through the signed path', async () => {
    const { sdk, keys } = await enrolledAlice();
    const delegate = signAction(sdk.buildSignedAction('delegate', 'alice', { subject: 'Roads', delegateeId: 'carol' }), keys.privateKey);
    expect((await sdk.submitSignedAction(delegate)).accepted).toBe(true);
    expect((globalStore.getUser('alice') as unknown as { delegates: Record<string, string> }).delegates.Roads).toBe('carol');

    const revoke = signAction(sdk.buildSignedAction('revoke_delegation', 'alice', { subject: 'Roads' }), keys.privateKey);
    expect((await sdk.submitSignedAction(revoke)).accepted).toBe(true);
    expect((globalStore.getUser('alice') as unknown as { delegates: Record<string, string> }).delegates.Roads).toBeUndefined();

    const endorse = signAction(sdk.buildSignedAction('endorse', 'alice', { targetUserId: 'carol' }), keys.privateKey);
    expect((await sdk.submitSignedAction(endorse)).accepted).toBe(true);
  });

  test('malformed payloads fail with exact reasons (never execute)', async () => {
    const { sdk, keys } = await enrolledAlice();
    const badVote = signAction(sdk.buildSignedAction('vote', 'alice', { nonsense: true }), keys.privateKey);
    await expect(sdk.submitSignedAction(badVote)).rejects.toMatchObject({
      status: 400,
      body: { accepted: false, reason: expect.stringContaining('vote payload requires proposalId') }
    });
  });
});
