import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { LAYER_LABELS, eventIsLate, type CalendarEvent, type CalendarLayer } from '../../lib/club';
import { formatDate, startOfToday, type Task } from '../../lib/tasks';
import { StatePill } from '../../ui/primitives/StatePill';
import { IconButton } from '../../ui/primitives/IconButton';
import { IconChevronLeft, IconChevronRight } from '../../ui/icons';
import { Card, EmptyState } from '../../ui/patterns';
import { StickerCalendar } from '../../ui/stickers';
import { MONTHS, key, monthCells } from './MonthGrid';

export interface AgendaProps {
  byDate: Map<string, CalendarEvent[]>;
  onOpenTask: (task: Task) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const LAYER_ORDER: CalendarLayer[] = ['deadlines', 'meetings', 'events', 'occasions'];

/** How many days with something on them "Coming up" lists after the selected day. */
const UPCOMING_DAYS = 6;

/** A horizontal drag longer than this, and mostly sideways, turns the month. */
const SWIPE_PX = 48;

/**
 * §9.9's phone half.
 *
 * It used to be one long list of every dated thing, oldest first, under a
 * three-week strip with no month on it — so a phone opened on whatever went
 * overdue in September and had no way to look at December. Now it is the same
 * month the laptop shows, shrunk to dots: tap a day to see it, swipe to turn the
 * month, and the rest of the list is what is coming up after the day you are on.
 * Overdue work is still here, folded into one line at the top rather than
 * leading the screen.
 */
export function Agenda({ byDate, onOpenTask }: AgendaProps) {
  const today = startOfToday();
  const todayKey = key(today);

  const [cursor, setCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState(todayKey);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);

  const cells = monthCells(cursor.getFullYear(), cursor.getMonth());
  // Six rows only when the month needs them; a trailing row of next month's
  // days is height a phone cannot spare.
  const rows = cells.slice(35).some((date) => date.getMonth() === cursor.getMonth()) ? 6 : 5;

  const days = useMemo(() => [...byDate.keys()].sort(), [byDate]);

  const overdue = useMemo(
    () =>
      days
        .filter((day) => day < todayKey)
        .flatMap((day) => (byDate.get(day) ?? []).filter(eventIsLate)),
    [days, byDate, todayKey],
  );

  const upcoming = useMemo(
    () => days.filter((day) => day > selected).slice(0, UPCOMING_DAYS),
    [days, selected],
  );

  const selectedEvents = byDate.get(selected) ?? [];

  function step(months: number) {
    const next = new Date(cursor.getFullYear(), cursor.getMonth() + months, 1);
    setCursor(next);
    // Landing on today's month lands on today; any other month, on its first.
    setSelected(
      next.getFullYear() === today.getFullYear() && next.getMonth() === today.getMonth()
        ? todayKey
        : key(next),
    );
  }

  function goToday() {
    setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelected(todayKey);
  }

  function pick(date: Date) {
    const value = key(date);
    // A day from the neighbouring month turns the grid to it, as a paper
    // calendar would.
    if (date.getMonth() !== cursor.getMonth()) {
      setCursor(new Date(date.getFullYear(), date.getMonth(), 1));
    }
    setSelected(value);
  }

  const isCurrentMonth =
    cursor.getFullYear() === today.getFullYear() && cursor.getMonth() === today.getMonth();

  return (
    <div className="agenda">
      <Card className="agenda__month">
        <header className="agenda__head">
          <h2 className="agenda__title display-3">
            {MONTHS[cursor.getMonth()]} <span className="agenda__year">{cursor.getFullYear()}</span>
          </h2>
          {!isCurrentMonth && (
            <button type="button" className="agenda__today micro" onClick={goToday}>
              Today
            </button>
          )}
          <IconButton label="Previous month" icon={<IconChevronLeft />} onClick={() => step(-1)} />
          <IconButton label="Next month" icon={<IconChevronRight />} onClick={() => step(1)} />
        </header>

        <div className="agenda__weekdays" aria-hidden="true">
          {WEEKDAYS.map((day, index) => (
            <span className="micro" key={index}>{day}</span>
          ))}
        </div>

        <div
          className="agenda__grid"
          role="grid"
          aria-label={`${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`}
          onTouchStart={(event) => {
            const touch = event.touches[0];
            swipeFrom.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={(event) => {
            const from = swipeFrom.current;
            swipeFrom.current = null;
            if (!from) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - from.x;
            const dy = touch.clientY - from.y;
            if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
          }}
        >
          {cells.slice(0, rows * 7).map((date) => {
            const value = key(date);
            const events = byDate.get(value) ?? [];
            const layers = LAYER_ORDER.filter((layer) => events.some((e) => e.layer === layer));
            const late = events.some(eventIsLate);
            const outside = date.getMonth() !== cursor.getMonth();

            return (
              <button
                key={value}
                type="button"
                role="gridcell"
                aria-selected={value === selected}
                aria-label={
                  `${date.getDate()} ${MONTHS[date.getMonth()]}` +
                  (value === todayKey ? ', today' : '') +
                  (events.length ? `, ${events.length} ${events.length === 1 ? 'item' : 'items'}` : '')
                }
                className={cn(
                  'agenda__cell',
                  outside && 'agenda__cell--outside',
                  value === todayKey && 'agenda__cell--today',
                  value === selected && 'agenda__cell--selected',
                )}
                onClick={() => pick(date)}
              >
                <span className="agenda__num tnum">{date.getDate()}</span>
                {/* Which layers, not how many — a dot per layer, never colour alone: the list below names them. */}
                <span className="agenda__dots" aria-hidden="true">
                  {layers.map((layer) => (
                    <span
                      key={layer}
                      className={cn(
                        'agenda__dot',
                        `agenda__dot--${layer}`,
                        late && layer === 'deadlines' && 'agenda__dot--late',
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {overdue.length > 0 && (
        <details className="agenda__overdue">
          <summary className="agenda__overdue-head">
            <span className="agenda__late-badge micro">Overdue</span>
            <span className="body-sm">
              {overdue.length} {overdue.length === 1 ? 'deadline has' : 'deadlines have'} gone past
            </span>
          </summary>
          <Card className="agenda__card">
            <EventList events={overdue} onOpenTask={onOpenTask} showDate />
          </Card>
        </details>
      )}

      <section className="agenda__group">
        <h3 className="agenda__heading label">
          {selected === todayKey ? 'Today' : formatDate(selected)}
          {selected === todayKey && <span className="agenda__heading-sub micro">{formatDate(selected)}</span>}
        </h3>
        {selectedEvents.length > 0 ? (
          <Card className="agenda__card">
            <EventList events={selectedEvents} onOpenTask={onOpenTask} />
          </Card>
        ) : (
          <p className="agenda__quiet body-sm">Nothing on this day.</p>
        )}
      </section>

      {upcoming.length > 0 ? (
        <section className="agenda__group">
          <h3 className="agenda__heading label">Coming up</h3>
          {upcoming.map((day) => (
            <div className="agenda__day-block" key={day}>
              <span className="agenda__day-label micro">{formatDate(day)}</span>
              <Card className="agenda__card">
                <EventList events={byDate.get(day) ?? []} onOpenTask={onOpenTask} />
              </Card>
            </div>
          ))}
        </section>
      ) : (
        days.length === 0 && (
          <Card>
            <EmptyState
              sticker={<StickerCalendar size="empty" />}
              title="Nothing scheduled"
              line="no deadlines, occasions or meetings in the layers you have on"
            />
          </Card>
        )
      )}
    </div>
  );
}

function EventList({
  events,
  onOpenTask,
  showDate = false,
}: {
  events: CalendarEvent[];
  onOpenTask: (task: Task) => void;
  showDate?: boolean;
}) {
  const navigate = useNavigate();

  return (
    <ul className="agenda__events" role="list">
      {events.map((event) => (
        <li key={event.id}>
          <button
            type="button"
            className="agenda__event"
            onClick={() => {
              if (event.task) onOpenTask(event.task);
              else if (event.to) navigate(event.to);
            }}
            disabled={!event.task && !event.to}
          >
            <span
              className={cn('agenda__layer', `agenda__layer--${event.layer}`)}
              aria-hidden="true"
            />
            <span className="agenda__event-body">
              <span className="agenda__event-label body-sm">{event.label}</span>
              <span className="agenda__event-kind micro">
                {showDate ? `${formatDate(event.date)} · ` : ''}
                {LAYER_LABELS[event.layer]}
              </span>
            </span>

            {event.task && <StatePill state={event.task.state} />}
          </button>

          {/*
            §9.9 — an occasion lists the poster tasks it generated and each
            one's state, because this is the screen the Design lead lives in.
          */}
          {event.generated && event.generated.length > 0 && (
            <ul className="agenda__generated" role="list">
              {event.generated.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    className="agenda__generated-row"
                    onClick={() => onOpenTask(task)}
                  >
                    <span className="micro agenda__generated-num">{task.number}</span>
                    <span className="body-sm agenda__generated-title">{task.title}</span>
                    <StatePill state={task.state} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}
