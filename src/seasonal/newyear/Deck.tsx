import { useEffect, useRef } from 'react';
import { createDeck, type DeckOptions } from './turntable';

/** The turntable drawn in code text. Decoration only, so it is hidden from readers. */
export function Deck({ still, lite, layout, fireworks }: DeckOptions) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!canvas.current) return;
    return createDeck(canvas.current, { still, lite, layout, fireworks });
  }, [still, lite, layout, fireworks]);
  return <canvas ref={canvas} className="ny-deck" aria-hidden="true" />;
}
