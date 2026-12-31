import type { Meeting } from '../../lib/club';

/**
 * Who a meeting is for. 'all' is the club, 'domain' one board, 'committee' one
 * committee, and 'people' a hand-picked list that may cross domains.
 */
export type Audience = 'all' | 'domain' | 'committee' | 'people';

export interface MeetingDraft {
  title: string;
  audience: Audience;
  domainId: string | null;
  committeeId: string | null;
  inviteeIds: string[];
  date: string | null;
  time: string;
  location: string;
  link: string;
}

export function emptyDraft(): MeetingDraft {
  return {
    title: '',
    audience: 'all',
    domainId: null,
    committeeId: null,
    inviteeIds: [],
    date: null,
    // Meetings used to be stored at a hardcoded 09:00Z whatever the club meant,
    // which was harmless while nothing read the time. The "starting within the
    // hour" reminder reads it, so it has to be real now.
    time: '17:00',
    location: '',
    link: '',
  };
}

/** The edit dialog starts from the meeting as it is stored. */
export function draftFromMeeting(meeting: Meeting): MeetingDraft {
  const audience: Audience =
    meeting.guestIds.length > 0
      ? 'people'
      : meeting.contextType === 'domain' && meeting.contextId
        ? 'domain'
        : meeting.contextType === 'committee' && meeting.contextId
          ? 'committee'
          : 'all';

  return {
    title: meeting.title,
    audience,
    domainId: meeting.contextType === 'domain' ? meeting.contextId : null,
    committeeId: meeting.contextType === 'committee' ? meeting.contextId : null,
    inviteeIds: meeting.guestIds,
    date: meeting.date,
    // The club's clock, as the schedule dialog means it.
    time: new Date(meeting.startsAt).toLocaleTimeString('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }),
    location: meeting.location ?? '',
    link: meeting.link ?? '',
  };
}

export function draftIsReady(draft: MeetingDraft): boolean {
  return Boolean(
    draft.title.trim() &&
      draft.date &&
      draft.time &&
      !(draft.audience === 'domain' && !draft.domainId) &&
      !(draft.audience === 'committee' && !draft.committeeId) &&
      !(draft.audience === 'people' && draft.inviteeIds.length === 0),
  );
}

/** What `schedule_meeting` and `update_meeting` take, from a draft. */
export function draftToPayload(draft: MeetingDraft) {
  const contextType: 'all' | 'domain' | 'committee' =
    draft.audience === 'domain' ? 'domain' : draft.audience === 'committee' ? 'committee' : 'all';
  return {
    title: draft.title.trim(),
    /*
      Local time, sent with its offset, rather than the old hardcoded 09:00Z.
      The club is in IST and means 5pm when it says 5pm.
    */
    scheduledAt: new Date(`${draft.date}T${draft.time}`).toISOString(),
    // Empty strings are absent, not empty — no chip pointing nowhere.
    location: draft.location.trim() || null,
    contextType,
    contextId:
      contextType === 'domain' ? draft.domainId : contextType === 'committee' ? draft.committeeId : null,
    // Only the hand-picked branch sends names; a domain or committee meeting is
    // resolved server-side so the guest list cannot drift from the board.
    inviteeIds: draft.audience === 'people' ? draft.inviteeIds : [],
  };
}

/**
 * The join link rides in `description`, alongside the minutes, until the table
 * has a column for it. Editing the link swaps it in place so the minutes are
 * kept; clearing it takes it out.
 */
export function descriptionWithLink(
  existing: string,
  oldLink: string | undefined,
  newLink: string,
): string | null {
  let text = existing;
  if (oldLink && text.includes(oldLink)) {
    text = newLink
      ? text.replace(oldLink, newLink)
      : text.replace(oldLink, '').replace(/^\s*\n/, '');
  } else if (newLink) {
    text = text.trim() ? [newLink, '', text].join('\n') : newLink;
  }
  return text.trim() ? text : null;
}
