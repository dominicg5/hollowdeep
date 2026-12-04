/* ---------- The Basement map (Dominic 3 Dec 2026: "I would also create a map in the basement that if I were to have beasts in it they'd show there location on the map")
   A Map button shows only while she is in the meadow. It opens a top-down map of the round meadow with markers for her, the exit ladder, and every beast
   currently in the Basement, each with its icon or name, updating live while open. Cream / brown panel in the Idle Menu's style; pins follow the Colossus
   (ExMap) marker frame. Sizes and colours live in BASEMENT_MAP.
   Beasts are not placed in the Basement yet: S.basement is only { v, area }, and Beasts only has active / idle combat slots. BasementMap.beasts() is the
   one function that reads Basement beast positions; a later placement system should register itself with setReader(fn), or tests can seedBeasts([...]).
   A placement system would give each beast a meadow (x, z) inside MEADOW.beastR and return { uid, id, name, x, z } from that reader. ---------- */
const BASEMENT_MAP = {
  TITLE: 'The Basement',
  CLOSE: 'Close',
  YOU: 'You',
  LADDER: 'Ladder',
  BEASTS: 'Beasts',
  EMPTY: 'No beasts in the Basement',
  SPAN: '{n} m across',
  ICON_CREATURE: 'assets/ui/creatures/{id}.webp',
  ICON_YOU: 'assets/ui/icons/map_player.webp',
  ICON_BTN: 'assets/ui/icons/btn_map_idle.webp',
  ICON_BTN_ON: 'assets/ui/icons/btn_map_pressed.webp',
  ICON_CLOSE: 'assets/ui/icons/btn_close_idle.webp',
  ICON_CLOSE_ON: 'assets/ui/icons/btn_close_pressed.webp',
  // HUD button (same art and size as the Colossus map button; only while the meadow is on screen)
  BTN: { w: 64, h: 64, right: 12, bottom: 88, z: 7 },
  // the overlay sheet (pt = CSS px), typography shared with the Idle Menu
  SHEET: { w: 374, pad: 8, radius: 16, map: 318, gap: 8 },
  TYPE: { title: 18, body: 13, label: 11, legend: 11, chip: 10 },
  FONT: '"Bree Serif",Georgia,serif',
  BODY: 'Georgia,serif',
  // cream / brown / leather, matching IDLE_MENU_CSS
  COL: {
    ink: '#2b1a10', inkDim: '#5f4a33', cream: '#f4e8c8', cream2: '#e6d4a8', paper: '#fff8ea',
    line: '#7a5a2e', leather: '#4a2a12', leatherTop: '#b4763a', leatherBot: '#8a5426',
    sheetTop: '#667c36', sheetBot: '#2f3b18', btnTop: '#6a4428', btnBot: '#3e2412',
    gold: '#f2c66d', teal: '#3ff0e4', brass: '#b8873a',
    // the meadow disc (ground tint 0xd6ef9a, tufts 0x6f9a3c, fog 0xf4e2b8, painted wall)
    void: '#5a4a32', grassIn: '#d6ef9a', grassMid: '#b8c86a', grassOut: '#6f9a3c',
    wall: '#8a5a2e', wallLite: '#c4a06a', wallCap: '#5a3820',
    you: '#3c8f81', ladder: '#f2c66d', beast: '#6a4428', pinStroke: '#fff1d0', pinEdge: '#3a2a18',
    dim: 'rgba(4,8,12,.78)', shadow: 'rgba(0,0,0,.5)',
  },
  MARK: { pin: 28, beast: 30, you: 36, labelH: 14, pad: 28 }, // pin ~ ExMap; pad = canvas room around the circle
  REFRESH_MS: 200,         // live redraw while open
  Z: 80,
};

const BASEMENT_MAP_CSS = (() => { const Q = BASEMENT_MAP, B = Q.BTN, S = Q.SHEET, C = Q.COL, T = Q.TYPE; return `
#bsMapBtn{position:absolute;right:${B.right}px;bottom:${B.bottom}px;z-index:${B.z};display:none;width:${B.w}px;height:${B.h}px;padding:0;border:0;border-radius:0;background:transparent url(${Q.ICON_BTN}) center/contain no-repeat;cursor:pointer;-webkit-tap-highlight-color:transparent;font-size:0}
#bsMapBtn.on{display:block}#bsMapBtn:active,#bsMapBtn.sel{background-image:url(${Q.ICON_BTN_ON})}
html:has(#skillTree.on) #bsMapBtn,html:has(#idleMenu.on) #bsMapBtn,html:has(#hdBoot.on:not(.out)) #bsMapBtn{display:none!important}
#bsMap{position:fixed;inset:0;z-index:${Q.Z};display:none;background:${C.dim};-webkit-backdrop-filter:blur(1.6px);backdrop-filter:blur(1.6px);color:${C.ink};font:${T.body}px ${Q.BODY};font-variant-numeric:lining-nums}
#bsMap.on{display:block}
#bsMap .bsSheet{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(${S.w}px,94vw);box-sizing:border-box;border-radius:${S.radius}px;border:1.6px solid ${C.ink};padding:${S.pad}px;background:linear-gradient(${C.sheetTop},${C.sheetBot});box-shadow:0 6px 18px ${C.shadow}}
#bsMap .bsLeather{position:relative;width:100%;box-sizing:border-box;border-radius:13px;border:1.4px solid ${C.leather};background:linear-gradient(${C.leatherTop},${C.leatherBot});padding:10px 10px 12px}
#bsMap .bsHead{position:relative;display:flex;align-items:center;justify-content:center;min-height:38px;margin:0 28px 6px}
#bsMap .bsHead h2{margin:0;font:${T.title}px ${Q.FONT};color:${C.paper};text-shadow:0 1px 0 rgba(0,0,0,.35);letter-spacing:.02em}
#bsMap .bsX{position:absolute;right:-4px;top:-2px;width:38px;height:38px;border:0;padding:0;border-radius:50%;background:url(${Q.ICON_CLOSE}) center/contain no-repeat;cursor:pointer}
#bsMap .bsX:active{background-image:url(${Q.ICON_CLOSE_ON})}
#bsMap .bsCard{border-radius:11px;border:1.3px solid ${C.line};background:linear-gradient(${C.cream},${C.cream2});box-shadow:0 2px 6px rgba(0,0,0,.35);padding:10px 10px 12px;display:flex;flex-direction:column;align-items:center;gap:${S.gap}px}
#bsMap .bsStage{position:relative;width:100%;max-width:${S.map}px;aspect-ratio:1;margin:0 auto}
#bsMap .bsStage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;border-radius:50%}
#bsMap .bsSpan{margin:0;font:700 ${T.legend}px ${Q.BODY};color:${C.inkDim}}
#bsMap .bsLeg{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 12px;width:100%}
#bsMap .bsLeg i{display:inline-flex;align-items:center;gap:5px;font:700 ${T.legend}px ${Q.BODY};color:${C.ink}}
#bsMap .bsLeg i::before{content:'';width:11px;height:11px;border-radius:50%;border:1px solid ${C.ink};box-sizing:border-box;background:var(--c)}
#bsMap .bsEmpty{margin:0;font:${T.body}px ${Q.BODY};color:${C.inkDim};text-align:center}
`; })();

const BasementMap = (() => {
  const Q = BASEMENT_MAP, C = Q.COL, TAU = Math.PI * 2;
  const st = { open: false, el: null, btn: null, cv: null, view: null, tm: null, seed: null, reader: null, marks: {}, bound: false };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  function css() { if (document.getElementById('basementMapCss')) return; const s = document.createElement('style'); s.id = 'basementMapCss'; s.textContent = BASEMENT_MAP_CSS; document.head.appendChild(s); }
  function bootOn() { const b = document.getElementById('hdBoot'); return !!(b && b.classList.contains('on') && !b.classList.contains('out')); }
  function cfg() { return typeof BASEMENT_CFG !== 'undefined' ? BASEMENT_CFG : null; }
  function radius() { const M = cfg() && cfg().MEADOW; return (M && M.R) || 170; }
  function ladder() { const X = cfg() && cfg().EXIT; return { x: X ? X.x : 0, z: X ? X.z : -26, kind: 'ladder', name: Q.LADDER }; }
  function here() { const G = typeof CharView !== 'undefined' && CharView.st && CharView.st.gnd; return G && isFinite(G.x) && isFinite(G.z) ? { x: G.x, z: G.z, face: G.face, kind: 'you', name: Q.YOU } : null; }
  function beastName(id) { const d = typeof BEAST_STATS !== 'undefined' && BEAST_STATS[id]; return (d && d.name) || (id ? String(id).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Beast'); }
  function iconFor(id) { return Q.ICON_CREATURE.replace('{id}', encodeURIComponent(id || '')); }
  function norm(b) { if (!b || !isFinite(+b.x) || !isFinite(+b.z)) return null; const id = b.id || b.kind || ''; return { uid: b.uid, id, name: b.name || beastName(id), x: +b.x, z: +b.z, kind: 'beast' }; }
  // the one reader for every beast in the Basement. Empty until a placement system calls setReader, or a test calls seedBeasts.
  function beasts() { const src = st.seed ? st.seed : (typeof st.reader === 'function' ? st.reader() : []); return (src || []).map(norm).filter(Boolean); }
  function setReader(fn) { st.reader = typeof fn === 'function' ? fn : null; if (st.open) refresh(); }
  function seedBeasts(list) { st.seed = Array.isArray(list) ? list.slice() : null; if (st.open) refresh(); return beasts(); }
  function clearSeed() { st.seed = null; if (st.open) refresh(); }
  function inMeadow() {
    if (typeof Basement === 'undefined' || Basement.area() !== 'basement') return false;
    if (typeof ui !== 'undefined' && ui.tab && ui.tab !== 'home') return false;
    const V = typeof CharView !== 'undefined' ? CharView : null;
    if (!V || !V.st || !V.st.home) return false;
    if (V.bsArea && V.bsArea !== 'basement') return false;
    return true;
  }
  function overlayOn(id) { const e = document.getElementById(id); return !!(e && e.classList.contains('on')); }
  function buttonOn() { return inMeadow() && !bootOn() && !overlayOn('skillTree') && !overlayOn('idleMenu'); }

  function markImg(src) { if (!src) return null; let im = st.marks[src]; if (im) return im.complete && im.naturalWidth ? im : null; im = new Image(); im.src = src; im.onload = () => { if (st.open) draw(); }; st.marks[src] = im; return null; }
  function blit(g, src, x, y, s) { const im = markImg(src); if (!im) return false; g.drawImage(im, x - s / 2, y - s / 2, s, s); return true; }
  // a drawn marker disc in the Colossus map's size and frame (ExMap.pin)
  function pin(g, x, y, col, s) { const r = (s || Q.MARK.pin) / 2; g.save(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x + 1, y + 2, r, 0, TAU); g.fill(); g.fillStyle = col; g.strokeStyle = C.pinStroke; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = C.pinEdge; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, r + 0.6, 0, TAU); g.stroke(); g.restore(); return r; }
  function label(g, x, y, t) { if (!t) return; g.save(); g.font = '700 ' + Q.TYPE.chip + 'px ' + Q.BODY; g.textAlign = 'center'; g.textBaseline = 'top'; const w = Math.min(90, g.measureText(t).width + 8), h = Q.MARK.labelH; g.fillStyle = 'rgba(244,232,200,.94)'; g.strokeStyle = C.ink; g.lineWidth = 0.8; const lx = x - w / 2, ly = y + 4; g.beginPath(); if (g.roundRect) g.roundRect(lx, ly, w, h, 5); else g.rect(lx, ly, w, h); g.fill(); g.stroke(); g.fillStyle = C.ink; g.fillText(t, x, ly + 1.5, w - 6); g.restore(); }
  function drawLadder(g, x, y) { const r = pin(g, x, y, C.ladder, Q.MARK.pin); g.save(); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.lineCap = 'round'; const h = r * 1.05, w = r * 0.7; g.beginPath(); g.moveTo(x - w * 0.35, y - h * 0.4); g.lineTo(x - w * 0.35, y + h * 0.4); g.moveTo(x + w * 0.35, y - h * 0.4); g.lineTo(x + w * 0.35, y + h * 0.4); for (let i = 0; i < 3; i++) { const yy = y - h * 0.28 + i * h * 0.28; g.moveTo(x - w * 0.35, yy); g.lineTo(x + w * 0.35, yy); } g.stroke(); g.restore(); }

  function layout() { const cv = st.cv; if (!cv) return null; const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, r.width), H = Math.max(1, r.height); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); } const R = radius(), pad = Q.MARK.pad, s = Math.min(W, H) / 2 - pad; return st.view = { W, H, dpr, cx: W / 2, cy: H / 2, s: Math.max(8, s) / R, R }; }
  function W2S(x, z, v) { v = v || st.view; if (!v) return [0, 0]; return [v.cx + x * v.s, v.cy + z * v.s]; }
  function S2W(sx, sy, v) { v = v || st.view; if (!v) return [0, 0]; return [(sx - v.cx) / v.s, (sy - v.cy) / v.s]; }

  function drawMeadow(g, v) { const cx = v.cx, cy = v.cy, pr = v.s * v.R;
    g.fillStyle = C.void; g.fillRect(0, 0, v.W, v.H);
    // painted wall ring, then the grass disc
    g.save(); g.beginPath(); g.arc(cx, cy, pr + 7, 0, TAU); g.fillStyle = C.wallCap; g.fill(); g.beginPath(); g.arc(cx, cy, pr + 5, 0, TAU); const wall = g.createRadialGradient(cx, cy, pr, cx, cy, pr + 5); wall.addColorStop(0, C.wall); wall.addColorStop(1, C.wallLite); g.fillStyle = wall; g.fill();
    g.beginPath(); g.arc(cx, cy, pr, 0, TAU); const grass = g.createRadialGradient(cx, cy, 0, cx, cy, pr); grass.addColorStop(0, C.grassIn); grass.addColorStop(0.62, C.grassMid); grass.addColorStop(1, C.grassOut); g.fillStyle = grass; g.fill();
    // a little stipple so the disc does not read as flat paint
    g.beginPath(); g.arc(cx, cy, pr, 0, TAU); g.clip(); g.globalAlpha = 0.18; g.fillStyle = C.grassOut; const step = 9; for (let y = cy - pr; y < cy + pr; y += step) for (let x = cx - pr + (Math.floor(y / step) % 2) * (step / 2); x < cx + pr; x += step) { g.beginPath(); g.arc(x, y, 1.2, 0, TAU); g.fill(); } g.restore();
    g.strokeStyle = C.ink; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, pr + 7, 0, TAU); g.stroke(); }

  function draw() { const cv = st.cv; if (!cv || !st.open) return; const v = layout(); if (!v) return; const g = cv.getContext('2d'); g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); drawMeadow(g, v);
    const L = ladder(), [lx, ly] = W2S(L.x, L.z, v); drawLadder(g, lx, ly); label(g, lx, ly + Q.MARK.pin / 2, Q.LADDER);
    for (const b of beasts()) { const [x, y] = W2S(b.x, b.z, v), src = iconFor(b.id); pin(g, x, y, C.paper, Q.MARK.beast); if (!blit(g, src, x, y, Q.MARK.beast - 6)) { g.fillStyle = C.beast; g.font = '700 11px ' + Q.FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((b.name || '?').slice(0, 1), x, y + 0.5); } label(g, x, y + Q.MARK.beast / 2, b.name); }
    const me = here(); if (me) { const [x, y] = W2S(me.x, me.z, v); if (!blit(g, Q.ICON_YOU, x, y, Q.MARK.you)) pin(g, x, y, C.you, Q.MARK.pin); label(g, x, y + Q.MARK.you / 2 - 2, Q.YOU); } }

  function spanText() { const n = Math.round(radius() * 2); return Q.SPAN.replace('{n}', String(n)); }
  function legendHTML() { const L = [{ c: C.you, t: Q.YOU }, { c: C.ladder, t: Q.LADDER }, { c: C.beast, t: Q.BEASTS }]; return L.map((q) => `<i style="--c:${q.c}">${esc(q.t)}</i>`).join(''); }
  function el() { if (st.el) return st.el; css(); const d = st.el = document.createElement('div'); d.id = 'bsMap'; d.innerHTML = `<div class="bsSheet"><div class="bsLeather"><div class="bsHead"><h2>${esc(Q.TITLE)}</h2><button class="bsX" data-act="close" aria-label="${esc(Q.CLOSE)}"></button></div><div class="bsCard"><div class="bsStage"><canvas></canvas></div><p class="bsSpan"></p><div class="bsLeg">${legendHTML()}</div><p class="bsEmpty" hidden></p></div></div></div>`;
    document.body.appendChild(d); st.cv = d.querySelector('canvas');
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-act=close]')) close(); });
    for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'wheel']) d.addEventListener(ev, (e) => { if (e.target !== d) e.stopPropagation(); }, { passive: true });
    window.addEventListener('resize', () => { if (st.open) draw(); }); return d; }
  function renderMeta() { if (!st.el) return; const d = st.el, empty = !beasts().length, e = d.querySelector('.bsEmpty'), s = d.querySelector('.bsSpan'); if (s) s.textContent = spanText(); if (e) { e.hidden = !empty; e.textContent = empty ? Q.EMPTY : ''; } }
  function refresh() { renderMeta(); draw(); }
  function open() { if (!inMeadow()) return false; el().classList.add('on'); st.open = true; if (st.btn) st.btn.classList.add('sel'); refresh(); clearInterval(st.tm); st.tm = setInterval(() => { if (st.open) refresh(); }, Q.REFRESH_MS); return true; }
  function close() { if (st.el) st.el.classList.remove('on'); st.open = false; if (st.btn) st.btn.classList.remove('sel'); clearInterval(st.tm); st.tm = null; }
  function sync() {
    css(); bind(); const show = buttonOn();
    let b = st.btn || document.getElementById('bsMapBtn');
    if (!b && show) { b = document.createElement('button'); b.id = 'bsMapBtn'; b.type = 'button'; b.setAttribute('aria-label', Q.TITLE + ' map'); (document.getElementById('cityWrap') || document.body).appendChild(b); b.addEventListener('click', (e) => { e.stopPropagation(); open(); }); for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend']) b.addEventListener(ev, (e) => e.stopPropagation()); }
    st.btn = b; if (b) b.classList.toggle('on', !!show); if (!show && st.open) close();
  }
  function bind() { if (st.bound) return; st.bound = true;
    window.addEventListener('hd:basement', () => sync());
    if (typeof setTab === 'function' && !setTab._bsMap) { const o0 = setTab; setTab = function (t) { const r = o0(t); sync(); return r; }; setTab._bsMap = true; }
  }
  function marks() { const me = here(), L = ladder(), v = st.view || layout(); return { you: me, youS: me && v ? W2S(me.x, me.z, v) : null, ladder: L, ladderS: v ? W2S(L.x, L.z, v) : null, beasts: beasts().map((b) => Object.assign({}, b, { s: v ? W2S(b.x, b.z, v) : null })) }; }
  // kick the button once the game is up (and keep a light poll so a late Ledge open still shows it)
  const kick = () => { try { sync(); } catch (e) {} };
  if (typeof window !== 'undefined') { window.addEventListener('load', kick); setTimeout(kick, 0); setInterval(kick, 500); }

  return { CFG: Q, radius, ladder, here, beasts, setReader, seedBeasts, clearSeed, open, close, sync, draw, refresh, W2S, S2W, marks, get openOn() { return st.open; } };
})();
