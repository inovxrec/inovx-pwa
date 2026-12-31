/** Alerts arrive as a present for the winter seasons. */
export function IconGift() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10.5h16v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
      <path d="M3 7.5h18v3H3z" />
      <path d="M12 7.5v13" />
      <path d="M12 7.5C10.5 4 7.5 4.2 7.6 6c.1 1.3 2.4 1.5 4.4 1.5zM12 7.5c1.5-3.5 4.5-3.3 4.4-1.5-.1 1.3-2.4 1.5-4.4 1.5z" />
    </svg>
  );
}

/** A small decorated pine with a star — the Christmas centrepiece. */
export function Pine({ size = 80, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 80 80" aria-hidden="true" focusable="false">
      <path className="wn-pine__star" d="M40 3l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L40 17.7 34.1 21l1.3-6.6-4.9-4.5 6.6-.8z" />
      <path className="wn-pine__tier" d="M40 16 L56 38 H24 Z" />
      <path className="wn-pine__tier" d="M40 28 L62 54 H18 Z" />
      <path className="wn-pine__tier" d="M40 40 L68 70 H12 Z" />
      <rect className="wn-pine__trunk" x="35" y="70" width="10" height="8" rx="1.5" />
      <circle className="wn-bauble wn-bauble--a" cx="34" cy="34" r="2.6" />
      <circle className="wn-bauble wn-bauble--b" cx="47" cy="46" r="2.6" />
      <circle className="wn-bauble wn-bauble--c" cx="30" cy="58" r="2.8" />
      <circle className="wn-bauble wn-bauble--a" cx="52" cy="62" r="2.8" />
      <circle className="wn-bauble wn-bauble--b" cx="40" cy="52" r="2.4" />
    </svg>
  );
}
