/**
 * MobileSigningClient — reference TypeScript client SDK for the LiquidGov
 * signing contract (src/contracts/signing.ts, v1.0).
 *
 * WHY THIS EXISTS (Phase 12.1): the web PWA calls the API through scattered
 * inline axios calls, which is fine for one client but useless as a SPEC for
 * the native app (Phase 12.2). This SDK is the executable reference: it wraps
 * every endpoint a mobile signer needs (login, biometric enroll/verify, vote,
 * delegate, revoke, endorse) plus the ceremony helpers (base64url mapping and
 * PublicKeyCredential -> wire shape). The native app ports THIS, not our JSX.
 *
 * TRANSPORT: takes an optional fetch-like function so React Native can inject
 * its own networking (or tests can stub). Everything else is dependency-free.
 *
 * AUTH: JWT bearer via POST /auth/login, exactly like the web client. The
 * SignedAction envelope (contracts/signing.ts) is the forward path to
 * identity-key signatures — buildSignedAction() below is provided so clients
 * can start producing canonical envelopes NOW (see canonicalization note there).
 */
import {
  MOBILE_SIGNING_CONTRACT_VERSION,
  BiometricAssertion,
  BiometricChallengeResponse,
  BiometricRegistrationResponse,
  BiometricStatusResponse,
  BiometricVerifyResponse,
  RegistrationCeremonyJSON,
  SignedAction,
  SignedActionType,
  SignedActionAck
} from '../contracts/signing';

/** Minimal fetch contract — RN/undici/browsers all satisfy this subset.
 *  Optional fields accept explicit `undefined` (exactOptionalPropertyTypes):
 *  callers may pass `{ body: maybeUndefined }` without cast gymnastics. */
export type FetchLike = (url: string, init?: {
  method?: string | undefined;
  headers?: Record<string, string> | undefined;
  body?: string | undefined;
}) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export class ApiError extends Error {
  constructor(public status: number, message: string, public body?: any) {
    super(message);
  }
}

/** ---------------------------------------------------------------------------
 * Ceremony helpers — the exact mappings the platform ceremony needs.
 * The web PWA previously inlined these 4x; the SDK is now the one copy and
 * IdentityView migrates to it opportunistically.
 * ------------------------------------------------------------------------- */
export function b64urlOf(buf: ArrayBuffer | Uint8Array): string {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function bufOfB64url(s: string): ArrayBuffer {
  return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer;
}

/** Duck-typed PublicKeyCredential — avoids depending on DOM lib types. */
export interface PlatformCredential {
  rawId: ArrayBuffer;
  type: string;
  response: {
    clientDataJSON: ArrayBuffer;
    authenticatorData?: ArrayBuffer;
    signature?: ArrayBuffer;
    attestationObject?: ArrayBuffer;
    transports?: string[];
  };
  toJSON?: () => RegistrationCeremonyJSON;
}

/** webauthn.get result -> wire assertion (BiometricAssertion). */
export function assertionFromCredential(cred: PlatformCredential): BiometricAssertion {
  return {
    credentialId: b64urlOf(cred.rawId),
    clientDataJSON: b64urlOf(cred.response.clientDataJSON),
    authenticatorData: b64urlOf(cred.response.authenticatorData ?? new Uint8Array(0)),
    // REAL signature passthrough: a placeholder would (correctly) fail
    // verification for enrolled credentials.
    signature: b64urlOf(cred.response.signature ?? new Uint8Array(0))
  };
}

/** webauthn.create result -> registration wire body (uses W3C toJSON when present). */
export function registrationFromCredential(cred: PlatformCredential): RegistrationCeremonyJSON {
  return typeof cred.toJSON === 'function' ? cred.toJSON() : {
    id: b64urlOf(cred.rawId),
    rawId: b64urlOf(cred.rawId),
    type: cred.type,
    response: {
      clientDataJSON: b64urlOf(cred.response.clientDataJSON),
      attestationObject: b64urlOf(cred.response.attestationObject ?? new Uint8Array(0))
    },
    clientExtensionResults: {}
  };
}

/**
 * Canonical signing bytes live in the CONTRACT (src/contracts/signing.ts) —
 * the server verifies against the exact same function. Re-exported here so
 * existing SDK consumers keep working.
 */
export { canonicalActionBytes } from '../contracts/signing';

/** ------------------------------------------------------------------------ */

/**
 * Default transport adapter: globalThis.fetch already satisfies FetchLike's
 * structural subset (Response has ok/status/json). The one friction is
 * exactOptionalPropertyTypes: RequestInit's optional fields do NOT accept an
 * explicit `undefined`, while our FetchLike init carries `| undefined` so
 * callers can pass `{ body: maybeUndefined }`. Translate presence-to-absence
 * here — a single, documented boundary instead of casts.
 */
function defaultFetch(): FetchLike {
  return (url, init) => {
    const domInit: RequestInit = {};
    if (init?.method !== undefined) domInit.method = init.method;
    if (init?.headers !== undefined) domInit.headers = init.headers;
    if (init?.body !== undefined) domInit.body = init.body;
    return globalThis.fetch(url, domInit);
  };
}

export class MobileSigningClient {
  private token: string | null = null;

  constructor(
    private baseUrl: string,
    private fetchImpl: FetchLike = defaultFetch()
  ) {}

  /** Low-level request: JSON in/out, bearer auth, exact-status errors. */
  private async req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await this.fetchImpl(this.baseUrl + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Carry the server's EXACT reason (the API contract promises one).
      // REST routes use { error }, SignedAction acks use { reason } — read both
      // so an ApiError message is never a bare 'HTTP 400'. json is `any` here,
      // so property access needs no assertion.
      throw new ApiError(res.status, json?.error ?? json?.reason ?? `HTTP ${res.status}`, json);
    }
    // SAFETY: json is `any` from the transport and is asserted to T here. The
    // invariant is CONTRACTUAL, not structural: every wrapped endpoint's
    // response shape is pinned by src/contracts/signing.ts and by the server
    // tests (tests/mobileSigningSdk.test.ts round-trips each one). A deviating
    // server breaks at those tests, not silently here.
    return json as T;
  }

  /** POST /auth/login — stores and returns the JWT. */
  async login(userId: string): Promise<string> {
    const res = await this.req<{ token: string }>('POST', '/auth/login', { userId });
    this.token = res.token;
    return res.token;
  }

  setToken(token: string | null): void { this.token = token; }

  // --- Identity / biometric ceremony -------------------------------------

  /** GET /identity/:id/biometric-challenge?mode=create|get */
  async biometricChallenge(userId: string, mode: 'create' | 'get'): Promise<BiometricChallengeResponse> {
    return this.req('GET', `/identity/${encodeURIComponent(userId)}/biometric-challenge?mode=${mode}`);
  }

  /** GET /identity/:id/biometric-status */
  async biometricStatus(userId: string): Promise<BiometricStatusResponse> {
    return this.req('GET', `/identity/${encodeURIComponent(userId)}/biometric-status`);
  }

  /** GET /identity/:id/signing-key — has this identity registered an action key? */
  async signingKeyStatus(userId: string): Promise<{ registered: boolean; userId: string }> {
    return this.req('GET', `/identity/${encodeURIComponent(userId)}/signing-key`);
  }

  /** POST /identity/:id/biometric-register — enroll a platform credential. */
  async registerBiometric(userId: string, credential: PlatformCredential): Promise<BiometricRegistrationResponse> {
    return this.req('POST', `/identity/${encodeURIComponent(userId)}/biometric-register`, {
      response: registrationFromCredential(credential)
    });
  }

  /** POST /identity/:id/verify-biometric — assert with an enrolled credential. */
  async verifyBiometric(userId: string, credential: PlatformCredential): Promise<BiometricVerifyResponse> {
    return this.req('POST', `/identity/${encodeURIComponent(userId)}/verify-biometric`, {
      attestation: assertionFromCredential(credential)
    });
  }

  // --- Governance actions -------------------------------------------------
  // These wrap the SERVER'S CURRENT wire shapes (verified against
  // src/api/server.ts handlers), not the forward SignedAction envelope — a
  // client built on wrong field names would fail at first use.

  /** POST /proposals/:id/vote — body { userId, votes, subject }. */
  async vote(proposalId: string, body: { userId: string; votes: number; subject?: string }): Promise<any> {
    return this.req('POST', `/proposals/${encodeURIComponent(proposalId)}/vote`, body);
  }

  /** POST /delegate — body { userId, delegateId, subject }. */
  async delegate(body: { userId: string; delegateId: string; subject: string }): Promise<{ message: string }> {
    return this.req('POST', '/delegate', body);
  }

  /** DELETE /delegate/:userId/:subject */
  async revokeDelegation(userId: string, subject: string): Promise<any> {
    return this.req('DELETE', `/delegate/${encodeURIComponent(userId)}/${encodeURIComponent(subject)}`);
  }

  /** POST /users/:id/endorse — body { endorserId }. */
  async endorse(targetUserId: string, endorserId: string): Promise<any> {
    return this.req('POST', `/users/${encodeURIComponent(targetUserId)}/endorse`, { endorserId });
  }

  // --- Signed actions (Phase 12.2 — server-side verification LIVE) --------

  /**
   * POST /identity/:id/signing-key — register/rotate the identity's Ed25519
   * action-signing key (raw 32 bytes, base64url). JWT must act for the user.
   */
  async registerSigningKey(userId: string, publicKeyRawB64url: string): Promise<{ registered: boolean; userId: string }> {
    return this.req('POST', `/identity/${encodeURIComponent(userId)}/signing-key`, { publicKey: publicKeyRawB64url });
  }

  /**
   * Build an unsigned SignedAction envelope. Sign over
   * canonicalActionBytes(...) with the identity key (see src/sdk/nodeSigner.ts
   * for the Node-side helper; native apps sign with their own crypto).
   */
  buildSignedAction<T>(type: SignedActionType, identityId: string, payload: T): Omit<SignedAction<T>, 'signature'> {
    return {
      contractVersion: MOBILE_SIGNING_CONTRACT_VERSION,
      type,
      payload,
      identityId,
      issuedAt: Date.now(),
      // 32 bytes of randomness, base64url — the server burns nonces on use.
      nonce: b64urlOf(crypto.getRandomValues(new Uint8Array(32)))
    };
  }

  /**
   * POST /actions/signed — server verifies (structure -> dialect -> freshness
   * -> single-use nonce -> Ed25519 signature over the pinned canonical bytes)
   * and EXECUTES the action. Returns the SignedActionAck; a rejection is an
   * ApiError whose message is the server's EXACT reason.
   */
  async submitSignedAction(action: SignedAction<unknown>): Promise<SignedActionAck> {
    return this.req('POST', '/actions/signed', action);
  }
}
