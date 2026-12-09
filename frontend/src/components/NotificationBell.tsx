/**
 * NotificationBell — the Tally/Snapshot "never miss a proposal" bell (PARITY.md §3.2).
 *
 * WHY: parity gap — every competitor has a notification affordance for new
 * proposals; we had none. This bell shows the unseen count, the unseen list,
 * a "mark all seen" action, and the subscription toggle that gates the
 * server-side fan-out (see src/core/notifications.ts).
 *
 * HONESTY: the backing registry is an in-memory PoC (restart clears it) —
 * the panel says so rather than implying durable delivery. Wire contract is
 * the durable part; persistence swaps in invisibly later.
 *
 * SELF-CONTAINED: fetches its own state (like SigningKeyCard) and refreshes
 * when the user switcher changes the identity in scope.
 */
import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';
import { notify } from '../utils/notify.js';

interface NotificationRecord {
  id: string;
  kind: 'proposal.created';
  title: string;
  refId: string;
  createdAt: number;
}

export function NotificationBell({ userId }: { userId: string }) {
  const [unseen, setUnseen] = useState<NotificationRecord[]>([]);
  const [subscribed, setSubscribed] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get(`/notifications/${userId}`);
      setUnseen(Array.isArray(res.data.unseen) ? res.data.unseen : []);
      setSubscribed(!!res.data.subscribed);
      setErr(null);
    } catch (e: unknown) {
      // Bell state is non-critical — surface quietly, never claim counts we
      // could not load.
      setErr(e instanceof Error ? e.message : 'notification fetch failed');
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggleSubscription = async () => {
    setBusy(true);
    try {
      const next = !subscribed;
      await api.post(`/notifications/${userId}/subscribe`, { subscribed: next });
      setSubscribed(next);
      notify(next ? 'Following new proposals' : 'Unfollowed new proposals', next ? 'success' : 'info');
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'subscription update failed');
    } finally {
      setBusy(false);
    }
  };

  const markAllSeen = async () => {
    setBusy(true);
    try {
      await api.post(`/notifications/${userId}/seen`);
      setUnseen([]);
      notify('All notifications marked seen', 'success');
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'mark-seen failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => {
          setOpen(o => !o);
          refresh(); // always show fresh counts when the panel opens
        }}
        title={subscribed ? 'Notifications: following new proposals (click to open)' : 'Notifications: not following (click to open)'}
        style={{
          background: 'transparent', border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: 8, padding: '6px 10px', cursor: 'pointer', color: 'inherit',
          display: 'inline-flex', alignItems: 'center', gap: 6
        }}
      >
        <span aria-hidden="true">🔔</span>
        {unseen.length > 0 && (
          <span
            style={{
              background: '#238636', color: '#fff', borderRadius: 10,
              fontSize: 11, fontWeight: 700, padding: '1px 7px'
            }}
          >
            {unseen.length}
          </span>
        )}
      </button>

      {open && (
        <div
          style={{
            position: 'absolute', right: 0, top: '110%', zIndex: 40,
            width: 320, background: '#161b22', border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 10, padding: 12, boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <strong>Notifications</strong>
            <button
              type="button"
              onClick={toggleSubscription}
              disabled={busy}
              title={subscribed ? 'Stop being notified about new proposals' : 'Get notified when a new proposal is created'}
              style={{
                background: subscribed ? 'transparent' : '#238636',
                color: subscribed ? 'inherit' : '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 8, padding: '4px 10px', cursor: busy ? 'wait' : 'pointer'
              }}
            >
              {subscribed ? '✓ Following' : 'Follow new proposals'}
            </button>
          </div>

          {err && (
            <div role="alert" style={{ color: '#f85149', fontSize: 12, marginBottom: 8 }}>
              {err}
            </div>
          )}

          {unseen.length === 0 ? (
            <div style={{ opacity: 0.7, fontSize: 13, padding: '8px 0' }}>
              No unseen activity. New proposals you follow will show up here.
            </div>
          ) : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: 220, overflowY: 'auto' }}>
              {unseen.map(n => (
                <li key={n.id} style={{ padding: '6px 4px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontSize: 13 }}>
                    <span role="img" aria-label="proposal">📄</span> New proposal: <strong>{n.title}</strong>
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.6 }}>{new Date(n.createdAt).toLocaleString()}</div>
                </li>
              ))}
            </ul>
          )}

          {unseen.length > 0 && (
            <button
              type="button"
              onClick={markAllSeen}
              disabled={busy}
              style={{
                marginTop: 8, width: '100%', background: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)', borderRadius: 8,
                padding: '6px 0', cursor: busy ? 'wait' : 'pointer', color: 'inherit'
              }}
            >
              Mark all seen
            </button>
          )}

          <div style={{ fontSize: 10, opacity: 0.55, marginTop: 8 }}>
            In-memory PoC: a server restart clears subscriptions + unseen state.
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;