/* ---------- FishReveal: Art's catch reveal on an ACTIVE catch (data: FISH_REVEAL_CFG in src/fish_reveal_data.js).
   Plays <fish>/reveal.mp4, then loops <fish>/reveal_loop.mp4 until tapped. Muted + playsinline (iPhone Safari autoplays muted inline video); only the fish being shown is
   loaded (two <video> elements made on show, dropped on close). Idle / offline catches never reveal. With LIVE_TEXT false a catch reveals only when its grade, rarity and
   shown weight are exactly the ones baked into Art's clip (see the data file); anything else lands silently.
   API: FishReveal.canShow(fish) -> { ok, why }, show(fish) -> { ok, why }, close(), open() -> the fish on screen or null, sample(sp), src(sp). Event: window 'hd:fishreveal' { phase: 'intro' | 'loop' | 'close' | 'fail', sp }. ---------- */
const FishReveal = (() => {
  const C = FISH_REVEAL_CFG, SAMPLE = {}; for (const r of C.SAMPLE) SAMPLE[r[0]] = { sp: r[0], r: r[1], g: r[2], w: r[3] };
  const fire = (n, d) => { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} };
  const src = (sp) => SAMPLE[sp] ? { intro: C.DIR + sp + '/' + C.INTRO + '?v=' + C.V, loop: C.DIR + sp + '/' + C.LOOP + '?v=' + C.V } : null;
  const sample = (sp) => SAMPLE[sp] ? Object.assign({}, SAMPLE[sp]) : null;
  const shownW = (w) => (typeof FishFood !== 'undefined' && FishFood.fmtW ? FishFood.fmtW(w) : String(w));
  function canShow(fish) { if (!fish || !fish.sp) return { ok: false, why: 'nofish' }; const s = SAMPLE[fish.sp]; if (!s) return { ok: false, why: 'noclip' };
    if (C.LIVE_TEXT) return { ok: true }; // (Art's overlay draws the real numbers; not shipped yet)
    if (fish.r !== s.r || fish.g !== s.g || shownW(fish.w) !== s.w) return { ok: false, why: 'baked', want: s }; return { ok: true }; }
  const R = { el: null, fish: null, a: null, b: null, at: 0, phase: null };
  function vid(url, loop) { const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.loop = !!loop; v.preload = 'auto';
    for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback']) v.setAttribute(a, ''); v.setAttribute('preload', 'auto');
    v.style.cssText = 'position:absolute;left:0;top:0;width:' + C.W + 'px;height:' + C.H + 'px;transform-origin:0 0;background:transparent;pointer-events:none'; v.src = url; return v; }
  // fit: the clip's SCREEN rect covers the viewport (the mockup bezel falls outside)
  function fit() { if (!R.el) return; const Q = C.SCREEN, vw = R.el.clientWidth || innerWidth, vh = R.el.clientHeight || innerHeight, k = Math.max(vw / Q.w, vh / Q.h);
    const x = (vw - Q.w * k) / 2 - Q.x * k, y = (vh - Q.h * k) / 2 - Q.y * k; for (const v of [R.a, R.b]) if (v) v.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')'; }
  function fail(why) { fire('hd:fishreveal', { phase: 'fail', sp: R.fish && R.fish.sp, why }); close('fail'); }
  function play(v) { try { const p = v.play(); if (p && p.catch) p.catch((e) => fail((e && e.name) || 'play')); } catch (e) { fail('play'); } }
  function toLoop() { if (!R.el || R.phase === 'loop') return; R.phase = 'loop'; R.b.style.visibility = 'visible'; play(R.b); R.a.style.visibility = 'hidden'; try { R.a.pause(); } catch (e) {} fire('hd:fishreveal', { phase: 'loop', sp: R.fish.sp }); }
  function show(fish) { const c = canShow(fish); if (!c.ok) return c; if (R.el) return { ok: false, why: 'busy' }; const u = src(fish.sp);
    const el = document.createElement('div'); el.id = 'fishReveal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'New catch');
    el.style.cssText = 'position:fixed;inset:0;z-index:' + C.Z + ';background:#000;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none';
    const a = vid(u.intro, false), b = vid(u.loop, true); b.style.visibility = 'hidden'; el.appendChild(b); el.appendChild(a);
    const stop = (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); };
    el.addEventListener('pointerdown', stop, true); el.addEventListener('touchstart', stop, { capture: true, passive: false });
    el.addEventListener('pointerup', (e) => { stop(e); if ((performance.now() - R.at) / 1000 >= C.TAP_AFTER_S) close('tap'); }, true);
    el.addEventListener('click', stop, true);
    a.addEventListener('ended', toLoop); a.addEventListener('error', () => fail('load')); b.addEventListener('error', () => fail('load'));
    Object.assign(R, { el, fish, a, b, at: performance.now(), phase: 'intro' }); document.body.appendChild(el); fit(); window.addEventListener('resize', fit); play(a); fire('hd:fishreveal', { phase: 'intro', sp: fish.sp }); return { ok: true }; }
  function close(why) { if (!R.el) return false; const sp = R.fish && R.fish.sp; for (const v of [R.a, R.b]) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {} }
    window.removeEventListener('resize', fit); R.el.remove(); Object.assign(R, { el: null, fish: null, a: null, b: null, phase: null }); if (why !== 'fail') fire('hd:fishreveal', { phase: 'close', sp, why: why || 'close' }); return true; }
  const open = () => (R.el ? Object.assign({ phase: R.phase }, R.fish) : null);
  window.addEventListener('hd:fishcatch', (e) => { const d = e.detail; if (d && d.fish && C.MODES.includes(d.mode)) show(d.fish); });
  return { CFG: C, canShow, show, close, open, sample, src };
})();
