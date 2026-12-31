import { useMemo, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../hooks/useToast';
import { usePermissionCheck } from '../../hooks/usePermission';
import { useMeetings } from '../../hooks/useMeetings';
import { useClub } from '../../store/ClubProvider';
import { useAuth } from '../../store/authStore';
import { describeError } from '../../lib/supabase';
import {
  addActionItem, cancelMeeting, deleteActionItem, finaliseAttendance, insertMeeting,
  linkActionItemTask, recordAttendance, reopenAttendance, saveMinutes, updateMeeting,
} from '../../lib/db/queries';
import { MeetingFields } from './MeetingForm';
import {
  descriptionWithLink, draftFromMeeting, draftIsReady, draftToPayload, emptyDraft,
  type MeetingDraft,
} from './meetingDraft';
import { useTasks } from '../../store/taskStore';
import { useBoards } from '../../store/ClubProvider';
import { type ActionItem, type Attendance, type Meeting } from '../../lib/club';
import { formatDate, type Person } from '../../lib/tasks';
import { celebrate } from '../../lib/celebrate';
import { Avatar } from '../../ui/primitives/Avatar';
import { Button } from '../../ui/primitives/Button';
import { Input } from '../../ui/primitives/Input';
import { Select } from '../../ui/primitives/Select';
import { Chip } from '../../ui/primitives/Chip';
import { Tag } from '../../ui/primitives/Tag';
import { Textarea } from '../../ui/primitives/Textarea';
import { Card, EmptyState, LinkChip, Modal, SectionHeader, SegmentedControl } from '../../ui/patterns';
import { StickerCalendar } from '../../ui/stickers';
import { SkeletonTaskCard } from '../../ui/primitives/Skeleton';
import './Meetings.css';

const ATTENDANCE_OPTIONS = [
  { id: 'present' as const, label: 'Present' },
  { id: 'absent' as const, label: 'Absent' },
  { id: 'excused' as const, label: 'Excused' },
];

/** "Sun, 4 Oct, 5:00 pm" in the club's own time zone, wherever the reader is. */
function meetingTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Who may take attendance: admins, super admins and domain leads. Leading a
 * domain is not a role (it lives on `domains.lead_user_id`), so it is checked
 * here rather than through a permission key. `can_mark_attendance()` on the
 * server is the same rule, and it is the one that actually decides.
 */
function useCanMarkAttendance(): boolean {
  const { session } = useAuth();
  const { domains } = useClub();
  if (!session) return false;
  if (session.role === 'admin' || session.role === 'super-admin') return true;
  return domains.some((domain) => domain.lead_user_id === session.userId);
}

/** §9.11 — the list, grouped by context, and the scheduling flow above it. */
export function Meetings() {
  const navigate = useNavigate();
  const toast = useToast();
  const can = usePermissionCheck();
  const { tenureId } = useClub();
  const { session } = useAuth();
  const { meetings, loading, error, reload } = useMeetings();
  const canMark = useCanMarkAttendance();
  const isSuperAdmin = session?.role === 'super-admin';
  // Read once per visit: "has this meeting started" does not need to tick.
  const [now] = useState(() => Date.now());

  const [scheduling, setScheduling] = useState(false);
  const [draft, setDraft] = useState<MeetingDraft>(emptyDraft);

  const byContext = useMemo(() => {
    const map = new Map<string, Meeting[]>();
    for (const meeting of [...meetings].sort((a, b) => b.date.localeCompare(a.date))) {
      const list = map.get(meeting.context);
      if (list) list.push(meeting);
      else map.set(meeting.context, [meeting]);
    }
    return map;
  }, [meetings]);

  async function schedule() {
    if (!draftIsReady(draft) || !tenureId) return;
    const payload = draftToPayload(draft);

    try {
      await insertMeeting({
        tenureId,
        ...payload,
        // The join link rides in the description until the table has a column
        // for it; `toMeeting` reads it back out.
        description: draft.link.trim() || null,
      });
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
      return;
    }

    setScheduling(false);
    const when = draft.date;
    setDraft(emptyDraft());
    await reload();
    toast.show(`${payload.title} scheduled for ${formatDate(when!)}.`, { tone: 'success' });
  }

  if (loading) return <SkeletonTaskCard />;

  if (error) {
    return (
      <Card>
        <EmptyState
          sticker={<StickerCalendar size="empty" />}
          title="Could not read the meetings"
          line={error}
        />
      </Card>
    );
  }

  /*
    An empty list is not a dead end. This used to return early with the empty
    state, which meant the one screen that can schedule a meeting hid its own
    button until a meeting already existed — so the first one could never be
    scheduled. The action and the dialog stay mounted; only the list is replaced.
  */
  return (
    <div className="meetings">
      {/* Scheduling is assigning work of a sort, so it takes the same key. */}
      {can('task.assign') && (
        <div className="meetings__actions">
          <Button variant="brush" size="sm" onClick={() => setScheduling(true)}>
            Schedule a meeting
          </Button>
        </div>
      )}

      {meetings.length === 0 && (
        <Card>
          <EmptyState
            sticker={<StickerCalendar size="empty" />}
            title="No meetings yet"
            line={
              can('task.assign')
                ? 'nothing has been scheduled or minuted — schedule the first one above'
                : 'nothing has been scheduled or minuted'
            }
          />
        </Card>
      )}

      {[...byContext].map(([context, list]) => (
        <section key={context}>
          <SectionHeader title={context} />
          <Card className="meetings__card">
            <ul className="meetings__list" role="list">
              {list.map((meeting) => (
                <li key={meeting.id}>
                  <button
                    type="button"
                    className="meetings__row"
                    onClick={() => navigate(`/meetings/${meeting.id}`)}
                  >
                    <span className="meetings__date tnum" aria-label={formatDate(meeting.date)}>
                      <span className="meetings__day">{meeting.date.slice(8, 10)}</span>
                      <span className="micro meetings__month">{formatDate(meeting.date).slice(3)}</span>
                    </span>

                    <span className="meetings__row-body">
                      <span className="body-sm meetings__title">{meeting.title}</span>
                      <span className="micro meetings__attendees tnum">
                        {meeting.invited.length} invited
                      </span>
                    </span>

                    {/*
                      Where it is, at a glance. A meeting with both shows both:
                      a hybrid is a real thing and picking one would be a guess.
                    */}
                    {(meeting.location || meeting.link) && (
                      <span className="micro meetings__where">
                        {meeting.location}
                        {meeting.location && meeting.link ? ' · ' : ''}
                        {meeting.link ? 'online' : ''}
                      </span>
                    )}

                    {canMark &&
                    Date.parse(meeting.startsAt) <= now &&
                    Object.keys(meeting.attendance).length === 0 ? (
                      <Tag state="review">Take attendance</Tag>
                    ) : isSuperAdmin &&
                      Object.keys(meeting.attendance).length > 0 &&
                      !meeting.finalisedAt ? (
                      <Tag state="proposed">To finalise</Tag>
                    ) : (
                      <Tag state={meeting.published ? 'done' : 'todo'}>
                        {meeting.published ? 'Published' : 'Draft'}
                      </Tag>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      ))}

      <Modal
        open={scheduling}
        onClose={() => setScheduling(false)}
        dirty={draft.title.trim().length > 0}
        title="Schedule a meeting"
        footer={
          <>
            <Button variant="ghost" onClick={() => setScheduling(false)}>Cancel</Button>
            <Button
              variant="brush"
              disabled={!draftIsReady(draft)}
              onClick={() => void schedule()}
            >
              Schedule
            </Button>
          </>
        }
      >
        <MeetingFields draft={draft} setDraft={setDraft} ownerId={session?.userId} ownerIsYou />
      </Modal>
    </div>
  );
}

/**
 * §9.11's detail: an attendance grid, a minutes editor, and action items that
 * each turn into a task in one tap.
 */
export function MeetingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { session } = useAuth();
  const { meetings, loading, error, reload } = useMeetings();

  const source = meetings.find((meeting) => meeting.id === id);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<MeetingDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // Bumped after an edit so the editor below re-reads the saved meeting.
  const [revision, setRevision] = useState(0);
  // Read once per visit, like the list: whether it is still ahead does not tick.
  const [now] = useState(() => Date.now());

  // Only the first load shows the skeleton; a reload after an edit keeps the page.
  if (loading && !source) return <SkeletonTaskCard />;

  if (error) {
    return (
      <Card>
        <EmptyState
          sticker={<StickerCalendar size="empty" />}
          title="Could not read this meeting"
          line={error}
        />
      </Card>
    );
  }

  if (!source) return <Navigate to="/meetings" replace />;
  const meeting = source;

  /*
    The same rule as can_manage_meeting() on the server, which is the one that
    decides: an admin, or whoever scheduled it — never faculty. A finalised
    attendance has been sent to faculty, so only a super admin may delete it.
  */
  const role = session?.role;
  const canManage =
    Boolean(session) &&
    role !== 'faculty' &&
    (role === 'admin' || role === 'super-admin' || meeting.createdBy === session?.userId);
  const canCancel = canManage && (!meeting.finalisedAt || role === 'super-admin');
  const upcoming = Date.parse(meeting.startsAt) > now;
  const ownerId = meeting.createdBy ?? session?.userId;

  function startEditing() {
    setDraft(draftFromMeeting(meeting));
    setEditing(true);
  }

  async function saveEdit() {
    if (!draftIsReady(draft)) return;
    setSaving(true);
    try {
      await updateMeeting({
        meetingId: meeting.id,
        ...draftToPayload(draft),
        description: descriptionWithLink(meeting.minutes, meeting.link, draft.link.trim()),
      });
      await reload();
      setRevision((n) => n + 1);
      setEditing(false);
      toast.show('Meeting updated. Anyone added, moved or taken off has been told.', {
        tone: 'success',
      });
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function cancel() {
    setCancelling(true);
    try {
      const told = await cancelMeeting(meeting.id);
      setConfirmCancel(false);
      toast.show(
        told === 0
          ? `${meeting.title} deleted.`
          : `${meeting.title} cancelled. ${told} ${told === 1 ? 'person has' : 'people have'} been told.`,
        { tone: 'success' },
      );
      navigate('/meetings', { replace: true });
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
      setCancelling(false);
    }
  }

  return (
    <>
      {/* Keyed on the meeting so the editor's local state starts from the fetched minutes. */}
      <MeetingEditor
        key={`${meeting.id}:${revision}`}
        source={meeting}
        manage={
          canManage && (
            <div className="meeting__manage">
              <Button variant="outline" size="sm" onClick={startEditing}>
                Edit
              </Button>
              {canCancel && (
                <Button variant="ghost" size="sm" onClick={() => setConfirmCancel(true)}>
                  {upcoming ? 'Cancel meeting' : 'Delete'}
                </Button>
              )}
            </div>
          )
        }
      />

      <Modal
        open={editing}
        onClose={() => setEditing(false)}
        dirty={editing && JSON.stringify(draft) !== JSON.stringify(draftFromMeeting(meeting))}
        title="Edit meeting"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
            <Button
              variant="brush"
              loading={saving}
              disabled={!draftIsReady(draft)}
              onClick={() => void saveEdit()}
            >
              Save changes
            </Button>
          </>
        }
      >
        <MeetingFields
          draft={draft}
          setDraft={setDraft}
          ownerId={ownerId}
          ownerIsYou={ownerId === session?.userId}
        />
        {meeting.finalisedAt && (
          <p className="body-sm meeting__draft-note">
            Attendance is final, so who it is for cannot change until a super
            admin reopens it.
          </p>
        )}
      </Modal>

      <Modal
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title={upcoming ? 'Cancel this meeting?' : 'Delete this meeting?'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmCancel(false)}>Keep it</Button>
            <Button variant="brush" loading={cancelling} onClick={() => void cancel()}>
              {upcoming ? 'Cancel and tell everyone' : 'Delete'}
            </Button>
          </>
        }
      >
        <p className="body">
          {upcoming
            ? `Everyone invited to ${meeting.title} is told it is cancelled. `
            : `${meeting.title} has already happened, so nobody is notified. `}
          Its attendance, minutes and action items are deleted with it; tasks
          already raised from its action items stay. This cannot be undone.
        </p>
      </Modal>
    </>
  );
}

function MeetingEditor({ source, manage }: { source: Meeting; manage?: ReactNode }) {
  const can = usePermissionCheck();
  const toast = useToast();
  const { create } = useTasks();
  const boards = useBoards();
  const canMark = useCanMarkAttendance();

  /*
    Attendance is taken after the fact: it opens once the meeting has started,
    everyone on the roster starts as present, and the marker picks out who did
    not come. Saved on its own, apart from the minutes, because the people who
    may take it (domain leads included) are not the people who minute.
  */
  const [now] = useState(() => Date.now());
  const started = Date.parse(source.startsAt) <= now;
  const [marked, setMarked] = useState(Object.keys(source.attendance).length > 0);
  const [attendance, setAttendance] = useState<Record<string, Attendance>>(() =>
    Object.fromEntries(
      source.invited.map((person) => [person.id, source.attendance[person.id] ?? 'present']),
    ),
  );
  const [savingMarks, setSavingMarks] = useState(false);

  /*
    A super admin finalises the attendance; only then do the faculty
    coordinators get the report, and from then on it is locked until a super
    admin reopens it.
  */
  const { session } = useAuth();
  const { people } = useClub();
  const isSuperAdmin = session?.role === 'super-admin';
  const [finalisedAt, setFinalisedAt] = useState(source.finalisedAt);
  const [confirmFinal, setConfirmFinal] = useState(false);
  const [finalising, setFinalising] = useState(false);
  const canEditMarks = canMark && !finalisedAt;

  const [newAction, setNewAction] = useState('');
  const [newOwner, setNewOwner] = useState('');
  const [minutes, setMinutes] = useState(source.minutes);
  const [actions, setActions] = useState<ActionItem[]>(source.actions);
  const [drafting, setDrafting] = useState<ActionItem | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  /** §9.11 — the person may minute a meeting only if they may assign work. */
  const editable = can('task.assign');

  function mark(person: Person, value: Attendance) {
    setAttendance((current) => ({ ...current, [person.id]: value }));
  }

  function resetToPresent() {
    setAttendance(
      Object.fromEntries(source.invited.map((person) => [person.id, 'present' as const])),
    );
  }

  function makeTask(item: ActionItem) {
    setDrafting(item);
    setDraftTitle(item.text);
  }

  async function confirmTask() {
    if (!drafting) return;

    const title = draftTitle.trim();
    if (!title) return;

    /*
      An action item belongs to whoever was given it, so the task lands on
      their domain. With nobody named it goes to the first board rather than to
      a domain that does not exist.
    */
    const domain = drafting.owner?.domain ?? boards[0]?.domain ?? 'design';
    const board = boards.find((each) => each.domain === domain);

    const task = await create({
      title,
      description: `From the minutes of ${source.title}, ${formatDate(source.date)}.`,
      domain,
      boardSlug: board?.slug ?? domain,
      boardName: board?.name ?? domain,
      priority: 'medium',
      assignees: drafting.owner ? [drafting.owner] : [],
      due: null,
    });

    if (!task) {
      toast.show('Could not raise that task.', { tone: 'error' });
      return;
    }

    // Recorded on the item, so the button does not come back on the next visit.
    try {
      await linkActionItemTask(drafting.id, task.id);
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }

    setActions((current) =>
      current.map((item) =>
        item.id === drafting.id ? { ...item, taskNumber: task.number } : item,
      ),
    );
    setDrafting(null);
    toast.show(`${task.number} raised from the action item.`, { tone: 'success' });
  }

  async function addAction() {
    const text = newAction.trim();
    if (!text) return;

    const owner = people.find((person) => person.id === newOwner);
    try {
      const id = await addActionItem(source.id, text, owner?.id ?? null);
      setActions((current) => [...current, { id, text, owner }]);
      setNewAction('');
      setNewOwner('');
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  async function removeAction(item: ActionItem) {
    try {
      await deleteActionItem(item.id);
      setActions((current) => current.filter((each) => each.id !== item.id));
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  async function finalise() {
    setFinalising(true);
    try {
      // Whatever is on screen is what gets finalised, saved or not.
      const named = (status: Attendance) =>
        Object.entries(attendance)
          .filter(([, value]) => value === status)
          .map(([id]) => id);
      await recordAttendance(source.id, named('absent'), named('excused'));
      const told = await finaliseAttendance(source.id);
      setFinalisedAt(new Date().toISOString());
      setConfirmFinal(false);
      celebrate();
      toast.show(
        told === 0
          ? 'Attendance is final. There are no faculty coordinators to send it to.'
          : `Attendance is final. ${told} faculty ${told === 1 ? 'coordinator has' : 'coordinators have'} been sent the report.`,
        { tone: 'success' },
      );
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setFinalising(false);
    }
  }

  async function reopen() {
    try {
      await reopenAttendance(source.id);
      setFinalisedAt(undefined);
      toast.show('Reopened. Finalising again sends faculty a corrected report.');
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  async function publish() {
    try {
      await saveMinutes(source.id, minutes, source.link);
      toast.show('Minutes saved.', { tone: 'success' });
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  async function saveMarks() {
    const named = (status: Attendance) =>
      Object.entries(attendance)
        .filter(([, value]) => value === status)
        .map(([id]) => id);

    setSavingMarks(true);
    try {
      const count = await recordAttendance(source.id, named('absent'), named('excused'));
      toast.show(
        marked
          ? `Attendance updated: ${count} present.`
          : isSuperAdmin
            ? `Attendance saved: ${count} present. Finalise it when it is right.`
            : `Attendance saved: ${count} present. A super admin will finalise it and send faculty the report.`,
        { tone: 'success' },
      );
      setMarked(true);
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setSavingMarks(false);
    }
  }

  // Nothing is counted until somebody has actually taken attendance; the
  // all-present starting point is a draft, not a record.
  const shown: Record<string, Attendance> = marked ? attendance : {};
  const present = Object.values(shown).filter((value) => value === 'present').length;
  const groups = [
    {
      key: 'absent',
      title: "Didn't attend",
      people: source.invited.filter((person) => shown[person.id] === 'absent'),
      empty: 'Nobody. Full house.',
    },
    {
      key: 'excused',
      title: 'Excused',
      people: source.invited.filter((person) => shown[person.id] === 'excused'),
      empty: null,
    },
    {
      key: 'present',
      title: 'Attended',
      people: source.invited.filter((person) => shown[person.id] === 'present'),
      empty: 'Nobody.',
    },
  ];

  return (
    <div className="meeting">
      <header className="meeting__head">
        <div className="meeting__head-row">
          <p className="label meeting__context">{source.context}</p>
          {manage}
        </div>
        <h2 className="display-2 meeting__title title-reveal">{source.title}</h2>
        <p className="body-sm meeting__meta">
          {meetingTime(source.startsAt)} · {source.invited.length} invited
          {marked && ` · ${present} present`}
        </p>

        {/*
          Where to actually go, at the top where someone arriving five minutes
          late will look. The link opens in a new tab and says so.
        */}
        {(source.location || source.link) && (
          <div className="meeting__where">
            {source.location && (
              <span className="meeting__place body-sm">
                <span className="label meeting__place-key">Room</span>
                {source.location}
              </span>
            )}

            {source.link && (
              <LinkChip
                deliverable={{
                  id: 'join',
                  url: source.link,
                  label: 'Join online',
                  provider: 'link',
                  shared: true,
                }}
              />
            )}
          </div>
        )}
      </header>

      <Card
        title="Attendance"
        aside={
          marked && (
            <span className="meeting__tally-wrap">
              {finalisedAt ? <Tag state="done">Final</Tag> : <Tag state="review">Draft</Tag>}
              <span className="micro tnum meeting__tally">
                {present} of {source.invited.length} present
              </span>
            </span>
          )
        }
      >
        {!started ? (
          <p className="body-sm meeting__none">
            Attendance opens when the meeting starts: {meetingTime(source.startsAt)}.
          </p>
        ) : canEditMarks ? (
          <>
            <p className="body-sm meeting__lede">
              {marked
                ? 'Correct anyone marked wrongly, then save.'
                : "Everyone starts as present. Mark who didn't come, then save."}
            </p>

            <ul className="meeting__attendance" role="list">
              {source.invited.map((person) => (
                <li
                  className={`meeting__attendee meeting__attendee--${attendance[person.id]}`}
                  key={person.id}
                >
                  <Avatar
                    size={32}
                    name={person.name}
                    initials={person.initials}
                    src={person.avatar}
                    channel={person.domain}
                  />
                  <span className="body-sm meeting__attendee-name">{person.name}</span>
                  <SegmentedControl
                    label={`Attendance for ${person.name}`}
                    segments={ATTENDANCE_OPTIONS}
                    value={attendance[person.id]}
                    onChange={(value) => mark(person, value)}
                    className="meeting__segments"
                  />
                </li>
              ))}
            </ul>

            <div className="meeting__mark-actions">
              <Button variant="ghost" size="sm" onClick={resetToPresent}>
                Reset to all present
              </Button>
              <span className="meeting__mark-save">
                <Button
                  variant={marked && isSuperAdmin ? 'outline' : 'brush'}
                  disabled={savingMarks}
                  onClick={() => void saveMarks()}
                >
                  {marked ? 'Update attendance' : 'Save attendance'}
                </Button>
                {marked && isSuperAdmin && (
                  <Button variant="brush" onClick={() => setConfirmFinal(true)}>
                    Finalise
                  </Button>
                )}
              </span>
            </div>

            {marked && !isSuperAdmin && (
              <p className="body-sm meeting__draft-note meeting__final-note">
                Saved as a draft. A super admin finalises it, and only then do
                the faculty coordinators get the report.
              </p>
            )}
          </>
        ) : !marked ? (
          <p className="body-sm meeting__none">Attendance has not been taken yet.</p>
        ) : (
          /*
            The read-only record: what faculty and members see. Who missed it
            leads, because that is the question anyone opening this is asking.
          */
          <div className="meeting__record">
            {finalisedAt && (
              <p className="micro meeting__final-note">
                Finalised{' '}
                {new Date(finalisedAt).toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                  day: 'numeric',
                  month: 'short',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
                {isSuperAdmin && (
                  <>
                    {' · '}
                    <button type="button" className="meeting__reopen" onClick={() => void reopen()}>
                      Reopen to correct it
                    </button>
                  </>
                )}
              </p>
            )}
            {!finalisedAt && (
              <p className="micro meeting__final-note">Draft. Not yet finalised by a super admin.</p>
            )}
            {groups.map(
              (group) =>
                (group.people.length > 0 || group.empty) && (
                  <section key={group.key} className={`meeting__group meeting__group--${group.key}`}>
                    <h3 className="label meeting__group-title">
                      {group.title} <span className="tnum">· {group.people.length}</span>
                    </h3>
                    {group.people.length === 0 ? (
                      <p className="body-sm meeting__none">{group.empty}</p>
                    ) : (
                      <ul className="meeting__names" role="list">
                        {group.people.map((person) => (
                          <li key={person.id}>
                            <Chip>{person.name}</Chip>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ),
            )}
          </div>
        )}
      </Card>

      <Card surface="mint" title="Minutes">
        {editable ? (
          <>
            <Textarea
              label="Minutes"
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
            />
            <Button
              variant="outline"
              onClick={() => void publish()}
            >
              Save minutes
            </Button>
          </>
        ) : (
          <p className="body read-width">{minutes || 'No minutes have been published yet.'}</p>
        )}
      </Card>

      <Card title="Action items">
        {actions.length === 0 ? (
          <p className="body-sm meeting__none">Nothing was assigned in this meeting.</p>
        ) : (
          <ul className="meeting__actions" role="list">
            {actions.map((item) => (
              <li className="meeting__action" key={item.id}>
                <span className="meeting__action-body">
                  <span className="body-sm">{item.text}</span>
                  {item.owner && (
                    <span className="micro meeting__action-owner">{item.owner.name}</span>
                  )}
                </span>

                {item.taskNumber ? (
                  <Tag state="done">{item.taskNumber}</Tag>
                ) : (
                  editable && (
                    <>
                      <Button variant="outline" size="sm" onClick={() => makeTask(item)}>
                        Make a task
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => void removeAction(item)}>
                        Remove
                      </Button>
                    </>
                  )
                )}
              </li>
            ))}
          </ul>
        )}

        {/* Written down during or after the meeting; each can become a task. */}
        {editable && (
          <div className="meeting__add-action">
            <Input
              label="New action item"
              placeholder="Book the seminar hall for the 14th"
              value={newAction}
              onChange={(event) => setNewAction(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void addAction();
              }}
            />
            <Select
              label="Whose is it"
              value={newOwner}
              placeholder="Nobody yet"
              options={source.invited.map((person) => ({
                value: person.id,
                label: person.name,
                dot: `var(--dom-${person.domain})`,
              }))}
              onChange={(value) => setNewOwner((value as string) || '')}
            />
            <Button variant="outline" disabled={!newAction.trim()} onClick={() => void addAction()}>
              Add
            </Button>
          </div>
        )}
      </Card>

      <Modal
        open={confirmFinal}
        onClose={() => setConfirmFinal(false)}
        title="Finalise attendance?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmFinal(false)}>Cancel</Button>
            <Button variant="brush" loading={finalising} onClick={() => void finalise()}>
              Finalise and send
            </Button>
          </>
        }
      >
        <p className="body">
          {present} of {source.invited.length} present
          {groups[0].people.length > 0 &&
            `; absent: ${groups[0].people.map((person) => person.name).join(', ')}`}
          . This locks the attendance and sends the faculty coordinators the
          report. You can reopen it later; finalising again sends a corrected one.
        </p>
      </Modal>

      {/* The pre-filled task sheet (§9.11) — a modal on desktop, a sheet below. */}
      <Modal
        open={drafting !== null}
        onClose={() => setDrafting(null)}
        title="New task"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrafting(null)}>Cancel</Button>
            <Button
              variant="brush"
              disabled={!draftTitle.trim()}
              onClick={() => void confirmTask()}
            >
              Create
            </Button>
          </>
        }
      >
        <div className="meeting__draft">
          <Input
            label="Title"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
          />
          <p className="body-sm meeting__draft-note">
            Pre-filled from the action item. It will be assigned to{' '}
            {drafting?.owner?.name ?? 'nobody yet'} and linked back to this meeting.
          </p>
        </div>
      </Modal>
    </div>
  );
}
