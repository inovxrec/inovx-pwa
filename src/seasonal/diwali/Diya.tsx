import { cn } from '../../lib/cn';

export interface DiyaProps {
  size?: number;
  /** Unlit is the clay alone — a lamp still waiting for its task. */
  lit?: boolean;
  className?: string;
}

/** A clay lamp with a living flame. Decorative: always aria-hidden. */
export function Diya({ size = 28, lit = true, className }: DiyaProps) {
  return (
    <svg
      className={cn('dw-diya', lit && 'dw-diya--lit', className)}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      {lit && <circle className="dw-diya__halo" cx="20" cy="15" r="11" />}
      {lit && (
        <path
          className="dw-diya__flame"
          d="M20 4c3.6 5.4 5.4 9.4 2.6 13.2-1.4 1.8-3.8 1.8-5.2 0C14.6 13.4 16.4 9.4 20 4z"
        />
      )}
      {lit && <path className="dw-diya__core" d="M20 10c1.6 2.6 2.2 4.6 1 6.2-.6.8-1.4.8-2 0-1.2-1.6-.6-3.6 1-6.2z" />}
      <path className="dw-diya__bowl" d="M3 21c5 1.6 29 1.6 34 0-1.6 9-8.6 14-17 14S4.6 30 3 21z" />
      <path className="dw-diya__rim" d="M3 21c5 1.6 29 1.6 34 0" />
      <path className="dw-diya__band" d="M7.5 27.5c7 2 18 2 25 0" />
    </svg>
  );
}
