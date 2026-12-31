import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTasks } from '../../store/taskStore';
import { useToast } from '../../hooks/useToast';
import {
  openCountFor, VIEWER_KIND_LABELS, type Member, type ViewerKind,
} from '../../lib/club';
import { useClub } from '../../store/ClubProvider';
import { useAuth } from '../../store/authStore';
import {
  fetchAllUsers, inviteMember, inviteViewer, updateMember,
} from '../../lib/db/queries';
import { toMember } from '../../lib/db/map';
import { describeError } from '../../lib/supabase';
import { DOMAIN_LABELS, type Domain } from '../../lib/tasks';
import { parseCsv } from '../../lib/csv';
import { Avatar } from '../../ui/primitives/Avatar';
import { Button } from '../../ui/primitives/Button';
import { Input } from '../../ui/primitives/Input';
import { Select } from '../../ui/primitives/Select';
import { Tag } from '../../ui/primitives/Tag';
import {
  Card, DataView, EmptyState, Modal, SegmentedControl, type Column,
} from '../../ui/patterns';
import { StickerCloudOff } from '../../ui/stickers';
import { SkeletonTaskCard } from '../../ui/primitives/Skeleton';
import { ADMIN_SCREENS, AdminPage } from './AdminFrame';
import './Admin.css';

const SCREEN = ADMIN_SCREENS.find((s) => s.id === 'members')!;

type DbRole = 'member' | 'admin' | 'super_admin' | 'faculty';
type Status = 'active' | 'inactive' | 'suspended';

const ROLE_LABELS: Record<DbRole, string> = {
  member: 'Member',
  admin: 'Admin',
  super_admin: 'Super admin',
  faculty: 'Viewer (read-only)',
};

const toDbRole = (role: Member['role']): DbRole =>
  role === 'super-admin' ? 'super_admin' : (role ?? 'member');

interface Draft {
  name: string;
  title: string;
  role: DbRole;
  domain: string;
  status: Status;
  viewerKind: ViewerKind;
}

/** A row of the CSV import, and what happened to it. */
interface ImportRow {
  line: number;
  name: string;
  email: string;
  domain: string;
  role: 'member' | 'admin';
  position: string;
  problem?: string;
  result?: 'invited' | 'invited-no-mail' | 'failed';
  detail?: string;
}

/** §9.15 — the member list, and the provisioning flow behind it. */
export function AdminMembers() {
  const { tasks } = useTasks();
  const { members: active, domains, tenureId, reload: reloadClub } = useClub();
  const { session } = useAuth();
  const toast = useToast();
  const isSuperAdmin = session?.role === 'super-admin';

  /*
    Everyone, deactivated included. The club provider only holds active people,
    which is right for every other screen and wrong for this one: someone
    switched off here has to stay findable here, or nobody could switch them
    back on.
  */
  const [everyone, setEveryone] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const load = useCallback(async () => {
    if (!tenureId) return;
    try {
      const rows = await fetchAllUsers(tenureId);
      const committeesOf = new Map(active.map((member) => [member.id, member.committees]));
      setEveryone(rows.map((row) => toMember(row, committeesOf.get(row.id) ?? [])));
      setError('');
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setLoading(false);
    }
  }, [tenureId, active]);

  useEffect(() => {
    void load();
  }, [load]);

  const inactiveCount = everyone.filter((member) => member.status !== 'active').length;
  const rows = showInactive ? everyone : everyone.filter((member) => member.status === 'active');

  const domainOptions = domains.map((domain) => ({
    value: domain.slug,
    label: DOMAIN_LABELS[domain.slug as Domain] ?? domain.name,
    dot: `var(--dom-${domain.slug})`,
  }));

  /* ------------------------------------------------------------- editing */

  const [editing, setEditing] = useState<Member | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);

  function startEdit(member: Member) {
    setEditing(member);
    setDraft({
      name: member.name,
      title: member.viewerKind ? '' : member.title === 'Member' ? '' : member.title,
      role: toDbRole(member.role),
      domain: member.role === 'faculty' ? domains[0]?.slug ?? '' : member.domain,
      status: member.status ?? 'active',
      viewerKind: member.viewerKind ?? 'faculty_coordinator',
    });
  }

  async function saveEdit() {
    if (!editing || !draft) return;
    setSaving(true);
    try {
      await updateMember({
        userId: editing.id,
        name: draft.name,
        title: draft.title,
        role: draft.role,
        domain: draft.role === 'faculty' ? null : draft.domain,
        status: draft.status,
        viewerKind: draft.role === 'faculty' ? draft.viewerKind : null,
      });
      setEditing(null);
      await Promise.all([load(), reloadClub()]);
      toast.show(
        draft.status !== (editing.status ?? 'active')
          ? draft.status === 'active'
            ? `${draft.name} can sign in again.`
            : `${draft.name} is deactivated and can no longer sign in.`
          : `${draft.name} updated.`,
        { tone: 'success' },
      );
    } catch (caught) {
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  const editingSelf = editing?.id === session?.userId;

  /* ------------------------------------------------------------ inviting */

  const [adding, setAdding] = useState<'member' | 'viewer' | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [viewerKind, setViewerKind] = useState<ViewerKind>('faculty_coordinator');
  const [newRole, setNewRole] = useState<'member' | 'admin'>('member');
  const [newDomain, setNewDomain] = useState('');
  const [newPosition, setNewPosition] = useState('');
  const [inviting, setInviting] = useState(false);

  function closeAdd() {
    setAdding(null);
    setName('');
    setEmail('');
    setNewPosition('');
  }

  /*
    Issuing an account needs the service role and the browser must never hold
    that key, so this goes through an edge function. No password is minted here
    or shown to whoever pressed the button: the invitee gets a reset link and
    chooses their own.
  */
  async function invite() {
    setInviting(true);
    try {
      const result =
        adding === 'member'
          ? await inviteMember({
              name: name.trim(),
              email: email.trim(),
              role: newRole,
              domain: newDomain,
              position: newPosition.trim() || undefined,
            })
          : await inviteViewer({ name: name.trim(), email: email.trim(), viewerKind });

      const who = name.trim();
      closeAdd();
      await Promise.all([load(), reloadClub()]);

      toast.show(
        result.emailed
          ? `${who} has been invited. They will get a link to set a password.`
          : (result.warning ?? 'Account created, but the email did not send.'),
        { tone: result.emailed ? 'success' : 'error' },
      );
    } catch (caught) {
      // Left open, so the address can be corrected without retyping the name.
      toast.show(describeError(caught), { tone: 'error' });
    } finally {
      setInviting(false);
    }
  }

  /* ---------------------------------------------------------- CSV import */

  const fileInput = useRef<HTMLInputElement>(null);
  const [importRows, setImportRows] = useState<ImportRow[] | null>(null);
  const [importing, setImporting] = useState(false);

  async function readCsv(file: File) {
    const table = parseCsv(await file.text());
    if (table.length < 2) {
      toast.show('That file has no rows under its header.', { tone: 'error' });
      return;
    }

    const header = table[0].map((cell) => cell.trim().toLowerCase());
    const col = (...names: string[]) => header.findIndex((cell) => names.includes(cell));
    const at = {
      name: col('name', 'full name'),
      email: col('email', 'email address', 'mail'),
      domain: col('domain', 'team', 'board'),
      role: col('role'),
      position: col('position', 'title', 'position title'),
    };

    if (at.name < 0 || at.email < 0 || at.domain < 0) {
      toast.show('The header needs at least name, email and domain columns.', { tone: 'error' });
      return;
    }

    const known = new Set(domains.map((domain) => domain.slug));
    const taken = new Set(everyone.map((member) => (member.email ?? '').toLowerCase()));
    const seen = new Set<string>();

    const parsed: ImportRow[] = table.slice(1)
      .map((cells, index) => ({ cells, line: index + 2 }))
      .filter(({ cells }) => cells.some((cell) => cell.trim()))
      .map(({ cells, line }) => {
        const value = (index: number) => (index >= 0 ? (cells[index] ?? '').trim() : '');
        const rowEmail = value(at.email).toLowerCase();
        const rowDomain = value(at.domain).toLowerCase();
        const rowRole = value(at.role).toLowerCase() === 'admin' ? 'admin' : 'member';

        let problem: string | undefined;
        if (!value(at.name)) problem = 'No name';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rowEmail)) problem = 'Not an email address';
        else if (!known.has(rowDomain)) problem = `"${rowDomain || '(blank)'}" is not a domain`;
        else if (taken.has(rowEmail)) problem = 'Already has an account';
        else if (seen.has(rowEmail)) problem = 'Appears twice in this file';
        seen.add(rowEmail);

        return {
          line,
          name: value(at.name),
          email: rowEmail,
          domain: rowDomain,
          role: rowRole,
          position: value(at.position),
          problem,
        };
      });

    setImportRows(parsed);
  }

  /*
    One invite at a time, through the same function as a single invite. Thirty
    or forty people is the size of a whole committee, so there is no call for a
    bulk endpoint — and each row reports its own outcome, so one bad address
    does not leave anyone guessing which of the others went through.
  */
  async function runImport() {
    if (!importRows) return;
    setImporting(true);

    // Worked on a copy and handed back after each row, so the list fills in live.
    const rows = importRows.map((row) => ({ ...row }));

    for (const row of rows) {
      if (row.problem || row.result) continue;
      try {
        const result = await inviteMember({
          name: row.name,
          email: row.email,
          role: row.role,
          domain: row.domain,
          position: row.position || undefined,
        });
        row.result = result.emailed ? 'invited' : 'invited-no-mail';
        row.detail = result.emailed ? undefined : result.warning;
      } catch (caught) {
        row.result = 'failed';
        row.detail = describeError(caught);
      }
      setImportRows(rows.map((each) => ({ ...each })));
    }

    setImporting(false);
    await Promise.all([load(), reloadClub()]);

    const done = rows.filter((row) => row.result === 'invited' || row.result === 'invited-no-mail').length;
    toast.show(`${done} ${done === 1 ? 'person' : 'people'} invited.`, { tone: done > 0 ? 'success' : 'error' });
  }

  const readyCount = importRows?.filter((row) => !row.problem && !row.result).length ?? 0;

  /* ------------------------------------------------------------- columns */

  const columns: Column<Member>[] = useMemo(
    () => [
      {
        id: 'name',
        header: 'Member',
        render: (row) => (
          <span className="admin__cell-person">
            <Avatar size={24} name={row.name} initials={row.initials} channel={row.domain} src={row.avatar} />
            {row.name}
            {row.status !== 'active' && <Tag state="cancelled">Deactivated</Tag>}
          </span>
        ),
      },
      {
        id: 'title',
        header: 'Position',
        /*
          A viewer has no position in the club — that is what being a viewer
          means — so the column says which kind of watcher they are instead.
        */
        render: (row) =>
          row.viewerKind ? VIEWER_KIND_LABELS[row.viewerKind] : row.title,
      },
      {
        id: 'role',
        header: 'Access',
        render: (row) => ROLE_LABELS[toDbRole(row.role)],
      },
      {
        id: 'domain',
        header: 'Domain',
        render: (row) =>
          row.role === 'faculty' ? '—' : <Tag channel={row.domain}>{DOMAIN_LABELS[row.domain]}</Tag>,
      },
      {
        id: 'open',
        header: 'Open',
        numeric: true,
        render: (row) => openCountFor(row, tasks),
      },
    ],
    [tasks],
  );

  return (
    <AdminPage
      screen={SCREEN}
      actions={
        isSuperAdmin && (
          <>
            <Button variant="outline-light" size="sm" onClick={() => fileInput.current?.click()}>
              Import CSV
            </Button>
            <Button variant="outline-light" size="sm" onClick={() => setAdding('viewer')}>
              Invite viewer
            </Button>
            <Button variant="brush" size="sm" onClick={() => {
              setNewDomain(domains[0]?.slug ?? '');
              setAdding('member');
            }}>
              Add member
            </Button>
          </>
        )
      }
    >
      <input
        ref={fileInput}
        type="file"
        accept=".csv,text/csv"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void readCsv(file);
          event.target.value = '';
        }}
      />

      <Card
        aside={
          inactiveCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowInactive((value) => !value)}>
              {showInactive ? 'Hide deactivated' : `Show deactivated (${inactiveCount})`}
            </Button>
          )
        }
      >
        {loading ? (
          <SkeletonTaskCard />
        ) : error ? (
          <EmptyState
            sticker={<StickerCloudOff size="empty" />}
            title="Could not read the roster"
            line={error}
          />
        ) : (
          <DataView
            label="All members"
            rows={rows}
            columns={columns}
            rowKey={(row) => row.id}
            actions={(row) => (
              <Button variant="ghost" size="sm" onClick={() => startEdit(row)}>
                Edit
              </Button>
            )}
          />
        )}
      </Card>

      {/* ---------------------------------------------------------- edit */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing ? `Edit ${editing.name}` : 'Edit'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
            <Button
              variant="brush"
              loading={saving}
              disabled={!draft?.name.trim() || (draft.role !== 'faculty' && !draft.domain)}
              onClick={() => void saveEdit()}
            >
              Save
            </Button>
          </>
        }
      >
        {draft && editing && (
          <div className="admin__form">
            <Input
              label="Name"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
            <Input
              label="Email"
              value={editing.email ?? ''}
              disabled
              hint="The sign-in address. It cannot be changed here."
              onChange={() => undefined}
            />
            <Select
              label="Access"
              value={draft.role}
              disabled={editingSelf}
              options={(Object.keys(ROLE_LABELS) as DbRole[])
                // Only a super admin may hand out or take away admin keys.
                .filter((role) => isSuperAdmin || (role !== 'admin' && role !== 'super_admin') || role === draft.role)
                .map((role) => ({ value: role, label: ROLE_LABELS[role] }))}
              onChange={(value) => setDraft({ ...draft, role: value as DbRole })}
            />
            {draft.role === 'faculty' ? (
              <Select
                label="They are a"
                value={draft.viewerKind}
                options={(Object.keys(VIEWER_KIND_LABELS) as ViewerKind[]).map((kind) => ({
                  value: kind,
                  label: VIEWER_KIND_LABELS[kind],
                }))}
                onChange={(value) => setDraft({ ...draft, viewerKind: value as ViewerKind })}
              />
            ) : (
              <>
                <Select
                  label="Domain"
                  value={draft.domain}
                  placeholder="Choose a domain"
                  options={domainOptions}
                  onChange={(value) => setDraft({ ...draft, domain: value as string })}
                />
                <Input
                  label="Position"
                  placeholder="Member"
                  value={draft.title}
                  disabled={editingSelf}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                />
              </>
            )}
            <SegmentedControl
              label="Account"
              segments={[
                { id: 'active' as const, label: 'Active' },
                { id: 'inactive' as const, label: 'Deactivated' },
              ]}
              value={draft.status === 'suspended' ? 'inactive' : draft.status}
              onChange={(value) => !editingSelf && setDraft({ ...draft, status: value })}
            />
            <p className="body-sm admin__note">
              {editingSelf
                ? 'You cannot change your own access, position or account status. Ask another super admin.'
                : draft.status === 'active'
                  ? 'Deactivating signs them out and stops them signing in. Their work and history stay.'
                  : 'Deactivated: they cannot sign in and are left off boards, meetings and notifications.'}
            </p>
          </div>
        )}
      </Modal>

      {/* -------------------------------------------------------- invite */}
      <Modal
        open={adding !== null}
        onClose={closeAdd}
        dirty={name.trim().length > 0 || email.trim().length > 0}
        title={adding === 'member' ? 'Add a member' : 'Invite a viewer'}
        footer={
          <>
            <Button variant="ghost" onClick={closeAdd}>Cancel</Button>
            <Button
              variant="brush"
              loading={inviting}
              disabled={!name.trim() || !email.trim() || (adding === 'member' && !newDomain)}
              onClick={() => void invite()}
            >
              Send invite
            </Button>
          </>
        }
      >
        <div className="admin__form">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint="This is the account. It cannot be changed by the member."
          />
          {adding === 'member' ? (
            <>
              <Select
                label="Domain"
                value={newDomain}
                placeholder="Choose a domain"
                options={domainOptions}
                onChange={(value) => setNewDomain(value as string)}
              />
              <Input
                label="Position"
                placeholder="Member"
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value)}
              />
              <SegmentedControl
                label="Access"
                segments={[
                  { id: 'member' as const, label: 'Member' },
                  { id: 'admin' as const, label: 'Admin' },
                ]}
                value={newRole}
                onChange={setNewRole}
              />
              <p className="body-sm admin__note">
                They will be emailed a link to set their own password. A super
                admin is made by editing an existing member, never by invite.
              </p>
            </>
          ) : (
            <>
              <Select
                label="They are a"
                value={viewerKind}
                options={(Object.keys(VIEWER_KIND_LABELS) as ViewerKind[]).map((kind) => ({
                  value: kind,
                  label: VIEWER_KIND_LABELS[kind],
                }))}
                onChange={(value) => setViewerKind(value as ViewerKind)}
              />
              <p className="body-sm admin__note">
                A viewer reads everything the club is doing and changes none of it —
                no boards to move, no approvals, no members. They will be emailed a
                link to set their own password; nobody here sees it.
              </p>
            </>
          )}
        </div>
      </Modal>

      {/* -------------------------------------------------------- import */}
      <Modal
        open={importRows !== null}
        onClose={() => !importing && setImportRows(null)}
        title="Import members"
        footer={
          <>
            <Button variant="ghost" disabled={importing} onClick={() => setImportRows(null)}>
              {importRows?.some((row) => row.result) ? 'Close' : 'Cancel'}
            </Button>
            <Button
              variant="brush"
              loading={importing}
              disabled={readyCount === 0}
              onClick={() => void runImport()}
            >
              {`Invite ${readyCount} ${readyCount === 1 ? 'person' : 'people'}`}
            </Button>
          </>
        }
      >
        <div className="admin__form">
          <p className="body-sm admin__note">
            Columns: <strong>name, email, domain</strong>, and optionally{' '}
            <strong>role</strong> (member or admin) and <strong>position</strong>.
            Each person gets an email to set their own password. Rows with a
            problem are skipped.
          </p>
          <ul className="admin__import" role="list">
            {importRows?.map((row) => (
              <li key={row.line} className="admin__import-row">
                <span className="micro tnum admin__import-line">{row.line}</span>
                <span className="admin__import-who">
                  <span className="body-sm">{row.name || '—'}</span>
                  <span className="micro admin__import-meta">
                    {row.email} · {row.domain}
                    {row.role === 'admin' ? ' · admin' : ''}
                    {row.position ? ` · ${row.position}` : ''}
                  </span>
                  {(row.problem || row.detail) && (
                    <span className="micro admin__import-problem">{row.problem ?? row.detail}</span>
                  )}
                </span>
                {row.problem ? (
                  <Tag state="cancelled">Skipped</Tag>
                ) : row.result === 'invited' ? (
                  <Tag state="done">Invited</Tag>
                ) : row.result === 'invited-no-mail' ? (
                  <Tag state="review">No email</Tag>
                ) : row.result === 'failed' ? (
                  <Tag state="blocked">Failed</Tag>
                ) : (
                  <Tag state="todo">Ready</Tag>
                )}
              </li>
            ))}
          </ul>
        </div>
      </Modal>
    </AdminPage>
  );
}
