/**
 * SigningKeyCard — dashboard UI for the Phase 12.2 action-signing key.
 *
 * WHY (UI-representation rule): the key management existed only as SDK +
 * endpoints; a governance user had no visible way to see or manage their
 * signing key. This card closes that gap in the Identity & Power view.
 *
 * KEY DESIGN (the important part): the private key is generated in the
 * browser with WebCrypto Ed25519 as a NON-EXTRACTABLE CryptoKey stored in
 * IndexedDB — it can sign but can never be exported, copied, or sent
 * anywhere. Only the raw PUBLIC key goes to the server (registration). The
 * honest consequence, stated in the UI: the key is DEVICE-BOUND — clear
 * browser data or switch machines and the identity needs a new registration
 * (rotation), because there is no backup BY DESIGN. That trade is the same
 * one platform authenticators make.
 *
 * States shown (server status x local device key):
 *   - neither: "No signing key" + Generate & register
 *   - local only: generated but registration failed/deferred -> "Register"
 *   - both: "Registered on this device" + Rotate (confirm-guarded)
 *   - server only: registered elsewhere -> offer Rotate (take over from here)
 */
import { useEffect, useState } from 'react';
import api from '../api/client.js';
import { notify } from '../utils/notify.js';
import ConfirmActionButton from './ConfirmActionButton.js';

// ---------------------------------------------------------------------------
// Minimal IndexedDB helpers (promise-wrapped). A library for one key-value
// store would outweigh the feature; this is the whole persistence surface.
// ---------------------------------------------------------------------------
const IDB_NAME = 'liquidgov-keys';
const STORE = 'signing-keys';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key: string): Promise<CryptoKeyPair | undefined> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(key);
    req.onsuccess = () => resolve(req.result as CryptoKeyPair | undefined);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(key: string, value: CryptoKeyPair): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

const b64urlOf = (buf: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const SigningKeyCard: React.FC<{ userId: string }> = ({ userId }) => {
  const [serverRegistered, setServerRegistered] = useState<boolean | null>(null);
  const [hasLocalKey, setHasLocalKey] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const storageKey = `lg_signing_key_${userId}`;

  const refresh = async () => {
    try {
      const [status, local] = await Promise.all([
        api.get(`/identity/${userId}/signing-key`),
        idbGet(storageKey).catch(() => undefined) // private-mode browsers may block IDB
      ]);
      setServerRegistered(!!status.data?.registered);
      setHasLocalKey(!!local);
    } catch {
      // Status fetch failure leaves the card honest: "unknown", not a guess.
      setServerRegistered(null);
      setHasLocalKey(null);
    }
  };

  useEffect(() => {
    refresh();
    // refresh() is stable-enough for mount-time use; re-running on userId change
    // is the only dependency that can change the answers.
  }, [userId]);

  /**
   * Generate a fresh non-extractable Ed25519 pair, persist it locally, and
   * register the raw public key with the server. Doubles as rotation (the
   * endpoint is register-or-rotate).
   */
  const generateAndRegister = async () => {
    setBusy(true);
    try {
      const pair = (await crypto.subtle.generateKey({ name: 'Ed25519' }, false, ['sign'])) as CryptoKeyPair;
      await idbPut(storageKey, pair);
      const rawPub = await crypto.subtle.exportKey('raw', pair.publicKey);
      await api.post(`/identity/${userId}/signing-key`, { publicKey: b64urlOf(rawPub) });
      notify('Action-signing key registered. The private key never leaves this browser.', 'success');
      await refresh();
    } catch (err: any) {
      notify('Signing key registration failed: ' + (err?.response?.data?.error ?? err?.message ?? 'unknown error'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const stateLabel =
    serverRegistered === null ? 'Status unavailable'
      : serverRegistered && hasLocalKey ? 'Registered on this device'
        : serverRegistered ? 'Registered (key created on another device)'
          : hasLocalKey ? 'Key generated here but not registered'
            : 'No signing key';

  return (
    <section className="bg-white border rounded-3xl p-8 shadow-sm">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h3 className="text-xl font-black text-slate-800">Action Signing Key</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">
            Signs governance actions (votes, delegations) so they carry proof of WHO authorized
            them — not just a session token. The private key is generated in this browser and can
            never be exported; only the public key is stored on the server.
          </p>
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mt-3">
            {stateLabel}
          </p>
          <p className="text-[10px] text-slate-400 mt-1 max-w-xl" title="Device-bound by design">
            Device-bound by design: clearing browser data or moving machines requires a new
            registration (rotation). There is no key backup — the same trade platform
            authenticators make.
          </p>
        </div>
        {serverRegistered ? (
          <ConfirmActionButton
            onConfirm={generateAndRegister}
            label="Rotate key"
            confirmLabel="Yes, rotate"
            disabled={busy}
            title="Generate a new keypair on THIS device and replace the registered public key. Actions signed with the old key will no longer verify."
            className="px-6 py-3 rounded-2xl bg-slate-800 text-white text-xs font-black uppercase tracking-widest hover:bg-slate-700 transition-all shadow-lg"
          />
        ) : (
          <button
            onClick={generateAndRegister}
            disabled={busy}
            title="Generate a device-bound Ed25519 keypair and register the public key"
            className="px-6 py-3 rounded-2xl bg-blue-600 text-white text-xs font-black uppercase tracking-widest hover:bg-blue-500 transition-all shadow-lg disabled:opacity-50"
          >
            {busy ? 'Working...' : hasLocalKey ? 'Register key' : 'Generate & register'}
          </button>
        )}
      </div>
    </section>
  );
};
