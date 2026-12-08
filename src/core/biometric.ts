import { randomBytes } from 'crypto';

/**
 * Phase 10: mobile/biometric ZKP — WebAuthn-style biometric attestation.
 *
 * WHY: the identity stack had human-attestation (PoH), ZKP, and manual admin
 * verification, but no DEVICE/BIOMETRIC factor — the flow a phone user
 * actually knows (Face ID / fingerprint / Windows Hello). This module models
 * the WebAuthn ceremony's SECURITY-RELEVANT PARTS with real logic:
 *
 *   - challenge issuance with TTL and SINGLE-USE semantics (replay protection),
 *   - challenge binding: the attestation must echo the exact issued challenge,
 *   - ceremony type binding: the clientData type must match the ceremony,
 *   - strict structural validation of the attestation payload.
 *
 * HONESTY MODEL: what is NOT real is the cryptographic signature check over
 * authenticatorData (that needs a full WebAuthn verifier with RP ID, COSE key
 * parsing and attestation certificate chains). The PoC validates everything
 * above and DISCLOSES the simulated signature step in every response
 * (`signatureVerified: false`, `disclosure: ...`) so no caller mistakes this
 * for production-grade WebAuthn. The browser UI drives a real
 * `navigator.credentials` ceremony when a platform authenticator exists and
 * falls back to a labeled simulated attestation otherwise.
 *
 * THREAT MODEL COVERED (tested): replayed challenge, expired challenge,
 * cross-user challenge reuse, wrong ceremony type, malformed payloads,
 * missing fields. THREAT MODEL NOT COVERED (disclosed): forged signatures,
 * compromised authenticators.
 */

export interface BiometricChallenge {
  challenge: string;   // base64url nonce the client must echo
  userId: string;
  expiresAt: number;   // epoch ms
  used: boolean;       // single-use: a second verify with this challenge fails
}

export interface BiometricAttestation {
  credentialId: string;
  clientDataJSON: string;   // base64url(JSON) — must carry type + challenge
  authenticatorData: string; // base64url opaque to us (signature not verified)
  signature: string;         // checked structurally only — see HONESTY MODEL
}

export interface BiometricVerifyResult {
  valid: boolean;
  reason?: string;
  signatureVerified: false;
  disclosure: string;
}

const DISCLOSURE =
  'Challenge binding, ceremony type, TTL and single-use replay protection are REAL. ' +
  'The authenticator signature check is SIMULATED (no WebAuthn verifier in the PoC) — do not treat this as production WebAuthn.';

const CHALLENGE_TTL_MS = 2 * 60 * 1000; // WebAuthn ceremonies should be quick

export class BiometricVerifier {
  // userId -> its current outstanding challenge (one at a time keeps the
  // replay story simple: a fresh issue invalidates the previous challenge).
  private challenges: Map<string, BiometricChallenge> = new Map();

  constructor(private now: () => number = () => Date.now()) {}

  /** Issue a fresh single-use challenge for a ceremony. Invalidates any prior one. */
  issueChallenge(userId: string): BiometricChallenge {
    const challenge: BiometricChallenge = {
      challenge: randomBytes(32).toString('base64url'),
      userId,
      expiresAt: this.now() + CHALLENGE_TTL_MS,
      used: false
    };
    this.challenges.set(userId, challenge);
    return challenge;
  }

  /**
   * Validate an attestation against the user's outstanding challenge.
   * Never throws — every failure mode is a `{ valid: false, reason }` so the
   * API can return 400 with the EXACT rejection reason (a silent boolean
   * false would leave the UI guessing).
   */
  verify(userId: string, attestation: BiometricAttestation): BiometricVerifyResult {
    const fail = (reason: string): BiometricVerifyResult => ({
      valid: false, reason, signatureVerified: false, disclosure: DISCLOSURE
    });

    // Structural validation first — garbage must not reach the challenge map.
    if (!attestation || typeof attestation !== 'object') return fail('Attestation must be an object');
    if (!attestation.credentialId) return fail('credentialId is required');
    if (!attestation.clientDataJSON) return fail('clientDataJSON is required');
    if (!attestation.authenticatorData) return fail('authenticatorData is required');
    if (!attestation.signature) return fail('signature is required');

    // Parse the client data (WebAuthn: base64url-encoded JSON).
    let clientData: { type?: string; challenge?: string };
    try {
      const json = Buffer.from(attestation.clientDataJSON, 'base64url').toString('utf8');
      clientData = JSON.parse(json);
    } catch {
      return fail('clientDataJSON is not valid base64url-encoded JSON');
    }

    // Ceremony binding: a get() payload must not verify a create() ceremony
    // and vice versa — mixing them is how confused-deputy bugs happen.
    if (clientData.type !== 'webauthn.get') {
      return fail(`Unexpected ceremony type "${clientData.type}" — expected "webauthn.get"`);
    }

    // Challenge binding + replay protection.
    const outstanding = this.challenges.get(userId);
    if (!outstanding) return fail('No outstanding biometric challenge — request one first');
    if (outstanding.used) return fail('Challenge already used (replay rejected) — request a new one');
    if (this.now() > outstanding.expiresAt) {
      this.challenges.delete(userId);
      return fail('Challenge expired — request a new one');
    }
    if (clientData.challenge !== outstanding.challenge) {
      return fail('Challenge mismatch — the attestation does not echo the issued challenge');
    }

    // All real checks passed. Mark single-use BEFORE returning so a second
    // attempt with the same attestation cannot pass.
    outstanding.used = true;
    return { valid: true, signatureVerified: false, disclosure: DISCLOSURE };
  }
}

/** Singleton — the API routes share it. */
export const globalBiometricVerifier = new BiometricVerifier();
