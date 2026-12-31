/*
  One canvas for everything that flies: the sparkler trail and the fireworks.

  It costs nothing while the sky is empty — the frame loop runs only while a
  particle is alive and stops itself after the last one fades, and the canvas
  is cleared and left idle rather than redrawn. Pixel sizes are whole numbers
  and the backing store is capped at 2x, so a 3x phone does not paint nine
  times the pixels for a look that is meant to be chunky anyway.
*/

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Milliseconds lived, and to live. */
  age: number;
  life: number;
  colour: string;
  size: number;
  gravity: number;
  /** A rocket bursts where it stops instead of fading. */
  burst?: { tone: string; count: number };
  /** The bloom of light at the moment of a burst, drawn as a soft disc. */
  flash?: boolean;
  /** Snow is round and soft; everything else is a chunky pixel. */
  flake?: boolean;
}

export interface Sky {
  spark(x: number, y: number): void;
  firework(x: number, y: number, tone?: string): void;
  /** Snow (or, with colours, confetti) drifting down from the top edge. */
  flurry(count?: number, coloured?: boolean): void;
  /** A present opening: paper and ribbon in the palette, with a puff of snow. */
  gift(x: number, y: number, tone?: string): void;
  destroy(): void;
}

function cssColour(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

/**
 * `colours` names the custom properties the season paints with, first being
 * the lead. Diwali's are the default, so its call site never changed.
 */
export function createSky(
  lite: boolean,
  colours: string[] = ['--dw-marigold', '--dw-magenta', '--dw-gold-hi', '--dw-teal'],
): Sky {
  const canvas = document.createElement('canvas');
  canvas.className = 'dw-sky';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  const particles: Particle[] = [];
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;

  const FALLBACK = ['#FFB400', '#FF2E88', '#FFE9A8', '#00E5D4'];
  const palette = () => colours.map((name, i) => cssColour(name, FALLBACK[i % FALLBACK.length]));

  function fit() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x: number, y: number, tone: string, count: number) {
    const colours = [tone, tone, ...palette()];
    particles.push({
      x, y, vx: 0, vy: 0, age: 0, life: 260, colour: tone, size: 0, gravity: 0, flash: true,
    });
    // Two shells: a wide outer ring in the domain's colour, a tight gold heart.
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.25;
      const inner = i % 4 === 0;
      const speed = inner ? 0.07 + Math.random() * 0.06 : 0.16 + Math.random() * 0.14;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: 1200 + Math.random() * 700,
        colour: inner ? palette()[2] : colours[i % colours.length],
        size: inner ? 3 : Math.random() < 0.4 ? 5 : 4,
        gravity: 0.00011,
      });
    }
  }

  function tick(now: number) {
    if (!ctx) return;
    const dt = Math.min(now - (last || now), 40);
    last = now;
    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.age += dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.burst && (p.vy >= -0.02 || p.age >= p.life)) {
        burst(p.x, p.y, p.burst.tone, p.burst.count);
        particles.splice(i, 1);
        continue;
      }
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }

      if (p.flash) {
        const t = p.age / p.life;
        const radius = 30 + t * 50;
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
        glow.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
        glow.addColorStop(0.35, p.colour);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = (1 - t) * 0.55;
        ctx.fillStyle = glow;
        ctx.fillRect(p.x - radius, p.y - radius, radius * 2, radius * 2);
        continue;
      }

      const fade = 1 - Math.max(0, (p.age / p.life - 0.5) / 0.5);
      // A late crackle: the last third of a spark's life flickers.
      ctx.globalAlpha = p.age / p.life > 0.66 && Math.random() < 0.3 && !p.flake ? fade * 0.3 : fade;
      ctx.fillStyle = p.colour;

      if (p.flake) {
        // Snow sways as it falls; no tail.
        p.vx += Math.sin((p.age + p.size * 300) / 380) * 0.0009 * dt;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      const px = Math.round(p.x);
      const py = Math.round(p.y);
      ctx.fillRect(px, py, p.size, p.size);
      // A one-step tail, in the same colour, half as bright.
      ctx.globalAlpha = fade * 0.45;
      ctx.fillRect(Math.round(px - p.vx * 24), Math.round(py - p.vy * 24), p.size - 1, p.size - 1);
    }
    ctx.globalAlpha = 1;

    if (particles.length > 0) {
      frame = requestAnimationFrame(tick);
    } else {
      frame = 0;
      last = 0;
      ctx.clearRect(0, 0, width, height);
    }
  }

  function wake() {
    if (!frame) {
      fit();
      frame = requestAnimationFrame(tick);
    }
  }

  function onHidden() {
    if (document.hidden) particles.length = 0;
  }
  document.addEventListener('visibilitychange', onHidden);
  window.addEventListener('resize', fit);

  return {
    spark(x, y) {
      if (lite || particles.length > 160) return;
      const colours = palette();
      for (let i = 0; i < 3; i += 1) {
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.8) * 0.2,
          age: 0,
          life: 260 + Math.random() * 260,
          colour: colours[(Math.random() * colours.length) | 0],
          size: 2,
          gravity: 0.0006,
        });
      }
      wake();
    },

    firework(x, y, tone) {
      fit();
      const colour = tone ? cssColour(tone, palette()[0]) : palette()[0];
      const launch = (atX: number, atY: number, shellColour: string, count: number) => {
        // Up from the bottom edge, under where it will burst — quick, so the
        // moment lands while the hand is still on the card.
        const rise = Math.max(height - atY, 140);
        particles.push({
          x: atX, y: height + 8,
          vx: (Math.random() - 0.5) * 0.03,
          vy: -Math.sqrt(2 * 0.0024 * rise),
          age: 0,
          life: 1400,
          colour: palette()[2],
          size: 3,
          gravity: 0.0024,
          burst: { tone: shellColour, count },
        });
        wake();
      };

      launch(x, y, colour, lite ? 36 : 80);
      if (!lite) {
        // A smaller second shell, a beat later and off to one side.
        const side = x < width / 2 ? 1 : -1;
        window.setTimeout(
          () => launch(x + side * Math.min(110, width * 0.25), y - 40, palette()[1], 44),
          220,
        );
      }
    },

    flurry(count = lite ? 22 : 48, coloured = false) {
      fit();
      const colours = palette();
      for (let i = 0; i < count; i += 1) {
        particles.push({
          x: Math.random() * width,
          y: -10 - Math.random() * height * 0.35,
          vx: (Math.random() - 0.5) * 0.03,
          vy: 0.06 + Math.random() * 0.08,
          age: 0,
          life: 2600 + Math.random() * 1800,
          colour: coloured ? colours[i % colours.length] : 'rgba(244, 248, 255, 0.95)',
          size: coloured ? 4 + ((Math.random() * 3) | 0) : 2 + Math.random() * 3,
          gravity: 0,
          flake: !coloured,
        });
      }
      wake();
    },

    gift(x, y, tone) {
      fit();
      const colours = palette();
      const lead = tone ? cssColour(tone, colours[0]) : colours[0];
      particles.push({ x, y, vx: 0, vy: 0, age: 0, life: 240, colour: lead, size: 0, gravity: 0, flash: true });
      const count = lite ? 34 : 70;
      for (let i = 0; i < count; i += 1) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
        const speed = 0.12 + Math.random() * 0.2;
        const snow = i % 3 === 0;
        particles.push({
          x, y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 1300 + Math.random() * 700,
          colour: snow ? 'rgba(244, 248, 255, 0.95)' : i % 2 ? lead : colours[i % colours.length],
          size: snow ? 3 : 5,
          gravity: 0.00042,
          flake: snow,
        });
      }
      wake();
    },

    destroy() {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onHidden);
      window.removeEventListener('resize', fit);
      canvas.remove();
    },
  };
}
