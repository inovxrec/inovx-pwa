import './OfflineBanner.css';

export interface OfflineBannerProps {
  /** When the connection dropped, e.g. "2:02 pm". */
  offlineSince?: string;
}

/**
 * §9.18 — a fixed strip below the header. It states what the person is looking
 * at and what happens to their edits, rather than just saying "offline".
 *
 * aria-live is polite: losing connection should not interrupt what someone is
 * typing.
 */
export function OfflineBanner({ offlineSince }: OfflineBannerProps) {
  return (
    <div className="offline body-sm" role="status" aria-live="polite">
      Offline{offlineSince ? ` since ${offlineSince}, showing what had loaded by then` : ''}. Changes will send when you reconnect.
    </div>
  );
}
