import { useSyncExternalStore } from 'react';
import { applySeason, today, type FestiveLevel, type Season } from './season';

export interface SeasonState {
  season: Season | null;
  level: FestiveLevel;
  /** Today in IST, YYYY-MM-DD. */
  date: string;
}

const CHANGED = 'inovx:season';

let snapshot = '';
let parsed: SeasonState = { season: null, level: 'still', date: '' };

/*
  Worked out when something could have changed — a minute passing, the tab
  coming back, the switch moving — and cached between, so a render only reads.
*/
function refresh(): void {
  const { season, level } = applySeason();
  const date = today();
  const next = `${season ?? ''}|${level}|${date}`;
  if (next !== snapshot) {
    snapshot = next;
    parsed = { season, level, date };
  }
}

if (typeof window !== 'undefined') refresh();

function read(): string {
  return snapshot;
}

function subscribe(notify: () => void): () => void {
  const onChange = () => {
    refresh();
    notify();
  };
  // A minute is fine-grained enough for midnight and for 6 PM.
  const timer = window.setInterval(onChange, 60_000);
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.addEventListener(CHANGED, onChange);
  document.addEventListener('visibilitychange', onChange);
  motion.addEventListener('change', onChange);
  return () => {
    window.clearInterval(timer);
    window.removeEventListener(CHANGED, onChange);
    document.removeEventListener('visibilitychange', onChange);
    motion.removeEventListener('change', onChange);
  };
}

/** Tells every `useSeason` to look again — after the Settings switch moves. */
export function seasonChanged(): void {
  window.dispatchEvent(new Event(CHANGED));
}

export function useSeason(): SeasonState {
  useSyncExternalStore(subscribe, read, () => '');
  return parsed;
}
