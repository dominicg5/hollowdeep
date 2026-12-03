#!/usr/bin/env python3
"""Skill Tree menu v1 (Art, /workspace/mia/ui/skill_tree_menu_v1): bakes the menu's pictures into assets/ui/skill_menu/.
 - tree.webp        the v10 front painting with the OLD painted rune ring erased and Art's new ring decal (ring_decal_v1) laid in its place, and the
                    two lower bunches (Production / Tether Beasts, both "Soon") dimmed
 - trunk.webp       the tree's trunk and roots (new ring included), darkened with a fade, the backdrop of the branch screens' window
 - bunch_{might,vitality,spoils}.webp   the branch header thumbnails
 - node_{shard,bud,core}_{locked,available,partial,maxed}.webp   the game's crystal medallions recoloured teal
Usage: python3 tools/skill_menu_assets.py   (needs numpy, opencv, PIL)"""
import os, numpy as np, cv2
from PIL import Image
MIA = '/workspace/mia/production/'
FRONT = MIA + 'talent_tree_turnaround_v10/front.png'
DECAL = MIA + 'talent_tree_v10_3d/ring_decal_v1/rune_ring_decal.png'
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = ROOT + '/assets/ui/skill_menu/'; CRY = ROOT + '/assets/ui/skill_tree_crystal/'
os.makedirs(OUT, exist_ok=True)
# the old painted ring (864x1152): a circle on the floor seen in perspective. Model x = cx + sx*X/(1+r*Y), y = (cy0 + sy*Y)/(1+r*Y), X right, Y toward the viewer,
# ground units: the old ring's outer line core = radius 1 (its inner line = 0.8805). Fitted to the two bright lines (tools notes in hd-notes/skillmenu/work/fit_h.py).
CX, SX, SY, CY0, RR = 432.7, 372.0757, -179.7666, 843.0789, -0.403389
OLD_INNER = 0.8805
DECAL_HALF, OUTER_CORE, INNER_CORE = 0.48, 0.463, 0.386   # the decal's half-size and its outer line core, in model units; the decal's outer core is laid on the old outer core
SS = 2.0                                # work resolution (x the 864x1152 painting)
OUT_SCALE = 1.5                         # the shipped picture is 1296 x 1728

def ground(x, y):
    Y = (y - CY0) / (SY - RR * y); X = (x - CX) * (1 + RR * Y) / SX; return X, Y

def build_tree():
    im = cv2.imread(FRONT); H, W = im.shape[:2]
    b, g, r = [im[..., i].astype(np.int32) for i in range(3)]
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = ground(xx, yy); rho = np.hypot(X, Y)
    ring = (rho > 0.84) & (rho < 1.22) & (yy > 640)
    teal = (g > r + 18) & (b > r + 8) & (g > 40)
    mask = (ring & teal).astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2); mask[~ring] = 0
    clean = cv2.inpaint(im, mask, 6, cv2.INPAINT_TELEA)
    # upscale the cleaned painting, lay the decal in at the same scale
    Ws, Hs = int(W * SS), int(H * SS); big = cv2.resize(clean, (Ws, Hs), interpolation=cv2.INTER_LANCZOS4)
    d = Image.open(DECAL).convert('RGBA'); d = d.resize((2048, 2048), Image.LANCZOS); da = np.array(d).astype(np.float32) / 255
    # premultiply so the resample does not fringe
    pre = da.copy(); pre[..., :3] *= pre[..., 3:4]
    ys_, xs_ = np.mgrid[0:Hs, 0:Ws].astype(np.float32); Xg, Yg = ground((xs_ + .5) / SS, (ys_ + .5) / SS)
    k = OUTER_CORE / DECAL_HALF   # ground unit (outer core = 1) -> fraction of the decal half-width
    u = (1024 + Xg * k * 1024).astype(np.float32); v = (1024 + Yg * k * 1024).astype(np.float32)
    lay = cv2.remap(pre, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
    # only the ring itself (band + glow) goes in: the painting's own cracks stay, the decal's cracks inside the inner band are left out
    rg = np.hypot(Xg, Yg); keep = np.clip((rg - (INNER_CORE / OUTER_CORE - 0.018)) / 0.018, 0, 1).astype(np.float32)
    al = lay[..., 3] * keep; col = lay[..., :3] * keep[..., None]
    # the decal lies on the floor: bark (roots / trunk) in front of it must stay. Bark is brown (red above blue); the floor and ring are blue-black
    c = big.astype(np.int32); cb, cg, cr = c[..., 0], c[..., 1], c[..., 2]
    bark = (((cr - cb) > 8) & ((cr + cg + cb) > 80)).astype(np.uint8)
    bark = cv2.morphologyEx(bark, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); bark = cv2.morphologyEx(bark, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    bark = cv2.GaussianBlur(cv2.dilate(bark, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.6)
    occl = 1 - np.clip(bark * 1.5, 0, 1); al = al * occl; col = col * occl[..., None]
    rgb = big[..., ::-1].astype(np.float32) / 255
    out = rgb * (1 - al[..., None]) + col
    out = np.clip(out * 255, 0, 255).astype(np.uint8)
    return cv2.resize(out, (int(W * OUT_SCALE), int(H * OUT_SCALE)), interpolation=cv2.INTER_AREA)  # RGB

def dim_lower(a):
    a = a.astype(np.float32); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; m = np.zeros((H, W), np.float32); q = OUT_SCALE
    for (cx, cy, rx, ry) in [(150 * q, 478 * q, 112 * q, 118 * q), (715 * q, 478 * q, 112 * q, 118 * q)]:
        dd = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2); m = np.maximum(m, np.clip((1.12 - dd) / .22, 0, 1))
    lum = a.mean(-1, keepdims=True); bright = np.clip((a[..., 1:2] - 70) / 90, 0, 1)
    grey = np.concatenate([lum * .75 + 22, lum * .83 + 30, lum * .85 + 36], -1); w = m[..., None] * bright
    return np.clip(a * (1 - w) + grey * 0.9 * w, 0, 255).astype(np.uint8)

def teal_node(shape, state, px):
    im = Image.open(CRY + 'node_red_%s_%s.webp' % (shape, state)).convert('RGBA'); a = np.array(im).astype(np.float32) / 255
    rgb = a[..., :3]; mx = rgb.max(-1); mn = rgb.min(-1); dd = mx - mn + 1e-6; r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) / 6.0; sat = dd / (mx + 1e-6)
    red = ((h < .07) | (h > .93)) & (sat > .22) & (mx > .18); h2 = np.where(red, (h + .47) % 1.0, h)
    i = np.floor(h2 * 6); f = h2 * 6 - i; v = mx; p = v * (1 - sat); q = v * (1 - f * sat); t = v * (1 - (1 - f) * sat); i = i.astype(int) % 6
    R = np.choose(i, [v, q, p, p, t, v]); G = np.choose(i, [t, v, v, q, p, p]); Bc = np.choose(i, [p, p, t, v, v, q])
    out = np.stack([np.where(red, R, r), np.where(red, G, g), np.where(red, Bc, b), a[..., 3]], -1)
    hh, ww = out.shape[:2]; yy, xx = np.mgrid[0:hh, 0:ww]; rr = np.sqrt(((xx - ww / 2) / (ww / 2)) ** 2 + ((yy - hh / 2) / (hh / 2)) ** 2)
    out[..., 3] *= np.clip((1.0 - rr) / .12, 0, 1)
    return Image.fromarray((out * 255).astype(np.uint8), 'RGBA').resize((px, px), Image.LANCZOS)

if __name__ == '__main__':
    tree = build_tree()
    Image.fromarray(tree).save(OUT + 'tree_raw_newring.png')  # (kept out of git: work file)
    Image.fromarray(dim_lower(tree)).save(OUT + 'tree.webp', quality=88, method=6)
    # trunk backdrop: the lower part, darkened and faded in from the top
    art = Image.fromarray(tree).crop((int(70 * OUT_SCALE), int(560 * OUT_SCALE), int(794 * OUT_SCALE), int(1120 * OUT_SCALE))); a = np.array(art.convert('RGBA')).astype(np.float32); a[..., :3] *= .42
    fade = np.clip(np.linspace(-.25, 1.0, a.shape[0]), 0, 1) ** 1.4; a[..., 3] = 255 * fade[:, None]
    Image.fromarray(a.astype(np.uint8)).save(OUT + 'trunk.webp', quality=85, method=6)
    for k, (cx, cy) in {'vitality': (430, 170), 'might': (190, 235), 'spoils': (665, 235)}.items():
        q = OUT_SCALE; half = 118; hw = half; hh = half / (96 / 80); box = (int((cx - hw) * q), int((cy + 5 - hh) * q), int((cx + hw) * q), int((cy + 5 + hh) * q))
        Image.fromarray(tree).crop(box).resize((288, 240), Image.LANCZOS).save(OUT + 'bunch_%s.webp' % k, quality=88)
    for shape in ('shard', 'bud', 'core'):
        for st in ('locked', 'available', 'partial', 'maxed'):
            teal_node(shape, st, 168).save(OUT + 'node_%s_%s.webp' % (shape, st), quality=90, method=6)
    os.remove(OUT + 'tree_raw_newring.png') if os.environ.get('KEEP_RAW') is None else None
    print('ok', sorted(os.listdir(OUT)))
