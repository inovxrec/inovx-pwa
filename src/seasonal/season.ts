/*
  INOVX seasonal layer — which season it is, decided by the calendar alone.

  Everything seasonal is an add-on: it reads `data-season` on <html> and draws
  on top of the base design, never in place of it. Turning a season off is the
  attribute going away — at midnight IST on the day it ends, with nothing to
  deploy.

  The dates are the club's, written 2026-10-31:
    diwali        31 Oct – 14 Nov 2026   Deepavali day 8 Nov
    (nothing)     15 – 17 Nov
    xmas-egg      18 – 26 Nov            a Santa hat and a few snowflakes, if you look
    xmas          27 Nov – 14 Dec        snow, lights, holly
    xmas-full     15 – 26 Dec            every screen and transition; Christmas Day 25 Dec
    newyear-eve   27 – 31 Dec            Christmas is over: the website's turntable counts down to
                                         2027; midnight on the 31st
    newyear       1 – 7 Jan 2027         the same look, turned over to 2027. The end date is a suggestion the
                                         club has not confirmed — change NEWYEAR.end.

  Only IST counts. A member abroad still sees the club's festival on the
  club's calendar.
*/

export type Season = 'diwali' | 'xmas-egg' | 'xmas' | 'xmas-full' | 'newyear-eve' | 'newyear';

/** How much of the season a device gets. */
export type FestiveLevel = 'full' | 'lite' | 'still' | 'off';

export const DIWALI = { start: '2026-10-31', end: '2026-11-14', day: '2026-11-08' } as const;
export const XMAS = { egg: '2026-11-18', start: '2026-11-27', full: '2026-12-15', day: '2026-12-25', end: '2026-12-26' } as const;
export const NEWYEAR = { eve: '2026-12-27', last: '2026-12-31', day: '2027-01-01', end: '2027-01-07' } as const;

/** In date order; the first range a date falls in wins. */
const CALENDAR: { season: Season; from: string; to: string }[] = [
  { season: 'diwali', from: DIWALI.start, to: DIWALI.end },
  { season: 'xmas-egg', from: XMAS.egg, to: '2026-11-26' },
  { season: 'xmas', from: XMAS.start, to: '2026-12-14' },
  { season: 'xmas-full', from: XMAS.full, to: XMAS.end },
  { season: 'newyear-eve', from: NEWYEAR.eve, to: NEWYEAR.last },
  { season: 'newyear', from: NEWYEAR.day, to: NEWYEAR.end },
];

/** The day each season builds to, which gets its own greeting. */
export const BIG_DAY: Partial<Record<Season, string>> = {
  diwali: DIWALI.day,
  'xmas-full': XMAS.day,
  newyear: NEWYEAR.day,
};

const IST_DATE = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
const IST_HOUR = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23',
});

/** Today in IST as YYYY-MM-DD. */
export function istDate(now = new Date()): string {
  return IST_DATE.format(now);
}

export function istHour(now = new Date()): number {
  return Number(IST_HOUR.format(now));
}

/*
  Development only: `?season=diwali|none` and `?date=YYYY-MM-DD` pin what the
  calendar would say, so a layout can be looked at before its day. Stripped
  from production builds by the DEV check — the live app answers to the date.
*/
function devOverride(name: string): string | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  // A preview server can be started with its date pinned: VITE_PREVIEW_DATE=2026-12-15.
  if (name === 'date' && import.meta.env.VITE_PREVIEW_DATE) return import.meta.env.VITE_PREVIEW_DATE;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get(name);
    if (fromUrl !== null) sessionStorage.setItem(`inovx.dev.${name}`, fromUrl);
    return sessionStorage.getItem(`inovx.dev.${name}`);
  } catch {
    return null;
  }
}

export function today(now = new Date()): string {
  return devOverride('date') ?? istDate(now);
}

export function seasonOn(date: string): Season | null {
  const forced = devOverride('season');
  if (forced === 'none') return null;
  if (forced && CALENDAR.some((entry) => entry.season === forced)) return forced as Season;
  return CALENDAR.find((entry) => date >= entry.from && date <= entry.to)?.season ?? null;
}

/** Whole days from `from` to `to`, both YYYY-MM-DD. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

const FESTIVE_KEY = 'inovx.festive';

/** The Settings switch. Per device, which is what it is for. */
export function festiveSwitchedOff(): boolean {
  try {
    return localStorage.getItem(FESTIVE_KEY) === 'off';
  } catch {
    return false;
  }
}

export function setFestiveSwitch(on: boolean): void {
  try {
    if (on) localStorage.removeItem(FESTIVE_KEY);
    else localStorage.setItem(FESTIVE_KEY, 'off');
  } catch {
    // Private mode: the switch lasts for this visit only, through the attribute.
  }
}

/**
 * What this device should get. Reduced motion keeps the colours and the still
 * artwork and nothing that moves. A small or data-saving phone keeps the
 * look but drops the particle work — the sparkler trail, the lanterns, half
 * the fireworks.
 */
export function festiveLevel(): FestiveLevel {
  if (festiveSwitchedOff()) return 'off';
  if (typeof window === 'undefined') return 'still';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return 'still';

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const small =
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    (nav.deviceMemory ?? 8) <= 3 ||
    nav.connection?.saveData === true;
  return small ? 'lite' : 'full';
}

/**
 * Writes the season onto <html>. Called once before React renders, so even the
 * boot screen wears it, and again every minute so an open app crosses midnight
 * — and 6 PM — on its own.
 */
export function applySeason(now = new Date()): { season: Season | null; level: FestiveLevel } {
  const root = document.documentElement;
  const date = today(now);
  const season = seasonOn(date);
  const level = festiveLevel();

  if (season && level !== 'off') {
    root.dataset.season = season;
    root.dataset.festive = level;
    // Evenings go darker and the lamps brighter; Deepavali day, brighter still.
    if (istHour(now) >= 18) root.dataset.seasonNight = '';
    else delete root.dataset.seasonNight;
    if (BIG_DAY[season] === date) root.dataset.seasonDay = '';
    else delete root.dataset.seasonDay;
  } else {
    delete root.dataset.season;
    delete root.dataset.festive;
    delete root.dataset.seasonNight;
    delete root.dataset.seasonDay;
  }

  return { season: season && level !== 'off' ? season : null, level };
}
