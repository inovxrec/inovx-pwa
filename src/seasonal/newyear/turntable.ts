/*
  The club's turntable, drawn out of code text — the website's homepage idea,
  live. One fixed field of characters is drawn once; each frame paints the
  scene underneath and lets the characters carry its colour.

  Canvas 2D, about 14 frames a second, asleep when off screen or in a hidden tab.
*/

export interface DeckOptions {
  /** One frame and no more: reduced motion. */
  still?: boolean;
  /** Fewer frames and shells, for a small phone. */
  lite?: boolean;
  /** `side`: the record sits half off the right edge. `below`: centred, low, and whole. */
  layout?: 'side' | 'below';
  fireworks?: boolean;
}

const PHRASES = [
  'new.year.2027', 'ship.again()', 'we.build.the.thing', 'commit.better', 'inovx.live',
  'while(true).learn', 'side.b.play()', 'return.brighter', '33.3.rpm', 'push(2027)', 'team.inovx',
];
const SHELLS = ['#F0A04B', '#7AA4FF', '#EE82BE', '#F2EDE3', '#FF5C50', '#C9E8CB'];
const GROUND = '#0D0B0A';
const SHELL_LIFE = 2.4;

interface Shell { x: number; y: number; reach: number; colour: string; at: number; spokes: number }

export function createDeck(canvas: HTMLCanvasElement, options: DeckOptions = {}): () => void {
  const { still = false, lite = false, layout = 'side', fireworks = false } = options;
  const out = canvas.getContext('2d');
  const scene = document.createElement('canvas');
  const s = scene.getContext('2d');
  const inked = document.createElement('canvas');
  const k = inked.getContext('2d');
  const text = document.createElement('canvas');
  const t = text.getContext('2d');
  if (!out || !s || !k || !t) return () => undefined;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let shells: Shell[] = [];
  let nextShell = 0.4;
  let frame = 0;
  let last = 0;
  let visible = true;
  const born = performance.now();

  function fit(): boolean {
    const box = canvas.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return false;
    w = box.width;
    h = box.height;
    for (const each of [canvas, inked, text]) {
      each.width = Math.round(w * dpr);
      each.height = Math.round(h * dpr);
    }
    scene.width = Math.round(w);
    scene.height = Math.round(h);

    t!.setTransform(dpr, 0, 0, dpr, 0, 0);
    t!.font = "700 8px ui-monospace, Menlo, Consolas, 'Roboto Mono', monospace";
    t!.textBaseline = 'top';
    t!.fillStyle = '#fff';
    for (let row = 0, y = 0; y < h; row += 1, y += 9) {
      let line = '';
      for (let i = row * 7; line.length * 4 < w + 80; i += 3) line += `${PHRASES[i % PHRASES.length]}.`;
      t!.fillText(line, -((row * 23) % 60), y);
    }
    return true;
  }

  function ellipse(rx: number, ry: number) {
    s!.beginPath();
    s!.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  }

  function paint(now: number) {
    if (!s || !k || !out) return;
    const time = (now - born) / 1000;
    const spin = still ? 0 : time * ((33.333 / 60) * Math.PI * 2);

    // Ground, warming to the right as the homepage does.
    const warm = s.createLinearGradient(w * 0.35, 0, w, 0);
    warm.addColorStop(0, '#26211E');
    warm.addColorStop(1, '#7A3A17');
    s.globalAlpha = 1;
    s.fillStyle = warm;
    s.fillRect(0, 0, w, h);

    // Fireworks, behind the deck.
    if (fireworks) {
      if (time > nextShell) {
        shells.push({
          x: w * (0.12 + Math.random() * 0.76),
          y: h * (layout === 'below' ? 0.1 + Math.random() * 0.35 : 0.15 + Math.random() * 0.4),
          reach: Math.min(w, h) * (0.24 + Math.random() * 0.2),
          colour: SHELLS[Math.floor(Math.random() * SHELLS.length)],
          at: time,
          spokes: 18 + Math.floor(Math.random() * 10),
        });
        nextShell = time + (layout === 'below' ? 0.35 : 1.1) * (lite ? 2 : 1);
      }
      shells = shells.filter((shell) => time - shell.at < SHELL_LIFE);
      s.lineCap = 'round';
      for (const shell of shells) drawShell(shell, still ? 0.6 : time - shell.at);
    }

    // The deck.
    const r = layout === 'below' ? Math.min(w * 0.42, h * 0.35, 340) : Math.min(h * 0.86, w * 0.4);
    const squash = layout === 'below' ? 0.48 : 0.66;
    // What the deck needs under its centre: the base's drop, its rim, half the
    // dashed line, and a gap that also clears a phone's home bar.
    const under = r * (0.09 + 1.05 * squash + 0.02) + Math.max(10, h * 0.05);
    s.save();
    s.translate(layout === 'below' ? w / 2 : w - r * 0.62, layout === 'below' ? h - under : h * 0.6);

    s.save();
    s.translate(0, r * 0.09);
    s.fillStyle = '#4A3C30';
    ellipse(r * 1.05, r * 1.05 * squash);
    s.fill();
    s.setLineDash([r * 0.055, r * 0.075]);
    s.lineDashOffset = -spin * r * 0.17;
    s.lineWidth = r * 0.04;
    s.strokeStyle = '#E0923F';
    ellipse(r * 1.02, r * 1.02 * squash);
    s.stroke();
    s.setLineDash([]);
    s.restore();

    s.scale(1, squash);
    s.fillStyle = '#1E1A17';
    ellipse(r, r);
    s.fill();
    // Two wedges of light, plus one that turns with the record.
    for (const [angle, light] of [[-0.7, 0.62], [2.44, 0.62], [spin, 0.2]]) {
      const sheen = s.createConicGradient(angle - 0.42, 0, 0);
      sheen.addColorStop(0, 'rgba(236, 222, 200, 0)');
      sheen.addColorStop(0.067, `rgba(236, 222, 200, ${light})`);
      sheen.addColorStop(0.134, 'rgba(236, 222, 200, 0)');
      s.fillStyle = sheen;
      ellipse(r, r);
      s.fill();
    }
    s.strokeStyle = 'rgba(8, 6, 5, 0.55)';
    s.lineWidth = r * 0.018;
    for (let groove = 0.42; groove < 0.96; groove += 0.055) {
      ellipse(r * groove, r * groove);
      s.stroke();
    }
    s.strokeStyle = '#A89A86';
    s.lineWidth = r * 0.02;
    ellipse(r * 0.985, r * 0.985);
    s.stroke();
    s.fillStyle = '#E8673F';
    ellipse(r * 0.34, r * 0.34);
    s.fill();
    s.strokeStyle = '#F2EDE3';
    ellipse(r * 0.34, r * 0.34);
    s.stroke();
    s.rotate(spin);
    s.fillStyle = GROUND;
    s.font = `400 ${Math.round(r * 0.26)}px Anton, 'Arial Narrow', Impact, sans-serif`;
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillText('’27', 0, 0);
    s.restore();

    // The scene faintly, then the characters carrying it at full strength.
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.globalCompositeOperation = 'copy';
    k.drawImage(scene, 0, 0, inked.width, inked.height);
    k.globalCompositeOperation = 'destination-in';
    k.drawImage(text, 0, 0);

    out.globalAlpha = 1;
    out.fillStyle = GROUND;
    out.fillRect(0, 0, canvas.width, canvas.height);
    out.globalAlpha = 0.5;
    out.drawImage(scene, 0, 0, canvas.width, canvas.height);
    out.globalAlpha = 1;
    out.drawImage(inked, 0, 0);
  }

  function drawShell(shell: Shell, age: number) {
    if (!s) return;
    const fade = Math.pow(1 - age / SHELL_LIFE, 1.3);
    const front = shell.reach * (1 - Math.exp(-3.4 * age));
    const tail = front * (0.12 + 0.5 * Math.min(age, 1.3));
    const drop = 14 * age * age;
    s.globalAlpha = Math.max(0, fade);
    for (let i = 0; i < shell.spokes; i += 1) {
      const angle = (Math.PI * 2 * i) / shell.spokes + shell.at;
      const long = 1 - 0.16 * (i % 3);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const x = shell.x + cos * front * long;
      const y = shell.y + drop + sin * front * long;
      s.strokeStyle = shell.colour;
      s.lineWidth = 5;
      s.beginPath();
      s.moveTo(shell.x + cos * tail * long, shell.y + drop + sin * tail * long);
      s.lineTo(x, y);
      s.stroke();
      s.fillStyle = '#F2EDE3';
      s.fillRect(x - 3, y - 3, 6, 6);
    }
    s.globalAlpha = 1;
  }

  const gap = lite ? 125 : 70;
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - last < gap) return;
    last = now;
    paint(now);
  }

  function run() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (!w && !fit()) return;
    if (still) {
      if (fireworks && shells.length === 0) {
        shells = [
          { x: w * 0.2, y: h * 0.22, reach: h * 0.3, colour: SHELLS[0], at: 0, spokes: 24 },
          { x: w * 0.78, y: h * 0.2, reach: h * 0.3, colour: SHELLS[2], at: 0, spokes: 24 },
        ];
        nextShell = Infinity;
      }
      shells.forEach((shell) => { shell.at = (performance.now() - born) / 1000; });
      paint(performance.now());
    } else if (visible && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  const resize = new ResizeObserver(() => { if (fit()) run(); });
  resize.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    run();
  });
  seen.observe(canvas);
  document.addEventListener('visibilitychange', run);
  // The label is set in Anton, which may land after the first frame.
  if (still) void document.fonts?.ready.then(() => run());

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', run);
  };
}
