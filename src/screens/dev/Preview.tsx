import { useState } from 'react';
import { eventsByDate, type CalendarEvent } from '../../lib/club';
import { celebrate } from '../../lib/celebrate';
import type { Task, TaskState } from '../../lib/tasks';
import { useSeason } from '../../seasonal/useSeason';
import { NEWYEAR } from '../../seasonal/season';
import { AuthContext, type AuthContextValue } from '../../store/authStore';
import { Agenda } from '../calendar/Agenda';
import { Leaderboard } from '../people/Leaderboard';
import { DiwaliHero } from '../../seasonal/diwali/DiwaliHero';
import { DiwaliLayer } from '../../seasonal/diwali/DiwaliLayer';
import { BoardToran, LampShelf, seasonalAlertsIcon, useStateLabel } from '../../seasonal/diwali/BoardBits';
import { WinterHero } from '../../seasonal/winter/WinterHero';
import { NewYearHero } from '../../seasonal/newyear/NewYearHero';
import { Midnight, NewYearCard, NewYearLayer, NewYearOpening } from '../../seasonal/newyear/NewYearLayer';
import { WinterCard, WinterIntro, WinterLayer } from '../../seasonal/winter/WinterLayer';
import { Logo } from '../../ui/brand/Logo';
import { IconBell } from '../../ui/icons';
import { Avatar } from '../../ui/primitives/Avatar';
import { Button } from '../../ui/primitives/Button';
import { EmptyState, Card, TaskCard } from '../../ui/patterns';
import { StickerCoffee } from '../../ui/stickers';
import '../calendar/Calendar.css';
import '../board/Board.css';
import '../my-day/MyDay.css';
import '../../ui/nav/Header.css';
import '../../ui/nav/BottomBar.css';
import '../../ui/patterns/Toast.css';

/*
  DEV ONLY — App.tsx registers this behind a build-time DEV check, so a
  production build does not contain it. Sample rows to look at layouts on a
  phone without signing in; nothing here is club data and none of it is shown
  to anyone.

  /dev/preview?view=calendar
  /dev/preview?view=leaderboard  as a super admin; add &as=member for a member
  /dev/preview?view=season       whatever season the date says
  Pin the date with ?date=YYYY-MM-DD, or start the server with VITE_PREVIEW_DATE.
*/

function iso(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function task(n: number, title: string, due: number, state: TaskState): Task {
  return {
    id: `t${n}`, number: `#${String(n).padStart(4, '0')}`, title, description: '',
    domain: 'design', boardSlug: 'design', boardName: 'Design', state, priority: 'medium',
    assignees: [{ id: 'p1', name: 'Sample Person', initials: 'SP', domain: 'design' }],
    due: iso(due), labels: [], checklist: [], deliverables: [], comments: [],
    activity: [], createdAt: iso(-20),
  };
}

const SAMPLE: CalendarEvent[] = [
  { id: 'a', layer: 'deadlines', date: iso(-9), label: 'Sample overdue poster', task: task(1, 'Sample overdue poster', -9, 'progress') },
  { id: 'b', layer: 'deadlines', date: iso(-3), label: 'Sample overdue report', task: task(2, 'Sample overdue report', -3, 'todo') },
  { id: 'c', layer: 'meetings', date: iso(0), label: 'Sample weekly sync', to: '/meetings' },
  { id: 'd', layer: 'deadlines', date: iso(0), label: 'Sample task due today', task: task(3, 'Sample task due today', 0, 'review') },
  { id: 'e', layer: 'occasions', date: iso(2), label: 'Sample birthday', generated: [task(4, 'Sample birthday poster', 1, 'todo')] },
  { id: 'f', layer: 'events', date: iso(8), label: 'Sample club event' },
  { id: 'g', layer: 'deadlines', date: iso(8), label: 'Sample deadline', task: task(5, 'Sample deadline', 8, 'todo') },
  { id: 'h', layer: 'meetings', date: iso(15), label: 'Sample review meeting', to: '/meetings' },
];

const RINGS = [
  { domain: 'technical' as const, count: 5 }, { domain: 'management' as const, count: 2 },
  { domain: 'events' as const, count: 6 }, { domain: 'media' as const, count: 3 },
  { domain: 'design' as const, count: 8 }, { domain: 'core' as const, count: 1 },
];

/** Answers the leaderboard's own calls with sample rows; nothing leaves the page. */
function LeaderboardSample({ role }: { role: 'member' | 'super-admin' }) {
  useState(() => {
    const real = window.fetch;
    const sample = [[1, 120, 9], [2, 95, 6], [2, 95, 6], [4, 40, 11], [5, 1, 1], [6, 0, 4], [null, 0, 0]];
    const all = role === 'super-admin';
    window.fetch = async (input, init) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url.includes('/rpc/club_leaderboard')) {
        return Response.json(sample.map(([place, points, finished], i) => ({ user_id: `p${i}`, name: `Sample Person ${i + 1}`, place, points: all ? points : null, finished: all ? finished : null })));
      }
      if (url.includes('/rpc/give_points')) return Response.json(125);
      if (url.includes('/point_entries')) {
        return Response.json([
          { id: 'a', points: -10, reason: 'Sample: missed the poster deadline', created_at: '2026-12-20T06:00:00Z' },
          { id: 'b', points: 130, reason: 'Sample: ran the hackathon', created_at: '2026-12-01T06:00:00Z' },
        ]);
      }
      return real(input, init);
    };
  });
  return (
    <AuthContext.Provider value={{ session: { userId: 'p1', role } } as unknown as AuthContextValue}>
      <Leaderboard />
    </AuthContext.Provider>
  );
}

export function Preview() {
  const params = new URLSearchParams(window.location.search);
  const view = params.get('view') ?? 'calendar';
  return (
    <div style={{ minHeight: '100vh', padding: 'var(--d-page-x)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {view === 'calendar' ? <Agenda byDate={eventsByDate(SAMPLE)} onOpenTask={() => undefined} />
        : view === 'leaderboard' ? <LeaderboardSample role={params.get('as') === 'member' ? 'member' : 'super-admin'} />
        : <SeasonSamples />}
    </div>
  );
}

function SeasonSamples() {
  const { season, level, date } = useSeason();
  const label = useStateLabel();
  const [replay, setReplay] = useState(0);
  const [opened, setOpened] = useState(0);
  const [card, setCard] = useState<'xmas' | 'newyear' | null>(null);
  const [midnight, setMidnight] = useState(false);
  const Alerts = seasonalAlertsIcon(season) ?? IconBell;
  const winter = season?.startsWith('xmas');
  const newYear = season === 'newyear-eve' || season === 'newyear';

  return (
    <>
      <header className="header" style={{ margin: '0 calc(var(--d-page-x) * -1)' }}>
        <span className="header__side"><Logo size="sm" /></span>
        <h1 className="header__title">My day</h1>
        <span className="header__side header__side--end" style={{ color: 'var(--on-ink)', position: 'relative' }}>
          <span className="bottombar__icon"><Alerts /><span className="bottombar__dot" /></span>
        </span>
      </header>
      <p style={{ color: 'var(--on-ink-mute)', fontSize: 12, marginTop: 8 }}>
        preview · {date} · season={String(season)} · motion={level}
      </p>
      <div className="myday__greeting"><h2 className="display-3">Good evening, Sample</h2></div>

      {season === 'diwali' && <DiwaliHero rangoli={RINGS} />}
      {winter && season !== 'xmas-egg' && (
        <WinterHero date={date} sample={{ rings: RINGS }} />
      )}
      {newYear && (
        <NewYearHero
          date={date}
          sample={{
            levels: RINGS,
            count: 4,
            first: { task: { title: 'Sample: New Year poster', number: '#0412' }, at: `${NEWYEAR.day}T00:07:00+05:30`, by: 'Sample Person' },
          }}
        />
      )}
      {season === 'xmas-egg' && (
        <p style={{ color: 'var(--on-ink-mute)', fontSize: 13, lineHeight: 1.5 }}>
          The easter egg phase is quiet on purpose. Look at the logo, pull to refresh on a phone,
          or tap the logo three times quickly.
        </p>
      )}

      <div className="board board--domain" style={{ '--board-accent': 'var(--dom-design)' } as React.CSSProperties}>
        <header className="board__head">
          <BoardToran domain="design" />
          <h2 className="display-2 board__title">Design</h2>
        </header>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', color: 'var(--on-ink)' }}>
        {(['todo', 'progress', 'review', 'blocked', 'done'] as TaskState[]).map((s) => (
          <span key={s} className="display-4">{label(s)}</span>
        ))}
        <LampShelf count={9} />
      </div>
      <div style={{ paddingTop: 8 }}>
        <TaskCard task={task(42, 'Sample: event poster for the club night', 3, 'progress')} onOpen={() => undefined} />
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <Avatar size={32} name="Sample" initials="SA" channel="design" />
        <Button variant="brush" size="sm" onClick={(e) => celebrate(e.currentTarget, '--dom-design')}>Finish a task</Button>
        <Button variant="outline-light" size="sm" onClick={() => setReplay((n) => n + 1)}>Replay opening</Button>
        {winter && <Button variant="outline-light" size="sm" onClick={() => setCard('xmas')}>Christmas card</Button>}
        {newYear && (
          <>
            <Button variant="outline-light" size="sm" onClick={() => setCard('newyear')}>New Year card</Button>
            <Button variant="outline-light" size="sm" onClick={() => setMidnight(true)}>Midnight countdown</Button>
          </>
        )}
      </div>
      <Card><EmptyState sticker={<StickerCoffee size="empty" />} title="Nothing due today" line="you're clear" /></Card>
      <div className="toast surface-paper toast--success" style={{ maxWidth: 380 }}>
        <span className="toast__bar" />
        <p className="toast__body body-sm">#0042 moved to Done</p>
      </div>

      {season === 'diwali' && <DiwaliLayer key={replay} level={level} date={replay ? `${date}-r${replay}` : date} />}
      {season && winter && <WinterLayer key={`w${replay}`} season={season} level={level} date={date} />}
      {winter && replay > 0 && <WinterIntro key={`i${replay}`} onDone={() => undefined} />}
      {season && newYear && <NewYearLayer key={`n${replay}`} season={season} level={level} date={date} />}
      {newYear && replay > opened && (
        <NewYearOpening turned={season === 'newyear'} onDone={() => setOpened(replay)} />
      )}
      {card === 'xmas' && <WinterCard onClose={() => setCard(null)} />}
      {card === 'newyear' && <NewYearCard onClose={() => setCard(null)} />}
      {midnight && <Midnight from={10} onDone={() => setMidnight(false)} />}
    </>
  );
}
