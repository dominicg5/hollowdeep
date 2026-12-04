"""Bake the distant leaping-fish flap atlas (assets/fx/skyfish_atlas.png) from Art's approved catch-reveal rigs
(/workspace/mia/concepts/fish_catch_anim_v1: same sprites, same layer cuts, same pivots). Only the motion is changed:
the wing flaps are widened so the beat reads at a distance, every part runs one cycle per loop, and the body bob is off
(the game moves the body). Output: one row per species, FRAMES columns (a seamless flap loop), straight alpha with the
edge colour bled outward so mipmaps do not darken the rim. Usage: python3 tools/skyfish/bake_skyfish.py"""
import sys, os, json, math, numpy as np, cv2
from PIL import Image
ART = '/workspace/mia/concepts/fish_catch_anim_v1'
sys.path.insert(0, ART + '/fleet_src')
import rigkit, specs
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'fx')
SPECIES = ['pipwing', 'lumenkite', 'heartfin', 'glasslance', 'rimsprite']
FRAMES, CW, CH = 8, 128, 96
WING_K = float(os.environ.get('WING_K', '3.2'))
def tune(spec):
    b = spec.setdefault('body', {}); b['bob'] = 0; b['sway'] = 0; b['rot'] = 0; b['breath'] = 0
    for p in spec['parts']:
        m = p.get('motion')
        if not m: continue
        wing = m['type'] in ('flap', 'sway') and any(k in p['name'] for k in ('wing', 'pectoral', 'sail', 'manta'))
        if wing: m['amp'] = m.get('amp', 0) * WING_K; m['h2'] = m.get('h2', 0) * WING_K * 0.6; m['squash'] = m.get('squash', 0) * 2.5
        m['freq'] = 1
    for f in spec.get('_wigF', []): f['freq'] = 1
def bleed(rgba):
    a = rgba[..., 3]; rgb = rgba[..., :3].astype(np.float32); m = (a > 8).astype(np.uint8)
    if m.sum() == 0: return rgba
    _, lab = cv2.distanceTransformWithLabels(1 - m, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.nonzero(m); idx = np.zeros(lab.max() + 1, np.int64)
    lab_on = lab[ys, xs]; idx[lab_on] = ys * a.shape[1] + xs
    flat = rgb.reshape(-1, 3); src = idx[lab].reshape(-1)
    out = rgba.copy(); fill = flat[src].reshape(rgb.shape); keep = m.astype(bool)
    out[..., :3] = np.where(keep[..., None], rgba[..., :3], fill.astype(np.uint8)); return out
def bake(slug):
    sp = np.asarray(Image.open(f'{ART}/work/fleet/sprites/{slug}.png').convert('RGBA'))
    spec = json.loads(json.dumps(specs.SPECS[slug])); spec['size'] = [sp.shape[1], sp.shape[0]]
    layers = rigkit.build_layers(sp, spec); tune(spec)
    rig = rigkit.Rig(spec, layers)
    fr = [rig.render(i / FRAMES) for i in range(FRAMES)]
    A = np.max([f[..., 3] for f in fr], axis=0); ys, xs = np.nonzero(A > 0.02)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = x1 - x0, y1 - y0; s = min((CW - 4) / w, (CH - 4) / h); nw, nh = max(1, round(w * s)), max(1, round(h * s))
    cells = []
    for f in fr:
        c = f[y0:y1, x0:x1]; c = cv2.resize(c, (nw, nh), interpolation=cv2.INTER_AREA)
        al = np.clip(c[..., 3:4], 1e-4, 1); rgb = np.where(c[..., 3:4] > 1e-3, c[..., :3] / al, 0)
        cell = np.zeros((CH, CW, 4), np.float32); ox, oy = (CW - nw) // 2, (CH - nh) // 2
        cell[oy:oy + nh, ox:ox + nw, :3] = rgb; cell[oy:oy + nh, ox:ox + nw, 3] = c[..., 3]
        cells.append((np.clip(cell, 0, 1) * 255).astype(np.uint8))
    # the head end (art faces left): where the body's centre of mass sits relative to the cell, for the game's pitch pivot
    return cells, dict(slug=slug, aspect=round(w / h, 3), fill=[round(nw / CW, 3), round(nh / CH, 3)])
def main():
    os.makedirs(OUT, exist_ok=True); rows, meta = [], []
    for s in SPECIES: c, m = bake(s); rows.append(np.concatenate(c, axis=1)); meta.append(m); print('baked', s, m)
    H = 1 << math.ceil(math.log2(CH * len(rows))); atlas = np.zeros((H, CW * FRAMES, 4), np.uint8); atlas[:CH * len(rows)] = np.concatenate(rows, axis=0)
    atlas = bleed(atlas); Image.fromarray(atlas).save(f'{OUT}/skyfish_atlas.png', optimize=True)
    json.dump(dict(frames=FRAMES, cell=[CW, CH], size=[CW * FRAMES, H], species=meta, wingK=WING_K), open(f'{OUT}/skyfish_atlas.json', 'w'), indent=1)
    print('atlas', atlas.shape, os.path.getsize(f'{OUT}/skyfish_atlas.png'))
if __name__ == '__main__': main()
