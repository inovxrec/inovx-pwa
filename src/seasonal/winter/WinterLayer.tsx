import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../store/authStore';
import { celebrate, setSeasonalCelebration } from '../../lib/celebrate';
import { XMAS, type FestiveLevel, type Season } from '../season';
import { createSky, type Sky } from '../diwali/sky';
import { Pine } from './icons';

export interface WinterLayerProps {
  season: Season;
  level: FestiveLevel;
  /** Today in IST. */
  date: string;
}

const XMAS_COLOURS = ['--wn-red', '--wn-green', '--wn-gold', '--wn-snow'];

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
 * Everything the Christmas seasons draw over the app, by phase:
 *
 *   xmas-egg     a Santa hat (CSS), snow in pull-to-refresh (CSS), and three taps
 *                on the logo bring a flurry. Nothing announces any of it.
 *   xmas         gentle snowfall behind the screens; finishing a task opens a present
 *   xmas-full    + snow on every screen change, the daily opening, Christmas Day's card
 *
 * Fetched lazily, and only in those seasons.
 */
export function WinterLayer({ season, level, date }: WinterLayerProps) {
  const moving = level === 'full' || level === 'lite';
  const lite = level === 'lite';
  const sky = useRef<Sky | null>(null);

  const opens = season === 'xmas-full';
  const introKey = `inovx.${season}.intro`;
  const [intro, setIntro] = useState(() => moving && opens && !seenToday(introKey, date));

  const cardKey = 'inovx.xmas.card';
  const [showCard, setShowCard] = useState(() => date === XMAS.day && !seenToday(cardKey, date));

  // The sky, and what finishing a task looks like this season.
  useEffect(() => {
    if (!moving) return;
    const instance = createSky(lite, XMAS_COLOURS);
    sky.current = instance;

    if (season === 'xmas' || season === 'xmas-full') {
      setSeasonalCelebration((x, y, tone) => instance.gift(x, y, tone));
    }

    return () => {
      setSeasonalCelebration(null);
      sky.current = null;
      instance.destroy();
    };
  }, [moving, lite, season]);

  // The easter egg: three quick taps on the logo, and it snows.
  useEffect(() => {
    if (season !== 'xmas-egg' || !moving) return;
    let taps: number[] = [];
    function onClick(event: MouseEvent) {
      if (!(event.target as Element | null)?.closest('.logo')) return;
      const now = event.timeStamp;
      taps = [...taps.filter((t) => now - t < 900), now];
      if (taps.length >= 3) {
        taps = [];
        sky.current?.flurry(lite ? 30 : 70);
      }
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [season, moving, lite]);

  // Every screen change gets a flurry once Christmas is in full swing.
  const { pathname } = useLocation();
  const firstPath = useRef(true);
  useEffect(() => {
    if (firstPath.current) {
      firstPath.current = false;
      return;
    }
    if (!moving) return;
    if (season === 'xmas-full') sky.current?.flurry(lite ? 10 : 22);
  }, [pathname, season, moving, lite]);

  return (
    <>
      {season !== 'xmas-egg' && <Snowfall level={level} />}

      {intro && (
        <WinterIntro
          onStart={() => sky.current?.flurry(lite ? 20 : 44)}
          onDone={() => {
            markSeen(introKey, date);
            setIntro(false);
          }}
        />
      )}

      {!intro && showCard && (
        <WinterCard
          onClose={() => {
            markSeen(cardKey, date);
            setShowCard(false);
          }}
        />
      )}
    </>
  );
}

/**
 * Snow behind the screens. Plain elements on the compositor: no canvas, no per-frame script. A small phone
 * gets fewer flakes; reduced motion gets none.
 */
export function Snowfall({ level }: { level: FestiveLevel }) {
  const count = level === 'full' ? 26 : level === 'lite' ? 10 : 0;
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        // Spread evenly, then jittered, so the screen never looks empty on one side.
        const left = ((i + 0.5) / count) * 100 + (((i * 37) % 11) - 5);
        return {
          left: `${Math.max(0, Math.min(100, left))}%`,
          size: `${2 + ((i * 7) % 5)}px`,
          duration: `${9 + ((i * 13) % 9)}s`,
          delay: `${-((i * 1.7) % 14)}s`,
          drift: `${((i * 23) % 40) - 20}px`,
        };
      }),
    [count],
  );

  if (count === 0) return null;

  return (
    <div className="wn-snow" aria-hidden="true">
      {flakes.map((flake, i) => (
        <i
          key={i}
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            '--drift': flake.drift,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/** The daily opening for full Christmas. */
export function WinterIntro({ onStart, onDone }: { onStart?: () => void; onDone: () => void }) {
  const done = useRef(false);

  function finish() {
    if (done.current) return;
    done.current = true;
    onDone();
  }

  useEffect(() => {
    onStart?.();
    const timer = window.setTimeout(finish, 2900);
    return () => window.clearTimeout(timer);
    // Once per mount; finish only reads a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="wn-intro" role="presentation" onClick={finish}>
      <span className="wn-intro__osd" aria-hidden="true">▶ PLAY&nbsp;&nbsp;SP</span>
      <div className="wn-intro__centre"><Pine size={96} className="wn-intro__pine" /></div>
      <p className="wn-intro__live">INOVX · Live</p>
      <p className="wn-intro__title">Merry Christmas &rsquo;26</p>
    </div>
  );
}

/** Christmas Day's card, once, with the person's name. */
export function WinterCard({ onClose }: { onClose: () => void }) {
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
    <div className="dw-ticket-scrim wn-card-scrim" onClick={onClose}>
      <div
        className="wn-card"
        role="dialog"
        aria-modal="true"
        aria-label="Merry Christmas"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="wn-card__ribbon" aria-hidden="true" />
        <div className="wn-card__body">
          <Pine size={56} className="wn-card__art" />
          <h2 className="wn-card__name">Merry Christmas{first ? `, ${first}` : ''}</h2>
          <p className="wn-card__line">From all of us at INOVX — rest, eat well, and come back brighter.</p>
          <dl className="dw-ticket__meta wn-card__meta">
            <div><dt>From</dt><dd>INOVX</dd></div>
            <div><dt>To</dt><dd>You</dd></div>
            <div><dt>Day</dt><dd>25 Dec 2026</dd></div>
          </dl>
          <button
            ref={button}
            type="button"
            className="wn-card__go"
            onClick={(event) => {
              celebrate(event.currentTarget, '--wn-red');
              onClose();
            }}
          >
            Unwrap
          </button>
        </div>
      </div>
    </div>
  );
}
