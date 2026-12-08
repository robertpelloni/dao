import React, { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';

/**
 * Phase 10 (PWA deployment polish): install prompt + offline status.
 *
 * WHY: vite-plugin-pwa already ships the manifest and service worker, but the
 * dashboard gave users no way to discover installation and no signal when the
 * network drops — offline the app silently failed its refreshes. This header
 * widget surfaces both.
 *
 * `beforeinstallprompt` is the browser's deferred-install event: we capture
 * it (the only moment it's offered outside user gesture) and replay it from
 * our button click, which is what makes the prompt actually appear.
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const PwaStatus: React.FC = () => {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      // Chrome won't re-fire this event; capturing it is the only way to
      // trigger the install dialog from our own button later.
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallEvent(null);
    };
    const onOnline = () => setOnline(true);
    const onOffline = () => { setOnline(false); setOfflineDismissed(false); };

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Standalone display mode means we're already running installed — hide the
  // affordance rather than offering an install that can't happen.
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches;

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setInstallEvent(null); // one prompt per captured event (browser rule)
  };

  return (
    <>
      {/* Offline banner: action-affecting state (refreshes will fail), so it
          stays visible until the connection returns or the user dismisses it. */}
      {!online && !offlineDismissed && (
        <div className="fixed top-0 inset-x-0 z-50 bg-amber-500 text-white text-xs font-bold px-4 py-2 flex items-center justify-center gap-2 shadow-lg">
          <WifiOff size={14} />
          You are offline — data may be stale and actions will fail until the connection returns.
          <button onClick={() => setOfflineDismissed(true)} title="Dismiss until the next disconnect" className="ml-2 hover:opacity-75">
            <X size={13} />
          </button>
        </div>
      )}

      {/* Install button: only when the browser says installation is possible. */}
      {installEvent && !isStandalone && !installed && (
        <button
          onClick={install}
          title="Install LiquidGov as an app for offline access and a standalone window"
          className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800 border border-blue-200 rounded-full px-3 py-1.5"
        >
          <Download size={13} /> Install app
        </button>
      )}
    </>
  );
};
