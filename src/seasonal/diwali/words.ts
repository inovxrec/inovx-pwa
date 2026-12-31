import { STATE_LABELS, type Domain, type TaskState } from '../../lib/tasks';

/*
  Diwali's words for the board. Display only: the column's accessible name,
  the toasts and the task log keep the real state names, so a screen reader
  and the history never say "Lit" where the data says Done.
*/
const STATE_WORDS: Partial<Record<TaskState, string>> = {
  todo: 'To light',
  progress: 'Lighting up',
  review: 'Final glow',
  blocked: "Wick's out",
  done: 'Lit',
};

export function diwaliStateLabel(state: TaskState): string {
  return STATE_WORDS[state] ?? STATE_LABELS[state];
}

/** What each domain is doing for the festival, on its board's banner. */
export const DOMAIN_LINES: Record<Domain, string> = {
  technical: 'wiring up the lights',
  design: 'drawing the rangoli',
  events: 'setting up the mela',
  media: 'spreading the glow',
  management: 'packing the sweet boxes',
  core: 'lighting the first lamp',
};
