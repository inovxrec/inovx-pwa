/*
  One "fetch it all again" for the whole app, for pull-to-refresh.

  Each store already knows how to reload itself; none of them knew about the
  others. They register here, and a pull asks every one of them at once and
  waits until all have answered, so the spinner stops when the data is in — not
  on a timer.
*/
type Reloader = () => Promise<unknown> | void;

const reloaders = new Set<Reloader>();

/** Registers a reloader; returns the unregister function, for an effect's cleanup. */
export function onRefresh(reload: Reloader): () => void {
  reloaders.add(reload);
  return () => {
    reloaders.delete(reload);
  };
}

/** Reloads everything currently mounted. Failures are each store's own to show. */
export async function refreshAll(): Promise<void> {
  await Promise.allSettled([...reloaders].map((reload) => reload()));
}
