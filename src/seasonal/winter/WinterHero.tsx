import { useMemo } from 'react';
import { useTasks } from '../../store/taskStore';
import { useDomainSlugs } from '../../store/ClubProvider';
import { DOMAIN_LABELS, type Domain } from '../../lib/tasks';
import { XMAS, daysBetween } from '../season';
import { finishedThisWeek } from '../lamps';

interface Ring {
  domain: Domain;
  count: number;
}

function chip(date: string): string {
  const days = daysBetween(date, XMAS.day);
  if (days > 1) return `${days} days to Christmas`;
  if (days === 1) return 'Christmas Eve';
  if (days === 0) return 'Merry Christmas';
  return 'Still merry';
}

/**
 * The top of the landing screens through December: a snowy night with a glowing
 * star. Beside it, what the club has actually done.
 */
export function WinterHero({
  date,
  sample,
}: {
  date: string;
  /** Sample numbers for the dev preview; the app always reads the live store. */
  sample?: { rings: Ring[] };
}) {
  return (
    <div className="dw-hero-wrap">
      <section className="wn-hero" aria-label="Christmas">
        <span className="wn-hero__stars" aria-hidden="true" />
        <span className="wn-hero__star" aria-hidden="true" />
        <span className="wn-hero__hills" aria-hidden="true" />
        <span className="wn-hero__pines" aria-hidden="true" />
        <span className="wn-hero__flakes" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => <i key={i} />)}
        </span>
        <div className="wn-hero__copy">
          <span className="wn-hero__chip">❄ {chip(date)}</span>
          <h2 className="wn-hero__title">Merry &amp; Bright</h2>
          <p className="wn-hero__sub">INOVX · Christmas &rsquo;26</p>
        </div>
      </section>

      {sample ? <OrnamentTreeView rings={sample.rings} /> : <OrnamentTree />}
    </div>
  );
}

function useWeekRings(): Ring[] {
  const { tasks } = useTasks();
  const domains = useDomainSlugs();
  return useMemo(() => {
    const finished = finishedThisWeek(tasks);
    return domains.map((domain: Domain) => ({
      domain,
      count: finished.filter((task) => task.domain === domain).length,
    }));
  }, [tasks, domains]);
}

/*
  Where ornaments hang: rows down a triangle, widening as they go. Worked out
  once, not per render.
*/
const SLOTS: { x: number; y: number }[] = (() => {
  const slots: { x: number; y: number }[] = [];
  const rows = [2, 3, 4, 5, 6, 7, 8];
  rows.forEach((count, row) => {
    const y = 58 + row * 18;
    const half = 12 + row * 10.5;
    for (let i = 0; i < count; i += 1) {
      const x = 100 - half + ((i + 0.5) * (half * 2)) / count;
      slots.push({ x, y: y + (i % 2 ? 2 : -2) });
    }
  });
  return slots;
})();

/** One ornament per task finished this week, in its domain's colour. */
function OrnamentTree() {
  return <OrnamentTreeView rings={useWeekRings()} />;
}

export function OrnamentTreeView({ rings }: { rings: Ring[] }) {
  const colours = rings.flatMap((ring) => Array.from({ length: ring.count }, () => ring.domain));
  const total = colours.length;

  return (
    <section className="dw-rangoli wn-tree" aria-label="This week's tree">
      <figure className="dw-rangoli__figure">
        <svg viewBox="0 0 200 210" className="wn-tree__svg" aria-hidden="true">
          <path className="wn-tree__body" d="M100 26 L168 186 H32 Z" />
          <path className="wn-tree__shade" d="M100 26 L168 186 H100 Z" />
          <rect className="wn-tree__trunk" x="90" y="186" width="20" height="16" rx="3" />
          <path className="wn-tree__lights" d="M78 76 Q100 86 122 72 M66 112 Q100 126 136 106 M52 148 Q100 166 150 142" />
          {SLOTS.map((slot, i) => (
            <circle
              key={i}
              cx={slot.x}
              cy={slot.y}
              r={i < total ? 5.6 : 3.4}
              className={i < total ? 'wn-orn wn-orn--lit' : 'wn-orn'}
              style={
                i < total
                  ? ({ '--orn': `var(--dom-${colours[i]})`, '--i': i } as React.CSSProperties)
                  : undefined
              }
            />
          ))}
          <path
            className={total > 0 ? 'wn-tree__star wn-tree__star--lit' : 'wn-tree__star'}
            d="M100 6l5.4 11.2 12.2 1.6-9 8.4 2.3 12.2L100 33.4l-10.9 6 2.3-12.2-9-8.4 12.2-1.6z"
          />
        </svg>
        <figcaption className="dw-rangoli__caption">
          <strong>{total}</strong> {total === 1 ? 'task' : 'tasks'} finished this week — an ornament for each
          {total > SLOTS.length && ` (${total - SLOTS.length} more than the tree can hold)`}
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
