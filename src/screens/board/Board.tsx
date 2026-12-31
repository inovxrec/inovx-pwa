import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useTasks } from '../../store/taskStore';
import { useCommittees } from '../../store/committeeStore';
import { useIsDesktop } from '../../hooks/useBreakpoint';
import { useToast } from '../../hooks/useToast';
import { TASK_PARAM, useOpenTask } from '../../hooks/useOpenTask';
import { usePermissionCheck } from '../../hooks/usePermission';
import { describeError } from '../../lib/supabase';
import { Menu } from '../../ui/primitives/Menu';
import { Modal } from '../../ui/patterns';
import { useAssignment } from '../../hooks/useAssignment';
import { useBoards } from '../../store/ClubProvider';
import {
  BOARD_STATES, DOMAIN_LABELS, LEGAL_TRANSITIONS, STATE_LABELS, daysUntil,
  type Domain, type Task, type TaskState,
} from '../../lib/tasks';
import { Button } from '../../ui/primitives/Button';
import { Chip } from '../../ui/primitives/Chip';
import { Select } from '../../ui/primitives/Select';
import { Tag } from '../../ui/primitives/Tag';
import { AvatarStack } from '../../ui/primitives/AvatarStack';
import { Card, EmptyState, SearchBar } from '../../ui/patterns';
import {
  StickerBell, StickerCalendar, StickerClipboard, StickerPin, StickerRocket, StickerTrophy,
} from '../../ui/stickers';
import { EventsBanner } from './EventsBanner';
import { StateSheet } from '../my-day/StateSheet';
import { BoardKanban } from './BoardKanban';
import { BoardList } from './BoardList';
import { NewCommittee } from './NewCommittee';
import { BoardToran } from '../../seasonal/diwali/BoardBits';
import { NewTask } from './NewTask';
import './Board.css';

/*
  Each domain's emblem, so a board says whose it is before anyone reads the
  title. Picked for what the domain does: Technical builds, Management plans,
  Events schedules, Media & PR announces, Design pins things up.
*/
const DOMAIN_STICKER: Record<Domain, typeof StickerRocket> = {
  technical: StickerRocket,
  management: StickerClipboard,
  events: StickerCalendar,
  media: StickerBell,
  design: StickerPin,
  core: StickerTrophy,
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'committee', label: 'Committee' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'urgent', label: 'Urgent' },
] as const;

type FilterId = (typeof FILTERS)[number]['id'];

/**
 * §9.7 — the board, at `/board/:slug` and `/committee/:id`.
 *
 * `/board/all` is the default and shows the whole club's work; a domain board
 * narrows it to one domain, and a committee board to that committee. Only the
 * header differs — all three scopes share the Kanban on desktop and the grouped
 * list on mobile (fork #2, §8).
 */
export function Board() {
  const { slug, id } = useParams<{ slug?: string; id?: string }>();
  const { tasks: allTasks, setState, remove } = useTasks();
  const { committees, byId } = useCommittees();
  const isDesktop = useIsDesktop();
  const navigate = useNavigate();
  const openTask = useOpenTask();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const can = usePermissionCheck();
  const { canCreate } = useAssignment();
  const boards = useBoards();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [sheetTask, setSheetTask] = useState<Task | null>(null);
  const [flashed, setFlashed] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [raising, setRaising] = useState(false);

  const committee = id ? byId(id) : undefined;
  const domainBoard = slug && slug !== 'all' ? boards.find((b) => b.slug === slug) : undefined;
  const domain: Domain | undefined = domainBoard?.domain;

  const scoped = useMemo(() => {
    if (committee) {
      const name = committee.name.toLowerCase();
      return allTasks.filter((task) => task.committee?.toLowerCase() === name);
    }
    if (domain) return allTasks.filter((task) => task.domain === domain);
    return allTasks;
  }, [allTasks, committee, domain]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return scoped.filter((task) => {
      if (needle && !`${task.title} ${task.number}`.toLowerCase().includes(needle)) return false;
      if (filter === 'committee') return Boolean(task.committee);
      if (filter === 'urgent') return task.priority === 'urgent';
      if (filter === 'overdue') {
        return Boolean(task.due) && daysUntil(task.due!) < 0 && task.state !== 'done';
      }
      return true;
    });
  }, [scoped, query, filter]);

  const byState = useMemo(() => {
    const map = {} as Record<TaskState, Task[]>;
    for (const state of BOARD_STATES) map[state] = [];
    for (const task of visible) map[task.state]?.push(task);
    return map;
  }, [visible]);

  const columns = BOARD_STATES.filter(
    (state) => state !== 'blocked' || byState.blocked.length > 0,
  );

  /** Every board the switcher offers, grouped so committees read as their own. */
  const options = useMemo(
    () => [
      { value: '/board/all', label: 'All boards', group: 'Club' },
      ...boards.map((board) => ({
        value: `/board/${board.slug}`,
        label: board.name,
        group: 'Domains',
        dot: `var(--dom-${board.domain})`,
      })),
      ...committees.map((c) => ({
        value: `/committee/${c.id}`,
        label: c.name,
        group: 'Committees',
        dot: `var(--dom-${c.domains[0]})`,
      })),
    ],
    [committees, boards],
  );

  /*
    Above the early return below: a hook that runs on one render and not the
    next breaks the order React relies on. These sat under it until oxlint
    caught them.
  */
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingCommittee, setEditingCommittee] = useState(false);

  const current = committee
    ? `/committee/${committee.id}`
    : domainBoard
      ? `/board/${domainBoard.slug}`
      : '/board/all';

  // A committee id that no longer exists must not render an empty board.
  if (id && !committee) return <Navigate to="/board/all" replace />;

  function move(task: Task, next: TaskState) {
    if (!LEGAL_TRANSITIONS[task.state].includes(next)) return;

    const undo = setState(task.id, next);
    setFlashed((flashing) => [...flashing, task.id]);
    window.setTimeout(() => {
      setFlashed((flashing) => flashing.filter((flashedId) => flashedId !== task.id));
    }, 400);

    toast.show(`${task.number} moved to ${STATE_LABELS[next]}`, {
      tone: 'success',
      action: { label: 'Undo', onAction: undo },
    });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await remove(pendingDelete.id);
      toast.show(`${pendingDelete.number} deleted.`, { tone: 'success' });
      setPendingDelete(null);
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  /*
    §9.7 keeps the card quiet — no per-card menu for the people who cannot use
    one, so it is built only for a reader holding `task.delete` and left
    undefined for everyone else. Cancelling and deleting sit together because
    they answer the same question ("get this off the board") with different
    force: one is reversible and keeps the record, the other is neither.
  */
  const cardMenu = can('task.delete')
    ? (task: Task) => (
        /*
          The menu sits inside the card, and the card opens the task on click.
          Without this the trigger does both at once — the drawer slides in
          underneath the menu you just opened.
        */
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <span
          className="board__card-menu"
          onClick={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
        >
        <Menu
          label={`Actions for ${task.number}`}
          items={[
            {
              id: 'cancel',
              label: 'Move to Cancelled',
              disabled: task.state === 'cancelled',
              onSelect: () => move(task, 'cancelled'),
            },
            {
              id: 'delete',
              label: 'Delete task',
              destructive: true,
              onSelect: () => setPendingDelete(task),
            },
          ]}
        />
        </span>
      )
    : undefined;

  const shared = { byState, columns, flashed, onOpen: openTask };
  const morphingId = searchParams.get(TASK_PARAM) ?? undefined;
  const title = committee ? committee.name : domainBoard ? domainBoard.name : 'All boards';

  // The board's own colour: its domain's, a committee's first domain's, or none.
  const accentDomain: Domain | undefined = committee ? committee.domains[0] : domainBoard?.domain;
  const Emblem = accentDomain ? DOMAIN_STICKER[accentDomain] : null;

  return (
    <div
      className={`board${accentDomain ? ' board--domain' : ''}`}
      style={accentDomain ? ({ '--board-accent': `var(--dom-${accentDomain})` } as React.CSSProperties) : undefined}
    >
      <header className="board__head">
        <BoardToran domain={accentDomain} committee={Boolean(committee)} />
        {/*
          A domain board wears its colour: a band behind the title and its
          emblem in the corner, so Design never looks like Technical at a
          glance. The all-boards view stays plain — no one domain owns it.
        */}
        {Emblem && (
          <span className="board__emblem" aria-hidden="true">
            <Emblem size="hero" />
          </span>
        )}
        <div className="board__title-row">
          <h2 className="display-2 board__title title-reveal">{title}</h2>

          {committee ? (
            <>
              {/* A committee is defined by the domains it spans (§0). */}
              {committee.domains.map((each) => (
                <Tag key={each} channel={each}>{DOMAIN_LABELS[each]}</Tag>
              ))}
              <AvatarStack
                people={committee.members.map((p) => ({
                  name: p.name, initials: p.initials, channel: p.domain, src: p.avatar,
                }))}
              />
              {/*
                On the committee's own board, next to the people it is made of —
                the place someone is standing when they notice the membership is
                wrong. Same key as creating one.
              */}
              {can('task.assign') && (
                <Button variant="outline-light" size="sm" onClick={() => setEditingCommittee(true)}>
                  Edit
                </Button>
              )}
            </>
          ) : domainBoard ? (
            <>
              <Tag channel={domainBoard.domain}>{DOMAIN_LABELS[domainBoard.domain]}</Tag>
              <span className="board__members micro">{domainBoard.members} members</span>
            </>
          ) : (
            <span className="board__members micro">
              every domain and committee · {allTasks.length} tasks
            </span>
          )}
        </div>

        {/*
          The rule takes the domain's colour on a domain board. Across all of
          them there is no one domain to name, so it is drawn in paper rather
          than picking a colour that would imply one.
        */}
        <span
          className="board__rule"
          style={{
            background: committee
              ? `var(--dom-${committee.domains[0]})`
              : domainBoard
                ? `var(--dom-${domainBoard.domain})`
                : 'var(--paper)',
          }}
          aria-hidden="true"
        />

        <div className="board__controls">
          <Select
            className="board__switcher"
            label="Board"
            labelHidden
            value={current}
            options={options}
            onChange={(value) => navigate(value as string)}
          />

          <SearchBar
            className="board__search"
            label="Search tasks"
            value={query}
            onChange={setQuery}
          />

          <div className="board__filters no-scrollbar" role="group" aria-label="Filter tasks">
            {FILTERS.map((option) => (
              <Chip
                key={option.id}
                variant="toggle"
                tone="ink"
                selected={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
              </Chip>
            ))}
          </div>

          {/* Absent without the permission, not disabled (§14 item 13). */}
          {can('task.assign') && (
            <Button
              variant="outline-light"
              size="sm"
              className="board__new"
              onClick={() => setCreating(true)}
            >
              New committee
            </Button>
          )}

          {/*
            The board's one primary action (§1.2). Only admins and super admins
            raise work, so it is absent for everyone else.
          */}
          {canCreate && (
            <Button variant="brush" size="sm" onClick={() => setRaising(true)}>
              New task
            </Button>
          )}
        </div>
      </header>

      <EventsBanner />

      {visible.length === 0 ? (
        <Card className="board__empty">
          <EmptyState
            sticker={<StickerClipboard size="empty" />}
            title={query || filter !== 'all' ? 'Nothing matches' : 'No active tasks'}
            line={
              query || filter !== 'all'
                ? 'try a different filter, or clear the search'
                : committee
                  ? 'nothing has been assigned to this committee yet'
                  : 'nothing has been assigned to this board yet'
            }
          />
        </Card>
      ) : isDesktop ? (
        <BoardKanban
          {...shared}
          onMove={move}
          fadeKey={filter}
          morphingId={morphingId}
          renderOverflow={cardMenu}
        />
      ) : (
        <BoardList {...shared} onChangeState={setSheetTask} />
      )}

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title={pendingDelete ? `Delete ${pendingDelete.number}?` : 'Delete task'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              Delete
            </Button>
          </>
        }
      >
        <p className="body-sm">
          <strong>{pendingDelete?.title}</strong> and everything on it — its
          checklist, its links, its comments and its activity log — are removed
          for everyone. This cannot be undone.
        </p>
      </Modal>

      <StateSheet
        task={sheetTask}
        onClose={() => setSheetTask(null)}
        onPick={(task, next) => {
          setSheetTask(null);
          move(task, next);
        }}
      />

      <NewTask
        open={raising}
        onClose={() => setRaising(false)}
        onCreated={(task) => {
          setRaising(false);
          openTask(task);
        }}
        preset={
          committee
            ? { kind: 'committee', id: committee.id }
            : domain
              ? { kind: 'domain', domain }
              : undefined
        }
      />

      <NewCommittee
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(newId) => {
          setCreating(false);
          navigate(`/committee/${newId}`);
        }}
      />

      {committee && (
        <NewCommittee
          open={editingCommittee}
          editing={committee.id}
          onClose={() => setEditingCommittee(false)}
          onCreated={() => setEditingCommittee(false)}
          onDeleted={() => navigate('/board/all')}
        />
      )}
    </div>
  );
}
