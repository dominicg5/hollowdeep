/* ---------- THE STRINGER MENU (Art's Fishing Stringer v2 sheet, Dominic 4 Dec 2026 t1051u; no Food Pouch, the views start right under the header).
   A leather overlay under the game's top bar. The LIST: header card (species, fish hanging, close), the "On the stringer" plaque, one cream card per species on the stringer (its art, rarity chip,
   site, fish count, and the five grade tiles Small / Medium / Large / Trophy / Colossal with a count medallion; a grade with none is dimmed). Tap a species -> the SELECTED FISH view: back button,
   hero art + rarity chip, "By size" tiles + the proportion bar, "Open in Fish Book" (the Journal's entry for it), and the other species on the stringer (tap one to switch).
   Data: FishFood (src/fish_food.js): the stringer = raw catches, a grouped away-batch stack counts its n. Numbers + words: STRINGER_MENU (src/stringer_menu_data.js).
   Opened from the backpack's Stringer item (FishGear) and the fishing HUD's Stringer chip. API: StringerMenu.open(sp?), close(), draw(), pick(sp), get state. ---------- */
const STRINGER_CSS = (() => { const M = STRINGER_MENU, P = M.PANEL, R = M.ROW, MD = M.MED, H = M.HERO, SZ = M.SIZE, RC = M.REC, O = M.OTHER, SER = 'Georgia,Gelasio,"Iowan Old Style",serif', SAN = '"Noto Sans",system-ui,-apple-system,"Segoe UI",sans-serif';
  const rar = Object.entries(M.RARITY).map(([k, r]) => `#strMenu .rc.r-${k}{background:linear-gradient(${r.fill},${r.fill2});color:${r.ink};box-shadow:0 .5px 1px rgba(0,0,0,.27),0 0 0 .5px ${r.ring}}`).join('\n');
  const gp = Object.entries(JOURNAL.GRADE_STYLE).map(([g, s]) => `#strMenu .gb i.g-${g}{background:linear-gradient(${s.fill},${s.fill2});color:${s.ink}}`).join('\n');
  return `
#strMenu{position:fixed;left:0;right:0;bottom:0;z-index:76;display:none;-webkit-user-select:none;user-select:none;color:#33200f;font:13px ${SAN};font-variant-numeric:lining-nums}
#strMenu.on{display:block}
#strMenu .dim{position:absolute;inset:0;background:rgba(8,12,20,.66)}
#strMenu .pn{position:absolute;left:${P.side}px;right:${P.side}px;max-width:${P.max}px;margin:0 auto;bottom:-${P.under}px;top:${M.TOP_GAP}px;border-radius:14px 14px 0 0;overflow:hidden}
#strMenu .pn::before{content:'';position:absolute;inset:0;background:#844e24}
#strMenu .pn::after{content:'';position:absolute;inset:0;border:24px solid transparent;border-image:url(assets/ui/kit_leather.webp) 62 fill / 24px stretch;pointer-events:none}
#strMenu .sc{position:absolute;inset:0;z-index:1;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:${P.pad}px ${P.pad}px ${P.under + 24}px;box-sizing:border-box}
#strMenu button{font:inherit;color:inherit;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:left;touch-action:manipulation}
#strMenu .card{position:relative;border-radius:8px;background:linear-gradient(#fcf4e2,#f4e8ce);box-shadow:0 1.5px 3px rgba(0,0,0,.31),0 0 0 .5px #b49664,inset 0 1px 0 rgba(255,255,255,.31)}
#strMenu .hd{position:relative;height:${M.HEAD_H}px;border-radius:9px;background:linear-gradient(#faf0da,#ecdcbe)}
#strMenu .hd h2{position:absolute;left:12px;top:5px;margin:0;font:700 18px/24px ${SER};color:#33200f;white-space:nowrap}
#strMenu .hd .sub{position:absolute;left:12px;top:25px;font:400 11.5px/16px ${SAN};color:#5a3c20;white-space:nowrap}
#strMenu .hd.bk h2,#strMenu .hd.bk .sub{left:44px}
#strMenu .hd .x{min-width:0;min-height:0;position:absolute;top:15px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 50% 46%,#f7ead0 0 37%,#6e4a1c 40%,#f0cd82 48%,#c99a46 70%,#8a5c22 90%,#5e3c14 100%);box-shadow:0 3px 0 #2a1808,0 5px 6px rgba(0,0,0,.4);color:#3a2412;font:700 20px/24px ${SER};text-align:center}
#strMenu .hd .x.cl{right:10px;top:11px}#strMenu .hd .x.bk{left:10px}
#strMenu .hd .x.cl::before,#strMenu .hd .x.cl::after{content:'';position:absolute;left:50%;top:50%;width:11px;height:1.6px;margin:-.8px 0 0 -5.5px;border-radius:1px;background:#3a2412;transform:rotate(45deg)}#strMenu .hd .x.cl::after{transform:rotate(-45deg)}
#strMenu .pl{display:block;width:max-content;height:${M.PLAQUE.h}px;margin-top:${M.PLAQUE.gap}px;padding:0 ${M.PLAQUE.padX}px;border-radius:${M.PLAQUE.h / 2}px;background:linear-gradient(#fbf1d8,#ecd9ae);box-shadow:0 1px 2px rgba(0,0,0,.3),0 0 0 .75px #966e3c;font:700 12px/${M.PLAQUE.h}px ${SER};color:#33200f;white-space:nowrap}
#strMenu .rw{position:relative;display:block;width:100%;height:${R.h}px;margin-top:${R.gap}px;border-radius:8px;background:linear-gradient(#faf2de,#f0e2c8);box-shadow:0 1.5px 3px rgba(0,0,0,.31),0 0 0 .5px #beA06e,inset 0 1px 0 rgba(255,255,255,.31)}
#strMenu .pl+.rw{margin-top:7px}
#strMenu .rw .ic{position:absolute;left:${R.iconX}px;top:${R.iconY}px;width:${R.icon}px;height:${R.icon}px;object-fit:contain}
#strMenu .rw .nr{position:absolute;left:${R.nameX}px;top:${R.nameY}px;transform:translateY(-50%);display:flex;align-items:center;gap:${R.chipGap}px;white-space:nowrap}
#strMenu .rw .nm{font:700 15px/18px ${SER};color:#33200f}
#strMenu .rw .st{position:absolute;left:${R.nameX}px;top:${R.siteY}px;transform:translateY(-50%);font:400 11px/14px ${SAN};color:#5a3c20;white-space:nowrap}
#strMenu .rw .ct{position:absolute;right:${R.countR}px;top:${R.nameY}px;transform:translateY(-50%);font:700 13px/16px ${SER};color:#33200f;white-space:nowrap}
#strMenu .rc{display:inline-block;font-style:normal;height:${R.chipH}px;padding:0 4.5px;border-radius:${R.chipH / 2}px;font:700 10px/${R.chipH}px ${SAN};white-space:nowrap}
${rar}
#strMenu .rw .tg{top:${R.tileY}px}
#strMenu .tg{position:absolute;width:${R.tileW}px;height:${R.tileH}px}
#strMenu .tg img{display:block;width:${R.tileW}px;height:${R.tileH}px}
#strMenu .tg.z img{filter:${M.DIM}}
#strMenu .md{position:absolute;box-sizing:border-box;width:${MD.d}px;height:${MD.d}px;margin:${MD.pad}px;border-radius:50%;background:#deaa54;box-shadow:0 1px 1.5px rgba(0,0,0,.4),0 0 0 .5px #3a220c;font:700 ${MD.font}px/${MD.d}px ${SER};color:#34200c;text-align:center;white-space:nowrap}
#strMenu .md::before{content:'';position:absolute;inset:1.5px;border-radius:50%;background:#fcf4e0;z-index:-1}
#strMenu .md{z-index:1}
#strMenu .md.n2{font-size:${MD.font2}px}
#strMenu .tg.z .md{background:#96826a;color:#786f64}#strMenu .tg.z .md::before{background:#cec8bc}
#strMenu .tg .md{left:${R.medX}px;top:0}
/* the selected fish */
#strMenu .hero{position:relative;height:${H.h}px;margin-top:${H.gap}px;border-radius:7px;background:radial-gradient(374px 161px at 50% 40%,#382412,#140c08);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2.5px #c8963c,0 0 0 3.5px #4e2d12,0 1px 0 3.5px rgba(255,222,170,.28),0 0 11px 2px rgba(200,150,50,.59)}
#strMenu .hero .art{position:absolute;left:50%;top:${H.artTop}px;width:${H.art}px;height:${H.art}px;margin-left:-${H.art / 2}px;object-fit:contain}
#strMenu .hero .rc{position:absolute;left:${H.chipX}px;top:${H.chipY}px;height:${H.chipH}px;line-height:${H.chipH}px}
#strMenu .bs{height:${SZ.h}px;margin-top:${SZ.gap}px}
#strMenu .sec h3{position:absolute;left:12px;top:5px;margin:0;font:700 14px/20px ${SER};color:#33200f;white-space:nowrap}
#strMenu .sec .s{position:absolute;left:12px;top:21px;font:400 11px/14px ${SAN};color:#5a3c20;white-space:nowrap}
#strMenu .bs .tg{top:${SZ.tileY}px}
#strMenu .gb{position:absolute;left:${SZ.barX}px;top:${SZ.barY}px;width:${SZ.barW}px;height:${SZ.barH}px;border-radius:${SZ.barH / 2}px;overflow:hidden;background:rgba(60,40,16,.24);display:flex}
#strMenu .gb i{display:block;flex:none;height:100%;font:700 11.5px/${SZ.barH}px ${SAN};text-align:center;font-style:normal;box-shadow:inset 1px 0 0 rgba(255,255,255,.47)}#strMenu .gb i:first-child{box-shadow:none}
${gp}
#strMenu .bs .nt{position:absolute;left:12px;top:${SZ.noteY}px;font:500 11px/14px ${SAN};color:#33200f;white-space:nowrap}
#strMenu .rec{height:${RC.h}px;margin-top:${RC.gap}px}
#strMenu .rec h3{top:0}
#strMenu .rec .s{top:22px}
#strMenu .gh{position:absolute;left:${RC.btnX}px;top:${RC.btnY}px;width:${RC.btnW}px;height:${RC.btnH}px;border-radius:7px;background:linear-gradient(#fcf4e2,#ecdcbe);box-shadow:0 1px 1.5px rgba(0,0,0,.31),0 0 0 1px #8a6234;font:700 13px/${RC.btnH}px ${SER};color:#33200f;text-align:center;white-space:nowrap}
#strMenu .ot{margin-top:${O.gap}px}
#strMenu .ot h3{top:0;font-size:13px}
#strMenu .og{position:absolute;width:${O.colStep}px;height:70px;text-align:center}
#strMenu .og .wl{position:absolute;left:${(O.colStep - O.well) / 2 - 9}px;top:0;box-sizing:border-box;width:${O.well}px;height:${O.well}px;border-radius:7px;background:radial-gradient(60px 60px at 50% 38%,#3f2716,#22130a);box-shadow:inset 0 2px 4px rgba(0,0,0,.65),0 0 0 1.5px #a76d33,0 0 0 2.5px #4e2d12}
#strMenu .og .wl img{position:absolute;left:2px;top:2px;width:${O.icon}px;height:${O.icon}px;object-fit:contain}
#strMenu .og .md{width:${O.med}px;height:${O.med}px;margin:0;left:${O.well - O.med + 6 - (O.colStep - O.well) / 2 + (O.colStep - O.well) / 2}px;top:-5px;font-size:11px;line-height:${O.med}px}
#strMenu .og .lb{position:absolute;left:-12px;right:-12px;top:${O.labelY - 5}px;transform:translateY(-50%);font:600 10.5px/13px ${SAN};color:#33200f;white-space:nowrap;text-align:center}
`; })();
const StringerMenu = (() => {
  const M = STRINGER_MENU, X = M.TEXT, R = M.ROW, O = M.OTHER, FF = () => (typeof FishFood !== 'undefined' ? FishFood : null);
  const P = { on: false, sp: null }; let el = null;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));
  const fire = (why) => { try { window.dispatchEvent(new CustomEvent('hd:stringer', { detail: { why, sp: P.sp } })); } catch (e) {} };
  function css() { if (typeof document === 'undefined' || document.getElementById('strCss')) return; const s = document.createElement('style'); s.id = 'strCss'; s.textContent = STRINGER_CSS; document.head.appendChild(s); }
  const art = (stem, cls) => `<img class="${cls || ''}" src="${M.ART}${stem}@3x.png" srcset="${M.ART}${stem}@1x.png 1x, ${M.ART}${stem}@2x.png 2x, ${M.ART}${stem}@3x.png 3x" alt="" draggable="false" decoding="async">`;
  const tileImg = (sp, g) => `<img src="${M.ART}fishgrade_${sp}_${g}@3x.webp" srcset="${M.ART}fishgrade_${sp}_${g}@2x.webp 2x, ${M.ART}fishgrade_${sp}_${g}@3x.webp 3x" alt="" draggable="false" decoding="async">`;
  const nOf = (q) => Math.max(1, Math.floor(+q.n || 1));
  // ---- data: the species on the stringer (FishFood.groups order = the species table), and one species' count per grade
  const gradeIds = () => FISH_FOOD.GRADES.map((g) => g.id), gradeName = (g) => (FISH_FOOD.GRADES.find((x) => x.id === g) || {}).name || g;
  function groups() { const F = FF(); return F ? F.groups() : []; }
  function counts(sp) { const F = FF(), c = {}; for (const g of gradeIds()) c[g] = 0; if (F) for (const q of F.list(sp)) if (c[q.g] != null) c[q.g] += nOf(q); return gradeIds().map((g) => c[g]); }
  const siteName = (sp) => { const F = FF(), d = F && F.SP[sp], s = d && FISH_FOOD.SITES[d.site]; return s ? (M.SITE_NAMES[s.site] || (typeof JOURNAL !== 'undefined' && JOURNAL.SITE_NAMES[s.site]) || s.name) : ''; };
  const rarityOf = (sp) => { const F = FF(), d = F && F.SP[sp]; return d && FISH_FOOD.RARITY[d.rarity] ? d.rarity : 'common'; };
  const rarName = (sp) => FISH_FOOD.RARITY[rarityOf(sp)].short;
  // ---- parts
  const med = (n, cls) => `<b class="md${n >= 10 ? ' n2' : ''}${cls ? ' ' + cls : ''}">${n}</b>`;
  const tiles = (sp, cn) => gradeIds().map((g, i) => `<span class="tg${cn[i] ? '' : ' z'}" style="left:${R.tileX + i * R.tileW}px">${tileImg(sp, g)}${med(cn[i])}</span>`).join('');
  const header = (title, sub, back) => `<div class="hd card${back ? ' bk' : ''}">${back ? `<button class="x bk" data-st="back" aria-label="${X.back}">‹</button>` : `<button class="x cl" data-st="close" aria-label="${X.close}"></button>`}<h2>${esc(title)}</h2><div class="sub">${esc(sub)}</div></div>`;
  function listHTML() { const G = groups(), n = G.reduce((a, g) => a + g.n, 0);
    const rows = G.map((g) => { const cn = counts(g.sp), nm = g.name;
      return `<button class="rw" data-st="sp" data-sp="${g.sp}">${art(`fish_${g.sp}`, 'ic')}<span class="nr"><b class="nm">${esc(nm)}</b><i class="rc r-${rarityOf(g.sp)}">${esc(rarName(g.sp))}</i></span><span class="st">${esc(siteName(g.sp))}</span><span class="ct">${fmt(X.fish, { n: g.n })}</span>${tiles(g.sp, cn)}</button>`; }).join('');
    return `${header(X.title, fmt(X.sub, { s: G.length, n }))}<div class="pl">${fmt(X.plaque, { n })}</div>${rows}`; }
  function barHTML(cn) { const tot = Math.max(1, cn.reduce((a, v) => a + v, 0)), W = M.SIZE.barW; let used = 0; const segs = gradeIds().map((g, i) => ({ g, c: cn[i] })).filter((s) => s.c);
    return segs.map((s, i) => { const w = i === segs.length - 1 ? W - used : Math.round(W * s.c / tot); used += w; return `<i class="g-${s.g}" style="width:${w}px">${s.c}</i>`; }).join(''); }
  function detailHTML(sp) { const F = FF(), d = F.SP[sp], cn = counts(sp), n = cn.reduce((a, v) => a + v, 0), others = groups().filter((g) => g.sp !== sp);
    const rows = Math.ceil(others.length / O.cols), oh = O.topPad + (rows - 1) * O.rowStep + O.endPad;
    const og = others.map((g, k) => { const r = Math.floor(k / O.cols), c = k % O.cols; return `<button class="og" data-st="sp" data-sp="${g.sp}" style="left:${O.x + c * O.colStep}px;top:${O.topPad + r * O.rowStep}px"><span class="wl">${art(`fish_${g.sp}`)}</span>${med(g.n)}<span class="lb">${esc(g.name)}</span></button>`; }).join('');
    return `${header(d.name, fmt(X.detailSub, { site: siteName(sp), n }), true)}`
      + `<div class="hero">${art(`fish_${sp}_big`, 'art')}<i class="rc r-${rarityOf(sp)}">${esc(rarName(sp))}</i></div>`
      + `<div class="card sec bs"><h3>${X.bySize}</h3><div class="s">${X.bySizeSub}</div>${tiles(sp, cn)}<div class="gb">${barHTML(cn)}</div><div class="nt">${X.rarer}</div></div>`
      + `<div class="card sec rec"><h3>${X.records}</h3><div class="s">${X.recordsSub}</div><button class="gh" data-st="book" data-sp="${sp}">${X.openBook}</button></div>`
      + (others.length ? `<div class="card sec ot" style="height:${oh}px"><h3>${X.other}</h3>${og}</div>` : ''); }
  function html() { const F = FF(); if (!F) return ''; if (P.sp && F.SP[P.sp] && counts(P.sp).some((c) => c)) return detailHTML(P.sp); P.sp = null; return listHTML(); }
  // ---- the overlay
  function build() { css(); if (el && el.isConnected) return el; el = document.createElement('div'); el.id = 'strMenu'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', X.title);
    el.innerHTML = '<div class="dim" data-st="close"></div><div class="pn"><div class="sc"></div></div>'; document.body.appendChild(el);
    el.addEventListener('click', onClick); return el; }
  function place() { const t = document.getElementById('top'), top = t ? Math.round(t.getBoundingClientRect().bottom) : 53; el.style.top = top + 'px'; }
  function draw() { if (!P.on || !el) return; const sc = el.querySelector('.sc'), y = sc.scrollTop; sc.innerHTML = html(); sc.scrollTop = y; }
  function open(sp) { if (typeof document === 'undefined') return false; build(); P.on = true; P.sp = sp && FF() && FF().SP[sp] ? sp : null; place(); el.classList.add('on'); el.querySelector('.sc').scrollTop = 0; draw(); fire('open'); return true; }
  function close() { if (!P.on) return false; P.on = false; P.sp = null; if (el) { el.classList.remove('on'); el.querySelector('.sc').innerHTML = ''; } fire('close'); return true; }
  function pick(sp) { P.sp = sp || null; draw(); if (el) el.querySelector('.sc').scrollTop = 0; fire('page'); }
  function onClick(e) { const t = e.target.closest('[data-st]'); if (!t) return; e.stopPropagation(); const a = t.dataset.st;
    if (a === 'close') return close(); if (a === 'back') return pick(null); if (a === 'sp') return pick(t.dataset.sp);
    if (a === 'book') { const sp = t.dataset.sp; close(); if (typeof Journal !== 'undefined' && typeof setTab === 'function') { Journal.entry(sp); setTab('beasts'); } } }
  if (FF() && FF().on) FF().on((ev) => { if (ev === 'catch' || ev === 'process' || ev === 'cook') draw(); });
  return { open, close, draw, pick, html, counts, get state() { return P; }, get el() { return el; } };
})();
