import { useSyncExternalStore } from 'react';

/*
  When the connection last dropped, recorded the moment the browser says so.
  The banner used to claim "last synced 14:02" — a fixed string, true for
  nobody. This is the honest version of that line: what you are looking at is
  what loaded before this time.
*/
let wentOfflineAt: number | null = typeof navigator !== 'undefined' && !navigator.onLine ? Date.now() : null;

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => {
    wentOfflineAt = Date.now();
  });
  window.addEventListener('online', () => {
    wentOfflineAt = null;
  });
}

/** "14:02", in the club's time, or undefined while online. */
export function offlineSinceLabel(): string | undefined {
  if (wentOfflineAt === null) return undefined;
  return new Date(wentOfflineAt).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/**
 * Drives the §9.18 offline banner. navigator.onLine only proves the device has
 * a network interface, not that the API is reachable — once there is a backend,
 * a failed sync should also flip this.
 */
export function useOnlineStatus(): boolean {
  return useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
}
