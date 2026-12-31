import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTasks } from '../../store/taskStore';
import { useClub } from '../../store/ClubProvider';
import { useMeetings } from '../../hooks/useMeetings';
import { formatDate, STATE_LABELS, DOMAIN_LABELS } from '../../lib/tasks';
import { Avatar } from '../primitives/Avatar';
import { Tag } from '../primitives/Tag';
import { Modal, SearchBar } from '../patterns';
import './SearchPalette.css';

interface Result {
  key: string;
  kind: 'Task' | 'Person' | 'Meeting';
  to: string;
  primary: string;
  secondary: string;
  render: () => React.ReactNode;
}

/** How many of each kind to show, so tasks cannot crowd out a person. */
const PER_KIND = 6;

/**
 * The header's search, across the three things people look for: a task (by
 * number or title), a person, a meeting. It searches what this person can
 * already see — the task list is the one row level security gave them — so it
 * cannot surface anything they could not have opened anyway.
 *
 * Mounted only while open: the meetings list is fetched on open rather than on
 * every screen.
 */
export function SearchPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { tasks } = useTasks();
  const { people } = useClub();
  const { meetings } = useMeetings();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const results = useMemo<Result[]>(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    const has = (text: string) => text.toLowerCase().includes(needle);

    const taskHits: Result[] = tasks
      .filter((task) => has(task.number) || has(task.title))
      .slice(0, PER_KIND)
      .map((task) => ({
        key: `t-${task.id}`,
        kind: 'Task',
        to: `/task/${task.id}`,
        primary: task.title,
        secondary: `${task.number} · ${task.boardName}`,
        render: () => <Tag state={task.state}>{STATE_LABELS[task.state]}</Tag>,
      }));

    const personHits: Result[] = people
      .filter((person) => has(person.name))
      .slice(0, PER_KIND)
      .map((person) => ({
        key: `p-${person.id}`,
        kind: 'Person',
        to: `/people?q=${encodeURIComponent(person.name)}`,
        primary: person.name,
        secondary: DOMAIN_LABELS[person.domain],
        render: () => (
          <Avatar size={24} name={person.name} initials={person.initials} channel={person.domain} src={person.avatar} />
        ),
      }));

    const meetingHits: Result[] = meetings
      .filter((meeting) => has(meeting.title))
      .slice(0, PER_KIND)
      .map((meeting) => ({
        key: `m-${meeting.id}`,
        kind: 'Meeting',
        to: `/meetings/${meeting.id}`,
        primary: meeting.title,
        secondary: `${formatDate(meeting.date)} · ${meeting.context}`,
        render: () => null,
      }));

    return [...taskHits, ...personHits, ...meetingHits];
  }, [query, tasks, people, meetings]);

  function go(result: Result | undefined) {
    if (!result) return;
    onClose();
    navigate(result.to);
  }

  return (
    <Modal open onClose={onClose} title="Search" className="palette">
      <div
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((index) => Math.min(index + 1, results.length - 1));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((index) => Math.max(index - 1, 0));
          } else if (event.key === 'Enter') {
            event.preventDefault();
            go(results[active]);
          }
        }}
      >
        <SearchBar
          value={query}
          onChange={(value) => {
            setQuery(value);
            setActive(0);
          }}
          label="Tasks, people, meetings"
          placeholder="Search tasks, people, meetings"
          shortcut={false}
          tone="paper"
        />

        {query.trim() && results.length === 0 && (
          <p className="body-sm palette__none">Nothing matches “{query.trim()}”.</p>
        )}

        {results.length > 0 && (
          <ul className="palette__results" role="listbox" aria-label="Results">
            {results.map((result, index) => (
              <li key={result.key} role="option" aria-selected={index === active}>
                <button
                  type="button"
                  className={`palette__row${index === active ? ' palette__row--active' : ''}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => go(result)}
                >
                  <span className="micro palette__kind">{result.kind}</span>
                  <span className="palette__text">
                    <span className="body-sm palette__primary">{result.primary}</span>
                    <span className="micro palette__secondary">{result.secondary}</span>
                  </span>
                  {result.render()}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
