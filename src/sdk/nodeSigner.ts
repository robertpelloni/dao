/**
 * Node-side Ed25519 signer helpers for SignedAction envelopes (Phase 12.2).
 *
 * WHY A SEPARATE MODULE: mobileSigningClient.ts must stay importable from
 * React Native, which has no Node `crypto`. These helpers serve tests, CLI
 * tools, and server-side callers; native apps sign the same bytes with their
 * own keystore/crypto over `canonicalActionBytes()` from the contract.
 *
 * SCHEME: Ed25519 (RFC 8032) — flat 64-byte signatures, zero encoding
 * ambiguity (deliberate after the WebAuthn ES256 DER-vs-raw lesson, 1.1.140).
 */
import { createPrivateKey, createPublicKey, generateKeyPairSync, KeyObject, sign as cryptoSign } from 'crypto';
import { SignedAction, canonicalActionBytes } from '../contracts/signing';

export interface Ed25519KeyPair {
  /** Node KeyObject — feed to signAction(). */
  privateKey: KeyObject;
  publicKey: KeyObject;
  /** base64url of the RAW 32-byte public key — exactly what /signing-key wants. */
  publicKeyRawB64url: string;
}

const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex'); // see signedActions.ts

/** Generate an identity action-signing keypair. */
export function generateActionKeyPair(): Ed25519KeyPair {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  // SPKI DER export = 12-byte algorithm prefix + 32 raw bytes; strip to raw.
  const spki = (publicKey as KeyObject).export({ format: 'der', type: 'spki' });
  const raw = spki.subarray(ED25519_SPKI_PREFIX.length);
  return { privateKey, publicKey, publicKeyRawB64url: raw.toString('base64url') };
}

/** Sign an envelope's canonical bytes; returns the same envelope + signature. */
export function signAction<T>(
  action: Omit<SignedAction<T>, 'signature'>,
  privateKey: KeyObject
): SignedAction<T> {
  const bytes = canonicalActionBytes(action as Omit<SignedAction<unknown>, 'signature'>);
  const signature = cryptoSign(null, Buffer.from(bytes, 'utf8'), privateKey).toString('base64url');
  return { ...action, signature };
}

/** Rebuild a KeyObject from a base64url raw key (for verify-side tooling). */
export function publicKeyFromRawB64url(rawB64url: string): KeyObject {
  return createPublicKey({
    key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(rawB64url, 'base64url')]),
    format: 'der',
    type: 'spki'
  });
}

/** Rebuild a private KeyObject from PKCS8 DER (tests keep keys as buffers). */
export function privateKeyFromPkcs8(der: Buffer): KeyObject {
  return createPrivateKey({ key: der, format: 'der', type: 'pkcs8' });
}
