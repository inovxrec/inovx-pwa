"""Draws public/mail/newyear-2027.gif, the animation in the New Year mail.

Run from the repo root:  python scripts/gen-newyear-mail.py
Needs Pillow, numpy and ffmpeg.

Mail clients run no script and Gmail strips CSS animation, so the ASCII
picture has to be a GIF. It borrows the club website's idea: one fixed field
of code text, and the picture is only what colour each character is.

The first frame already reads as a picture (Outlook on Windows shows only
that one), it plays three times, and it rests on the wish.
"""
import math
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H = 600, 660               # the width the mail shows it at
U = 840 / W                   # the drawing below is measured on an 840-wide sheet
CW, CH = 6, 11
PX = 2                        # the picture's own grain, finer than a character
COLS, ROWS = W // CW, H // CH
FPS = 12.5
FRAMES = 104
OUT = 'public/mail/newyear-2027.gif'
PALETTE = os.path.join(tempfile.gettempdir(), 'inovx-newyear-palette.png')
FONTS = 'C:/Windows/Fonts/'

GROUND = np.array([13, 11, 10], float)
CREAM = np.array([242, 237, 227], float)
MINT_HI = np.array([222, 243, 222], float)
MINT_LO = np.array([104, 160, 112], float)
AMBER = np.array([240, 160, 75], float)
RED = np.array([255, 92, 80], float)
BLUE = np.array([122, 164, 255], float)
PINK = np.array([238, 130, 190], float)

rng = np.random.default_rng(2027)

# ---------- the field of text ----------
PHRASES = ['new.year.2027', 'ship.again()', 'we.build.the.thing', 'commit.better', 'inovx.live',
           'while(true).learn', 'happy.new.year', 'side.b.play()', 'return.brighter', '33.3.rpm',
           'def.start():', 'push(2027)', 'try.again', 'team.inovx']
mono = ImageFont.truetype(FONTS + 'consolab.ttf', 11)
glyphs = Image.new('L', (W, H), 0)
pen = ImageDraw.Draw(glyphs)
for r in range(ROWS):
    line = ''
    while len(line) < COLS + 20:
        line += PHRASES[rng.integers(len(PHRASES))] + '.'
    line = line[int(rng.integers(12)):]
    for c in range(COLS):
        pen.text((c * CW, r * CH), line[c], font=mono, fill=255)
GLYPH = np.asarray(glyphs, float)[..., None] / 255

cx = (np.arange(W // PX) + .5) * PX * U
cy = (np.arange(H // PX) + .5) * PX * U
X, Y = np.meshgrid(cx, cy)


def ease(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


# ---------- the turntable ----------
RX, RY = 352, 168
RCX, RCY = 408, 716


def turntable(img, frame):
    u, v = (X - RCX) / RX, (Y - RCY) / RY
    d = np.hypot(u, v)
    a = np.arctan2(v, u)
    spin = frame / FPS * 2 * math.pi * 33.333 / 60

    # The platter's edge below the record, with the strobe dots going round.
    u2, v2 = (X - RCX) / (RX + 14), (Y - RCY - 30) / (RY + 12)
    rim = (np.hypot(u2, v2) < 1) & (d >= 1)
    a2 = np.arctan2(v2, u2)
    dots = (np.sin(a2 * 44 - spin * 44 / 6) > .1) & (np.hypot(u2, v2) > .93)
    img[rim] = [74, 60, 48]
    img[rim & dots] = AMBER * .85

    # Grooves, and the two wedges of light a record always has.
    disc = d < 1
    groove = .7 + .3 * np.sin(d * 105)
    sheen = np.abs(np.cos(a - .7 + .05 * math.sin(spin))) ** 14
    scratch = np.cos(a - spin) ** 40 * (np.cos(a - spin) > 0)
    tone = (62 + 150 * sheen + 80 * scratch) * groove
    img[disc] = np.stack([tone * 1.0, tone * .93, tone * .84], -1)[disc]
    edge = (d > .965) & disc
    img[edge] = [150, 138, 122]
    label = d < .37
    ring = (d < .37) & (d > .33)
    img[label] = RED * .62 + AMBER * .38
    img[ring] = CREAM * .85


def tonearm(img, frame):
    # Parked until the countdown ends, then it swings on.
    k = ease((frame - 30) / 9)
    base = np.array([782., 566.])
    elbow = np.array([786 - 40 * k, 690 + 4 * k])
    head = np.array([770 - 150 * k, 800 - 14 * k])
    for p, q, w in ((base, elbow, 7), (elbow, head, 7), (head, head + [-20, 14], 13)):
        pq = q - p
        t = np.clip(((X - p[0]) * pq[0] + (Y - p[1]) * pq[1]) / (pq @ pq), 0, 1)
        dist = np.hypot(X - p[0] - t * pq[0], (Y - p[1] - t * pq[1]) * .8)
        img[dist < w] = [206, 220, 206]
    img[np.hypot(X - base[0], Y - base[1]) < 24] = [150, 160, 150]


# ---------- fireworks ----------
#        frame  x    y    reach colour spokes
SHELLS = [(38, 420, 210, 330, AMBER, 30), (46, 170, 150, 230, BLUE, 24), (51, 690, 170, 240, PINK, 24),
          (58, 420, 120, 260, CREAM, 26), (65, 110, 340, 200, RED, 22), (68, 740, 360, 200, MINT_HI, 22),
          # Still open on the frame it rests on.
          (95, 120, 96, 190, AMBER, 24), (97, 716, 84, 190, PINK, 24)]


def fireworks(img, frame):
    glow = np.zeros_like(img)
    for start, x, y, reach, colour, spokes in SHELLS:
        age = (frame - start) / FPS
        if -.55 < age < 0:                      # the climb, out of the record
            t = 1 + age / .55
            px, py = RCX + (x - RCX) * t, RCY - 40 + (y - RCY + 40) * ease(t)
            glow += np.exp(-(((X - px) / 6) ** 2 + ((Y - py - 14) / 26) ** 2))[..., None] * CREAM
        if 0 <= age < 2.3:
            fade = np.ceil((1 - age / 2.3) ** 1.3 * 7) / 7   # stepped, so fewer pixels change
            front = reach * (1 - math.exp(-3.4 * age))
            tail = front * (.12 + .5 * min(age, 1.3))
            dx, dy = X - x, Y - y - 26 * age * age
            dist = np.hypot(dx, dy)
            ang = np.arctan2(dy, dx) + start
            off = np.abs((ang * spokes / (2 * math.pi) + .5) % 1 - .5) * 2 * math.pi / spokes * dist
            jitter = 1 - .16 * (np.floor(ang * spokes / (2 * math.pi) + .5) % 3)
            on = np.exp(-(off / 7.5) ** 2) * (dist < front * jitter) * (dist > tail * jitter)
            tip = np.exp(-(off / 9) ** 2) * np.exp(-((dist - front * jitter) / 14) ** 2)
            glow += (on * fade * 1.15)[..., None] * colour + (tip * fade * 1.2)[..., None] * CREAM
    img += glow


# ---------- lettering: solid, with the text pressed into it ----------
def mask(text, font, centre, tracking=0, left=None):
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    widths = [d.textlength(ch, font=font) + tracking / U for ch in text]
    x = centre[0] / U - (sum(widths) - tracking / U) / 2
    x = x if left is None else left / U
    for ch, w in zip(text, widths):
        d.text((x, centre[1] / U), ch, font=font, fill=255, anchor='ls')
        x += w
    return np.asarray(im, float) / 255


heavy = ImageFont.truetype(FONTS + 'impact.ttf', round(340 / U))
wish = ImageFont.truetype(FONTS + 'impact.ttf', round(92 / U))
small = ImageFont.truetype(FONTS + 'impact.ttf', round(78 / U))
YEAR_Y, WISH_Y = 392, 506
OLD, NEW = (mask(y, heavy, (420, YEAR_Y), 6, left=72) for y in ('2026', '2027'))
# The column where the last digit begins, measured from the two masks.
diff = np.where(np.abs(OLD - NEW).max(0) > .5)[0]
split = int(diff.min()) - 2
WISHES = [mask('HAPPY NEW YEAR'[:n], wish, (420, WISH_Y), 5) for n in (14,)]
full = WISHES[0]
wish_cols = np.where(full.max(0) > .3)[0]
COUNT = {n: mask(n, small, (RCX, RCY + 32)) for n in '321'}
COUNT['27'] = mask("'27", ImageFont.truetype(FONTS + 'impact.ttf', round(66 / U)), (RCX, RCY + 27))
noise = rng.random((FRAMES, ROWS, COLS))
yy = np.clip((np.arange(H) * U - 100) / 300, 0, 1)[:, None, None]
MINT = MINT_HI * (1 - yy) + MINT_LO * yy


def up(grid, h=CH, w=CW):
    return grid.repeat(h, 0).repeat(w, 1)


def render(f):
    # Ground: dim text, warming towards the right like the site's hero.
    warm = np.clip((X - 300) / 700, 0, 1) * np.clip(1.1 - Y / 1000, 0, 1)
    img = np.zeros((H // PX, W // PX, 3)) + [34, 31, 29] + warm[..., None] * np.array([66, 30, 11])
    fireworks(img, f)
    turntable(img, f - f % 2)                    # every other frame: half the bytes, same spin
    tonearm(img, f)
    colour = up(np.clip(img, 0, 255), PX, PX)
    frame = GROUND * .8 + colour * .42 * (1 - GLYPH) + GLYPH * colour * 1.15

    # The year. From the first shell, the 6 breaks up into characters and
    # comes back as a 7, and mint pours down through all four digits.
    k = np.clip((f - 38) / 16, 0, 1)
    pick = up(noise[0] < ease(k)).astype(float)
    year = OLD.copy()
    year[:, split:] = OLD[:, split:] * (1 - pick[:, split:]) + NEW[:, split:] * pick[:, split:]
    if 0 < k < 1:
        year[:, split:] *= up(noise[f] > .32)[:, split:]
    pour = np.clip((np.arange(H)[:, None, None] * U < 90 + 330 * ease((f - 40) / 18)).astype(float), 0, 1)
    ink = CREAM * (1 - pour) + MINT * pour
    pressed = ink * (1 - .2 * GLYPH)
    frame = frame * (1 - year[..., None]) + pressed * year[..., None]

    # The wish, typed on, a block cursor ahead of it.
    t = (f - 60) / 20
    if t > 0:
        edge = wish_cols.min() + (wish_cols.max() - wish_cols.min() + 8) * min(t, 1)
        shown = full * (np.arange(W)[None, :] < edge)
        frame = frame * (1 - shown[..., None]) + CREAM * (1 - .1 * GLYPH) * shown[..., None]
        if t < 1:
            e = int(edge) + 3
            frame[round((WISH_Y - 74) / U):round(WISH_Y / U), e:e + 14] = AMBER

    key = '3' if 4 <= f < 14 else '2' if 14 <= f < 24 else '1' if 24 <= f < 36 else '27' if f >= 40 else None
    if key:
        m = COUNT[key][..., None]
        frame = frame * (1 - m) + GROUND * m
    return np.clip(frame, 0, 255).astype(np.uint8)


if len(sys.argv) > 1:                            # a contact sheet, for looking at
    picks = [0, 20, 36, 42, 48, 54, 66, 76, FRAMES - 1]
    sheet = Image.new('RGB', (W * 3 // 2, H * 3 // 2))
    for i, f in enumerate(picks):
        sheet.paste(Image.fromarray(render(f)).resize((W // 2, H // 2), 1), (i % 3 * W // 2, i // 3 * H // 2))
    sheet.save(sys.argv[1])
    Image.fromarray(render(FRAMES - 1)).save(sys.argv[1].replace('.png', '-last.png'))
    sys.exit()

# A fixed palette: one ramp per colour. A palette worked out from the frames
# spends itself on the browns and turns the blue and pink shells grey.
ramps = [(CREAM, 12), (AMBER, 9), (MINT_HI, 6), (RED * .75 + AMBER * .25, 8), (BLUE, 7), (PINK, 7),
         (np.array([120, 58, 26.]), 8)]
swatches = [GROUND * .8 + (tone - GROUND * .8) * (i / n) for tone, n in ramps for i in range(1, n + 1)]
swatches = [GROUND * .8, GROUND] + swatches
for i in range(9):                               # the warming ground, and the mint, pressed and not
    ground = np.array([34, 31, 29.]) + np.array([66, 30, 11.]) * i / 8
    mint = MINT_HI + (MINT_LO - MINT_HI) * i / 8
    swatches += [ground * 1.15, GROUND * .8 + ground * .42, mint, mint * .8]
swatches += [swatches[0]] * (256 - len(swatches))
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '16x16', '-i', '-',
                '-frames:v', '1', PALETTE], input=np.array(swatches).round().astype(np.uint8).tobytes(), check=True)

ff = subprocess.Popen(
    ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
     '-i', '-', '-i', PALETTE, '-filter_complex', '[0][1]paletteuse=dither=none:diff_mode=rectangle',
     '-loop', '2', '-final_delay', '450', OUT], stdin=subprocess.PIPE)
with ThreadPoolExecutor(6) as pool:
    for picture in pool.map(render, range(FRAMES)):
        ff.stdin.write(picture.tobytes())
ff.stdin.close()
sys.exit(ff.wait())
