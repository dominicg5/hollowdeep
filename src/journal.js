/* ---------- THE JOURNAL (Art's Journal v2 + Fish Book v2 sheets, approved by Dominic 4 Dec 2026). The Beasts tab is now the Journal tab:
   a home page with two book covers (the Beast Book and the Fish Book) and a "Latest in the Fish Book" card. The Beast Book is src/beasts/book.js, unchanged:
   the Journal just shows BeastBook.html() while it is open. Re-tapping the Journal tab goes back to the Journal home (an iOS tab bar pops to its root).
   The Fish Book: a 4-column grid of all 24 fish. A caught fish shows its art, name, record weight, grade pill and world rank; an uncaught fish stays hidden
   (a black silhouette, "???", "Not caught yet"). A caught fish opens its entry: the record panel, the five grade ranges with the record marker, and the world top 3.
   There is no leaderboard backend yet: every world rank reads "World –" and the top-3 card shows its empty state (JOURNAL.LEADERBOARD is the hook).
   Data: FishFood (src/fish_food.js): rec[sp] = the heaviest catch, seen[sp] = catch count + first-catch time. Numbers + labels: JOURNAL (src/journal_data.js).
   API: Journal.html() (the tab's view), open('home' | 'beast' | 'fish'), entry(sp), home(), stats(), get book, get sp; events: window 'hd:journal' { why: 'page' }. ---------- */
const JOURNAL_CSS = (() => { const J = JOURNAL, SER = 'Georgia,Gelasio,"Iowan Old Style",serif', SAN = '"Noto Sans",system-ui,-apple-system,"Segoe UI",sans-serif', T = J.TILE, C = J.COVER;
  const pill = Object.entries(J.GRADE_STYLE).map(([g, s]) => `#jnBook .gp.g-${g}{background:linear-gradient(${s.fill},${s.fill2});color:${s.ink};box-shadow:0 .5px 1px rgba(0,0,0,.31),0 0 0 .5px ${s.ring}${s.gild ? ',0 0 0 1px rgba(176,130,48,.78)' : ''}}`
    + `#jnBook .gbar i.g-${g}{background:linear-gradient(${s.fill},${s.fill2})}`).join('\n');
  return `
#jnBook{max-width:366px;margin:0 auto;color:#33200f;font:13px ${SAN};font-variant-numeric:lining-nums;-webkit-user-select:none;user-select:none}
#jnBook button{font:inherit;color:inherit;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:left}
#jnBook .jnP{position:relative;padding:13px 13px 16px;min-height:calc(100dvh - 166px);box-sizing:border-box}
#jnBook .jnP::before{content:'';position:absolute;inset:0;border-radius:14px;background:#844e24}
#jnBook .jnP::after{content:'';position:absolute;inset:0;border:24px solid transparent;border-image:url(assets/ui/kit_leather.webp) 62 fill / 24px stretch;pointer-events:none}
#jnBook .jnP>*{position:relative;z-index:1}
#jnBook .card{border-radius:8px;background:linear-gradient(#fcf4e2,#f4e8ce);box-shadow:0 1.5px 3px rgba(0,0,0,.31),0 0 0 .5px #b49664,inset 0 1px 0 rgba(255,255,255,.31)}
#jnBook .hd{position:relative;height:48px;border-radius:9px;background:linear-gradient(#faf0da,#ecdcbe)}
#jnBook .hd h2{position:absolute;left:12px;top:5px;margin:0;font:700 18px/24px ${SER};color:#33200f;white-space:nowrap}
#jnBook .hd .sub{position:absolute;left:12px;top:25px;font:400 11.5px/16px ${SAN};color:#5a3c20;white-space:nowrap}
#jnBook .hd.bk h2,#jnBook .hd.bk .sub{left:44px}
#jnBook .hd .jnX{min-width:0;min-height:0;padding:0;position:absolute;left:10px;top:15px;width:26px;height:26px;border-radius:50%;background:radial-gradient(circle at 50% 46%,#f7ead0 0 50%,#6e4a1c 53%,#f0cd82 60%,#b07a34 76%,#5e3c14 100%);box-shadow:0 2px 4px rgba(0,0,0,.45);color:#3a2412;font:700 20px/24px ${SER};text-align:center}
/* the Journal home: two book covers */
#jnBook .books{display:flex;gap:33px;margin:22px 0 0 -1px}
#jnBook .cv{position:relative;flex:none;width:${C.w}px;height:clamp(${C.minH}px,calc(100dvh - ${C.reserve}px),${C.h}px);border-radius:9px;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}
#jnBook .cv .lth{position:absolute;inset:0;border:24px solid transparent;border-image-slice:62 fill;border-image-width:24px;border-image-repeat:stretch}
#jnBook .cv.beast .lth{border-image-source:url(${J.ART}cover_leather_beast.webp)}#jnBook .cv.fish .lth{border-image-source:url(${J.ART}cover_leather_fish.webp)}
#jnBook .cv::before{content:'';position:absolute;inset:8px;border-radius:5px;border:1px solid rgba(40,20,8,.55)}
#jnBook .cv::after{content:'';position:absolute;left:5px;top:12px;bottom:12px;width:8px;background:linear-gradient(90deg,rgba(40,20,8,.31) 0 6px,transparent 6px 6.5px,rgba(214,160,92,.63) 6.5px 7.5px,transparent 7.5px)}
#jnBook .em{position:absolute;left:calc(55% - ${C.emblem / 2}px);top:calc(36% - ${C.emblem / 2}px);width:${C.emblem}px;height:${C.emblem}px;border-radius:50%;box-shadow:0 0 0 .75px #b07a34,0 0 0 1.5px #f0cd82,0 0 0 2px #6e4a1c,0 2px 4px rgba(0,0,0,.67);display:flex;align-items:center;justify-content:center}
#jnBook .em img{width:${C.icon}px;height:${C.icon}px;object-fit:contain;margin-top:-2px}
${Object.entries(J.COVER_EMBLEM).map(([k, e]) => `#jnBook .cv.${k} .em{background:radial-gradient(circle ${C.emblem / 2}px at 50% 47%,${e.hi},${e.lo})}`).join('')}
#jnBook .cv .tl,#jnBook .cv .cs,#jnBook .cv .op{position:absolute;left:15px;right:0;text-align:center;white-space:nowrap;transform:translateY(-50%)}
#jnBook .cv .tl{top:${C.ty * 100}%;font:700 16px/20px ${SER};color:#f3e4c2;text-shadow:0 1px 0 rgba(0,0,0,.55)}
#jnBook .cv .cs{top:${C.sy * 100}%;font:500 11px/15px ${SAN};color:#e6d2aa}
#jnBook .cv .op{top:${C.oy * 100}%;font:italic 500 11px/15px ${SER};color:#ffd36a}
#jnBook .lt{display:block;width:100%;height:75px;margin-top:20px;position:relative}
#jnBook .lt h3{position:absolute;left:12px;top:5px;margin:0;font:700 14px/20px ${SER};color:#33200f}
#jnBook .lt img{position:absolute;left:10px;top:27px;width:36px;height:36px;object-fit:contain}
#jnBook .lt b{position:absolute;left:55px;top:29px;font:700 14px/20px ${SER};color:#33200f;white-space:nowrap}
#jnBook .lt span{position:absolute;left:55px;top:45px;font:400 11px/15px ${SAN};color:#5a3c20;white-space:nowrap}
#jnBook .lt.none b{left:12px}#jnBook .lt.none span{left:12px}
/* the Fish Book grid */
#jnBook .grid{display:grid;grid-template-columns:repeat(${J.COLS},1fr);gap:${T.gap}px;margin:11px -2px 0}
#jnBook .tl2{position:relative;height:${T.h}px;border-radius:7px;background:radial-gradient(90px 102px at 50% 38%,#3f2716,#22130a);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2px #a76d33,0 0 0 3px #4e2d12,0 1px 0 3px rgba(255,222,170,.28);text-align:center;color:#f3e4c2}
#jnBook .tl2.c{background:radial-gradient(90px 102px at 50% 38%,#3e2816,#1c100a)}
#jnBook .tl2.glow{box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2px #c8963c,0 0 0 3px #4e2d12,0 1px 0 3px rgba(255,222,170,.28),0 0 7px 1.5px rgba(180,50,40,.7)}
#jnBook .tl2 .ic{position:absolute;left:calc(50% - ${T.icon / 2}px);top:2px;width:${T.icon}px;height:${T.icon}px}
#jnBook .tl2.u .ic{filter:brightness(0) drop-shadow(0 0 .6px rgba(255,225,170,.95)) drop-shadow(0 0 2.5px rgba(255,225,170,.4))}
#jnBook .tl2 .nm,#jnBook .tl2 .lb,#jnBook .tl2 .wr,#jnBook .tl2 .q,#jnBook .tl2 .nc{position:absolute;left:0;right:0;white-space:nowrap;transform:translateY(-50%)}
#jnBook .tl2 .nm{top:54px;font:700 11.5px/14px ${SER};color:#f3e4c2;text-shadow:0 1px 0 rgba(0,0,0,.59)}
#jnBook .tl2 .lb{top:66px;font:600 11px/14px ${SAN};color:#f0e0bc}
#jnBook .tl2 .gp{position:absolute;left:50%;top:73px;transform:translateX(-50%)}
#jnBook .tl2 .wr{top:97px;font:700 10.5px/14px ${SAN};color:#ffd36a}
#jnBook .tl2 .q{top:60px;font:700 14px/18px ${SER};color:#bea480;text-shadow:0 1px 0 rgba(0,0,0,.59)}
#jnBook .tl2 .nc{top:75px;font:500 10px/13px ${SAN};color:#a08c6e}
#jnBook .gp{display:inline-block;height:13px;padding:0 9px;border-radius:6.5px;font:700 10px/13.5px ${SAN};white-space:nowrap;font-style:normal}
#jnBook .gp.big{height:15px;border-radius:7.5px;line-height:15.5px}
${pill}
/* a fish entry */
#jnBook .hero{position:relative;height:145px;margin-top:10px;border-radius:7px;background:radial-gradient(340px 145px at 50% 38%,#322010,#140c08);box-shadow:inset 0 3px 6px rgba(0,0,0,.65),0 0 0 2.5px #c8963c,0 0 0 3.5px #4e2d12,0 1px 0 3.5px rgba(255,222,170,.28),0 0 9px 2px rgba(200,150,50,.59)}
#jnBook .hero .art{position:absolute;left:7px;top:10px;width:${J.HERO_ICON}px;height:${J.HERO_ICON}px}
#jnBook .hero .bdg{position:absolute;left:150px;top:13px;height:${J.BADGE_H}px;width:auto}
#jnBook .hero .rl,#jnBook .hero .w,#jnBook .hero .dt,#jnBook .hero .wr{position:absolute;left:155px;white-space:nowrap;transform:translateY(-50%)}
#jnBook .hero .rl{top:59px;font:500 11.5px/15px ${SAN};color:#e6d2aa}
#jnBook .hero .w{top:77px;font:700 24px/28px ${SER};color:#f3e4c2;text-shadow:0 1px 0 rgba(0,0,0,.63)}
#jnBook .hero .dt{top:96px;font:400 11px/15px ${SAN};color:#dcc8a0}
#jnBook .hero .wr{top:113px;font:700 17px/22px ${SER};color:#ffd36a}
#jnBook .rg{position:relative;height:150px;margin-top:12px}
#jnBook .rg h3,#jnBook .wl h3{position:absolute;left:12px;top:4px;margin:0;font:700 13.5px/20px ${SER};color:#33200f;white-space:nowrap}
#jnBook .wl h3{font-size:14px}
#jnBook .rg .s,#jnBook .wl .s{position:absolute;left:12px;top:20px;font:400 10.5px/14px ${SAN};color:#5a3c20;white-space:nowrap}
#jnBook .rg .col{position:absolute;top:42px;width:64px}
#jnBook .rg .col .r{position:absolute;left:0;top:26px;transform:translateY(-50%);font:700 11.5px/15px ${SAN};color:#33200f;white-space:nowrap}
#jnBook .rg .col .p{position:absolute;left:0;top:40px;transform:translateY(-50%);font:400 10.5px/14px ${SAN};color:#5a3c20;white-space:nowrap}
#jnBook .gbar{position:absolute;left:12px;top:110px;width:316px;height:11px;margin:0;border-radius:5.5px;overflow:hidden;background:rgba(60,40,16,.24);display:flex}
#jnBook .gbar i{display:block;flex:none;height:100%;border-radius:0;transition:none;box-shadow:inset 1px 0 0 rgba(255,255,255,.55)}#jnBook .gbar i:first-child{box-shadow:none}
#jnBook .mk{position:absolute;top:122px;width:0;height:0;margin-left:-4px;border:4px solid transparent;border-top:0;border-bottom:6px solid #3c220a}
#jnBook .mkl{position:absolute;top:134px;transform:translateY(-50%);font:700 10.5px/14px ${SAN};color:#33200f;white-space:nowrap}
#jnBook .wl{position:relative;margin-top:16px;padding-bottom:14px}
#jnBook .wl .rows{padding:38px 10px 0}
#jnBook .wl .row{position:relative;height:44px;margin-bottom:4px;border-radius:7px;background:linear-gradient(#f8eed8,#f0e6d0);box-shadow:0 1.5px 3px rgba(0,0,0,.31),0 0 0 .5px #b49664,inset 0 1px 0 rgba(255,255,255,.31)}
#jnBook .wl .row.you{background:linear-gradient(#fff4d2,#f7ecca);box-shadow:0 1.5px 3px rgba(0,0,0,.31),0 0 0 .5px #c49428,inset 0 1px 0 rgba(255,255,255,.31)}
#jnBook .wl .row .rk{position:absolute;left:11px;top:22px;transform:translateY(-50%);font:700 18px/22px ${SER};color:#33200f}#jnBook .wl .row .rk.r1{color:#966206}
#jnBook .wl .row b{position:absolute;left:50px;top:14px;transform:translateY(-50%);font:700 14px/18px ${SER};color:#33200f;white-space:nowrap}
#jnBook .wl .row span{position:absolute;left:50px;top:30px;transform:translateY(-50%);font:500 12px/16px ${SAN};color:#5a3c20;white-space:nowrap}
#jnBook .wl .row img{position:absolute;right:9px;top:11px;height:22px;width:auto}
#jnBook .wl .row.soon .rk{color:#8a6a48}#jnBook .wl .row.soon span{font-size:11px;font-weight:400}
#jnBook .wl .ft{margin:8px 12px 0;font:500 11px/15px ${SAN};color:#33200f;white-space:nowrap}
nav#tabs .tabi.jn{height:31px;margin:-3px 0 -2px}
`; })();
const Journal = (() => {
  const J = JOURNAL, X = J.TEXT, FF = () => (typeof FishFood !== 'undefined' ? FishFood : null);
  const P = { book: 'home', sp: null };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const sub = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));
  const fire = (why, d) => { try { window.dispatchEvent(new CustomEvent('hd:journal', { detail: Object.assign({ why }, d || {}) })); } catch (e) {} };
  function css() { if (typeof document === 'undefined' || document.getElementById('jnCss')) return; const s = document.createElement('style'); s.id = 'jnCss'; s.textContent = JOURNAL_CSS; document.head.appendChild(s); }
  // a 3x-default image with a 1x/2x/3x srcset (Art's exports)
  const src3 = (stem) => `src="${J.ART}${stem}@3x.png" srcset="${J.ART}${stem}@1x.png 1x, ${J.ART}${stem}@2x.png 2x, ${J.ART}${stem}@3x.png 3x"`;
  const img = (stem, cls) => `<img class="${cls || ''}" ${src3(stem)} alt="" draggable="false" decoding="async">`;
  // ---- data ----
  const species = () => { const F = FF(); return F ? F.ids.map((id) => F.SP[id]) : []; };
  const rec = (sp) => { const F = FF(); return F && F.record ? F.record(sp) : null; };
  const siteName = (sp) => { const F = FF(), d = F && F.SP[sp], s = d && FISH_FOOD.SITES[d.site]; return s ? (J.SITE_NAMES[s.site] || s.name) : ''; };
  const rarityName = (sp) => { const F = FF(), d = F && F.SP[sp]; return d && FISH_FOOD.RARITY[d.rarity] ? FISH_FOOD.RARITY[d.rarity].name : ''; };
  const gradeName = (g) => { const q = FISH_FOOD.GRADES.find((x) => x.id === g); return q ? q.name : g; };
  function stats() { const L = species(), caught = L.filter((d) => rec(d.id)); let latest = null; for (const d of caught) { const r = rec(d.id); if (!latest || (r.at || 0) > (latest.r.at || 0)) latest = { sp: d.id, r }; } return { n: caught.length, t: L.length, latest }; }
  // the world rank: no backend yet, so always the dash (JOURNAL.LEADERBOARD is where a backend's answer would plug in)
  const LB = () => (J.LEADERBOARD && typeof J.LEADERBOARD === 'object' ? J.LEADERBOARD : null);
  const worldOf = (sp) => { const b = LB(), r = b && b[sp] && b[sp].you; return r ? sub(X.world, { n: r }) : X.worldNone; };
  // weights (Art's weight grades v2): a record shows two decimals below 10 lb and one at 10 lb and above; range cut-offs two decimals below 10, one above (trailing zeros dropped)
  const WD = J.WEIGHT || {}, lb = (w) => (+w).toFixed(w < 10 ? (WD.recBelow10 != null ? WD.recBelow10 : 2) : (WD.recAbove != null ? WD.recAbove : 1)) + ' lb';
  const rhe = (v, d) => { const e = v.toFixed(d + 40), tail = e.slice(e.indexOf('.') + 1 + d); if (/^50*$/.test(tail)) { const lo = +v.toFixed(d + 1).slice(0, -1), k = 10 ** d, f = Math.round(lo * k); return (f % 2 === 0 ? f : f + 1) / k; } return +v.toFixed(d); }; // exact ties to even, as in Art's table (Python round)
  const one = (v) => String(rhe(+v, v < 10 ? (WD.cutBelow10 != null ? WD.cutBelow10 : 2) : (WD.cutAbove != null ? WD.cutAbove : 1)));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = (t) => { try { const p = {}; for (const q of new Intl.DateTimeFormat('en-US', { timeZone: FISH_FOOD.DAY_TZ || 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date(t))) p[q.type] = q.value; return `${+p.day} ${MON[+p.month - 1]} ${p.year}`; } catch (e) { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; } };
  // the five grade bands of one species, read from FISH_FOOD (species min / max + GRADES cut points and portions: Art's weight grades v2, the same table the roll uses)
  function bands(sp) { const d = FF().SP[sp], span = d.max - d.min; let lo = 0; return FISH_FOOD.GRADES.map((g) => { const hi = Math.min(1, g.below); const b = { id: g.id, name: g.name, portions: g.portions, lo: d.min + span * lo, hi: d.min + span * hi, t0: lo, t1: hi }; lo = hi; return b; }); }
  // ---- pages ----
  const header = (title, subTxt, back) => `<div class="hd card${back ? ' bk' : ''}">${back ? `<button class="jnX" data-jn="${back}" aria-label="${X.back}">‹</button>` : ''}<h2>${esc(title)}</h2><div class="sub">${esc(subTxt)}</div></div>`;
  function homeHTML() { const s = stats(), bt = typeof BeastBook !== 'undefined' && BeastBook.totals ? BeastBook.totals() : null, BX = typeof BEAST_BOOK !== 'undefined' ? BEAST_BOOK : null;
    const beastCnt = bt && BX ? sub(BX.TEXT.captured, { n: bt.cap, t: bt.n }) : '', fishCnt = sub(X.fishCaught, { n: s.n, t: s.t });
    const emb = (k) => { const e = J.COVER_EMBLEM[k]; return k === 'beast' ? `<img src="${BX ? BX.ICON.replace('{id}', e.icon) : ''}" alt="" draggable="false">` : img(`fish_${e.icon}_big`); };
    const cover = (k, title, cnt) => `<button class="cv ${k}" data-jn="${k}"><span class="lth"></span><span class="em">${emb(k)}</span><span class="tl">${title}</span><span class="cs">${esc(cnt)}</span><span class="op">${X.open}</span></button>`;
    const L = s.latest, lt = L ? `<button class="lt card" data-jn="entry" data-sp="${L.sp}"><h3>${X.latest}</h3>${img(`fish_${L.sp}`)}<b>${esc(FF().SP[L.sp].name)} · ${lb(L.r.w)}</b><span>${worldOf(L.sp)} · ${day(L.r.at)}</span></button>`
      : `<div class="lt card none"><h3>${X.latest}</h3><b>${X.latestNone}</b><span>${X.latestNoneSub}</span></div>`;
    return `<div class="jnP" data-page="home">${header(X.title, X.sub)}<div class="books">${cover('beast', X.beastBook, beastCnt)}${cover('fish', X.fishBook, fishCnt)}</div>${lt}</div>`; }
  function tileHTML(d) { const r = rec(d.id);
    if (!r) return `<button class="tl2 u" data-jn="unseen" data-sp="${d.id}" aria-label="${X.notCaught}">${img(`fish_${d.id}`, 'ic')}<span class="q">${X.unknown}</span><span class="nc">${X.notCaught}</span></button>`;
    const st = J.GRADE_STYLE[r.g] || {};
    return `<button class="tl2 c${st.glow ? ' glow' : ''}" data-jn="entry" data-sp="${d.id}">${img(`fish_${d.id}`, 'ic')}<span class="nm">${esc(d.name)}</span><span class="lb">${lb(r.w)}</span><i class="gp g-${r.g}">${esc(gradeName(r.g))}</i><span class="wr">${worldOf(d.id)}</span></button>`; }
  function fishHTML() { const s = stats();
    return `<div class="jnP" data-page="fish">${header(X.fishBook, sub(X.fishSub, { n: s.n, t: s.t }), 'home')}<div class="grid">${species().map(tileHTML).join('')}</div></div>`; }
  function entryHTML(sp) { const F = FF(), d = F.SP[sp], r = rec(sp); if (!r) return fishHTML();
    const B = bands(sp), mode = X.modes[r.m] || X.modes.active;
    const hero = `<div class="hero">${img(`fish_${sp}_big`, 'art')}${img(`badge_hero_${r.g}`, 'bdg')}<span class="rl">${X.record}</span><span class="w">${lb(r.w)}</span><span class="dt">${day(r.at)} · ${mode}</span><span class="wr">${worldOf(sp)}</span></div>`;
    // the bar: each grade's share, at least BAR_MIN px, scaled back to the bar width (Art's sheet), the marker at the record's place inside its grade
    const BW = 316, raw = B.map((b) => Math.max((J.BAR_SHARE[b.id] || 0) * BW, J.BAR_MIN)), k = BW / raw.reduce((a, v) => a + v, 0), W = raw.map((v) => Math.floor(v * k));
    const t = Math.max(0, Math.min(1, (r.w - d.min) / Math.max(1e-9, d.max - d.min))), gi = Math.max(0, B.findIndex((b) => b.id === r.g)), g = B[gi];
    const x0 = W.slice(0, gi).reduce((a, v) => a + v, 0), f = Math.max(0.15, Math.min(0.85, (t - g.t0) / Math.max(1e-9, g.t1 - g.t0))), mx = 12 + x0 + W[gi] * f;
    const lab = mx > 90 ? `right:${(340 - mx + 5).toFixed(1)}px` : `left:${(mx + 7).toFixed(1)}px`;
    const cols = B.map((b, i) => `<div class="col" style="left:${8 + i * 64}px"><i class="gp big g-${b.id}">${esc(b.name)}</i><span class="r">${one(b.lo)}–${one(b.hi)}</span><span class="p">${sub(b.portions === 1 ? X.portion : X.portions, { n: b.portions })}</span></div>`).join('');
    const rg = `<div class="rg card"><h3>${X.ranges}</h3><div class="s">${esc(sub(X.rangesSub, { name: d.name, min: +d.min, max: +d.max }))}</div>${cols}<div class="gbar">${B.map((b, i) => `<i class="g-${b.id}" style="width:${W[i]}px"></i>`).join('')}</div>`
      + `<i class="mk" style="left:${mx.toFixed(1)}px"></i><span class="mkl" style="${lab}">${X.yourRecord}</span></div>`;
    const b = LB(), top = b && b[sp] && Array.isArray(b[sp].top) ? b[sp].top.slice(0, 3) : null;
    const rows = top && top.length ? top.map((q, i) => `<div class="row${q.you ? ' you' : ''}"><span class="rk${i === 0 ? ' r1' : ''}">#${i + 1}</span><b>${esc(q.name)}</b><span>${lb(q.w)}</span>${q.g ? img(`grade_badge_${q.g}`) : ''}</div>`).join('')
      : `<div class="row soon"><span class="rk">–</span><b>${X.soon}</b><span>${X.soonSub}</span></div>`;
    const wl = `<div class="wl card"><h3>${esc(sub(X.worldTitle, { name: d.name }))}</h3><div class="s">${X.worldSub}</div><div class="rows">${rows}</div><div class="ft">${X.yourRank}&nbsp; ${worldOf(sp)}</div></div>`;
    return `<div class="jnP" data-page="entry" data-sp="${sp}">${header(d.name, sub(X.entrySub, { r: rarityName(sp), site: siteName(sp) }), 'fish')}${hero}${rg}${wl}</div>`; }
  function html() { css(); if (P.book === 'beast') return typeof BeastBook !== 'undefined' ? BeastBook.html() : '';
    let h; if (P.book === 'fish' && P.sp && FF() && FF().SP[P.sp] && rec(P.sp)) h = entryHTML(P.sp); else if (P.book === 'fish' && FF()) h = fishHTML(); else h = homeHTML();
    return `<div id="jnBook">${h.replace(/ · /g, '\u00a0 · \u00a0')}</div>`; } // (Art's sheets space the dots: two spaces either side)
  function rerender_() { if (typeof ui !== 'undefined' && ui.tab === 'beasts' && typeof rerender === 'function') rerender(true); }
  function go(book, sp) { P.book = book === 'beast' || book === 'fish' ? book : 'home'; P.sp = P.book === 'fish' && sp ? sp : null; rerender_(); if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0); fire('page', { book: P.book, sp: P.sp }); }
  function open(book) { if (book === 'beast' && typeof BeastBook !== 'undefined' && BeastBook.page !== 'cover') { P.book = 'beast'; P.sp = null; BeastBook.open('cover'); fire('page', { book: 'beast' }); return; } go(book); }
  const entry = (sp) => go('fish', sp), home = () => go('home');
  function onClick(e) { const t = e.target.closest('#jnBook [data-jn]'); if (!t) return; const a = t.dataset.jn;
    if (a === 'home' || a === 'beast' || a === 'fish') return open(a);
    if (a === 'entry') return entry(t.dataset.sp);
    if (a === 'unseen') { if (typeof toast === 'function') toast(X.notCaught); } }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', onClick);
    // re-tapping the Journal tab while it is open goes back to the Journal home (before ui.js's own tab handler re-renders)
    document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('nav#tabs [data-tab=beasts]'); if (t && typeof ui !== 'undefined' && ui.tab === 'beasts' && P.book !== 'home') { P.book = 'home'; P.sp = null; fire('page', { book: 'home' }); } }, true);
    if (document.head) css();
  }
  // the Beast Book's own navigation (BeastBook.open / detail, also from other screens) means the Beast Book is the open book
  if (typeof window !== 'undefined') window.addEventListener('hd:book', (e) => { if (e.detail && e.detail.why === 'page' && P.book !== 'beast') { P.book = 'beast'; P.sp = null; rerender_(); } });
  if (FF() && FF().on) FF().on((ev) => { if (ev === 'catch' && P.book !== 'beast') rerender_(); });
  return { html, open, entry, home, stats, bands, get book() { return P.book; }, get sp() { return P.sp; } };
})();
