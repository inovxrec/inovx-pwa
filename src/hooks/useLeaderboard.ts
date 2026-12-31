import { useCallback, useEffect, useState } from 'react';
import { describeError } from '../lib/supabase';
import { fetchLeaderboard, type Standing } from '../lib/db/queries';
import { onRefresh } from '../lib/refresh';

/** The club's leaderboard, the same one for everybody. `null` until it has loaded. */
export function useLeaderboard() {
  const [standings, setStandings] = useState<Standing[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setStandings(await fetchLeaderboard());
      setError('');
    } catch (caught) {
      setError(describeError(caught));
    }
  }, []);

  useEffect(() => {
    void load();
    return onRefresh(load);
  }, [load]);

  return { standings, error, reload: load };
}
