import { useMemo, type Dispatch, type SetStateAction } from 'react';
import { useClub } from '../../store/ClubProvider';
import type { Audience, MeetingDraft } from './meetingDraft';
import { DOMAIN_LABELS, type Domain, type Person } from '../../lib/tasks';
import { Input } from '../../ui/primitives/Input';
import { Select } from '../../ui/primitives/Select';
import { Chip } from '../../ui/primitives/Chip';
import { DatePicker } from '../../ui/primitives/DatePicker';
import { SegmentedControl } from '../../ui/patterns';

/** The fields, shared by "Schedule a meeting" and "Edit meeting". */
export function MeetingFields({
  draft,
  setDraft,
  /** Whoever is always on the meeting regardless of the list: its scheduler. */
  ownerId,
  ownerIsYou,
}: {
  draft: MeetingDraft;
  setDraft: Dispatch<SetStateAction<MeetingDraft>>;
  ownerId: string | undefined;
  ownerIsYou: boolean;
}) {
  const { people, domains, committees } = useClub();

  /** Everyone who could be invited, named with their domain so cross-domain picks read as deliberate. */
  const invitable = useMemo(
    () => people.filter((person) => person.id !== ownerId),
    [people, ownerId],
  );

  const chosenInvitees = useMemo(
    () =>
      draft.inviteeIds
        .map((id) => invitable.find((person) => person.id === id))
        .filter((person): person is Person => Boolean(person)),
    [draft.inviteeIds, invitable],
  );

  const segments = [
    { id: 'all', label: 'Whole club' },
    { id: 'domain', label: 'Domain' },
    // Only offered once there is a committee to point at.
    ...(committees.length > 0 ? [{ id: 'committee', label: 'Committee' }] : []),
    { id: 'people', label: 'Pick people' },
  ];

  return (
    <div className="meeting__draft">
      <Input
        label="Title"
        placeholder="Core team weekly"
        value={draft.title}
        onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
      />

      <SegmentedControl
        label="Who is this for"
        segments={segments}
        value={draft.audience}
        onChange={(value) => setDraft((d) => ({ ...d, audience: value as Audience }))}
      />

      {draft.audience === 'domain' && (
        <Select
          label="Domain"
          value={draft.domainId ?? ''}
          placeholder="Choose a domain"
          options={domains.map((domain) => ({
            value: domain.id,
            label: DOMAIN_LABELS[domain.slug as Domain] ?? domain.name,
            dot: `var(--dom-${domain.slug})`,
          }))}
          onChange={(value) => setDraft((d) => ({ ...d, domainId: (value as string) || null }))}
        />
      )}

      {draft.audience === 'committee' && (
        <>
          <Select
            label="Committee"
            value={draft.committeeId ?? ''}
            placeholder="Choose a committee"
            options={committees.map((committee) => ({
              // The row's uuid: meetings.context_id points at it, never the slug.
              value: committee.rowId,
              label: `${committee.name} — ${committee.members.length} ${committee.members.length === 1 ? 'member' : 'members'}`,
            }))}
            onChange={(value) => setDraft((d) => ({ ...d, committeeId: (value as string) || null }))}
          />
          <p className="body-sm meeting__draft-note">
            Everyone on the committee is invited, and anyone who joins it later
            gets the reminders too.
          </p>
        </>
      )}

      {draft.audience === 'people' && (
        <div className="meeting__invitees">
          {/*
            Same shape as the task assignee picker: the select only ever adds,
            and whoever is already coming is shown as chips.
          */}
          <Select
            label="Invite"
            value=""
            placeholder={chosenInvitees.length === 0 ? 'Add someone' : 'Add someone else'}
            options={invitable
              .filter((person) => !draft.inviteeIds.includes(person.id))
              .map((person) => ({
                value: person.id,
                label: `${person.name} — ${DOMAIN_LABELS[person.domain]}`,
                dot: `var(--dom-${person.domain})`,
              }))}
            onChange={(value) => {
              const id = value as string;
              if (id) setDraft((d) => ({ ...d, inviteeIds: [...d.inviteeIds, id] }));
            }}
          />

          {chosenInvitees.length > 0 && (
            <ul className="meeting__chips">
              {chosenInvitees.map((person) => (
                <li key={person.id}>
                  <Chip
                    variant="removable"
                    removeLabel={`Take ${person.name} off this meeting`}
                    onRemove={() =>
                      setDraft((d) => ({
                        ...d,
                        inviteeIds: d.inviteeIds.filter((id) => id !== person.id),
                      }))
                    }
                  >
                    {person.name}
                  </Chip>
                </li>
              ))}
            </ul>
          )}

          <p className="body-sm meeting__draft-note">
            {ownerIsYou ? 'You are' : 'Whoever scheduled it is'} always included —
            this list is everyone else. People from different domains can be
            mixed freely.
          </p>
        </div>
      )}

      <DatePicker
        label="Date"
        value={draft.date}
        onChange={(value) => setDraft((d) => ({ ...d, date: value }))}
      />
      <Input
        label="Start time"
        type="time"
        hint="Reminders go out a day before and an hour before."
        value={draft.time}
        onChange={(e) => setDraft((d) => ({ ...d, time: e.target.value }))}
      />
      <Input
        label="Location"
        placeholder="Seminar hall 2"
        value={draft.location}
        onChange={(e) => setDraft((d) => ({ ...d, location: e.target.value }))}
      />
      <Input
        label="Join link"
        type="url"
        placeholder="https://meet.google.com/..."
        value={draft.link}
        onChange={(e) => setDraft((d) => ({ ...d, link: e.target.value }))}
      />
      <p className="body-sm meeting__draft-note">
        Either is enough, and both is fine — a hybrid meeting has a room and a link.
      </p>
    </div>
  );
}
