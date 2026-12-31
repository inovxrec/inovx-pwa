/*
  The small "that landed" moments.

  Used sparingly, on purpose — only where something was actually finished:
  a task approved or marked done, attendance finalised, the last thing due
  today cleared. A celebration on every click stops meaning anything by the
  third one.

  Brush-chip "confetti" in the brand's own colours, about 1.2s, drawn on a
  throwaway layer that removes itself. Nothing at all for anyone who has asked
  their device for reduced motion — not a slower version, nothing.
*/

const COLOURS = ['var(--flame)', 'var(--mint)', 'var(--paper)', 'var(--dom-design)', 'var(--dom-media)'];

function reducedMotion(): boolean {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;
}

/** A short vibration on devices that have one (Android). A no-op elsewhere. */
export function buzz(pattern: number | number[] = 12): void {
  if (reducedMotion()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Some browsers throw when called outside a user gesture; it is only a nicety.
  }
}

/*
  A season can draw the moment its own way (Diwali sends a rocket up instead of
  brush chips). It registers here while it is on and clears itself when it is
  not, so this file never has to know which season it is.
*/
export type Celebration = (x: number, y: number, tone?: string) => void;
let seasonal: Celebration | null = null;

export function setSeasonalCelebration(draw: Celebration | null): void {
  seasonal = draw;
}

/**
 * Bursts from a point (default: the middle of the screen, a third of the way
 * down). Pass the element that was acted on to burst from it, and optionally
 * the custom property naming its colour (`--dom-design`) for a season to use.
 */
let lastBurst = 0;

export function celebrate(from?: Element | null, tone?: string): void {
  // Approving five tasks at once is one moment, not five.
  const now = Date.now();
  if (now - lastBurst < 1500) return;
  lastBurst = now;

  buzz([10, 40, 18]);
  if (reducedMotion() || typeof document === 'undefined') return;

  const box = from?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : window.innerWidth / 2;
  const y = box ? box.top + box.height / 2 : window.innerHeight / 3;

  if (seasonal) {
    seasonal(x, y, tone);
    return;
  }

  const layer = document.createElement('div');
  layer.className = 'celebrate';
  layer.setAttribute('aria-hidden', 'true');

  for (let i = 0; i < 22; i += 1) {
    const chip = document.createElement('span');
    const angle = (Math.PI * 2 * i) / 22 + Math.random() * 0.4;
    const reach = 70 + Math.random() * 90;
    chip.className = 'celebrate__chip';
    chip.style.left = `${x}px`;
    chip.style.top = `${y}px`;
    chip.style.background = COLOURS[i % COLOURS.length];
    chip.style.setProperty('--dx', `${Math.cos(angle) * reach}px`);
    // Biased upward, then gravity in the keyframes pulls them down.
    chip.style.setProperty('--dy', `${Math.sin(angle) * reach - 40}px`);
    chip.style.setProperty('--spin', `${Math.round(Math.random() * 540 - 270)}deg`);
    chip.style.width = `${6 + Math.random() * 8}px`;
    chip.style.height = `${4 + Math.random() * 4}px`;
    layer.appendChild(chip);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 1300);
}
