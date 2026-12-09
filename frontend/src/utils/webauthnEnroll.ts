/**
 * webauthnEnroll — Phase 12.0 enrollment ceremony, extracted from
 * IdentityView (1.1.145) as `enrollBiometricIfNeeded`.
 *
 * WHY EXTRACT (two reasons, both concrete):
 *  1. IdentityView's complexity was flagged (cc 83) — this block was ~45 of
 *     those lines and belongs to a capability, not a page.
 *  2. The 12.2b React Native shell needs the SAME wire calls with its own
 *     ceremony bridge (expo-local-authentication) — sharing the sequence and
 *     the encoding helpers keeps the two clients from drifting.
 *
 * CONTRACT (unchanged from the inline version):
 *  - Best-effort by design: any failure (no authenticator, user cancel,
 *    headless browser, ceremony timeout) is swallowed so the caller falls
 *    through to the assertion ceremony, which still exercises the real
 *    challenge/TTL/replay checks on the labeled simulated path.
 *  - Enrollment registers a platform authenticator for the identity; from
 *    then on assertion signatures verify FOR REAL against the stored key.
 */
import api from '../api/client.js';
import { notify } from '../utils/notify.js';

/** Binary -> base64url (URL-safe, unpadded) — the wire encoding of the contract. */
export const b64urlOf = (buf: ArrayBuffer | Uint8Array): string =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/** base64url -> ArrayBuffer (the challenge goes the other way). */
export const bufOfB64url = (s: string): ArrayBuffer =>
  Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)).buffer;

/**
 * Ensure `userId` has an enrolled platform authenticator, enrolling one when
 * missing. Never throws — returns quietly on every failure path (the caller's
 * assertion ceremony remains the fallback and the disclosure labels what ran).
 */
export async function enrollBiometricIfNeeded(userId: string, userName?: string): Promise<void> {
  if (!(navigator.credentials?.create)) return;

  // A "supported" platform can still be absent in headless/dev tooling —
  // same belt-and-braces timeout as the assertion ceremony.
  const raceTimeout = <T>(p: Promise<T>, ms = 12_000): Promise<T> =>
    Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Enrollment ceremony timed out')), ms))]);

  try {
    const status = await api.get(`/identity/${userId}/biometric-status`);
    if (status.data?.registered) return; // already enrolled — nothing to do

    const createCh = await api.get(`/identity/${userId}/biometric-challenge?mode=create`);
    const createCred: any = await raceTimeout(navigator.credentials.create({
      publicKey: {
        challenge: bufOfB64url(createCh.data.challenge),
        rp: { id: window.location.hostname, name: 'LiquidGov' },
        user: {
          id: new TextEncoder().encode(String(userId)),
          name: String(userId),
          displayName: String(userName ?? userId)
        },
        pubKeyCredParams: [{ alg: -7, type: 'public-key' }, { alg: -257, type: 'public-key' }],
        timeout: 30_000,
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }
      }
    } as any));

    // toJSON() is the W3C serialization; older engines need the manual map.
    const regJSON = typeof createCred.toJSON === 'function' ? createCred.toJSON() : {
      id: b64urlOf(createCred.rawId),
      rawId: b64urlOf(createCred.rawId),
      type: createCred.type,
      response: {
        clientDataJSON: b64urlOf(createCred.response.clientDataJSON),
        attestationObject: b64urlOf(createCred.response.attestationObject)
      },
      clientExtensionResults: {}
    };
    await api.post(`/identity/${userId}/biometric-register`, { response: regJSON });
    notify('Device biometrics enrolled — future verifications use REAL signature verification.', 'success');
  } catch {
    // Best-effort: fall through to the caller's assertion ceremony.
  }
}
