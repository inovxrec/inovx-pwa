import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../store/authStore';
import { celebrate, setSeasonalCelebration } from '../../lib/celebrate';
import { DIWALI, type FestiveLevel } from '../season';
import { createSky } from './sky';
import { Diya } from './Diya';

export interface DiwaliLayerProps {
  level: FestiveLevel;
  /** Today in IST. */
  date: string;
}

const INTRO_KEY = 'inovx.diwali.intro';
const TICKET_KEY = 'inovx.diwali.ticket';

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
    // Private mode: it may play again tomorrow-or-sooner. Harmless.
  }
}

/**
 * Everything Diwali draws over the whole app, mounted by the shell only while
 * the season is on. Fetched lazily, so the other 350 days of the year never
 * download it.
 */
export function DiwaliLayer({ level, date }: DiwaliLayerProps) {
  const moving = level === 'full' || level === 'lite';
  const [intro, setIntro] = useState(() => moving && !seenToday(INTRO_KEY, date));
  const [ticket, setTicket] = useState(() => date === DIWALI.day && !seenToday(TICKET_KEY, date));

  // The sky: fireworks for finished work, and the sparkler that follows a finger.
  useEffect(() => {
    if (!moving) return;
    const sky = createSky(level === 'lite');
    setSeasonalCelebration((x, y, tone) => sky.firework(x, y, tone));

    let lastSpark = 0;
    function onMove(event: PointerEvent) {
      const now = event.timeStamp;
      if (now - lastSpark < 24) return;
      lastSpark = now;
      sky.spark(event.clientX, event.clientY);
    }
    if (level === 'full') window.addEventListener('pointermove', onMove, { passive: true });

    return () => {
      setSeasonalCelebration(null);
      window.removeEventListener('pointermove', onMove);
      sky.destroy();
    };
  }, [moving, level]);

  return (
    <>
      {intro && (
        <Intro
          onDone={() => {
            markSeen(INTRO_KEY, date);
            setIntro(false);
          }}
        />
      )}
      {!intro && ticket && (
        <Ticket
          onClose={() => {
            markSeen(TICKET_KEY, date);
            setTicket(false);
          }}
        />
      )}
    </>
  );
}

/**
 * The opening: a tracking glitch rolls past, one lamp flickers on, its light
 * runs out along a neon tube both ways, and the night's name lands. About two
 * and a half seconds, once a day, and a tap ends it.
 */
function Intro({ onDone }: { onDone: () => void }) {
  const done = useRef(false);

  function finish() {
    if (done.current) return;
    done.current = true;
    // The tube along the top bar draws itself as the curtain lifts.
    const root = document.documentElement;
    root.dataset.dwArrive = '';
    window.setTimeout(() => delete root.dataset.dwArrive, 1600);
    onDone();
  }

  useEffect(() => {
    const timer = window.setTimeout(finish, 2700);
    return () => window.clearTimeout(timer);
    // finish is stable for the life of this mount — it only reads a ref.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="dw-intro" role="presentation" onClick={finish}>
      <span className="dw-intro__vhs" />
      <div className="dw-intro__stage">
        <span className="dw-intro__tube dw-intro__tube--left" />
        <Diya size={76} className="dw-intro__diya" />
        <span className="dw-intro__tube dw-intro__tube--right" />
      </div>
      <p className="dw-intro__live">INOVX · Live</p>
      <p className="dw-intro__title">Deepavali '26</p>
      <span className="dw-intro__osd" aria-hidden="true">▶ PLAY&nbsp;&nbsp;SP</span>
      <span className="sr-only">Happy Deepavali from INOVX</span>
    </div>
  );
}

/** Deepavali day only: a ticket to the night, once, with the person's name on it. */
function Ticket({ onClose }: { onClose: () => void }) {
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
    <div className="dw-ticket-scrim" onClick={onClose}>
      <div
        className="dw-ticket"
        role="dialog"
        aria-modal="true"
        aria-label="Happy Deepavali"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="dw-ticket__stub" aria-hidden="true">
          <span>Admit one</span>
        </div>
        <div className="dw-ticket__body">
          <Diya size={44} className="dw-ticket__diya" />
          <p className="dw-ticket__tamil" lang="ta">இனிய தீபாவளி நல்வாழ்த்துக்கள்</p>
          <h2 className="dw-ticket__name">Happy Deepavali{first ? `, ${first}` : ''}</h2>
          <dl className="dw-ticket__meta">
            <div><dt>Seat</dt><dd>You</dd></div>
            <div><dt>Gate</dt><dd>INOVX</dd></div>
            <div><dt>Night</dt><dd>08 Nov 2026</dd></div>
          </dl>
          <button
            ref={button}
            type="button"
            className="dw-ticket__go"
            onClick={(event) => {
              celebrate(event.currentTarget, '--dw-marigold');
              onClose();
            }}
          >
            Light it up
          </button>
        </div>
      </div>
    </div>
  );
}
