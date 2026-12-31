import type { Domain, TaskState } from '../../lib/tasks';

/*
  The board's words for the winter seasons. Display only, exactly as Diwali's:
  accessible names, toasts and the task log keep the real state names.
*/
export const XMAS_STATES: Partial<Record<TaskState, string>> = {
  todo: 'On the list',
  progress: 'In the workshop',
  review: 'Checking it twice',
  blocked: 'Snowed in',
  done: 'Wrapped',
};

export const NEWYEAR_STATES: Partial<Record<TaskState, string>> = {
  todo: 'Up next',
  progress: 'In motion',
  review: 'Last look',
  blocked: 'On hold',
  done: 'Cheers',
};

export const XMAS_LINES: Record<Domain, string> = {
  technical: 'stringing up the lights',
  design: 'wrapping it beautifully',
  events: 'planning the party',
  media: 'leading the carols',
  management: 'checking the list twice',
  core: 'putting the star on top',
};

export const NEWYEAR_LINES: Record<Domain, string> = {
  technical: 'shipping into 2027',
  design: 'designing the new year',
  events: 'counting down to the party',
  media: 'announcing 2027',
  management: 'planning the year ahead',
  core: 'raising the first toast',
};
