import { useMemo } from 'react';
import { useTasks } from '../../store/taskStore';
import { useDomainSlugs } from '../../store/ClubProvider';
import { DOMAIN_LABELS, type Domain } from '../../lib/tasks';
import { DIWALI, daysBetween } from '../season';
import { useSeason } from '../useSeason';
import { finishedThisWeek } from '../lamps';
import { Diya } from './Diya';

/** Petals per ring. A ring full of petals is a domain that finished twelve things. */
const PETALS = 12;

function countdown(date: string): string {
  const days = daysBetween(date, DIWALI.day);
  if (days > 1) return `${days} days to Deepavali`;
  if (days === 1) return 'Deepavali is tomorrow';
  if (days === 0) return 'Happy Deepavali';
  return 'The lamps stay lit till 14 Nov';
}

/**
 * The top of the Command Deck and My Day for the festival: a night sky with a
 * striped sun on the horizon and a lamp-lit grid running toward it, and beside
 * it this week's rangoli — drawn from what the club actually finished.
 */
export function DiwaliHero({ rangoli }: { rangoli?: RangoliRing[] } = {}) {
  const { season, date } = useSeason();
  if (season !== 'diwali') return null;

  return (
    <div className="dw-hero-wrap">
      <section className="dw-hero" aria-label="Deepavali">
        <span className="dw-hero__sun" aria-hidden="true" />
        <span className="dw-hero__floor" aria-hidden="true" />
        <span className="dw-hero__lanterns" aria-hidden="true">
          <i /><i /><i /><i /><i />
        </span>
        <span className="dw-hero__fireworks" aria-hidden="true">
          <i /><i /><i />
        </span>
        <span className="dw-hero__horizon" aria-hidden="true">
          {Array.from({ length: 7 }, (_, index) => <Diya key={index} size={22} />)}
        </span>

        <div className="dw-hero__copy">
          <span className="dw-hero__chip">
            <Diya size={16} /> {countdown(date)}
          </span>
          <h2 className="dw-hero__title">Festival of Lights</h2>
          <p className="dw-hero__sub">INOVX · Deepavali &rsquo;26</p>
        </div>
      </section>

      {rangoli ? <RangoliRecord rings={rangoli} /> : <Rangoli />}
    </div>
  );
}

function Rangoli() {
  const { tasks } = useTasks();
  const domains = useDomainSlugs();

  const rings = useMemo(() => {
    const finished = finishedThisWeek(tasks);
    return domains.map((domain: Domain) => ({
      domain,
      count: finished.filter((task) => task.domain === domain).length,
    }));
  }, [tasks, domains]);

  return <RangoliRecord rings={rings} />;
}

export interface RangoliRing {
  domain: Domain;
  count: number;
}

/** The record itself, drawn from whatever counts it is handed. */
export function RangoliRecord({ rings }: { rings: RangoliRing[] }) {
  const total = rings.reduce((sum, ring) => sum + ring.count, 0);

  return (
    <section className="dw-rangoli" aria-label="This week's rangoli">
      <figure className="dw-rangoli__figure">
        <svg viewBox="-110 -110 220 220" className="dw-rangoli__disc" aria-hidden="true">
          <circle r="106" className="dw-rangoli__vinyl" />
          {[98, 92, 86].map((r) => <circle key={r} r={r} className="dw-rangoli__groove" />)}
          <g className="dw-rangoli__spin">
            {rings.map((ring, i) => {
              const radius = 36 + i * 9.5;
              const lit = Math.min(ring.count, PETALS);
              return (
                <g key={ring.domain} style={{ '--petal': `var(--dom-${ring.domain})` } as React.CSSProperties}>
                  {Array.from({ length: PETALS }, (_, k) => {
                    const angle = (360 / PETALS) * k + (i % 2) * (180 / PETALS);
                    return (
                      <ellipse
                        key={k}
                        className={k < lit ? 'dw-petal dw-petal--lit' : 'dw-petal'}
                        rx="4.4"
                        ry="2.3"
                        transform={`rotate(${angle}) translate(${radius} 0)`}
                        style={{ '--i': i * PETALS + k } as React.CSSProperties}
                      />
                    );
                  })}
                </g>
              );
            })}
          </g>
          <circle r="27" className="dw-rangoli__label" />
          <text className="dw-rangoli__label-top" y="-3" textAnchor="middle">INOVX</text>
          <text className="dw-rangoli__label-sub" y="9" textAnchor="middle">Side A · Deepavali</text>
          <circle r="2.4" className="dw-rangoli__hole" />
        </svg>
        <figcaption className="dw-rangoli__caption">
          <strong>{total}</strong> {total === 1 ? 'task' : 'tasks'} finished this week — a petal for each
        </figcaption>
      </figure>

      <ul className="dw-rangoli__legend" role="list">
        {rings.map((ring) => (
          <li key={ring.domain}>
            <span className="dw-rangoli__swatch" style={{ background: `var(--dom-${ring.domain})` }} />
            <span className="dw-rangoli__name">{DOMAIN_LABELS[ring.domain]}</span>
            <span className="dw-rangoli__count tnum">{ring.count}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
