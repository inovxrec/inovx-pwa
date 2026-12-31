import { useState } from 'react';
import { useAuth } from '../../store/authStore';
import { useClub } from '../../store/ClubProvider';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import type { Standing } from '../../lib/db/queries';
import { Avatar } from '../../ui/primitives/Avatar';
import { IconButton } from '../../ui/primitives/IconButton';
import { Input } from '../../ui/primitives/Input';
import { IconMinus, IconPlus } from '../../ui/icons';
import { SkeletonTaskCard } from '../../ui/primitives/Skeleton';
import { Tag } from '../../ui/primitives/Tag';
import { Card, EmptyState } from '../../ui/patterns';
import { StickerTrophy } from '../../ui/stickers';
import { PointsModal } from './PointsModal';
import './Leaderboard.css';

export interface LeaderboardProps {
  className?: string;
}

/**
 * The club leaderboard, with every member on it and the core team left off. Super admins see the points and finished tasks behind
 * each place and change points from here; everyone else sees places only, and
 * the server sends them nothing more.
 */
export function Leaderboard({ className }: LeaderboardProps) {
  const { session } = useAuth();
  const { people } = useClub();
  const { standings, error, reload } = useLeaderboard();
  const [openFor, setOpenFor] = useState<{ row: Standing; taking: boolean } | null>(null);
  const [search, setSearch] = useState('');
  const canGive = session?.role === 'super-admin';

  if (!standings && !error) return <SkeletonTaskCard />;

  if (!standings || standings.length === 0) {
    return (
      <Card className={className}>
        <EmptyState
          sticker={<StickerTrophy size="empty" />}
          title={error ? 'Could not load the leaderboard' : 'Nobody on the leaderboard yet'}
          line={error || 'members appear here once they have an account'}
        />
      </Card>
    );
  }

  const wanted = search.trim().toLowerCase();
  const rows = wanted
    ? standings.filter((row) => row.name.toLowerCase().includes(wanted))
    : standings;

  return (
    <>
      <Card surface="mint" title="Leaderboard" className={className}>
        {canGive && (
          <>
            <p className="body-sm leaderboard__rule">
              Tap + to give points or − to take them away. Only super admins see these numbers.
            </p>
            <Input
              label="Find a member"
              type="search"
              autoComplete="off"
              className="leaderboard__search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {rows.length === 0 && <p className="body-sm leaderboard__rule">No member matches that name.</p>}
          </>
        )}
        <ol className="leaderboard" role="list">
          {rows.map((row) => {
            const person = people.find((each) => each.id === row.userId);
            const { place } = row;
            const isMe = row.userId === session?.userId;
            return (
              <li className="leaderboard__row" key={row.userId}>
                <span className="leaderboard__place">
                  {place === null ? (
                    <span className="micro leaderboard__unplaced" aria-label="Not placed yet">–</span>
                  ) : place === 1 ? (
                    <Tag flame>1</Tag>
                  ) : place <= 3 ? (
                    <Tag ink>{place}</Tag>
                  ) : (
                    <span className="micro tnum">{place}</span>
                  )}
                </span>

                {person && (
                  <Avatar size={24} name={person.name} initials={person.initials} src={person.avatar} channel={person.domain} />
                )}

                <span className="leaderboard__who">
                  <span className="body-sm leaderboard__name">{row.name}{isMe ? ' (you)' : ''}</span>
                  {canGive && (
                    <span className="micro tnum leaderboard__finished">
                      <strong className="leaderboard__points">{row.points} {row.points === 1 ? 'point' : 'points'}</strong>
                      {' · '}{row.finished} {row.finished === 1 ? 'task' : 'tasks'} done
                    </span>
                  )}
                </span>

                {canGive && (
                  <span className="leaderboard__change">
                    <IconButton
                      label={`Take points from ${row.name}`}
                      icon={<IconMinus />}
                      disabled={!row.points}
                      onClick={() => setOpenFor({ row, taking: true })}
                    />
                    <IconButton
                      label={`Give points to ${row.name}`}
                      icon={<IconPlus />}
                      onClick={() => setOpenFor({ row, taking: false })}
                    />
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </Card>

      {openFor && (
        <PointsModal
          standing={openFor.row}
          startTaking={openFor.taking}
          onClose={() => setOpenFor(null)}
          onChanged={reload}
        />
      )}
    </>
  );
}
