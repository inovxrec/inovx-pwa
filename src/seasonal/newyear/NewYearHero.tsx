import { useEffect, useMemo, useState } from 'react';
import { useTasks } from '../../store/taskStore';
import { useDomainSlugs } from '../../store/ClubProvider';
import { DOMAIN_LABELS, type Domain } from '../../lib/tasks';
import { NEWYEAR } from '../season';
import { finishedSince, finishedThisWeek, firstFinishedSince } from '../lamps';
import { useSeason } from '../useSeason';
import { Deck } from './Deck';

interface Level {
  domain: Domain;
  count: number;
}

interface FirstTask {
  task: { title: string; number: string };
  at: string;
  by?: string;
}

export interface NewYearSample {
  levels: Level[];
  first: FirstTask | null;
  count: number;
}

const MIDNIGHT = Date.parse(`${NEWYEAR.day}T00:00:00+05:30`);
const STARTED = `${NEWYEAR.day}T00:00:00+05:30`;

/**
 * The top of the landing screens from 27 December to 7 January: the website's
 * turntable in code text, counting down to 2027 and then wishing it.
 */
export function NewYearHero({ date, sample }: { date: string; /** Dev preview only. */ sample?: NewYearSample }) {
  const { level } = useSeason();
  const turned = date >= NEWYEAR.day;

  return (
    <div className="dw-hero-wrap">
      <section className="ny-hero" aria-label={turned ? 'Happy New Year' : 'Countdown to 2027'}>
        <Deck still={level === 'still'} lite={level === 'lite'} fireworks={turned} />
        <div className="ny-hero__copy">
          {turned ? (
            <>
              <p className="ny-hero__year">2027</p>
              <h2 className="ny-hero__title">{date === NEWYEAR.day ? 'Happy New Year' : 'A new side to play'}</h2>
            </>
          ) : (
            <>
              <h2 className="ny-hero__title">{date === NEWYEAR.last ? '2027 starts tonight' : '2027 is nearly here'}</h2>
              <Countdown />
            </>
          )}
        </div>
      </section>

      {turned
        ? sample ? <FirstTaskView first={sample.first} count={sample.count} /> : <FirstTaskPanel />
        : sample ? <LevelsView levels={sample.levels} /> : <LevelsPanel />}
    </div>
  );
}

function Countdown() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.floor((MIDNIGHT - now) / 1000));
  const parts: [string, number][] = [
    ['days', Math.floor(left / 86_400)],
    ['hours', Math.floor(left / 3600) % 24],
    ['min', Math.floor(left / 60) % 60],
    ['sec', left % 60],
  ];
  return (
    <dl className="ny-count" role="timer" aria-live="off">
      {parts.map(([unit, value]) => (
        <div key={unit}>
          <dd className="tnum">{String(value).padStart(2, '0')}</dd>
          <dt>{unit}</dt>
        </div>
      ))}
    </dl>
  );
}

function LevelsPanel() {
  const { tasks } = useTasks();
  const domains = useDomainSlugs();
  const levels = useMemo(() => {
    const finished = finishedThisWeek(tasks);
    return domains.map((domain: Domain) => ({
      domain,
      count: finished.filter((task) => task.domain === domain).length,
    }));
  }, [tasks, domains]);
  return <LevelsView levels={levels} />;
}

/** Six names side by side on a phone; the full one is there for readers and on hover. */
const SHORT: Partial<Record<Domain, string>> = { technical: 'Tech', management: 'Mgmt', media: 'Media' };

/** Bars a level meter can show before it only says the number. */
const TOP = 8;

/** The year's last week as a level meter: one bar per task really finished. */
function LevelsView({ levels }: { levels: Level[] }) {
  const total = levels.reduce((sum, each) => sum + each.count, 0);
  return (
    <section className="ny-panel" aria-label="Finished this week">
      <h3 className="ny-panel__title">
        {total} {total === 1 ? 'task' : 'tasks'} finished this week
      </h3>
      <ul className="ny-levels" role="list">
        {levels.map(({ domain, count }) => (
          <li key={domain} style={{ '--tone': `var(--dom-${domain})` } as React.CSSProperties}>
            <span className="ny-levels__bars" aria-hidden="true">
              {Array.from({ length: TOP }, (_, i) => <i key={i} data-lit={i < count || undefined} />)}
            </span>
            <span className="ny-levels__count tnum">{count}</span>
            <span className="ny-levels__name" title={DOMAIN_LABELS[domain]}>
              <span aria-hidden="true">{SHORT[domain] ?? DOMAIN_LABELS[domain]}</span>
              <span className="sr-only">{DOMAIN_LABELS[domain]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FirstTaskPanel() {
  const { tasks } = useTasks();
  const first = useMemo(() => firstFinishedSince(tasks, STARTED), [tasks]);
  const count = useMemo(() => finishedSince(tasks, STARTED).length, [tasks]);
  return <FirstTaskView first={first} count={count} />;
}

/** Who finished the club's first task of 2027, read from the log. */
function FirstTaskView({ first, count }: { first: FirstTask | null; count: number }) {
  const when = first
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
      }).format(new Date(first.at))
    : '';
  return (
    <section className="ny-panel" aria-label="First task of 2027">
      <h3 className="ny-panel__title">First task of 2027</h3>
      {first ? (
        <>
          <p className="ny-panel__lead">{first.task.title}</p>
          <p className="ny-panel__note">
            {first.by ? <>Finished by <strong>{first.by}</strong></> : 'Finished'}, {when}
          </p>
        </>
      ) : (
        <p className="ny-panel__lead ny-panel__lead--open">Nobody has finished one yet. It could be yours.</p>
      )}
      <p className="ny-panel__note ny-panel__note--end">
        <strong className="tnum">{count}</strong> {count === 1 ? 'task' : 'tasks'} finished in 2027 so far
      </p>
    </section>
  );
}
