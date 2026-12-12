#!/usr/bin/env python3
"""v2.10 art: the painted backgrounds, the title picture and the UI pieces from kfitsa-gdola-art.zip.

Usage: tools/prep_v210.py <zip> [--sheet <png>]

Backgrounds: every bg_<sky>.jpg came seamless left-right, but by a soft crossfade over its first ~180 px, which leaves
faint double copies (ghost cacti, a ghost trunk). Those columns are dropped, and the picture is joined to itself again
along the path of least difference between its two ends (a minimum-error cut, feathered by a few pixels), so every pixel
comes from one place and nothing shows through twice. Then each sky gets its own small haze, so the hero, enemies,
coins and blocks stay clearly in front, and the result is scaled to 1080 px tall: the game shows 15 tiles of 72 px.
"""
import io, json, sys, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
ART = root / 'Assets/Resources/Art'
WEB = root / 'docs/play/art'

# Per sky: (haze colour, haze strength, saturation kept). The haze is strongest low on the screen, where the play is.
LOOK = {
    'hills':  ((236, 246, 250), .16, .88),
    'trees':  ((226, 240, 226), .26, .80),
    'desert': ((252, 240, 222), .14, .86),
    'dusk':   ((246, 214, 214), .14, .86),
    'night':  ((70, 84, 130),   .14, .90),
    'ember':  ((70, 40, 44),    .18, .80),
    'snow':   ((240, 246, 252), .10, .90),
    'clouds': ((240, 246, 252), .10, .92),
    'sea':    ((170, 222, 230), .20, .82),
    'mine':   ((92, 78, 70),    .26, .72),
    'room':   ((246, 232, 212), .34, .72),
}
GHOST = 180       # columns of the crossfade at the left edge
OVER = 64         # overlap where the two ends are joined


def min_cut(a, b):
    """a, b: HxOx3 strips that overlap. Returns a mask, 1 where b is used, from the cheapest top-to-bottom path."""
    e = ((a - b) ** 2).sum(2)
    h, w = e.shape
    cost = e.copy(); back = np.zeros((h, w), int)
    for y in range(1, h):
        prev = cost[y - 1]
        l = np.r_[np.inf, prev[:-1]]; r = np.r_[prev[1:], np.inf]
        stack = np.stack([l, prev, r]); k = stack.argmin(0)
        cost[y] += stack[k, np.arange(w)]; back[y] = k - 1 + np.arange(w)
    x = int(cost[-1].argmin()); total = cost[-1, x]
    mask = np.zeros((h, w))
    for y in range(h - 1, -1, -1):
        mask[y, x:] = 1
        if y: x = back[y, x]
    return mask, total / h


def seamless(img):
    a = np.asarray(img.convert('RGB')).astype(float)
    W = a.shape[1]
    best = None
    for L in range(GHOST, GHOST + 81, 8):              # where the kept picture starts
        for E in range(W, W - 49, -8):                  # where it ends
            left, right = a[:, L:L + OVER], a[:, E - OVER:E]
            mask, c = min_cut(right, left)
            if best is None or c < best[0]: best = (c, L, E, mask)
    c, L, E, mask = best
    soft = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
    join = a[:, E - OVER:E] * (1 - soft) + a[:, L:L + OVER] * soft
    out = np.concatenate([a[:, L + OVER:E - OVER], join], 1)    # the join wraps around to column 0, which is a[L + OVER]
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), (L, E, round(c))


def haze(img, sky):
    col, k, sat = LOOK[sky]
    a = np.asarray(img).astype(float)
    grey = a.mean(2, keepdims=True)
    a = grey + (a - grey) * sat
    h = a.shape[0]
    ramp = (.55 + .45 * np.linspace(0, 1, h))[:, None, None]       # lighter at the top, full at the bottom
    a = a * (1 - k * ramp) + np.array(col, float) * k * ramp
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def wrap_resize(img, h):
    """Scaled with the wrap in mind: three copies side by side, the middle one kept."""
    w0, h0 = img.size
    w = round(w0 * h / h0)
    t = Image.new('RGB', (w0 * 3, h0)); [t.paste(img, (i * w0, 0)) for i in range(3)]
    return t.resize((w * 3, h), Image.LANCZOS).crop((w, 0, 2 * w, h))


def particles():
    """Small soft sprites for the ambient particles of each sky."""
    def soft_dot(n, col, blur):
        im = Image.new('RGBA', (n, n), col[:3] + (0,)); d = ImageDraw.Draw(im)
        d.ellipse((n * .3, n * .3, n * .7, n * .7), fill=col)
        return im.filter(ImageFilter.GaussianBlur(blur))
    out = {'fx_mote': soft_dot(32, (255, 255, 230, 255), 3), 'fx_ember': soft_dot(32, (255, 150, 60, 255), 2.5),
           'fx_sand': soft_dot(24, (240, 214, 160, 255), 1.5), 'fx_dust': soft_dot(24, (210, 196, 176, 255), 2)}
    f = Image.new('RGBA', (40, 40), (255, 255, 255, 0)); d = ImageDraw.Draw(f)
    for ang in range(0, 180, 60):
        v = np.array([np.cos(np.radians(ang)), np.sin(np.radians(ang))]) * 15
        d.line((20 - v[0], 20 - v[1], 20 + v[0], 20 + v[1]), fill=(255, 255, 255, 255), width=3)
    d.ellipse((16, 16, 24, 24), fill=(255, 255, 255, 255))
    out['fx_flake'] = f.filter(ImageFilter.GaussianBlur(.6))
    b = Image.new('RGBA', (40, 40), (255, 255, 255, 0)); d = ImageDraw.Draw(b)
    d.ellipse((4, 4, 36, 36), outline=(235, 250, 255, 230), width=3); d.ellipse((11, 10, 17, 16), fill=(255, 255, 255, 220))
    out['fx_bubble'] = b
    s = Image.new('RGBA', (32, 32), (255, 255, 255, 0)); d = ImageDraw.Draw(s)
    d.polygon([(16, 0), (19, 13), (32, 16), (19, 19), (16, 32), (13, 19), (0, 16), (13, 13)], fill=(255, 255, 240, 255))
    out['fx_star'] = s.filter(ImageFilter.GaussianBlur(.5))
    return out


def main():
    z = zipfile.ZipFile(sys.argv[1])
    manifest = json.loads(z.read('manifest.json'))
    print('manifest:', manifest.get('note', '')[:80], '...')
    WEB.mkdir(parents=True, exist_ok=True)
    report = []
    for name in sorted(z.namelist()):
        if not (name.startswith('backgrounds/bg_') and name.endswith('.jpg')): continue
        sky = name[len('backgrounds/bg_'):-4]
        img = Image.open(io.BytesIO(z.read(name))).convert('RGB')
        tile, info = seamless(img)
        tile = haze(tile, sky)
        big = wrap_resize(tile, 1080)
        big.save(ART / f'bg_{sky}.png', optimize=True)
        tile.save(WEB / f'bg_{sky}.png', optimize=True)    # the browser draws the painted size itself
        report.append(f'bg_{sky}: kept {info[0]}..{info[1]} of {img.width}, cut cost {info[2]}, {big.size}')
    title = Image.open(io.BytesIO(z.read('title_bg.jpg'))).convert('RGB')
    title.resize((1920, 1080), Image.LANCZOS).save(ART / 'title_bg.png', optimize=True)
    title.resize((1344, 756), Image.LANCZOS).save(WEB / 'title_bg.png', optimize=True)
    for name in sorted(z.namelist()):
        if not (name.startswith('ui/') and name.endswith('.png')): continue
        im = Image.open(io.BytesIO(z.read(name))).convert('RGBA')
        n = 'ui_' + Path(name).stem
        im.save(ART / f'{n}.png', optimize=True); im.save(WEB / f'{n}.png', optimize=True)
        if n == 'ui_panel':     # the browser cannot tint a CSS border image, so it gets the board's dark colour baked in
            a = np.asarray(im).astype(float); a[..., :3] *= np.array([.36, .31, .40]); a[..., 3] *= .94
            Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(WEB / 'ui_panel_dark.png', optimize=True)
        report.append(f'{n}: {im.size}')
    for n, im in particles().items():
        im.save(ART / f'{n}.png'); im.save(WEB / f'{n}.png')
    print('\n'.join(report))


if __name__ == '__main__':
    main()
