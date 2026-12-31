import { useState } from 'react';
import { useClub } from '../../store/ClubProvider';
import { useAuth } from '../../store/authStore';
import { usePermissionCheck } from '../../hooks/usePermission';
import { useToast } from '../../hooks/useToast';
import { useClubEvents } from '../../hooks/useClubEvents';
import { deleteClubEvent, insertClubEvent } from '../../lib/db/queries';
import { describeError } from '../../lib/supabase';
import { DOMAIN_LABELS, type Domain } from '../../lib/tasks';
import type { ClubEvent } from '../../lib/club';
import { Button } from '../../ui/primitives/Button';
import { Input } from '../../ui/primitives/Input';
import { Select } from '../../ui/primitives/Select';
import { Tag } from '../../ui/primitives/Tag';
import { Textarea } from '../../ui/primitives/Textarea';
import { DatePicker } from '../../ui/primitives/DatePicker';
import { Modal } from '../../ui/patterns';
import { StickerCalendar } from '../../ui/stickers';
import './EventsBanner.css';

const IST = 'Asia/Kolkata';

function istDay(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: IST });
}

/** Whole days from today to `day`, both as IST calendar days. */
function daysAway(day: string): number {
  const today = istDay(new Date());
  return Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
}

/** "Today", "Tomorrow", "In 5 days", "In 3 weeks". */
function countdown(event: ClubEvent): string {
  const days = daysAway(event.date);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 14) return `In ${days} days`;
  return `In ${Math.round(days / 7)} weeks`;
}

function when(event: ClubEvent): string {
  return new Date(event.startsAt).toLocaleString('en-IN', {
    timeZone: IST,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * The next club event, at the top of every board — the same one whichever
 * board you are on, because an event is the club's, not a domain's, even when
 * one domain is running it.
 */
export function EventsBanner() {
  const { events, reload } = useClubEvents();
  const { tenureId, domains } = useClub();
  const { session } = useAuth();
  const can = usePermissionCheck();
  const toast = useToast();

  const role = session?.role;
  const isAdmin = role === 'admin' || role === 'super-admin';
  const isLead = domains.some((domain) => domain.lead_user_id === session?.userId);
  // Mirrors can_add_event() in 20261007000000_club_events.sql, which decides.
  const canAdd = role !== 'faculty' && (isAdmin || isLead || can('task.assign'));

  const upcoming = events.filter((event) => daysAway(event.date) >= 0);
  const next = upcoming[0];

  const [adding, setAdding] = useState(false);
  const [listing, setListing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState({
    title: '',
    date: null as string | null,
    time: '10:00',
    location: '',
    domainId: '',
    description: '',
  });

  async function add() {
    if (!tenureId || !session?.userId || !draft.title.trim() || !draft.date) return;
    setSaving(true);
    try {
      await insertClubEvent({
        tenureId,
        title: draft.title.trim(),
        startsAt: new Date(`${draft.date}T${draft.time}`).toISOString(),
        location: draft.location.trim() || null,
        description: draft.description.trim() || null,
        domainId: draft.domainId || null,
        createdBy: session.userId,
      });
      setAdding(false);
      setDraft({ title: '', date: null, time: '10:00', location: '', domainId: '', description: '' });
      await reload();
      toast.show(`${draft.title.trim()} is on the board for everyone.`, { tone: 'success' });
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function remove(event: ClubEvent) {
    try {
      await deleteClubEvent(event.id);
      await reload();
      toast.show(`${event.title} removed.`);
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  // Nothing coming and nobody here who could add something: no banner at all.
  if (!next && !canAdd) return null;

  return (
    <>
      <section
        className={`events-banner${next ? '' : ' events-banner--empty'}`}
        style={next?.domain ? ({ '--event-accent': `var(--dom-${next.domain})` } as React.CSSProperties) : undefined}
        aria-label="Next club event"
      >
        {next ? (
          <>
            {/* The stub: when, big, the way a ticket leads with it. */}
            <div className="events-banner__stub">
              <span className="label events-banner__countdown">{countdown(next)}</span>
              <span className="events-banner__day tnum">
                {new Date(next.startsAt).toLocaleDateString('en-IN', { timeZone: IST, day: 'numeric' })}
              </span>
              <span className="micro events-banner__month">
                {new Date(next.startsAt).toLocaleDateString('en-IN', { timeZone: IST, month: 'short' })}
              </span>
            </div>

            <div className="events-banner__body">
              <span className="label events-banner__eyebrow">Next event</span>
              <span className="display-4 events-banner__title">{next.title}</span>
              <span className="body-sm events-banner__meta">
                {when(next)}
                {next.location ? ` · ${next.location}` : ''}
              </span>
              {next.domain && (
                <Tag channel={next.domain}>{`Run by ${DOMAIN_LABELS[next.domain]}`}</Tag>
              )}
            </div>
          </>
        ) : (
          <div className="events-banner__body">
            <span className="label events-banner__eyebrow">Next event</span>
            <span className="body-sm events-banner__meta">
              Nothing on the calendar yet. Add the next one so everyone can see it coming.
            </span>
          </div>
        )}

        <div className="events-banner__actions">
          {upcoming.length > 1 && (
            <Button variant="ghost" size="sm" onClick={() => setListing(true)}>
              {`All upcoming (${upcoming.length})`}
            </Button>
          )}
          {upcoming.length === 1 && canAdd && (
            <Button variant="ghost" size="sm" onClick={() => setListing(true)}>
              Details
            </Button>
          )}
          {canAdd && (
            <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
              Add event
            </Button>
          )}
        </div>

        <span className="events-banner__sticker" aria-hidden="true">
          <StickerCalendar size="inline" />
        </span>
      </section>

      <Modal
        open={adding}
        onClose={() => setAdding(false)}
        dirty={draft.title.trim().length > 0}
        title="Add an event"
        footer={
          <>
            <Button variant="ghost" onClick={() => setAdding(false)}>Cancel</Button>
            <Button
              variant="brush"
              loading={saving}
              disabled={!draft.title.trim() || !draft.date}
              onClick={() => void add()}
            >
              Add to the board
            </Button>
          </>
        }
      >
        <div className="events-banner__form">
          <Input
            label="Event"
            placeholder="Hackathon 3.0"
            value={draft.title}
            onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          />
          <DatePicker
            label="Date"
            value={draft.date}
            onChange={(value) => setDraft((d) => ({ ...d, date: value }))}
          />
          <Input
            label="Starts at"
            type="time"
            value={draft.time}
            onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))}
          />
          <Input
            label="Where"
            placeholder="Main auditorium"
            value={draft.location}
            onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
          />
          <Select
            label="Run by"
            value={draft.domainId}
            placeholder="The whole club"
            options={[
              { value: '', label: 'The whole club' },
              ...domains.map((domain) => ({
                value: domain.id,
                label: DOMAIN_LABELS[domain.slug as Domain] ?? domain.name,
                dot: `var(--dom-${domain.slug})`,
              })),
            ]}
            onChange={(value) => setDraft((d) => ({ ...d, domainId: (value as string) || '' }))}
          />
          <Textarea
            label="Details (optional)"
            value={draft.description}
            onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          />
          <p className="body-sm events-banner__note">
            Everyone in the club sees it at the top of every board and on the
            calendar. Nobody is emailed.
          </p>
        </div>
      </Modal>

      <Modal open={listing} onClose={() => setListing(false)} title="Upcoming events">
        <ul className="events-banner__list" role="list">
          {upcoming.map((event) => (
            <li key={event.id} className="events-banner__item">
              <span className="events-banner__item-body">
                <span className="body-sm events-banner__item-title">{event.title}</span>
                <span className="micro events-banner__item-meta">
                  {countdown(event)} · {when(event)}
                  {event.location ? ` · ${event.location}` : ''}
                  {event.domain ? ` · ${DOMAIN_LABELS[event.domain]}` : ''}
                </span>
                {event.description && (
                  <span className="body-sm events-banner__item-desc">{event.description}</span>
                )}
              </span>
              {(isAdmin || event.createdBy === session?.userId) && (
                <Button variant="ghost" size="sm" onClick={() => void remove(event)}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Modal>
    </>
  );
}
