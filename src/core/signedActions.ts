/**
 * SignedActionVerifier — Phase 12.2 server-side verification of SignedAction
 * envelopes (src/contracts/signing.ts v1.0).
 *
 * WHAT THIS PROVES WHEN IT PASSES: the action bytes were signed by the
 * identity's registered action-signing key, recently, exactly once, under a
 * contract version both sides speak. That is the non-repudiation story for
 * governance actions — stronger than bearer-JWT alone (a stolen token acts; a
 * signed envelope proves WHICH key authorized it).
 *
 * SIGNATURE SCHEME: Ed25519 (RFC 8032), NOT the WebAuthn ES256 from the
 * biometric stack — deliberate, after the ES256 DER-vs-raw lesson (HANDOFF,
 * 1.1.140): Ed25519 signatures are a flat 64 bytes with zero encoding
 * ambiguity, and Node's crypto verifies them natively. The action key is an
 * IDENTITY key (held by the app's signer), distinct from the DEVICE key the
 * WebAuthn ceremony enrolls — losing a phone must not burn the identity key.
 *
 * REPLAY DEFENSE (three layers):
 *   1. nonce is single-use — burned on first ACCEPTANCE (a rejected action
 *      does not burn its nonce: the client may fix and resubmit the same
 *      envelope only if it was never accepted... note a tampered envelope has
 *      a DIFFERENT canonical hash but may reuse a nonce — we still reject the
 *      nonce reuse, which is exactly right: one nonce, one acceptance).
 *   2. issuedAt must fall inside the replay window (default 5 min).
 *   3. contractVersion must match what this server verifies (1.x).
 *
 * STORAGE BOUNDARY: key registry + nonce set are in-memory (PoC persistence,
 * same disclosure as the biometric store — restart forgives nonces but ALSO
 * drops keys, so a restart cannot widen the attack surface silently).
 * Both are injectable for tests.
 */
import { createPublicKey, verify as cryptoVerify, KeyObject } from 'crypto';
import {
  MOBILE_SIGNING_CONTRACT_VERSION,
  SignedAction,
  SignedActionType,
  canonicalActionBytes
} from '../contracts/signing';

/** Raw 32-byte Ed25519 public key (base64url) per identity.
 *  ArrayBufferLike backing is fine: the only consumer wraps it via Buffer.from,
 *  which accepts either (unlike simplewebauthn's stricter keys in biometric.ts). */
export interface SigningKeyRecord {
  userId: string;
  publicKeyRaw: Uint8Array<ArrayBufferLike>;
  createdAt: number;
}

export interface SigningKeyStore {
  get(userId: string): SigningKeyRecord | undefined;
  put(record: SigningKeyRecord): void;
}

class MemorySigningKeyStore implements SigningKeyStore {
  private map = new Map<string, SigningKeyRecord>();
  get(userId: string) { return this.map.get(userId); }
  put(record: SigningKeyRecord) { this.map.set(record.userId, record); }
}

export type SignedActionVerdict =
  | { ok: true }
  | { ok: false; reason: string };

// ASN.1 SPKI prefix for id-Ed25519 public keys (RFC 8410 §7): the fixed
// 12 bytes 302a300506032b6570032100 that precede the 32 raw key bytes in a
// DER SubjectPublicKeyInfo. Pinned BY CONSTRUCTION — a wrong prefix yields a
// key that verifies nothing, so tests would go red immediately.
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');

/** Wrap a raw 32-byte Ed25519 public key into a Node KeyObject. */
export function ed25519KeyFromRaw(raw: Uint8Array): KeyObject {
  return createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(raw)]),
    format: 'der',
    type: 'spki'
  });
}

const REPLAY_WINDOW_MS = 5 * 60 * 1000;
const NONCE_RETENTION_MS = 24 * 60 * 60 * 1000; // keep burned nonces well past the window

export class SignedActionVerifier {
  // Burned nonces -> expiry timestamp for pruning. A Set would leak forever.
  private usedNonces = new Map<string, number>();

  constructor(
    private now: () => number = () => Date.now(),
    private keys: SigningKeyStore = new MemorySigningKeyStore(),
    private replayWindowMs: number = REPLAY_WINDOW_MS
  ) {}

  /** Register (or rotate) an identity's action-signing key. Raw 32 bytes. */
  registerSigningKey(userId: string, publicKeyRaw: Uint8Array): SignedActionVerdict {
    if (publicKeyRaw.length !== 32) {
      return { ok: false, reason: 'Ed25519 public keys are exactly 32 bytes' };
    }
    // Reject garbage keys at registration, not at first verification.
    try {
      ed25519KeyFromRaw(publicKeyRaw);
    } catch {
      return { ok: false, reason: 'Not a valid Ed25519 public key' };
    }
    this.keys.put({ userId, publicKeyRaw, createdAt: this.now() });
    return { ok: true };
  }

  hasSigningKey(userId: string): boolean {
    return this.keys.get(userId) !== undefined;
  }

  /**
   * Verify an envelope end to end. NEVER THROWS — every rejection carries its
   * exact reason (the API contract's 400 style).
   */
  verify(action: SignedAction<unknown>): SignedActionVerdict {
    // Structural checks first — malformed envelopes must not touch state.
    if (!action || typeof action !== 'object') return { ok: false, reason: 'Envelope must be an object' };
    if (!action.type || !['vote', 'delegate', 'revoke_delegation', 'endorse'].includes(action.type as SignedActionType)) {
      return { ok: false, reason: `Unknown action type "${String(action.type)}"` };
    }
    if (!action.identityId) return { ok: false, reason: 'identityId is required' };
    if (!action.nonce) return { ok: false, reason: 'nonce is required' };
    if (!action.signature) return { ok: false, reason: 'signature is required' };
    if (typeof action.issuedAt !== 'number') return { ok: false, reason: 'issuedAt (epoch ms) is required' };

    // Contract dialect: a 2.x client's envelope is a different language.
    const major = String(action.contractVersion ?? '').split('.')[0];
    if (major !== MOBILE_SIGNING_CONTRACT_VERSION.split('.')[0]) {
      return { ok: false, reason: `Incompatible contractVersion "${String(action.contractVersion)}" — this server verifies ${MOBILE_SIGNING_CONTRACT_VERSION}` };
    }

    // Replay layer 2: freshness.
    const age = this.now() - action.issuedAt;
    if (age > this.replayWindowMs) {
      return { ok: false, reason: `Envelope expired (${Math.round(age / 1000)}s old, window is ${this.replayWindowMs / 1000}s)` };
    }
    // A future-dated envelope is just an expired one in reverse — clock-skew
    // tolerance of one window, no more.
    if (age < -this.replayWindowMs) {
      return { ok: false, reason: 'Envelope issuedAt is in the future' };
    }

    // Replay layer 1: single-use nonce. Checked BEFORE signature so a forged
    // spam flood cannot burn honest clients' nonces (an attacker who cannot
    // produce a valid signature must not be able to poison the nonce space —
    // burning only on acceptance would let them pre-burn; burning here on
    // REJECTION would let them grief. So: burn on ACCEPTANCE only, and check
    // duplicates here. The signature check below still gates acceptance.)
    if (this.usedNonces.has(action.nonce)) {
      return { ok: false, reason: 'nonce already used (replay rejected)' };
    }

    // Key lookup: unknown identity = unsigned action is unattributable.
    const record = this.keys.get(action.identityId);
    if (!record) {
      return { ok: false, reason: 'No signing key registered for this identity' };
    }

    // Signature over the pinned canonical bytes (deep-sorted JSON, no signature field).
    const bytes = canonicalActionBytes(action);
    let valid = false;
    try {
      valid = cryptoVerify(null, Buffer.from(bytes, 'utf8'), ed25519KeyFromRaw(record.publicKeyRaw), Buffer.from(action.signature, 'base64url'));
    } catch {
      return { ok: false, reason: 'Signature is not valid base64url Ed25519 material' };
    }
    if (!valid) {
      return { ok: false, reason: 'Signature verification failed' };
    }

    // All checks passed — burn the nonce (replay layer 1 completes) and prune.
    this.usedNonces.set(action.nonce, this.now() + NONCE_RETENTION_MS);
    this.prune();
    return { ok: true };
  }

  /** Drop expired nonce entries — keeps the map bounded under sustained load. */
  private prune(): void {
    const cutoff = this.now();
    for (const [nonce, expires] of this.usedNonces) {
      if (expires <= cutoff) this.usedNonces.delete(nonce);
    }
  }
}

/** Singleton — the API routes share it. */
export const globalSignedActions = new SignedActionVerifier();
