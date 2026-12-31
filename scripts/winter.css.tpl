/*
  INOVX — WINTER: the Christmas easter egg and Christmas (18 Nov – 26 Dec 2026).
  The New Year has its own look, in ../newyear/.

  Generated from a template (the bulb strings and small artworks are inline
  SVG, one background each). The same contract as diwali.css: everything is
  scoped to a `data-season` value written by seasonal/season.ts; tokens.css is
  not touched; the season's colours are `--wn-*`, and the only base tokens
  borrowed are the ink grounds.

    xmas-egg      a Santa hat on the logo, snow in pull-to-refresh. Nothing else.
    xmas          + a very dark night-blue ground, snowfall, Christmas lights, holly
    xmas-full     + silver headlines, gift-tag toasts, frost on press, the board dressed
*/

@@ANY@@ {
  --wn-red:       #E5484D;
  --wn-green:     #30A46C;
  --wn-pine:      #12452F;
  --wn-gold:      #F5C451;
  --wn-gold-hi:   #FFF1C2;
  --wn-champagne: #F7E7CE;
  --wn-snow:      #F4F8FF;
  --wn-ice:       #BFE3FF;
  --wn-line:      rgba(191, 227, 255, 0.24);
  --wn-chrome: linear-gradient(180deg,
    #FFFFFF 0%, #E6EEF9 34%, #8EA2BE 50%, #F4F8FF 62%, #C9D6EA 100%);
  --wn-chrome-gold: linear-gradient(180deg,
    #FFF9E6 0%, #FFE08A 34%, #B88412 50%, #FFF1C2 62%, #F5C451 100%);
  --wn-glow: 0 0 6px rgba(191, 227, 255, 0.6), 0 0 18px rgba(191, 227, 255, 0.25);
}

@@WINTER@@ {
  --ink:        #050A12;
  --ink-raised: #0B1322;
  --ink-sunken: #03060B;
}

/* The frame goes see-through so the snow behind it shows between the cards. */
@@SNOWY@@ .shell { background: transparent; }

/* ---------- SNOWFALL ---------- */

.wn-snow {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}

.wn-snow i {
  position: absolute;
  top: -12px;
  border-radius: 50%;
  background: rgba(244, 248, 255, 0.85);
  box-shadow: 0 0 4px rgba(244, 248, 255, 0.6);
  animation-name: wn-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

/* ---------- THE SANTA HAT (the easter egg, and all of Christmas) ---------- */

@@HAT_ON@@ .logo { position: relative; }

@@HAT_ON@@ .logo::before {
  content: '';
  position: absolute;
  z-index: 1;
  left: -0.75em;
  top: -0.55em;
  width: 2.2em;
  height: 1.75em;
  background: @@HAT_URI@@ center / contain no-repeat;
  transform: rotate(-16deg);
  pointer-events: none;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.4));
}

/* ---------- PULL TO REFRESH: a puff of snow ---------- */

@@PTR@@ .ptr__disc { position: relative; }

@@PTR@@ .ptr__disc::after {
  content: '';
  position: absolute;
  left: 50%;
  top: 100%;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--wn-snow);
  box-shadow:
    -12px 6px 0 var(--wn-snow), 10px 4px 0 var(--wn-snow), -5px 14px 0 1px var(--wn-snow),
    7px 16px 0 var(--wn-ice), -16px 20px 0 var(--wn-snow), 15px 22px 0 1px var(--wn-snow),
    0 26px 0 var(--wn-ice);
  opacity: var(--ptr-progress);
  transform: translateX(-50%) scale(var(--ptr-progress));
  transform-origin: 50% 0;
}

@@PTR@@:not([data-festive='still']) .ptr--busy .ptr__disc::after {
  animation: wn-puff 900ms ease-in infinite;
}

/* ---------- STRING LIGHTS UNDER THE TOP BAR ---------- */

@@SNOWY@@ .header::after,
@@SNOWY@@ .header::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -14px;
  height: 18px;
  pointer-events: none;
}

@@WINTER@@ .header::after  { background: @@XS@@ 0 0 / 96px 18px repeat-x; }
@@WINTER@@ .header::before { background: @@XH@@ 0 0 / 96px 18px repeat-x; }

@@SNOWY@@[data-festive='full'] .header::before {
  animation: wn-twinkle 1.6s ease-in-out infinite alternate;
}

/* ---------- HOLLY ON THE CARDS ---------- */

@@HOLLY_ON@@ .task-card::after {
  content: '';
  position: absolute;
  top: -7px;
  right: 14px;
  width: 26px;
  height: 16px;
  background: @@HOLLY_URI@@ center / contain no-repeat;
  pointer-events: none;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.35));
}

/* ---------- FULL DRESS: headlines, faces, toasts, buttons ---------- */

@@DRESSED@@ .header__title,
@@DRESSED@@ .board__title,
@@DRESSED@@ .myday__greeting h2 {
  background: var(--wn-chrome);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

@@DRESSED@@ .board__title,
@@DRESSED@@ .myday__greeting h2 {
  filter: drop-shadow(0 0 10px rgba(191, 227, 255, 0.28));
}

@@XF@@ .avatar { box-shadow: 0 0 0 1.5px var(--wn-red), 0 0 0 3px var(--wn-green); }

/* The unread dot is a bauble. */
@@DRESSED@@ .bottombar__dot {
  width: 9px;
  height: 9px;
  top: -2px;
  right: -4px;
  background: radial-gradient(circle at 35% 30%, #FFFFFF, var(--wn-red) 45%, #9E1C22);
  box-shadow: 0 0 0 2px var(--ink-raised), 0 0 6px rgba(229, 72, 77, 0.7);
}

/* A toast is a gift tag: a punched hole, and a candy-stripe edge. */
@@XF@@ .toast::before {
  content: '';
  position: absolute;
  left: 9px;
  top: 50%;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 1.5px solid var(--wn-red);
  background: var(--ink);
  transform: translateY(-50%);
}

@@XF@@ .toast__bar { background: repeating-linear-gradient(180deg, var(--wn-red) 0 6px, var(--wn-snow) 6px 12px); }

/* Frost where a finger lands. */
@@DRESSED@@ .btn:not(:disabled):active { box-shadow: var(--wn-glow); }

@@FULL@@ .btn--brush .brush { filter: drop-shadow(0 0 7px rgba(191, 227, 255, 0.45)); }

/* An empty screen gets a little tree. */
@@DRESSED@@ .empty__sticker { position: relative; }

@@DRESSED@@ .empty__sticker::after {
  content: '';
  position: absolute;
  right: -16px;
  bottom: -2px;
  width: 32px;
  height: 32px;
  background: @@TREE_URI@@ center / contain no-repeat;
  filter: drop-shadow(0 0 6px rgba(245, 196, 81, 0.45));
}

/* Starting up: a snow globe. */
@@FULL@@ .app-booting {
  position: relative;
  background: @@GLOBE_URI@@ center / 96px 110px no-repeat, var(--ink);
}

@@FULL@@ .app-booting::before {
  content: '';
  position: absolute;
  left: calc(50% - 30px);
  top: calc(50% - 40px);
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--wn-snow);
  box-shadow: 14px 8px 0 var(--wn-snow), 40px 4px 0 var(--wn-snow), 28px 20px 0 var(--wn-snow),
    50px 22px 0 var(--wn-snow), 6px 26px 0 var(--wn-snow);
}

@@FULL@@:not([data-festive='still']) .app-booting::before { animation: wn-globe 1.8s ease-in-out infinite; }

/* ---------- THE HERO ---------- */

.wn-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  min-height: 200px;
  padding: var(--s-5);
  border-radius: var(--r-xl);
  background: linear-gradient(180deg, #03060E 0%, #0A1630 55%, #15305A 100%);
  box-shadow: 0 0 0 1px var(--wn-line);
}

.wn-hero__stars {
  position: absolute;
  z-index: -1;
  top: 10px;
  left: 10px;
  width: 2px;
  height: 2px;
  border-radius: 50%;
  background: #FFFFFF;
  box-shadow:
    40px 18px 0 #fff, 90px 6px 0 rgba(255,255,255,.7), 150px 30px 0 #fff, 210px 12px 0 rgba(255,255,255,.6),
    260px 40px 0 #fff, 300px 8px 0 rgba(255,255,255,.8), 120px 60px 0 rgba(255,255,255,.5),
    20px 70px 0 rgba(255,255,255,.6), 330px 64px 0 #fff, 70px 44px 0 rgba(255,255,255,.7);
}

:root[data-festive='full'] .wn-hero__stars { animation: wn-twinkle 2.6s ease-in-out infinite alternate; }

/* The star over the hills. */
.wn-hero__star {
  position: absolute;
  z-index: -1;
  right: 16%;
  top: 16px;
  width: 30px;
  height: 30px;
  background: var(--wn-gold-hi);
  clip-path: polygon(50% 0, 61% 38%, 100% 50%, 61% 62%, 50% 100%, 39% 62%, 0 50%, 39% 38%);
  filter: drop-shadow(0 0 10px rgba(255, 241, 194, 0.95));
}

.wn-hero__hills {
  position: absolute;
  z-index: -1;
  left: -10%;
  right: -10%;
  bottom: -40px;
  height: 110px;
  background:
    radial-gradient(60% 70% at 25% 100%, #DCE8F7 0 60%, transparent 61%),
    radial-gradient(70% 80% at 80% 100%, #F4F8FF 0 60%, transparent 61%);
}

.wn-hero__pines {
  position: absolute;
  z-index: -1;
  left: 0;
  right: 0;
  bottom: 30px;
  height: 60px;
  background: @@PINES_URI@@ 0 100% / 120px 60px repeat-x;
  opacity: 0.95;
}

.wn-hero__flakes i {
  position: absolute;
  z-index: -1;
  top: -8px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--wn-snow);
  opacity: 0.9;
}

@@FLAKE_RULES@@
:root[data-festive='full'] .wn-hero__flakes i,
:root[data-festive='lite'] .wn-hero__flakes i:nth-child(-n + 4) {
  animation-name: wn-hero-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

:root[data-festive='still'] .wn-hero__flakes i { display: none; }

.wn-hero__copy {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--s-2);
}

.wn-hero__chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: var(--r-pill);
  background: rgba(3, 6, 14, 0.6);
  box-shadow: 0 0 0 1px var(--wn-line);
  color: var(--wn-snow);
  font-size: 12px;
  font-weight: 600;
}

.wn-hero__title {
  font-family: Anton, 'Arial Narrow', Impact, sans-serif;
  font-weight: 400;
  font-size: clamp(30px, 8.5vw, 46px);
  line-height: 0.95;
  text-transform: uppercase;
  background: var(--wn-chrome);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 2px 0 rgba(3, 6, 14, 0.7)) drop-shadow(0 0 12px rgba(191, 227, 255, 0.35));
}

.wn-hero__sub {
  font-family: 'Instrument Serif', Georgia, serif;
  font-style: italic;
  font-size: 17px;
  color: var(--wn-snow);
}

/* ---------- SPLIT-FLAP YEAR ---------- */

/* ---------- THE TREE (this week, in ornaments) ---------- */

.wn-tree { background: radial-gradient(90% 90% at 30% 20%, #10213D, var(--ink-raised)); box-shadow: 0 0 0 1px var(--wn-line); }
.wn-tree__svg { width: 100%; max-width: 180px; aspect-ratio: 200 / 210; }
.wn-tree__body  { fill: #1E6B47; }
.wn-tree__shade { fill: #12452F; opacity: 0.7; }
.wn-tree__trunk { fill: #7A4A2A; }
.wn-tree__lights { fill: none; stroke: var(--wn-gold-hi); stroke-width: 1; stroke-dasharray: 1 6; stroke-linecap: round; opacity: 0.8; }
.wn-tree__star { fill: #5C5236; }
.wn-tree__star--lit { fill: var(--wn-gold); filter: drop-shadow(0 0 6px rgba(245, 196, 81, 0.95)); }

.wn-orn { fill: none; stroke: rgba(244, 248, 255, 0.28); stroke-width: 1; }
.wn-orn--lit { fill: var(--orn); stroke: rgba(255, 255, 255, 0.85); stroke-width: 0.8; }

:root[data-festive='full'] .wn-orn--lit,
:root[data-festive='lite'] .wn-orn--lit {
  animation: dw-petal-in 420ms var(--ease-out) both;
  animation-delay: calc(var(--i) * 30ms);
}

:root[data-festive='full'] .wn-tree__lights { animation: wn-twinkle 1.4s ease-in-out infinite alternate; }

/* ---------- BOARDS ---------- */

.wn-garland { display: flex; flex-direction: column; gap: 2px; margin-bottom: var(--s-1); }

.wn-garland__string {
  height: 24px;
  margin: 0 calc(var(--s-1) * -1);
  background: @@PINE_GARLAND_URI@@ 0 0 / 40px 24px repeat-x;
  filter: drop-shadow(0 2px 3px rgba(0, 0, 0, 0.35));
}

.wn-garland__line {
  font-family: 'Instrument Serif', Georgia, serif;
  font-style: italic;
  font-size: 15px;
  color: var(--wn-snow);
}

.wn-shelf { display: inline-flex; align-items: center; gap: 3px; margin-left: auto; }

.wn-shelf__bauble,
.wn-shelf__star {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1.2px rgba(244, 248, 255, 0.35);
}

.wn-shelf__bauble--lit {
  background: radial-gradient(circle at 35% 30%, #FFFFFF, var(--wn-red) 45%, #9E1C22);
  box-shadow: 0 0 5px rgba(229, 72, 77, 0.7);
}

.wn-shelf__bauble--lit:nth-child(2n) { background: radial-gradient(circle at 35% 30%, #FFFFFF, var(--wn-gold) 45%, #A9781A); }
.wn-shelf__bauble--lit:nth-child(3n) { background: radial-gradient(circle at 35% 30%, #FFFFFF, var(--wn-green) 45%, #1B6B44); }

.wn-shelf__star {
  border-radius: 0;
  box-shadow: none;
  background: rgba(244, 248, 255, 0.25);
  clip-path: polygon(50% 0, 61% 38%, 100% 50%, 61% 62%, 50% 100%, 39% 62%, 0 50%, 39% 38%);
}

.wn-shelf__star--lit { background: var(--wn-gold); filter: drop-shadow(0 0 3px rgba(245, 196, 81, 0.9)); }

.wn-shelf__more { margin-left: 3px; font-size: 11px; font-weight: 700; color: var(--wn-gold); }

/* ---------- THE OPENING ---------- */

.wn-intro {
  position: fixed;
  inset: 0;
  z-index: 95;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--s-3);
  overflow: hidden;
  background: radial-gradient(70% 55% at 50% 45%, #10264A 0%, #03060E 72%);
  cursor: pointer;
  animation: dw-curtain 420ms ease-in 2500ms both;
}

.wn-intro__osd {
  position: absolute;
  top: calc(env(safe-area-inset-top) + var(--s-4));
  left: var(--s-4);
  font-family: ui-monospace, 'SFMono-Regular', Menlo, Consolas, monospace;
  font-size: 13px;
  letter-spacing: 0.1em;
  color: rgba(255, 255, 255, 0.85);
  animation: dw-blink 1s steps(1, end) infinite;
}

.wn-intro__centre { animation: dw-pop 520ms var(--ease-out) 200ms both; }

.wn-intro__pine .wn-pine__star { animation: dw-ignite 700ms steps(1, end) 700ms both; }

.wn-intro__live {
  font-family: Anton, 'Arial Narrow', Impact, sans-serif;
  font-size: 13px;
  letter-spacing: 0.42em;
  text-transform: uppercase;
  color: var(--wn-ice);
  text-shadow: 0 0 8px rgba(191, 227, 255, 0.85);
  animation: dw-neon-on 520ms steps(1, end) 1150ms both;
}

.wn-intro__title {
  font-family: Anton, 'Arial Narrow', Impact, sans-serif;
  font-size: clamp(36px, 11vw, 72px);
  line-height: 1;
  text-align: center;
  text-transform: uppercase;
  background: var(--wn-chrome);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 14px rgba(191, 227, 255, 0.5));
  animation: dw-slam 460ms var(--ease-out) 1350ms both;
}

.wn-pine__star  { fill: var(--wn-gold); filter: drop-shadow(0 0 6px rgba(245, 196, 81, 0.95)); }
.wn-pine__tier  { fill: #1E6B47; }
.wn-pine__tier:nth-of-type(3) { fill: #23774F; }
.wn-pine__trunk { fill: #7A4A2A; }
.wn-bauble--a { fill: var(--wn-red); }
.wn-bauble--b { fill: var(--wn-gold); }
.wn-bauble--c { fill: var(--wn-ice); }

/* ---------- CHRISTMAS DAY ---------- */

.wn-card {
  position: relative;
  width: min(100%, 360px);
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--paper);
  box-shadow: 0 0 0 2px var(--wn-red), 0 0 40px rgba(229, 72, 77, 0.35);
  animation: dw-slam 420ms var(--ease-out) both;
}

/* A ribbon round the parcel. */
.wn-card__ribbon {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    linear-gradient(90deg, transparent calc(100% - 30px), var(--wn-red) calc(100% - 30px) calc(100% - 16px), transparent calc(100% - 16px)),
    linear-gradient(180deg, transparent 22px, var(--wn-red) 22px 36px, transparent 36px);
  opacity: 0.9;
}

.wn-card__body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--s-2);
  /* Clear of the ribbon down the right-hand side. */
  padding: 52px 46px var(--s-4) var(--s-5);
}

.wn-card__name {
  font-family: Anton, 'Arial Narrow', Impact, sans-serif;
  font-weight: 400;
  font-size: 28px;
  line-height: 1;
  text-transform: uppercase;
  color: var(--on-paper);
}

.wn-card__line { font-family: 'Instrument Serif', Georgia, serif; font-style: italic; font-size: 17px; color: var(--on-paper-mute); }

.wn-card__go {
  width: 100%;
  min-height: 44px;
  margin-top: var(--s-2);
  border-radius: var(--r-pill);
  background: var(--wn-red);
  color: #FFFFFF;
  font-family: Anton, 'Arial Narrow', Impact, sans-serif;
  font-size: 16px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* ---------- STILL MEANS STILL ---------- */

:root[data-festive='still'] .wn-intro,
:root[data-festive='still'] .wn-card,
:root[data-festive='still'] .wn-orn--lit { animation: none; }

/* ---------- KEYFRAMES ---------- */

@keyframes wn-fall {
  from { transform: translate3d(0, -12px, 0); }
  to   { transform: translate3d(var(--drift), 105vh, 0); }
}

@keyframes wn-hero-fall {
  from { transform: translateY(0); }
  to   { transform: translateY(240px); }
}

@keyframes wn-twinkle {
  from { opacity: 0.15; }
  to   { opacity: 1; }
}

@keyframes wn-puff {
  0%   { opacity: 1; transform: translateX(-50%) translateY(0); }
  100% { opacity: 0; transform: translateX(-50%) translateY(14px); }
}

@keyframes wn-globe {
  0%   { transform: translateY(-6px); opacity: 0.4; }
  50%  { opacity: 1; }
  100% { transform: translateY(26px); opacity: 0; }
}

@keyframes wn-spin {
  to { transform: rotate(360deg); }
}

@keyframes wn-burst {
  0%   { opacity: 0; transform: scale(0.2); }
  10%  { opacity: 1; }
  40%  { opacity: 0; transform: scale(1.15); }
  100% { opacity: 0; transform: scale(1.15); }
}

