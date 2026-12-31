import { useEffect, useState, type KeyboardEvent } from 'react';
import { useToast } from '../../hooks/useToast';
import { fetchPointEntries, givePoints, type PointEntry, type Standing } from '../../lib/db/queries';
import { describeError } from '../../lib/supabase';
import { Button } from '../../ui/primitives/Button';
import { Chip } from '../../ui/primitives/Chip';
import { Input } from '../../ui/primitives/Input';
import { Modal } from '../../ui/patterns';

const MOST = 1000;
const MOST_REASON = 160;
/** Changes shown at first, so the save button stays in reach. */
const RECENT = 3;
const AMOUNTS = [1, 5, 10, 20, 50, 100];
/** One tap instead of typing. Any other reason can still be written. */
const GIVE_REASONS = ['Finished work early', 'Great quality work', 'Helped a teammate', 'Helped at an event', 'Attended a meeting'];
const TAKE_REASONS = ['Missed a deadline', 'Missed a meeting', 'Work left unfinished', 'Points given by mistake'];

export interface PointsModalProps {
  standing: Standing;
  /** Opens on taking away rather than giving. */
  startTaking?: boolean;
  onClose: () => void;
  onChanged: () => Promise<void>;
}

/** Super admins only: gives points or takes them away, over the record of every earlier change. */
export function PointsModal({ standing, startTaking = false, onClose, onChanged }: PointsModalProps) {
  const toast = useToast();
  const has = standing.points ?? 0;
  const [entries, setEntries] = useState<PointEntry[] | null>(null);
  const [historyError, setHistoryError] = useState('');
  const [taking, setTaking] = useState(startTaking);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let live = true;
    fetchPointEntries(standing.userId)
      .then((rows) => { if (live) setEntries(rows); })
      .catch((caught) => { if (live) setHistoryError(describeError(caught)); });
    return () => { live = false; };
  }, [standing.userId]);

  const points = /^\d+$/.test(amount) ? Number(amount) : 0;
  const amountError =
    amount === '' ? undefined
    : points < 1 || points > MOST ? `Enter a whole number from 1 to ${MOST}.`
    : taking && points > has ? `${standing.name} has only ${has} to take away.`
    : undefined;
  const ready = points > 0 && !amountError && reason.trim().length > 0;
  const verb = taking ? 'Take away' : 'Give';
  const counted = points > 0 && !amountError ? ` ${points} ${points === 1 ? 'point' : 'points'}` : ' points';

  function nowHas(total: number) {
    return `${standing.name} now has ${total} ${total === 1 ? 'point' : 'points'}.`;
  }

  /** The other way has its own reasons, so a picked one does not carry over. */
  function turn(next: boolean) {
    if (next === taking) return;
    setTaking(next);
    if ([...GIVE_REASONS, ...TAKE_REASONS].includes(reason)) setReason('');
  }

  function saveOnEnter(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) void save();
  }

  /** An opposite entry: the record of points is never edited or removed. */
  async function undo(change: number, why: string) {
    try {
      const total = await givePoints(standing.userId, -change, `Undone: ${why}`.slice(0, MOST_REASON));
      toast.show(nowHas(total), { tone: 'success' });
      await onChanged();
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    }
  }

  async function save() {
    if (!ready || saving) return;
    setSaving(true);
    try {
      const change = taking ? -points : points;
      const why = reason.trim();
      const total = await givePoints(standing.userId, change, why);
      toast.show(nowHas(total), {
        tone: 'success',
        action: { label: 'Undo', onAction: () => void undo(change, why) },
      });
      onClose();
      await onChanged();
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      dirty={amount !== '' || reason !== ''}
      title={`Points for ${standing.name}`}
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="brush" loading={saving} disabled={!ready} onClick={() => void save()}>
            {`${verb}${counted}`}
          </Button>
        </>
      )}
    >
      <div className="points">
        <p className="body-sm points__now">
          Has <strong className="tnum">{has}</strong> {has === 1 ? 'point' : 'points'} now.
        </p>

        <div className="points__way" role="group" aria-label="Give or take away">
          <Chip variant="toggle" tone="paper" selected={!taking} onClick={() => turn(false)}>Give</Chip>
          <Chip variant="toggle" tone="paper" selected={taking} disabled={has === 0} onClick={() => turn(true)}>Take away</Chip>
        </div>

        <div className="points__field">
          <div className="points__picks" role="group" aria-label="Quick amounts">
            {AMOUNTS.map((each) => (
              <Chip
                key={each}
                variant="toggle"
                tone="paper"
                selected={points === each}
                disabled={taking && each > has}
                onClick={() => setAmount(String(each))}
              >
                {`${taking ? '−' : '+'}${each}`}
              </Chip>
            ))}
          </div>
          <Input
            label="How many points"
            inputMode="numeric"
            autoComplete="off"
            value={amount}
            error={amountError}
            hint={points > 0 ? `${has} now, ${taking ? has - points : has + points} after.` : undefined}
            onChange={(event) => setAmount(event.target.value.trim())}
            onKeyDown={saveOnEnter}
          />
        </div>

        <div className="points__field">
          <div className="points__picks" role="group" aria-label="Quick reasons">
            {(taking ? TAKE_REASONS : GIVE_REASONS).map((each) => (
              <Chip key={each} variant="toggle" tone="paper" selected={reason === each} onClick={() => setReason(each)}>
                {each}
              </Chip>
            ))}
          </div>
          <Input
            label="What for"
            hint="Pick one or write your own. Only super admins see this."
            maxLength={MOST_REASON}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            onKeyDown={saveOnEnter}
          />
        </div>

        <h3 className="body-sm points__heading">Changes so far</h3>
        {historyError ? (
          <p className="body-sm points__quiet">{historyError}</p>
        ) : !entries ? (
          <p className="body-sm points__quiet">Loading…</p>
        ) : entries.length === 0 ? (
          <p className="body-sm points__quiet">None yet.</p>
        ) : (
          <ul className="points__list" role="list">
            {(showAll ? entries : entries.slice(0, RECENT)).map((entry) => (
              <li className="points__entry" key={entry.id}>
                <strong className="body-sm tnum points__amount">
                  {entry.points > 0 ? `+${entry.points}` : `−${Math.abs(entry.points)}`}
                </strong>
                <span className="body-sm points__reason">{entry.reason}</span>
                <span className="micro points__quiet">
                  {new Date(entry.at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short' })}
                </span>
              </li>
            ))}
          </ul>
        )}
        {entries && !showAll && entries.length > RECENT && (
          <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>Show earlier changes</Button>
        )}
      </div>
    </Modal>
  );
}
