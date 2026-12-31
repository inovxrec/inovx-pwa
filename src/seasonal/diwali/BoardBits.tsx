import type { ComponentType } from 'react';
import { STATE_LABELS, type Domain, type TaskState } from '../../lib/tasks';
import type { Season } from '../season';
import { useSeason } from '../useSeason';
import { IconGift } from '../winter/icons';
import { NEWYEAR_LINES, NEWYEAR_STATES, XMAS_LINES, XMAS_STATES } from '../winter/words';
import { Diya } from './Diya';
import { DOMAIN_LINES, diwaliStateLabel } from './words';

/*
  The board's seasonal dressing, for every season, behind one set of names the
  screens already use. Which seasons dress the board at all is a choice: the
  lighter phases (the Christmas easter egg, early Christmas) leave it alone.
*/

const DRESSED: Season[] = ['diwali', 'xmas-full', 'newyear-eve', 'newyear'];

function wordsFor(season: Season | null): Partial<Record<TaskState, string>> | null {
  if (season === 'xmas-full') return XMAS_STATES;
  if (season === 'newyear-eve' || season === 'newyear') return NEWYEAR_STATES;
  return null;
}

/** The website's waveform, in pixels. */
const WAVE = [2, 3, 5, 3, 4, 8, 13, 7, 16, 20, 12, 17, 9, 14, 18, 11, 6, 10, 5, 7, 3, 4, 2];

/** A column or group heading's visible words — the season's while it is on. */
export function useStateLabel(): (state: TaskState) => string {
  const { season } = useSeason();
  if (season === 'diwali') return diwaliStateLabel;
  const words = wordsFor(season);
  return (state) => words?.[state] ?? STATE_LABELS[state];
}

/**
 * A garland across the top of a board — marigolds for Diwali, pine and baubles
 * for Christmas, the website's waveform for the New Year — with what that domain is up to.
 */
export function BoardToran({ domain, committee }: { domain?: Domain; committee?: boolean }) {
  const { season } = useSeason();
  if (!season || !DRESSED.includes(season)) return null;

  if (season === 'diwali') {
    const line = committee ? 'lighting it up together' : domain ? DOMAIN_LINES[domain] : 'every lamp in the club';
    return (
      <div className="dw-toran" aria-hidden="true">
        <span className="dw-toran__string" />
        <span className="dw-toran__line">
          <Diya size={16} /> Deepavali &rsquo;26 · {line}
        </span>
      </div>
    );
  }

  if (season !== 'xmas-full') {
    const line = committee ? 'starting 2027 together' : domain ? NEWYEAR_LINES[domain] : 'every corner of the club';
    return (
      <div className="ny-wave" aria-hidden="true">
        <span className="ny-wave__bars">
          {WAVE.map((height, index) => <i key={index} style={{ height }} />)}
        </span>
        <span className="ny-wave__line">{line[0].toUpperCase() + line.slice(1)}</span>
      </div>
    );
  }

  const line = committee ? 'all hands for the holidays' : domain ? XMAS_LINES[domain] : 'every corner of the club';

  return (
    <div className="wn-garland" aria-hidden="true">
      <span className="wn-garland__string" />
      <span className="wn-garland__line">
        ❄ Christmas ’26 · {line}
      </span>
    </div>
  );
}

/** How many the shelf shows before it says "+n". */
const SHELF = 7;

/**
 * The Done column's shelf: one lit thing per task on this board finished in
 * the last seven days, counted from the log (`lamps.ts`). Diyas for Diwali,
 * baubles for Christmas, stars for the New Year.
 */
export function LampShelf({ count }: { count: number }) {
  const { season } = useSeason();
  if (!season || !DRESSED.includes(season)) return null;

  const lit = Math.min(count, SHELF);
  const kind = season === 'diwali' ? 'diya' : season === 'xmas-full' ? 'bauble' : 'star';

  return (
    <span
      className={kind === 'diya' ? 'dw-shelf' : 'wn-shelf'}
      title={`${count} finished this week`}
      aria-label={`${count} finished this week`}
      role="img"
    >
      {Array.from({ length: SHELF }, (_, index) =>
        kind === 'diya' ? (
          <Diya key={index} size={14} lit={index < lit} />
        ) : (
          <span
            key={index}
            className={`wn-shelf__${kind}${index < lit ? ` wn-shelf__${kind}--lit` : ''}`}
          />
        ),
      )}
      {count > SHELF && (
        <span className={kind === 'diya' ? 'dw-shelf__more tnum' : 'wn-shelf__more tnum'}>
          +{count - SHELF}
        </span>
      )}
    </span>
  );
}

/** The notifications icon for the festival: a box of sweets with a bow. */
export function IconMithai() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h16v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
      <path d="M3 7.5h18V10H3z" />
      <path d="M12 7.5v13" />
      <path d="M12 7.5C10.5 4 7.5 4.2 7.6 6c.1 1.3 2.4 1.5 4.4 1.5zM12 7.5c1.5-3.5 4.5-3.3 4.4-1.5-.1 1.3-2.4 1.5-4.4 1.5z" />
      <circle cx="8" cy="14.6" r="1.6" className="dw-ladoo" />
      <circle cx="16" cy="14.6" r="1.6" className="dw-ladoo" />
    </svg>
  );
}

/** The Alerts icon a season swaps in, if any. */
export function seasonalAlertsIcon(season: Season | null): ComponentType | null {
  if (season === 'diwali') return IconMithai;
  if (season === 'xmas-full') return IconGift;
  return null;
}
