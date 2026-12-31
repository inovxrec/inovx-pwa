import { useCallback, useEffect, useState } from 'react';
import { useClub } from '../store/ClubProvider';
import { describeError } from '../lib/supabase';
import { fetchClubEvents } from '../lib/db/queries';
import { onRefresh } from '../lib/refresh';
import type { ClubEvent } from '../lib/club';

/** The club's events, for the board's banner and the calendar's events layer. */
export function useClubEvents() {
  const { tenureId } = useClub();
  const [events, setEvents] = useState<ClubEvent[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!tenureId) return;
    try {
      setEvents(await fetchClubEvents(tenureId));
      setError('');
    } catch (caught) {
      setError(describeError(caught));
    }
  }, [tenureId]);

  useEffect(() => {
    void load();
    return onRefresh(load);
  }, [load]);

  return { events, error, reload: load };
}
