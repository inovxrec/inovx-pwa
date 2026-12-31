import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../store/authStore';
import { celebrate, setSeasonalCelebration } from '../../lib/celebrate';
import { NEWYEAR, istHour, type FestiveLevel, type Season } from '../season';
import { createSky } from '../diwali/sky';
import { Deck } from './Deck';

const SHELL_COLOURS = ['--ny-amber', '--ny-blue', '--ny-cream', '--ny-pink'];

export interface NewYearLayerProps {
  season: Season;
  level: FestiveLevel;
  /** Today in IST. */
  date: string;
}

function seenToday(key: string, date: string): boolean {
  try {
    return localStorage.getItem(key) === date;
  } catch {
    return false;
  }
}

function markSeen(key: string, date: string): void {
  try {
    localStorage.setItem(key, date);
  } catch {
    // Private mode: it may show again. Harmless.
  }
}

/**
 * What the New Year draws over the app: an opening once a day, a firework when
 * a task is finished, the last minute of 2026, and a card on 1 January. Nothing
 * falls, and nothing moves while someone is only working.
 *
 * Fetched lazily, and only while it is on.
 */
export function NewYearLayer({ season, level, date }: NewYearLayerProps) {
  const moving = level === 'full' || level === 'lite';
  const lite = level === 'lite';

  const introKey = 'inovx.newyear.opening';
  const [intro, setIntro] = useState(() => moving && !seenToday(introKey, date));
  const cardKey = 'inovx.newyear.card';
  const [showCard, setShowCard] = useState(() => date === NEWYEAR.day && !seenToday(cardKey, date));

  useEffect(() => {
    if (!moving) return;
    const sky = createSky(lite, SHELL_COLOURS);
    setSeasonalCelebration((x, y, tone) => sky.firework(x, y, tone));
    return () => {
      setSeasonalCelebration(null);
      sky.destroy();
    };
  }, [moving, lite]);

  // New Year's Eve: the last minute of 2026, for anyone with the app open.
  const [midnight, setMidnight] = useState(false);
  useEffect(() => {
    if (season !== 'newyear-eve' || date !== NEWYEAR.last) return;
    const timer = window.setInterval(() => {
      if (istHour() === 23 && secondsToMidnight() <= 60) setMidnight(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [season, date]);

  return (
    <>
      {intro && (
        <NewYearOpening
          turned={season === 'newyear'}
          lite={lite}
          onDone={() => {
            markSeen(introKey, date);
            setIntro(false);
          }}
        />
      )}
      {!intro && !midnight && showCard && (
        <NewYearCard
          still={!moving}
          lite={lite}
          onClose={() => {
            markSeen(cardKey, date);
            setShowCard(false);
          }}
        />
      )}
      {midnight && <Midnight still={!moving} lite={lite} onDone={() => setMidnight(false)} />}
    </>
  );
}

function secondsToMidnight(now = Date.now()): number {
  // IST has no daylight saving, so the offset is a constant.
  return 86_400 - (Math.floor(now / 1000 + 19_800) % 86_400);
}

/** The once-a-day opening. A tap skips it. */
export function NewYearOpening({ turned, lite, onDone }: { turned: boolean; lite?: boolean; onDone: () => void }) {
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });
  useEffect(() => {
    const timer = window.setTimeout(() => finish.current(), 2900);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <div className="ny-screen ny-screen--opening" role="presentation" onClick={() => finish.current()}>
      <Deck layout="below" lite={lite} fireworks={turned} />
      <p className={turned ? 'ny-screen__year ny-screen__year--mint' : 'ny-screen__year'}>{turned ? '2027' : '2026'}</p>
      <p className="ny-screen__line">{turned ? 'Happy New Year' : 'Last few tracks'}</p>
    </div>
  );
}

/** New Year's Day's card, once, with the person's name. */
export function NewYearCard({ still, lite, onClose }: { still?: boolean; lite?: boolean; onClose: () => void }) {
  const { session } = useAuth();
  const button = useRef<HTMLButtonElement>(null);
  const first = session?.name.split(' ')[0] ?? '';

  useEffect(() => {
    button.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="ny-scrim" onClick={onClose}>
      <div
        className="ny-card"
        role="dialog"
        aria-modal="true"
        aria-label="Happy New Year"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="ny-card__art">
          <Deck layout="below" still={still} lite={lite} fireworks />
          <p className="ny-screen__year ny-screen__year--mint" aria-hidden="true">2027</p>
        </div>
        <div className="ny-card__body">
          <h2 className="ny-card__title">Happy New Year{first ? `, ${first}` : ''}</h2>
          <p className="ny-card__line">Thank you for 2026. We hope 2027 is a joyful, healthy one for you.</p>
          <button
            ref={button}
            type="button"
            className="ny-card__go"
            onClick={(event) => {
              celebrate(event.currentTarget, '--ny-amber');
              onClose();
            }}
          >
            Start 2027
          </button>
        </div>
      </div>
    </div>
  );
}

/** The last minute of 2026, then 2027 under fireworks. A tap closes it. */
export function Midnight({
  still,
  lite,
  onDone,
  from,
}: {
  still?: boolean;
  lite?: boolean;
  onDone: () => void;
  /** Seconds to count from. The preview starts at 10 rather than waiting a minute. */
  from?: number;
}) {
  const [ends] = useState(() => Date.now() + (from ?? secondsToMidnight()) * 1000);
  const [left, setLeft] = useState(() => Math.max(0, Math.ceil((ends - Date.now()) / 1000)));
  const finish = useRef(onDone);
  useEffect(() => { finish.current = onDone; });

  useEffect(() => {
    const timer = window.setInterval(() => setLeft(Math.max(0, Math.ceil((ends - Date.now()) / 1000))), 200);
    return () => window.clearInterval(timer);
  }, [ends]);

  const turned = left === 0;
  useEffect(() => {
    if (!turned) return;
    const timer = window.setTimeout(() => finish.current(), 9000);
    return () => window.clearTimeout(timer);
  }, [turned]);

  return (
    <div className="ny-screen" onClick={onDone}>
      <Deck layout="below" still={still} lite={lite} fireworks={turned} />
      <p className={turned ? 'ny-screen__year ny-screen__year--mint' : 'ny-screen__year tnum'}>{turned ? '2027' : left}</p>
      <p className="ny-screen__line" role="status">{turned ? 'Happy New Year' : 'Seconds left of 2026'}</p>
    </div>
  );
}
