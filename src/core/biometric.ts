/**
 * Phase 10: mobile/biometric ZKP — WebAuthn-style biometric attestation.
 * Phase 12.0 (2026-12-08): REAL signature verification via a registration
 * ceremony + @simplewebauthn/server.
 *
 * WHY THIS EXISTS: the identity stack had human-attestation (PoH), ZKP, and
 * manual admin — no device-possession factor. A WebAuthn-style ceremony binds
 * "this user controls this device authenticator" to an identity.
 *
 * CEREMONY SECURITY (REAL, unchanged from Phase 10):
 *   - challenge TTL: 2 minutes (a stale attestation is worthless),
 *   - single-use: the challenge is burned on success AND on a second attempt,
 *   - challenge binding: the attestation must echo the exact issued challenge,
 *   - ceremony-type binding: create() and get() payloads are not interchangeable,
 *   - strict structural validation of the attestation payload.
 *
 * HONESTY MODEL (updated for Phase 12.0):
 *   - REGISTERED credential path: the assertion signature is verified FOR REAL
 *     against the public key stored at registration, using @simplewebauthn/server
 *     (battle-tested CBOR/COSE parsing + ES256/RS1/EdDSA verification). The
 *     response then reports `signatureVerified: true, verificationPath: 'webauthn'`.
 *   - UNREGISTERED credential path (demo/legacy): everything above is still
 *     enforced, but the signature step is SIMULATED and every response says so
 *     (`signatureVerified: false, verificationPath: 'simulated'`).
 *   WHY keep the simulated path at all: the PWA demo flow has no authenticator
 *   to enroll; deleting it would break the shipped demo UX. The label travels
 *   with every verdict so no caller mistakes which path ran.
 *
 * THREAT MODEL: the registered path covers forged signatures (the exact gap the
 * Phase 10 disclosure named), replay, and ceremony confusion. Still out of
 * scope: authenticator attestation-chain trust (we accept `fmt: 'none'` — the
 * standard web posture; a stolen-credential attack on the DEVICE itself is the
 * device vendor's domain), and user verification (UV) enforcement — we require
 * user PRESENCE (UP) like most web deployments.
 *
 * STORAGE BOUNDARY: credential public keys live in an in-memory Map, matching
 * the challenge map's PoC-grade persistence (a restart invalidates enrollments;
 * production would persist through globalStore). The verification LOGIC is
 * storage-agnostic: `CredentialStore` is injectable for tests.
 */
import { randomBytes } from 'crypto';
import {
  verifyRegistrationResponse,
  verifyAuthenticationResponse
} from '@simplewebauthn/server';
import type { RegistrationResponseJSON, AuthenticationResponseJSON } from '@simplewebauthn/server';
// Phase 12.3b: pin-what-you-see attestation trust over the presented x5c chain.
// NOTE (1.1.153): extensionless on purpose — the src/ convention is CJS via
// ts-node, whose runtime require cannot resolve './x.js' to './x.ts' (tsc and
// ts-jest CAN, which is exactly why tests passed while the daemon crashed on
// boot: 'Cannot find module ./attestationCbor.js').
import { assessAttestation, type AttestationCertInfo, type AttestationTrust } from './attestationCbor';

export interface BiometricChallenge {
  challenge: string;   // base64url nonce the client must echo
  userId: string;
  expiresAt: number;   // epoch ms
  used: boolean;       // single-use: a second verify with this challenge fails
  mode: 'create' | 'get'; // 'create' = registration ceremony, 'get' = assertion
}

export interface BiometricAttestation {
  credentialId: string;
  clientDataJSON: string;   // base64url(JSON) — must carry type + challenge
  authenticatorData: string; // base64url
  signature: string;         // verified for real on the registered path
}

/** Stored credential: the public key an assertion signature must verify against. */
export interface StoredCredential {
  userId: string;
  credentialId: string;   // base64url
  publicKey: Uint8Array<ArrayBuffer>; // exact element type simplewebauthn emits AND consumes (ArrayBufferLike would not narrow back)
  counter: number;        // signature counter — monotonic anti-cloning check
  transports?: string[] | undefined; // exactOptionalPropertyTypes: explicit undefined must be assignable
  /**
   * Phase 12.3 attestation-trust transparency: what the authenticator actually
   * proved at enrollment. Surfaced in /biometric-status so the UI can state the
   * REAL posture instead of a hardcoded promise.
   */
  attestation?: {
    fmt?: string | undefined;      // 'none' | 'packed' | 'tpm' | ...
    aaguid?: string | undefined;   // authenticator model GUID (zeros = generic platform)
    userVerified: boolean;         // did the ceremony demand biometric/PIN?
    deviceType?: string | undefined; // 'singleDevice' | 'multiDevice'
    backedUp: boolean;             // passkey synced to a provider?
    /** Phase 12.3b: presented attestation certs (pin identity = sha256 of DER). */
    certs?: AttestationCertInfo[] | undefined;
    /** Phase 12.3b: what the pin policy decided at enrollment. */
    trustDecision?: AttestationTrust['decision'] | undefined;
  } | undefined;
}

/** Minimal injectable credential registry (in-memory default; tests inject fakes). */
export interface CredentialStore {
  get(credentialId: string): StoredCredential | undefined;
  put(cred: StoredCredential): void;
  updateCounter(credentialId: string, counter: number): void;
}

class MemoryCredentialStore implements CredentialStore {
  private map = new Map<string, StoredCredential>();
  get(credentialId: string) { return this.map.get(credentialId); }
  put(cred: StoredCredential) { this.map.set(cred.credentialId, cred); }
  updateCounter(credentialId: string, counter: number) {
    const c = this.map.get(credentialId);
    if (c) c.counter = counter;
  }
}

export interface BiometricVerifyResult {
  valid: boolean;
  reason?: string;
  /** True ONLY on the registered WebAuthn path (real signature verification). */
  signatureVerified: boolean;
  /** Which path ran — the disclosure is chosen from this, never guessed. */
  verificationPath: 'webauthn' | 'simulated';
  disclosure: string;
}

const DISCLOSURE_SIMULATED =
  'Challenge binding, ceremony type, TTL and single-use replay protection are REAL. ' +
  'This credential is NOT enrolled, so the authenticator signature check is SIMULATED — do not treat this as production WebAuthn.';

const DISCLOSURE_REAL =
  'FULL WebAuthn verification: challenge binding, ceremony type, TTL, single-use replay protection and the ' +
  'authenticator signature (verified against the enrolled public key via @simplewebauthn/server) are all REAL. ' +
  'Attestation trust is fmt:none (standard web posture).';

/** Posture sentence appended at every use — one source of truth for the UV story. */
const uvPosture = (requireUV: boolean) =>
  requireUV ? 'User verification (UV) WAS enforced.' : 'User verification (UV) was NOT enforced (web posture).';

const CHALLENGE_TTL_MS = 2 * 60 * 1000; // WebAuthn ceremonies should be quick

// WebAuthn relying-party configuration. In dev both dashboard origins are
// accepted (Vite :5173 and the daemon's own :3137); production must say exactly
// where it lives — same fail-loud philosophy as the JWT secret guard (1.1.130).
const RP_ID = process.env.LIQUIDGOV_WEBAUTHN_RP_ID || 'localhost';
const EXPECTED_ORIGINS: string[] = process.env.LIQUIDGOV_WEBAUTHN_ORIGIN
  ? [process.env.LIQUIDGOV_WEBAUTHN_ORIGIN]
  : ['http://localhost:5173', 'http://localhost:3137'];

export class BiometricVerifier {
  // userId -> its current outstanding challenge (one at a time keeps the
  // replay story simple: a fresh issue invalidates the previous challenge).
  private challenges: Map<string, BiometricChallenge> = new Map();

  constructor(
    private now: () => number = () => Date.now(),
    private credentials: CredentialStore = new MemoryCredentialStore(),
    /**
     * Phase 12.3 UV-enforcement OPTION: when true, ceremonies must carry the
     * user-VERIFICATION flag (biometric/PIN), not just user PRESENCE. Default
     * stays the honest web posture (false) because platforms differ; a strict
     * deployment sets LIQUIDGOV_WEBAUTHN_REQUIRE_UV=1 or passes true here.
     * The active posture is DISCLOSED in every result — never a silent promise.
     */
    private requireUV: boolean = process.env.LIQUIDGOV_WEBAUTHN_REQUIRE_UV === '1',
    /**
     * Phase 12.3b pin-what-you-see trust: SHA-256 fingerprints (lowercase hex,
     * of the cert DER) the presented attestation chain is checked against.
     * Seeded from LIQUIDGOV_ATTESTATION_CERT_PINS (comma/space separated).
     * Empty set = report-only ('unpinned', disclosed). See attestationCbor.ts
     * for exactly what this does and does NOT prove.
     */
    private attestationPins: Set<string> = new Set(
      (process.env.LIQUIDGOV_ATTESTATION_CERT_PINS ?? '')
        .split(/[\s,]+/).map(s => s.trim().toLowerCase()).filter(Boolean)
    ),
    /**
     * Phase 12.3b strict mode (LIQUIDGOV_ATTESTATION_STRICT=1): a presented
     * chain with NO pinned certificate is REJECTED at enrollment instead of
     * merely disclosed. Only meaningful when pins are configured.
     */
    private requireAttestationTrust: boolean = process.env.LIQUIDGOV_ATTESTATION_STRICT === '1'
  ) {}

  /**
   * Issue a fresh single-use challenge for a ceremony. Invalidates any prior one.
   * mode selects the ceremony type: 'create' (register a credential) or 'get'
   * (assert with a registered credential). The type is bound into verification
   * so a registration payload can never satisfy an assertion check.
   */
  issueChallenge(userId: string, mode: 'create' | 'get' = 'get'): BiometricChallenge {
    const challenge: BiometricChallenge = {
      challenge: randomBytes(32).toString('base64url'),
      userId,
      expiresAt: this.now() + CHALLENGE_TTL_MS,
      used: false,
      mode
    };
    this.challenges.set(userId, challenge);
    return challenge;
  }

  /**
   * Registration ceremony: verify a webauthn.create response against the user's
   * outstanding 'create' challenge and store the credential's public key so
   * later assertions can be verified FOR REAL. Never throws — same
   * `{ valid: false, reason }` contract as verify().
   */
  async registerCredential(
    userId: string,
    response: RegistrationResponseJSON
  ): Promise<BiometricVerifyResult> {
    const fail = (reason: string): BiometricVerifyResult => ({
      valid: false, reason, signatureVerified: false,
      verificationPath: 'simulated', disclosure: DISCLOSURE_SIMULATED
    });

    const outstanding = this.challenges.get(userId);
    if (!outstanding) return fail('No outstanding biometric challenge — request one first');
    if (outstanding.mode !== 'create') return fail('Outstanding challenge is an assertion challenge — request a create challenge');
    if (outstanding.used) return fail('Challenge already used (replay rejected) — request a new one');
    if (this.now() > outstanding.expiresAt) {
      this.challenges.delete(userId);
      return fail('Challenge expired — request a new one');
    }

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response,
        expectedChallenge: outstanding.challenge,
        expectedOrigin: EXPECTED_ORIGINS,
        expectedRPID: RP_ID,
        // Phase 12.3: UV is now an OPTION with disclosed posture (was a
        // hardcoded false). simplewebauthn defaults this to true, which
        // silently rejected our UP-only fixtures — the default below is set
        // explicitly so the posture is never accidental.
        requireUserVerification: this.requireUV
      });
    } catch (err: any) {
      return fail('Registration verification threw: ' + (err?.message ?? 'unknown error'));
    }
    if (!verification.verified || !verification.registrationInfo) {
      return fail('Registration response failed WebAuthn verification');
    }

    const info = verification.registrationInfo;
    const { credential } = info;

    // Phase 12.3b: pin-what-you-see trust over the presented x5c chain
    // (reports 'no-attestation' honestly when fmt:'none' presents no chain).
    const trust = assessAttestation(info.attestationObject, this.attestationPins);
    if (trust.decision === 'pinned-miss' && this.requireAttestationTrust) {
      // Fail CLOSED before anything is stored: in strict mode an unpinned
      // attestation chain is a rejection, not a footnote.
      return fail('Attestation chain rejected: no presented certificate matches a configured pin');
    }

    this.credentials.put({
      userId,
      credentialId: credential.id,
      publicKey: credential.publicKey,
      counter: credential.counter,
      transports: (response.response as { transports?: string[] }).transports,
      // Phase 12.3: persist WHAT was proven, not just that something was.
      attestation: {
        fmt: info.fmt,
        aaguid: info.aaguid,
        userVerified: info.userVerified,
        deviceType: info.credentialDeviceType,
        backedUp: info.credentialBackedUp,
        certs: trust.certs,
        trustDecision: trust.decision
      }
    });

    // Burn the challenge only after success — same single-use discipline.
    outstanding.used = true;
    return {
      valid: true, signatureVerified: true, verificationPath: 'webauthn',
      disclosure: 'Credential enrolled. Subsequent sign-ins verify the authenticator signature for real. ' +
        `Attestation fmt:${info.fmt ?? 'unknown'}; user verification (UV) ${this.requireUV ? 'WAS enforced' : 'was NOT enforced (web posture)'}.` +
        ` ${trust.disclosure}`
    };
  }

  /**
   * Validate an assertion against the user's outstanding challenge.
   * NEVER THROWS — every failure mode is a `{ valid: false, reason }` so the
   * API can return 400 with the EXACT rejection reason (a silent boolean
   * false would leave the UI guessing).
   */
  async verify(userId: string, attestation: BiometricAttestation): Promise<BiometricVerifyResult> {
    const fail = (reason: string, simulated = true): BiometricVerifyResult => ({
      valid: false, reason, signatureVerified: false,
      verificationPath: simulated ? 'simulated' : 'webauthn',
      disclosure: simulated
        ? DISCLOSURE_SIMULATED
        : DISCLOSURE_REAL + ' ' + uvPosture(this.requireUV)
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

    const stored = this.credentials.get(attestation.credentialId);

    if (!stored) {
      // LEGACY/DEMO PATH (labeled): credential never enrolled — the Phase 10
      // behavior preserved exactly, disclosure included.
      outstanding.used = true;
      return { valid: true, signatureVerified: false, verificationPath: 'simulated', disclosure: DISCLOSURE_SIMULATED };
    }

    // REGISTERED PATH: real cryptographic verification of the assertion
    // signature against the enrolled public key.
    // Shape note (the reason there is no `as` cast here): our BiometricAttestation
    // carries the assertion fields flat, while simplewebauthn's
    // AuthenticationResponseJSON nests them under .response and names the
    // credential id `id`/`rawId`. Building the object EXPLICITLY (instead of
    // casting) makes TypeScript check the mapping and guarantees the credential
    // id reaches the verifier under the names it actually reads.
    const authResponse: AuthenticationResponseJSON = {
      id: attestation.credentialId,
      rawId: attestation.credentialId,
      type: 'public-key',
      response: {
        clientDataJSON: attestation.clientDataJSON,
        authenticatorData: attestation.authenticatorData,
        signature: attestation.signature
      },
      clientExtensionResults: {}
    };
    let auth;
    try {
      auth = await verifyAuthenticationResponse({
        response: authResponse,
        expectedChallenge: outstanding.challenge,
        expectedOrigin: EXPECTED_ORIGINS,
        expectedRPID: RP_ID,
        // Phase 12.3: same disclosed UV posture as registration.
        requireUserVerification: this.requireUV,
        // simplewebauthn v13 renamed the option block `authenticator` -> `credential`
        // (and credentialID/credentialPublicKey -> id/publicKey). The old names are
        // excess-property errors — caught by tsc here, not silently at runtime.
        credential: {
          id: stored.credentialId,
          publicKey: stored.publicKey,
          counter: stored.counter,
          // exactOptionalPropertyTypes: `transports?: string[]` must not receive an
          // explicit undefined — spread the field in only when present.
          ...(stored.transports ? { transports: stored.transports } : {})
        }
      });
    } catch (err: any) {
      // A forged signature surfaces here (simplewebauthn throws on bad crypto).
      return fail('Assertion verification threw: ' + (err?.message ?? 'unknown error'), false);
    }
    if (!auth.verified) {
      return fail('Assertion signature failed WebAuthn verification', false);
    }

    // Anti-cloning: the authenticator counter must advance monotonically.
    if (auth.authenticationInfo.newCounter <= stored.counter && stored.counter > 0) {
      return fail(`Authenticator counter did not advance (stored ${stored.counter}, got ${auth.authenticationInfo.newCounter})`, false);
    }
    this.credentials.updateCounter(attestation.credentialId, auth.authenticationInfo.newCounter);

    outstanding.used = true;
    return {
      valid: true, signatureVerified: true, verificationPath: 'webauthn',
      disclosure: DISCLOSURE_REAL + ' ' + uvPosture(this.requireUV)
    };
  }

  /**
   * Phase 12.3: what the authenticator actually proved at enrollment —
   * surfaced through /biometric-status so the UI can state the REAL posture.
   * Returns null when no credential is enrolled.
   */
  credentialTrust(userId: string): StoredCredential['attestation'] | null {
    for (const c of (this.credentials as MemoryCredentialStore)['map']?.values() ?? []) {
      if (c.userId === userId) return c.attestation ?? null;
    }
    return null;
  }

  /** True when the user has at least one enrolled credential (UI hint for enroll-vs-sign). */
  hasCredential(userId: string): boolean {
    for (const c of (this.credentials as MemoryCredentialStore)['map']?.values() ?? []) {
      if (c.userId === userId) return true;
    }
    return false;
  }
}

/** Singleton — the API routes share it. */
export const globalBiometricVerifier = new BiometricVerifier();
