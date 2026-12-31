import { STATE_LABELS, type Task } from '../lib/tasks';

/*
  When a task was really finished — the "moved to Done" line taskStore writes
  into its activity the moment the server accepts the move. Not its due date:
  something due last month and finished this morning was finished this week.

  A done task with no such line (finished before the log existed, or marked
  done at creation) has no date to count, so it is not counted. The lamps show
  what the log can prove, never a guess.
*/
const DONE_LINE = `moved to ${STATE_LABELS.done}`;

export function finishedAt(task: Task): string | null {
  if (task.state !== 'done') return null;
  // The activity is newest first (map.ts sorts it), so the first hit is the latest.
  return task.activity.find((entry) => entry.text === DONE_LINE)?.at ?? null;
}

export function finishedThisWeek(tasks: Task[], now = Date.now()): Task[] {
  const since = now - 7 * 86_400_000;
  return tasks.filter((task) => {
    const at = finishedAt(task);
    return at !== null && Date.parse(at) >= since;
  });
}

/**
 * The first task finished on or after `since` (an ISO date), and who moved it —
 * the New Year's "first of 2027". Null until somebody actually does it.
 */
export function firstFinishedSince(
  tasks: Task[],
  since: string,
): { task: Task; at: string; by?: string } | null {
  let best: { task: Task; at: string; by?: string } | null = null;
  for (const task of tasks) {
    if (task.state !== 'done') continue;
    for (const entry of task.activity) {
      if (entry.text !== DONE_LINE || entry.at < since) continue;
      if (!best || entry.at < best.at) best = { task, at: entry.at, by: entry.actor?.name };
    }
  }
  return best;
}

export function finishedSince(tasks: Task[], since: string): Task[] {
  return tasks.filter((task) => {
    const at = finishedAt(task);
    return at !== null && at >= since;
  });
}
