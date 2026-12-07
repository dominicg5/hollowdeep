/* ---------- FishReveal: Art's catch reveal on an ACTIVE catch (data: FISH_REVEAL_CFG in src/fish_reveal_data.js).
   Plays <fish>/reveal.mp4, then loops <fish>/reveal_loop.mp4 until tapped. Muted + playsinline (iPhone Safari autoplays muted inline video); only the fish being shown is
   loaded (two <video> elements made on show, dropped on close). Idle / offline catches never reveal. The clips are clean (fish, background, effects); the card is drawn
   on one <canvas> over them, in the clip's own 540x1120 frame and moved with it: Art's layer art (badge by grade, plate and pill by rarity, MAX flag on a species-max catch)
   plus the live name and weight, timed from the playing clip's frame per Art's live_text_spec.md (fade + rise from f6 over 18 frames, weight counts up). Art's rarity trim (catch_frames_v1) sits on top of .frFrame as a sibling (the hole is SCREEN, the painted lip extends INSET outside, so overflow:hidden would clip it).
   API: FishReveal.canShow(fish) -> { ok, why }, show(fish) -> { ok, why }, close(), open() -> the fish on screen or null, src(sp), card(fish) -> what the card shows. Event: window 'hd:fishreveal' { phase: 'intro' | 'loop' | 'close' | 'fail', sp }. (Dominic 4 Dec) it fills FISHING_CFG.REVEAL.SIZE of the screen and closes itself after REVEAL.AUTO_S s (close why 'auto'). ---------- */
const FishReveal = (() => {
  const C = FISH_REVEAL_CFG, HAS = {}; for (const k of C.FISH) HAS[k] = 1;
  const RV = () => (typeof FISHING_CFG !== 'undefined' && FISHING_CFG.REVEAL) || { SIZE: 1, AUTO_S: 5, DIM: 0, RADIUS: 0, START_FALLBACK_S: 2 }; // (FISHING_CFG.REVEAL: the size fraction + the auto-close seconds)
  const fire = (n, d) => { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} };
  const src = (sp) => HAS[sp] ? { intro: C.DIR + sp + '/' + C.INTRO + '?v=' + C.V, loop: C.DIR + sp + '/' + C.LOOP + '?v=' + C.V } : null;
  const shownW = (w) => (typeof FishFood !== 'undefined' && FishFood.fmtW ? FishFood.fmtW(w) : (+w).toFixed(+w < 10 ? 2 : 1));
  const spName = (sp) => (typeof FishFood !== 'undefined' && FishFood.SP[sp] ? FishFood.SP[sp].name : sp);
  const GR = ['small', 'medium', 'large', 'trophy', 'colossal'], RR = ['common', 'rare', 'super'];
  function canShow(fish) { if (!fish || !fish.sp) return { ok: false, why: 'nofish' }; if (!HAS[fish.sp]) return { ok: false, why: 'noclip' };
    if (!GR.includes(fish.g) || !RR.includes(fish.r) || !(+fish.w > 0)) return { ok: false, why: 'bad' }; return { ok: true }; }
  // ---- the card (Art's layers + live text) ----
  const ease = (x) => 1 - Math.pow(1 - x, 3), clamp = (x) => Math.max(0, Math.min(1, x));
  let fontsP = null; function fonts() { if (fontsP) return fontsP; fontsP = Promise.all(C.FONTS.map(([n, u]) => { try { const f = new FontFace(n, 'url(' + u + '?v=' + C.V + ')'); document.fonts.add(f); return f.load().catch(() => null); } catch (e) { return null; } })); return fontsP; }
  const IMG = {}; function img(n, k) { const u = C.LAYER.replace('{n}', n).replace('{k}', k) + '?v=' + C.V; if (!IMG[u]) { const i = new Image(); i.decoding = 'async'; i.src = u; IMG[u] = i; } return IMG[u]; }
  function frameUrl(r, k) { const F = C.FRAME; return ((k && k > 1) ? F.SRC2.replace('{k}', k) : F.SRC).replace('{r}', r) + '?v=' + C.V; }
  function card(f) { const W = shownW(f.w), L = { layers: ['new_catch', 'badge_' + f.g, 'plate_' + f.r, 'pill_' + f.r, 'divider', 'tap_to_continue'], name: spName(f.sp), weight: W, dec: (W.split('.')[1] || '').length, max: !!f.max };
    if (f.g === 'colossal') L.layers.unshift('colossal_rays'); if (L.max) L.layers.push('max_flag'); return L; }
  function nameSize(ctx, t) { const N = C.NAME; let z = N.size; for (; z > N.min; z -= N.step) { ctx.font = z + 'px ' + N.font; if (ctx.measureText(t).width <= N.maxW) break; } return Math.max(N.min, z); }
  function draw() { const cv = R.cv; if (!cv) return; const ctx = R.ctx, P = C.POS, D = R.card, Wc = C.WEIGHT;
    const v = R.phase === 'loop' ? R.b : R.a, f = (R.phase === 'loop' ? C.LOOP_F0 : 0) + (v ? v.currentTime : 0) * C.FPS;
    const ui = R.phase === 'loop' ? 1 : ease(clamp((f - C.UI_F0) / C.UI_F)), rise = Math.floor((1 - ui) * C.RISE); R.ui = ui;
    ctx.setTransform(R.px, 0, 0, R.px, 0, 0); ctx.clearRect(0, 0, C.W, C.H); if (ui <= 0) return;
    const put = (n, dy, a) => { const q = P[n], i = img(n, R.k); if (!i.complete || !i.naturalWidth) return; ctx.globalAlpha = a == null ? ui : a; ctx.drawImage(i, q[0], q[1] + (dy || 0), q[2], q[3]); };
    if (D.layers.includes('colossal_rays')) put('colossal_rays', 0, (C.RAYS.base + C.RAYS.amp * Math.sin(2 * Math.PI * f / C.RAYS.period)) * ui * C.RAYS.alpha);
    put('new_catch', rise * C.RISE_K.new_catch);
    { const s = C.BADGE_S0 + (1 - C.BADGE_S0) * ui, [cx, cy] = C.BADGE_C; ctx.save(); ctx.translate(cx, cy + rise * C.RISE_K.badge); ctx.scale(s, s); ctx.translate(-cx, -cy); put('badge_' + R.fish.g); ctx.restore(); ctx.setTransform(R.px, 0, 0, R.px, 0, 0); }
    put('plate_' + R.fish.r, rise);
    // name: Lilita One, shrunk to fit, top of ascent at NAME.top (+ the size step's half) + rise
    const N = C.NAME; ctx.globalAlpha = ui; ctx.fillStyle = N.col; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = R.nz + 'px ' + N.font;
    ctx.fillText(D.name, N.cx, N.top + (N.size - R.nz) / 2 + rise + R.nAsc);
    // pill | weight lb row, centred on the plate; the weight counts up with the intro
    const pw = P['pill_' + R.fish.r][2], wt = (+R.fish.w * ease(ui)).toFixed(D.dec); ctx.font = Wc.size + 'px ' + Wc.font; const w1 = ctx.measureText(D.weight).width;
    ctx.font = Wc.lbSize + 'px ' + Wc.lbFont; const w2 = ctx.measureText(Wc.lb).width, rowX = (Wc.rowW - (pw + Wc.gapW + w1 + w2)) / 2 + Wc.rowX0;
    { const q = P['pill_' + R.fish.r], i = img('pill_' + R.fish.r, R.k); if (i.complete && i.naturalWidth) { ctx.globalAlpha = ui; ctx.drawImage(i, rowX, q[1] + rise, q[2], q[3]); } }
    { const q = P.divider, i = img('divider', R.k); if (i.complete && i.naturalWidth) { ctx.globalAlpha = ui; ctx.drawImage(i, rowX + pw + Wc.gapPill, q[1] + rise, q[2], q[3]); } }
    ctx.globalAlpha = ui; ctx.textAlign = 'left'; ctx.fillStyle = Wc.col; ctx.font = Wc.size + 'px ' + Wc.font; ctx.fillText(wt, rowX + pw + Wc.gapW, Wc.top + rise + R.wAsc);
    const wNow = ctx.measureText(wt).width; ctx.fillStyle = Wc.lbCol; ctx.font = Wc.lbSize + 'px ' + Wc.lbFont; ctx.fillText(Wc.lb, rowX + pw + Wc.gapW + wNow, Wc.lbTop + rise + R.lAsc);
    put('tap_to_continue', 0);
    if (D.max) { const q = P.max_flag, i = img('max_flag', R.k); if (f >= C.MAX.f0 && i.complete && i.naturalWidth) { const s = C.MAX.s0 - (C.MAX.s0 - 1) * clamp((f - C.MAX.f0) / C.MAX.f), cx = q[0] + q[2] / 2, cy = q[1] + q[3] / 2 + rise;
      ctx.globalAlpha = ui; ctx.drawImage(i, cx - q[2] * s / 2, cy - q[3] * s / 2, q[2] * s, q[3] * s); } }
    ctx.globalAlpha = 1; }
  function tick() { if (!R.el) return; draw(); R.raf = requestAnimationFrame(tick); }
  function setupCard() { const ctx = R.ctx, N = C.NAME, Wc = C.WEIGHT; R.nz = nameSize(ctx, R.card.name);
    const asc = (font, t) => { ctx.font = font; const m = ctx.measureText(t); return m.fontBoundingBoxAscent != null ? m.fontBoundingBoxAscent : m.actualBoundingBoxAscent; };
    R.nAsc = asc(R.nz + 'px ' + N.font, R.card.name); R.wAsc = asc(Wc.size + 'px ' + Wc.font, R.card.weight); R.lAsc = asc(Wc.lbSize + 'px ' + Wc.lbFont, Wc.lb); }
  const R = { el: null, fish: null, a: null, b: null, at: 0, phase: null };
  function vid(url, loop) { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = !!loop; v.preload = 'auto';
    for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback']) v.setAttribute(a, ''); v.setAttribute('preload', 'auto');
    v.style.cssText = 'position:absolute;left:0;top:0;width:' + C.W + 'px;height:' + C.H + 'px;transform-origin:0 0;background:transparent;pointer-events:none'; v.src = url; return v; }
  // fit: the clip's SCREEN rect fills FISHING_CFG.REVEAL.SIZE of the viewport's height (centred, aspect kept, never wider than the viewport) inside a rounded frame; the clip, its rays and the card scale together, the 18 px border falls outside the frame
  function fit() { if (!R.el) return; const Q = C.SCREEN, Z = RV(), vw = R.el.clientWidth || innerWidth, vh = R.el.clientHeight || innerHeight, k = Math.min(Z.SIZE * vh / Q.h, vw / Q.w);
    const fw = Q.w * k, fh = Q.h * k, F = R.fr, T = R.trim, inset = (C.FRAME && C.FRAME.INSET) || 66;
    if (F) { F.style.left = (vw - fw) / 2 + 'px'; F.style.top = (vh - fh) / 2 + 'px'; F.style.width = fw + 'px'; F.style.height = fh + 'px'; }
    if (T) { T.style.left = (vw - fw) / 2 - inset * k + 'px'; T.style.top = (vh - fh) / 2 - inset * k + 'px'; T.style.width = (Q.w + inset * 2) * k + 'px'; T.style.height = (Q.h + inset * 2) * k + 'px'; }
    for (const v of [R.a, R.b, R.cv]) if (v) v.style.transform = 'translate(' + (-Q.x * k) + 'px,' + (-Q.y * k) + 'px) scale(' + k + ')';
    if (R.cv) { const px = Math.min(3, k * (window.devicePixelRatio || 1)); R.k = px > 2 ? 3 : 2; R.px = px; R.cv.width = Math.round(C.W * px); R.cv.height = Math.round(C.H * px); if (R.card) for (const n of R.card.layers) img(n, R.k); draw(); } } // (the card's layers load as soon as the reveal opens)
  // the auto-close: AUTO_S seconds from when the clip is visible (the intro video is playing), or START_FALLBACK_S after it opens if it never reports playing; a tap closes early
  function armAuto() { if (!R.el || R.auto) return; R.auto = setTimeout(() => close('auto'), RV().AUTO_S * 1000); R.autoAt = performance.now(); }
  function fail(why) { fire('hd:fishreveal', { phase: 'fail', sp: R.fish && R.fish.sp, why }); close('fail'); }
  function play(v) { try { const p = v.play(); if (p && p.catch) p.catch((e) => fail((e && e.name) || 'play')); } catch (e) { fail('play'); } }
  function toLoop() { if (!R.el || R.phase === 'loop') return; R.phase = 'loop'; R.b.style.visibility = 'visible'; play(R.b); R.a.style.visibility = 'hidden'; try { R.a.pause(); } catch (e) {} fire('hd:fishreveal', { phase: 'loop', sp: R.fish.sp }); }
  function show(fish) { const c = canShow(fish); if (!c.ok) return c; if (R.el) return { ok: false, why: 'busy' }; const u = src(fish.sp);
    const el = document.createElement('div'); el.id = 'fishReveal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'New catch');
    el.style.cssText = 'position:fixed;inset:0;z-index:' + C.Z + ';background:rgba(0,0,0,' + RV().DIM + ');overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none';
    const fr = document.createElement('div'); fr.className = 'frFrame'; fr.style.cssText = 'position:absolute;overflow:hidden;background:#000;border-radius:' + RV().RADIUS + 'px;box-shadow:0 6px 28px rgba(0,0,0,.55)'; el.appendChild(fr);
    const a = vid(u.intro, false), b = vid(u.loop, true); b.style.visibility = 'hidden'; fr.appendChild(b); fr.appendChild(a);
    const trim = document.createElement('img'); trim.className = 'frTrim'; trim.alt = ''; trim.decoding = 'async'; trim.draggable = false;
    const r = fish.r; trim.src = frameUrl(r, 1);
    trim.srcset = frameUrl(r, 1) + ' 1x, ' + frameUrl(r, 2) + ' 2x, ' + frameUrl(r, 3) + ' 3x';
    trim.style.cssText = 'position:absolute;pointer-events:none;-webkit-user-select:none;user-select:none;display:block';
    el.appendChild(trim);
    const cv = document.createElement('canvas'); cv.className = 'frCard'; cv.style.cssText = 'position:absolute;left:0;top:0;width:' + C.W + 'px;height:' + C.H + 'px;transform-origin:0 0;pointer-events:none'; fr.appendChild(cv);
    const stop = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
    el.addEventListener('pointerdown', stop, true); el.addEventListener('touchstart', stop, { capture: true, passive: false });
    el.addEventListener('pointerup', (e) => { stop(e); if ((performance.now() - R.at) / 1000 >= C.TAP_AFTER_S) close('tap'); }, true);
    el.addEventListener('click', stop, true);
    a.addEventListener('playing', armAuto); a.addEventListener('ended', toLoop); a.addEventListener('error', () => fail('load')); b.addEventListener('error', () => fail('load'));
    Object.assign(R, { el, fr, trim, auto: 0, fish, a, b, cv, ctx: cv.getContext('2d'), card: card(fish), k: 2, px: 1, at: performance.now(), phase: 'intro' }); setupCard(); fonts().then(() => { if (R.cv === cv) setupCard(); }); R.raf = requestAnimationFrame(tick); document.body.appendChild(el); fit(); window.addEventListener('resize', fit); play(a); R.fb = setTimeout(armAuto, RV().START_FALLBACK_S * 1000); fire('hd:fishreveal', { phase: 'intro', sp: fish.sp }); return { ok: true }; }
  function close(why) { if (!R.el) return false; const sp = R.fish && R.fish.sp; for (const v of [R.a, R.b]) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    cancelAnimationFrame(R.raf); clearTimeout(R.auto); clearTimeout(R.fb); window.removeEventListener('resize', fit); R.el.remove(); Object.assign(R, { el: null, fr: null, trim: null, auto: 0, fish: null, a: null, b: null, cv: null, ctx: null, card: null, phase: null }); if (why !== 'fail') fire('hd:fishreveal', { phase: 'close', sp, why: why || 'close' }); return true; }
  const open = () => (R.el ? Object.assign({ phase: R.phase }, R.fish) : null);
  window.addEventListener('hd:fishcatch', (e) => { const d = e.detail; if (d && d.fish && C.MODES.includes(d.mode)) show(d.fish); });
  // ready(): resolves once the open card's layer art has loaded (true) or failed (false); imgs(): each layer's load state
  const ready = () => (R.card ? Promise.all(R.card.layers.map((n) => { const i = img(n, R.k); return i.decode ? i.decode().then(() => true, () => !!(i.complete && i.naturalWidth)) : Promise.resolve(!!i.naturalWidth); })).then((a) => a.every(Boolean)) : Promise.resolve(false));
  const imgs = () => (R.card ? R.card.layers.map((n) => { const i = img(n, R.k); return n + ':' + (i.complete ? 1 : 0) + ':' + i.naturalWidth; }) : []);
  return { CFG: C, canShow, show, close, open, src, card, ui: () => R.ui || 0, autoAt: () => R.autoAt || 0, preload: fonts, ready, imgs };
})();
