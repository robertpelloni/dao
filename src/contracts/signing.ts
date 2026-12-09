/**
 * Mobile Signing Contract v1.0 — the versioned wire shapes shared by the
 * server, the web PWA, and (Phase 12.2+) native mobile clients.
 *
 * WHY A CONTRACT MODULE: the biometric/ZKP ceremony shapes were previously
 * implicit — scattered between server.ts handlers, IdentityView's inline
 * object literals, and whatever a future native app would guess. A native
 * client cannot read our JSX to learn the wire format. One versioned module
 * is the single source of truth; every client imports these types instead of
 * re-deriving them.
 *
 * VERSIONING RULES: additive fields bump the minor version (old clients keep
 * working); renamed/removed fields or changed semantics bump the major and
 * MUST get a migration note here. The version travels in SignedAction
 * envelopes so the server can reject a client speaking an incompatible
 * dialect instead of failing mysteriously mid-vote.
 *
 * HONESTY NOTE: SignedAction is the ENVELOPE for signed governance actions
 * (12.2+). The server currently authenticates votes/delegations with the JWT
 * bearer token and does NOT yet require signed envelopes — this type is the
 * forward contract so native clients can adopt it without another rewrite.
 */

export const MOBILE_SIGNING_CONTRACT_VERSION = '1.0';

// ---------------------------------------------------------------------------
// Biometric / WebAuthn ceremony shapes (backed by src/core/biometric.ts)
// ---------------------------------------------------------------------------

/** GET /identity/:id/biometric-challenge?mode=create|get */
export interface BiometricChallengeResponse {
  userId: string;
  /** base64url nonce — echo it in clientDataJSON.challenge exactly as-is. */
  challenge: string;
  /** epoch ms — ceremonies after this instant are rejected. */
  expiresAt: number;
  mode: 'create' | 'get';
  /** Human-readable honesty disclosure; show it BEFORE the ceremony. */
  disclosure: string;
}

/** The assertion payload the platform ceremony produces (webauthn.get). */
export interface BiometricAssertion {
  /** base64url credential id (rawId). */
  credentialId: string;
  /** base64url(JSON clientData) — must carry type 'webauthn.get' + the challenge. */
  clientDataJSON: string;
  /** base64url authenticator data (rpIdHash|flags|counter). */
  authenticatorData: string;
  /** base64url DER ES256 signature over authenticatorData || sha256(clientDataJSON). */
  signature: string;
}

/** POST /identity/:id/verify-biometric — request. */
export interface BiometricVerifyRequest {
  attestation: BiometricAssertion;
}

/** POST /identity/:id/verify-biometric — response (200). */
export interface BiometricVerifyResponse {
  verificationPath: 'webauthn' | 'simulated';
  /** True ONLY when the signature was verified against an enrolled key. */
  signatureVerified: boolean;
  disclosure: string;
}

/**
 * W3C RegistrationResponseJSON (PublicKeyCredential.toJSON()) — the NAMED
 * subset of the registration ceremony wire shape the server relays to
 * @simplewebauthn. Typed by name (not `unknown`) so every client parses the
 * same boundary; `clientExtensionResults` stays open for W3C growth.
 */
export interface RegistrationCeremonyJSON {
  id: string;
  rawId: string;
  type: string;
  response: {
    clientDataJSON: string;
    attestationObject: string;
    transports?: string[];
  };
  clientExtensionResults: Record<string, unknown>;
}

/**
 * POST /identity/:id/biometric-register — request. `response` is the platform's
 * RegistrationResponseJSON (W3C PublicKeyCredential.toJSON()); the SDK's
 * ceremony helpers build it.
 */
export interface BiometricRegistrationRequest {
  response: RegistrationCeremonyJSON;
}

/** POST /identity/:id/biometric-register — response (200). */
export interface BiometricRegistrationResponse {
  registered: true;
  signatureVerified: boolean;
  verificationPath: 'webauthn' | 'simulated';
  disclosure: string;
}

/** GET /identity/:id/biometric-status */
export interface BiometricStatusResponse {
  registered: boolean;
}

// ---------------------------------------------------------------------------
// Signed governance actions (forward contract for Phase 12.2+)
// ---------------------------------------------------------------------------

/** The action verbs a mobile signer can sign. */
export type SignedActionType = 'vote' | 'delegate' | 'revoke_delegation' | 'endorse';

/**
 * Envelope for a governance action signed by an identity key. The signature
 * (added by the native signer, verified server-side in 12.2+) covers the
 * canonical JSON of everything except `signature` itself — so define the
 * signing bytes as: JSON.stringify({...envelope minus signature}) with keys
 * sorted lexicographically. Pinning the canonicalization NOW prevents two
 * clients producing different bytes for "the same" action.
 */
export interface SignedAction<TPayload> {
  contractVersion: string; // MOBILE_SIGNING_CONTRACT_VERSION at signing time
  type: SignedActionType;
  payload: TPayload;
  identityId: string;
  /** epoch ms — actions older than the server's replay window are rejected. */
  issuedAt: number;
  /** base64url random nonce — single-use, the server burns it on acceptance. */
  nonce: string;
  /** base64url signature over the canonical JSON (see above). Optional until 12.2. */
  signature?: string;
}

/** Payload shapes per action type. */
export interface VotePayload {
  proposalId: string;
  choice: 'for' | 'against';
  /** Optional weighted-vote credits to spend. */
  voiceCredits?: number;
}
export interface DelegatePayload {
  subject: string;
  delegateeId: string;
}
export interface RevokeDelegationPayload {
  subject: string;
}
export interface EndorsePayload {
  targetUserId: string;
}

/** Server ack for a submitted SignedAction. */
export interface SignedActionAck {
  accepted: boolean;
  actionId?: string;
  /** Exact rejection reason when accepted=false (mirror the 400 body style). */
  reason?: string;
}

/**
 * JSON value — the named domain type for anything canonicalizable. Actions and
 * their payloads must be plain JSON; anything else has no canonical form.
 */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

/**
 * Canonical signing bytes for a SignedAction: DEEP sorted-key JSON of
 * everything except `signature`.
 *
 * WHY DEEP (fixed 2026-12-08, one day after v1.0 first pinned it): a
 * top-level-only key sort still serializes the nested `payload` object in each
 * client's own insertion order — two clients could produce different bytes for
 * the same logical action and every cross-client signature would fail.
 * Recursively sorting object keys is the only order-independent canonical form
 * plain JSON.stringify supports. Arrays keep their order (order is semantic).
 * Non-JSON values (undefined, functions) canonicalize to null — the same place
 * JSON.stringify would drop them, made explicit.
 */
export function canonicalActionBytes(action: Omit<SignedAction<unknown>, 'signature'>): string {
  const deepSort = (v: unknown): Json => {
    if (Array.isArray(v)) return v.map(deepSort);
    if (v !== null && typeof v === 'object') {
      const out: Record<string, Json> = {};
      // .sort() on the KEYS is the whole point of this function — a rewrite
      // once dropped it and object byte-stability silently broke (caught by
      // the mobileSigningSdk canonical-bytes test). Iterate sorted entries.
      const entries = Object.entries(v).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
      for (const [k, val] of entries) out[k] = deepSort(val);
      return out;
    }
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') return v;
    return null;
  };
  // THE SIGNATURE MUST NOT COVER ITSELF: the server verifies a FULL envelope
  // (signature present) while the signer signs the pre-signature one. Strip it
  // explicitly here — deep-sorting the whole object included it and made every
  // signature fail (caught by the signedActions happy path; the forgery tests
  // masked the bug because they expected failures).
  const { signature: _signature, ...withoutSignature } = action as SignedAction<unknown>;
  return JSON.stringify(deepSort(withoutSignature));
}
