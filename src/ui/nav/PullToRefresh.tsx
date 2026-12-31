import { useEffect, useRef, useState } from 'react';
import { refreshAll } from '../../lib/refresh';
import { buzz } from '../../lib/celebrate';
import './PullToRefresh.css';

/** How far, in px, the finger must travel (after resistance) to trigger it. */
const THRESHOLD = 72;
/** Pulling feels heavier the further it goes, the way a native list does. */
const RESISTANCE = 0.45;

/**
 * Pull down at the top of any screen to fetch everything again.
 *
 * The installed app has no browser chrome, so before this the only way to see
 * a teammate's change was to close it and open it again. Touch only — a mouse
 * has F5. The browser's own pull-to-reload is switched off in the CSS
 * (`overscroll-behavior-y`), because it reloads the whole app instead of the
 * data, and two pulls fighting over one gesture is worse than either.
 *
 * It stays out of the way of anything that scrolls or drags on its own: a
 * dialog, the Kanban's sideways columns, a swipe row.
 */
export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<number | null>(null);
  const armed = useRef(false);
  const pullRef = useRef(0);

  useEffect(() => {
    function onStart(event: TouchEvent) {
      const target = event.target as HTMLElement | null;
      if (
        busy ||
        window.scrollY > 0 ||
        target?.closest('[role="dialog"], .board__columns, .myday__row, input, textarea, select')
      ) {
        start.current = null;
        return;
      }
      start.current = event.touches[0].clientY;
      armed.current = false;
    }

    function onMove(event: TouchEvent) {
      if (start.current === null) return;
      const distance = (event.touches[0].clientY - start.current) * RESISTANCE;
      if (distance <= 0 || window.scrollY > 0) {
        pullRef.current = 0;
        setPull(0);
        return;
      }
      const next = Math.min(distance, THRESHOLD * 1.5);
      // One tick of the motor the moment it will fire, so the hand knows.
      if (next >= THRESHOLD && !armed.current) {
        armed.current = true;
        buzz(8);
      } else if (next < THRESHOLD) {
        armed.current = false;
      }
      pullRef.current = next;
      setPull(next);
    }

    async function onEnd() {
      if (start.current === null) return;
      start.current = null;
      const reached = pullRef.current >= THRESHOLD;
      pullRef.current = 0;
      setPull(0);
      if (!reached) return;

      setBusy(true);
      try {
        await refreshAll();
      } finally {
        setBusy(false);
      }
    }

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, [busy]);

  if (!busy && pull === 0) return null;

  const progress = busy ? 1 : Math.min(pull / THRESHOLD, 1);

  return (
    <div
      className={`ptr${busy ? ' ptr--busy' : ''}`}
      style={{ transform: `translate(-50%, ${busy ? THRESHOLD * 0.6 : pull * 0.6}px)` }}
      role="status"
      aria-live="polite"
    >
      <span className="ptr__disc" style={{ '--ptr-progress': progress } as React.CSSProperties}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ptr__glyph">
          <path
            d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="sr-only">
        {busy ? 'Refreshing' : progress >= 1 ? 'Release to refresh' : 'Pull to refresh'}
      </span>
    </div>
  );
}
