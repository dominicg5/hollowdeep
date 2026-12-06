/* ---------- THE TETHER BEAST BOOK (Art's Beast book v2, Dominic approved 3 Dec 2026). The Beasts tab (in place of the Backpack tab; the Backpack stays one tap
   away: the map's round Bag button and the Character screen's Backpack button). Pages: the cover (4 marks + the 10 chapter rows; a back button returns to the Journal home, the same brass ‹ control as the chapter and species pages), one page per region chapter
   (bookmark strip, progress pills, the grid: unseen / seen / killed / captured, bosses in a double brass frame, chapter rewards - display only for now), a species
   page (stats at its best copy's level, kills, owned, the pity meter, Bind into Beast Knots + its confirm sheet), and the beast picker for the Character screen's
   three beast slots. Data + labels: BEAST_BOOK (src/beasts/book_data.js); every rule lives in Beasts (src/beasts/beasts.js). Placeholder portraits: the creature icons.
   BeastBook.html() (the tab's view), open(page), detail(id), bindSheet(id), picker(slot), close(); events: window 'hd:book' { why: 'page' | 'sheet' | 'bound' | 'pick' }. ---------- */
const BEAST_BOOK_CSS = (() => { const A = BEAST_BOOK.ART, SER = 'Georgia,"Iowan Old Style",serif'; return `
#bkBook{max-width:380px;margin:0 auto;color:#f3e4c2;font:13px ${SER};font-variant-numeric:lining-nums}
#bkBook .bkP{position:relative;border:20px solid transparent;border-image:url(assets/ui/kit_leather.webp) 62 fill / 20px stretch;border-radius:12px;padding:6px 6px 10px;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}
#bkBook .bkHd{display:flex;align-items:flex-start;gap:8px;min-height:48px}#bkBook .bkHd .t{flex:1;min-width:0}
#bkBook h2{margin:0;font:700 20px/1.15 ${SER};color:#2b1a10;text-shadow:0 1px 0 rgba(255,228,180,.35)}#bkBook .sub{margin-top:3px;font:12px ${SER};color:#5f4a33}
#bkBook .cnt{flex:none;display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:9px;background:linear-gradient(#fcf2da,#e6cfa0);box-shadow:0 0 0 1.5px #8a6234,0 2px 3px rgba(0,0,0,.4);color:#2a160a;font:700 13px ${SER};white-space:nowrap}
#bkBook .cnt img{width:20px;height:20px}
#bkBook .kX{flex:none;width:40px;height:40px;min-width:40px;border-radius:50%;border:0;background:radial-gradient(circle at 50% 46%,#f7ead0 0 50%,#6e4a1c 53%,#f0cd82 60%,#b07a34 76%,#5e3c14 100%);color:#3a2412;font:700 22px/40px ${SER};box-shadow:0 2px 4px rgba(0,0,0,.45);cursor:pointer;padding:0}
#bkBook .lab{font:700 12px ${SER};color:#6b4c2c;margin:10px 2px 6px}
#bkBook .well{border-radius:9px;background:linear-gradient(#3a2414,#26170c);box-shadow:0 0 0 2px #b88a46,0 0 0 3px #5e3c14,inset 0 2px 6px rgba(0,0,0,.6)}
#bkBook .cover{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center;padding-bottom:10px;border-bottom:1px solid rgba(95,66,38,.35)}
#bkBook .cover img{width:52px;height:52px}#bkBook .cover b{display:block;font:700 10px/1.2 ${SER};color:#5f4a33}#bkBook .cover i{display:block;font:700 12px ${SER};font-style:normal;color:#2b1a10}
#bkBook .rows{display:flex;flex-direction:column;gap:8px}
#bkBook .row{display:flex;align-items:center;gap:9px;width:100%;min-height:52px;padding:6px 8px;border:0;cursor:pointer;text-align:left;color:#f3e4c2;font:inherit}
#bkBook .emb{flex:none;width:34px;height:34px;border-radius:50%;background:#1d1008;box-shadow:0 0 0 1.5px #b88a46;display:flex;align-items:center;justify-content:center;font-size:17px}#bkBook .emb.dim{filter:grayscale(.8) brightness(.6)}
#bkBook .row .nm{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font:700 14px/1.2 ${SER};color:#f6e7c4;white-space:normal;overflow:hidden}/* (fresh player: a long chapter name wraps to a second line instead of '...') */#bkBook .row .pr{display:block;margin-top:2px;font:11px ${SER};color:#cdb592}
#bkBook .row .tx{flex:1;min-width:0}#bkBook .row .mk{flex:none;display:flex;gap:2px}#bkBook .row .mk img{width:19px;height:19px}#bkBook .row .ch{flex:none;font:700 20px ${SER};color:#e6cfa0}
#bkBook .strip{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:3px 3px 6px;margin:8px -2px 6px}#bkBook .strip::-webkit-scrollbar{display:none}
#bkBook .bm{flex:none;width:40px;height:46px;border:0;padding:3px 0 0;border-radius:8px;cursor:pointer;background:linear-gradient(#3a2414,#26170c);box-shadow:0 0 0 1.5px #b88a46,0 0 0 2.5px #5e3c14;display:flex;flex-direction:column;align-items:center;gap:2px;color:#f3e4c2;font:700 9px ${SER}}
#bkBook .bm .emb{width:24px;height:24px;font-size:12px}#bkBook .bm.on{background:linear-gradient(#fbf0d6,#e4cd9c);box-shadow:0 0 0 2px #2b1a10,0 2px 4px rgba(0,0,0,.4);color:#2b1a10}#bkBook .bm.on .dots i{background:#3a2414}
#bkBook .dots{display:flex;gap:2px}#bkBook .dots i{width:5px;height:5px;border-radius:50%;background:#6a5038}#bkBook .dots i.s{background:#f3e4c2}#bkBook .dots i.k{background:#e6b868}#bkBook .dots i.c{background:#a77ad8}
#bkBook .bm.cov img{width:22px;height:22px}
#bkBook .pills{display:flex;gap:6px;margin:4px 0 10px}#bkBook .pill{flex:1;display:flex;align-items:center;gap:4px;height:30px;padding:0 6px;font:700 11.5px ${SER};color:#f6e7c4;white-space:nowrap}#bkBook .pill img{width:20px;height:20px}
#bkBook .grid{display:grid;grid-template-columns:repeat(${BEAST_BOOK.COLS},1fr);gap:8px}
#bkBook .cell{position:relative;height:98px;border:0;padding:4px 2px 0;cursor:pointer;display:flex;flex-direction:column;align-items:center;color:#f6e7c4;font:inherit}
#bkBook .cell .pic{width:50px;height:46px;object-fit:contain;margin-top:2px}#bkBook .cell .n{font:700 10.5px/1.15 ${SER};text-align:center;min-height:24px;display:flex;align-items:center;padding:0 1px}
#bkBook .cell .q{margin-top:auto;margin-bottom:5px;display:inline-flex;align-items:center;gap:2px;height:16px;padding:0 5px;border-radius:5px;background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;font:700 10px ${SER}}
#bkBook .cell .q.sn{background:none;color:#cdb592;font-style:italic;font-weight:400}#bkBook .cell .q.cap{background:linear-gradient(#efe2ff,#cdb2f0);color:#3c1f62}
#bkBook .cell.unseen .pic{filter:brightness(0) drop-shadow(0 0 1px rgba(255,225,170,.85)) drop-shadow(0 0 4px rgba(255,225,170,.35))}#bkBook .cell.unseen .n{color:#9c8462}
#bkBook .cell.seen .pic{filter:grayscale(.72) brightness(.62)}#bkBook .cell.seen .n{color:#cdb592}
#bkBook .cell.dark:not(.unseen) .pic{filter:drop-shadow(0 0 1px rgba(255,225,170,.9)) drop-shadow(0 0 3px rgba(255,225,170,.45))}#bkBook .cell.dark.seen .pic{filter:grayscale(.72) brightness(.62) drop-shadow(0 0 1px rgba(255,225,170,.9))}
#bkBook .cell.captured{background:linear-gradient(#4a2a6e,#2c1846);box-shadow:0 0 0 2px #b28ce6,0 0 0 3px #3c1f62,inset 0 2px 6px rgba(0,0,0,.5)}
#bkBook .cell.boss{box-shadow:0 0 0 1.5px #f0cd82,0 0 0 3px #1d1008,0 0 0 5px #b88a46,0 0 0 6px #5e3c14,inset 0 2px 6px rgba(0,0,0,.6)}
#bkBook .cell.boss.captured{background:linear-gradient(#4a2a6e,#2c1846)}
#bkBook .cell .kb{position:absolute;right:-6px;top:-6px;width:22px;height:22px}#bkBook .cell .ore{position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:#1d1008;box-shadow:0 0 0 1px #b88a46;padding:1px}
#bkBook .cell .bp{position:absolute;left:50%;top:-7px;transform:translateX(-50%);padding:0 5px;border-radius:4px;background:linear-gradient(#f0cd82,#b07a34);color:#2a160a;font:700 8px/12px ${SER};box-shadow:0 0 0 1px #5e3c14}
#bkBook .rw{margin-top:14px;padding:8px 10px}#bkBook .rw h3{margin:0 0 6px;font:700 12px ${SER};color:#ccb894}#bkBook .rw h3 small{font-weight:400;font-style:italic;color:#a48a68}
#bkBook .rw .r{display:flex;align-items:center;gap:8px;padding:3px 0}#bkBook .rw .r img{width:24px;height:24px;flex:none}#bkBook .rw .r b{display:block;font:700 12px ${SER};color:#bea884}#bkBook .rw .r span{display:block;font:11px ${SER};color:#a48a68}
#bkBook .rw .r.on b{color:#f6e7c4}#bkBook .rw .r.on span{color:#ecdebe}
#bkBook .det{display:grid;grid-template-columns:150px 1fr;gap:9px;margin-top:6px}
#bkBook .big{position:relative;height:178px;display:flex;align-items:center;justify-content:center}#bkBook .big img.pic{width:120px;height:120px;object-fit:contain}
#bkBook .big.captured{background:linear-gradient(#4a2a6e,#2c1846);box-shadow:0 0 0 2px #b28ce6,0 0 0 3px #3c1f62,inset 0 2px 6px rgba(0,0,0,.5)}#bkBook .big.seen img.pic{filter:grayscale(.72) brightness(.62)}
#bkBook .big .kb{position:absolute;right:-8px;top:-8px;width:30px;height:30px}#bkBook .big .lvb{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);padding:1px 10px;border-radius:6px;background:linear-gradient(#efe2ff,#cdb2f0);color:#3c1f62;font:700 13px ${SER}}
#bkBook .stats{display:flex;flex-direction:column;gap:7px}#bkBook .role{align-self:flex-start;padding:3px 9px;border-radius:6px;font:700 13px ${SER};color:#f6e7c4}
#bkBook .sw{display:flex;justify-content:space-between;align-items:center;height:28px;padding:0 9px;font:700 12px ${SER};color:#d6c09a}#bkBook .sw b{font:700 15px ${SER};color:#f6e7c4}#bkBook .sw b.v{color:#cdb2f0}
#bkBook .duo{display:grid;grid-template-columns:150px 1fr;gap:9px;margin-top:9px}
#bkBook .pity{margin-top:12px}#bkBook .pity .h{display:flex;justify-content:space-between;align-items:baseline;font:700 12px ${SER};color:#2b1a10}#bkBook .pity .h small{font:400 10px ${SER};color:#4a3420}
#bkBook .bar{position:relative;height:18px;margin-top:4px;border-radius:9px;overflow:hidden}#bkBook .bar i{position:absolute;left:3px;top:3px;bottom:3px;border-radius:7px;background:linear-gradient(#b28ce6,#7a4cc0)}
#bkBook .bar u{position:absolute;top:3px;bottom:3px;width:1.5px;background:rgba(0,0,0,.55)}
#bkBook .bind{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;margin-top:18px;height:52px;padding:0 10px 0 16px;border-radius:14px;border:2px solid #f0cd82;background:linear-gradient(#d4583c,#a8322a);box-shadow:0 0 0 1.5px #5e3c14,0 3px 5px rgba(0,0,0,.45);color:#fff3df;font:700 15px ${SER};cursor:pointer}
#bkBook .bind .pl{display:inline-flex;align-items:center;gap:3px;padding:2px 7px;border-radius:7px;background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;font:700 13px ${SER}}#bkBook .bind .pl img{width:18px;height:18px}
#bkBook .bind:disabled{background:linear-gradient(#8a7a66,#6a5c4c);border-color:#a8977a;color:#ddd0bc;cursor:default}#bkBook .bind:disabled .pl{opacity:.6}
#bkBook .note{margin-top:6px;text-align:center;font:italic 12px ${SER};color:#4a3420}
#bkBook .row.pets{min-height:44px}#bkBook .row.pets .emb img{width:26px;height:26px;object-fit:contain;display:block;border-radius:50%}#bkBook .row.pets .mk{gap:4px}#bkBook .row.pets .mk img{width:28px;height:28px;object-fit:contain;display:block}
#bkBook .big .lvb.cm{background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;white-space:nowrap}#bkBook .big.pet img.pic{width:120px;height:120px}
#bkSheet{position:fixed;inset:0;z-index:72;display:none;background:rgba(10,6,2,.5)}#bkSheet.on{display:block}
#bkSheet .cs{position:absolute;left:12px;right:12px;max-width:420px;margin:0 auto;border-radius:16px;background:linear-gradient(#f8eed6,#efe0bd);box-shadow:0 0 0 2px #b0803e,0 10px 24px rgba(0,0,0,.55);color:#2b1a10;font:13px Georgia,serif;padding:14px 16px 16px;box-sizing:border-box}
#bkSheet .cs::before{content:'';position:absolute;inset:6px;border-radius:12px;border:1.2px dashed rgba(120,80,30,.45);pointer-events:none}
#bkSheet .cs.conf{top:28%}#bkSheet .cs.pick{bottom:84px;max-height:62%;display:flex;flex-direction:column}
#bkSheet h3{margin:2px 0 10px;text-align:center;font:700 18px Georgia,serif}#bkSheet .hr{height:1px;background:#a98454;margin:8px 0}
#bkSheet .it{display:flex;align-items:center;gap:12px;padding:4px 0}#bkSheet .ic{flex:none;width:58px;height:58px;border-radius:9px;background:linear-gradient(#3a2414,#26170c);box-shadow:0 0 0 2px #b88a46,0 0 0 3px #5e3c14;display:flex;align-items:center;justify-content:center}#bkSheet .ic img{width:48px;height:48px;object-fit:contain}
#bkSheet .it b{display:block;font:700 14px Georgia,serif}#bkSheet .it span{display:block;margin-top:4px;font:12px Georgia,serif;color:#5f4a33}
#bkSheet .pay{display:flex;align-items:center;gap:10px;margin:4px 0}#bkSheet .pay img{width:38px;height:38px}#bkSheet .pay b{display:block;font:700 22px Georgia,serif;color:#4a2a7a}#bkSheet .pay span{font:700 13px Georgia,serif}
#bkSheet .bal{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;margin:8px 0 12px;border-radius:9px;background:linear-gradient(#3a2414,#26170c);box-shadow:0 0 0 2px #b88a46;color:#f6e7c4;font:700 12.5px Georgia,serif}#bkSheet .bal img{width:22px;height:22px}#bkSheet .bal b{margin-left:auto;font:700 14px Georgia,serif}
#bkSheet .btns{display:flex;gap:12px}#bkSheet .btns button{flex:1;height:44px;border-radius:12px;font:700 15px Georgia,serif;cursor:pointer}
#bkSheet .b0{border:1.5px solid #8a6234;background:linear-gradient(#fdf6e4,#ead8b0);color:#2b1a10}#bkSheet .b1{border:1.5px solid #f0cd82;background:linear-gradient(#d4583c,#a8322a);color:#fff3df;box-shadow:0 0 0 1px #5e3c14}
#bkSheet .ph{display:flex;align-items:center;justify-content:space-between;padding-bottom:8px;border-bottom:1.5px solid #a98454}#bkSheet .ph h3{margin:0;text-align:left}
#bkSheet .ph .x{width:36px;height:36px;border-radius:50%;border:0;background:radial-gradient(circle at 50% 46%,#f7ead0 0 50%,#6e4a1c 53%,#f0cd82 60%,#b07a34 76%,#5e3c14 100%);font:700 17px Georgia,serif;color:#3a2412;cursor:pointer}
#bkSheet .lst{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch}
#bkSheet .pr{display:flex;align-items:center;gap:10px;min-height:58px;padding:4px 4px;border-bottom:1px solid rgba(122,90,46,.3)}#bkSheet .pr.on{background:rgba(240,205,130,.35);border-radius:8px}
#bkSheet .pr .ic{width:46px;height:46px}#bkSheet .pr .ic img{width:40px;height:40px}#bkSheet .pr .tx{flex:1;min-width:0}#bkSheet .pr b{display:block;font:700 15px Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bkSheet .pr span{display:flex;align-items:center;gap:6px;margin-top:3px;font:12px Georgia,serif;color:#5f4a33;white-space:nowrap}
#bkSheet .chip{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 6px;border-radius:6px;font:700 11px Georgia,serif}#bkSheet .chip.a{background:#e7dcfa;border:1px solid #9a7ad0;color:#4a2a7a}#bkSheet .chip.i{background:#e4f2ea;border:1px solid #7fae9f;color:#1e5a4e}#bkSheet .chip.f{background:#f6ecd4;border:1px solid #b9996a;color:#5f4a33}
#bkSheet .chip img{width:13px;height:13px}
#bkSheet .pb{flex:none;min-width:78px;height:36px;padding:0 12px;border-radius:10px;font:700 14px Georgia,serif;cursor:pointer;border:1.5px solid #f0cd82;background:linear-gradient(#3f8fd0,#1f5f9a);color:#fff;box-shadow:0 0 0 1px #1d3c5e}#bkSheet .pb.un{background:linear-gradient(#d4583c,#a8322a);box-shadow:0 0 0 1px #5e3c14}
#bkSheet .empty{padding:20px 6px;text-align:center;color:#5f4a33;font-style:italic}
#meEq .mePet.full .bkIc{position:absolute;left:12%;top:8%;width:76%;height:70%;object-fit:contain;pointer-events:none}
#meEq .mePet.full .bkKb{position:absolute;right:-5px;top:-5px;width:24px;height:24px;pointer-events:none}
#meEq .mePet.full .bkLv{position:absolute;right:4px;bottom:4px;padding:0 5px;border-radius:5px;background:linear-gradient(#fcf2da,#e6cfa0);color:#2a160a;font:700 11px/16px Georgia,serif;box-shadow:0 0 0 1px #8a6234;pointer-events:none}
nav#tabs .tabi.bk{width:30px;height:30px;object-fit:contain}
`; })();
const BeastBook = (() => {
  const Bk = BEAST_BOOK, X = Bk.TEXT, A = Bk.ART, B = () => Beasts;
  const P = { page: 'cover', sheet: null };
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const fmt = (n) => { n = Math.round(n || 0); return n >= 1e4 ? Math.round(n / 1e3) + 'k' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'k' : String(n); };
  const fmtN = (n) => Math.round(n || 0).toLocaleString('en-US');
  const sub = (t, o) => String(t).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ''));
  const fire = (why, d) => { try { window.dispatchEvent(new CustomEvent('hd:book', { detail: Object.assign({ why }, d || {}) })); } catch (e) {} };
  const icon = (id) => Bk.ICON.replace('{id}', encodeURIComponent(id));
  const art = (n) => `${A}${n}.webp`;
  const im = (src, cls) => `<img class="${cls || ''}" src="${src}" alt="" draggable="false">`;
  function css() { if (typeof document === 'undefined' || document.getElementById('bkCss')) return; const s = document.createElement('style'); s.id = 'bkCss'; s.textContent = BEAST_BOOK_CSS; document.head.appendChild(s); }
  const info = (id) => B().info(id) || { name: id, role: '', boss: false };
  const chapterOf = (id) => Bk.CHAPTERS.find((c) => c.ids.includes(id)) || null;
  // a chapter's progress: seen / killed / captured all count every species in the chapter, bosses included (the cover's bosses mark stays a sub-count of 3)
  function prog(c) { const st = (id) => B().status(id), regs = c.ids.filter((id) => !info(id).boss);
    const seen = c.ids.filter((id) => st(id) !== 'unseen').length, killed = c.ids.filter((id) => st(id) === 'killed' || st(id) === 'captured').length, cap = c.ids.filter((id) => st(id) === 'captured').length;
    return { seen, killed, cap, n: c.ids.length, regs: regs.length, stamp: seen === c.ids.length, knot: killed === c.ids.length, seal: cap === c.ids.length }; }
  function totals() { const ids = B().ids, st = (id) => B().status(id), regs = ids.filter((id) => !info(id).boss), boss = ids.filter((id) => info(id).boss);
    return { n: ids.length, seen: ids.filter((id) => st(id) !== 'unseen').length, killed: ids.filter((id) => st(id) === 'killed' || st(id) === 'captured').length, cap: ids.filter((id) => st(id) === 'captured').length, regs: regs.length, bosses: boss.filter((id) => st(id) === 'captured').length, nb: boss.length }; }
  const mark = (c, k, on) => im(art(on ? `mark_${c.n}_${k}` : `mark_${c.n}_off`), '');
  const BB = () => (typeof BeastBond !== 'undefined' ? BeastBond : null), bondBest = (id) => { const L = B().owned().filter((q) => q.id === id); return L.length && BB() ? L.reduce((a, q) => (BB().xpOf(q) > BB().xpOf(a) ? q : a), L[0]) : null; }; // (Tether Bond: the species page shows the most-raised copy)
  const best = (id) => { const L = B().owned().filter((q) => q.id === id); return L.length ? L.reduce((a, q) => (B().level(q) > B().level(a) ? q : a), L[0]) : null; };
  // ---- the Pets row + entry (starter pets from BEAST_PETS; their rows live outside S.beasts, PetView.petRow) ----
  const petRow = (id) => (typeof PetView !== 'undefined' && PetView.petRow ? PetView.petRow(id) : null), petIds = () => Bk.PETS.ids.filter((id) => petRow(id));
  function petsRowHTML() { const ids = petIds(); if (!ids.length) return '';
    return `<div class="lab">${X.pets}</div><div class="rows"><button class="row well pets" data-bk="pets" data-id="${ids[0]}" type="button"><span class="emb">${im(Bk.PETS.emblem)}</span><span class="tx"><span class="nm">${X.pets}</span></span><span class="mk">${ids.map((id) => im(icon(id))).join('')}</span><span class="ch">›</span></button></div>`; }
  function petHTML(id) { const q = petRow(id), d = info(id); if (!q) return coverHTML(); const L = B().level(q), S = B().stats(q, L);
    return `<div class="bkP" data-page="${Bk.PETS.page}${id}"><div class="bkHd"><div class="t"><h2>${esc(B().name(id))}</h2><div class="sub">${X.pets}</div></div><button class="kX" data-bk="cover" aria-label="${X.back}">‹</button></div>`
      + `<div class="det"><div class="big well pet">${im(icon(id), 'pic')}<span class="lvb cm">${sub(X.petCombat, { n: L })}</span>${BB() ? BB().starsHtml(BB().xpOf(q), { size: Bk.PETS.starSize }) : ''}</div>`
      + `<div class="stats"><span class="role well">${esc(X.roles[d.role] || d.role)}</span>${[['HP', S.hp], ['Str', S.str], ['Def', S.def], ['Acc', S.acc]].map(([a, v]) => `<div class="sw well">${a}<b>${v}</b></div>`).join('')}</div></div></div>`; }
  // ---- pages ----
  function coverHTML() { const t = totals(), of = { seen: [t.seen, t.n], killed: [t.killed, t.n], captured: [t.cap, t.n], bosses: [t.bosses, t.nb] };
    return `<div class="bkP" data-page="cover"><div class="bkHd"><div class="t"><h2>${X.title}</h2><div class="sub">${sub(X.sub, { k: t.killed, s: t.seen, n: t.n })}</div></div><span class="cnt">${im(art('knot'))}${sub(X.captured, { n: t.cap, t: t.n })}</span><button class="kX" data-bk="home" aria-label="${X.back}">‹</button></div>`
      + `<div class="lab">${X.cover}</div><div class="cover">` + Bk.COVER.map((m) => { const [a, b] = of[m.of], on = a >= b && b > 0; return `<div data-cover="${m.k}">${im(art(`cover_${m.k}_${on ? 'on' : 'off'}`))}<b>${esc(m.name)}</b><i>${a}/${b}</i></div>`; }).join('') + `</div>`
      + petsRowHTML() + `<div class="lab">${X.chapters}</div><div class="rows">` + Bk.CHAPTERS.map((c) => { const p = prog(c);
        return `<button class="row well" data-bk="ch" data-n="${c.n}"><span class="emb${p.seen ? '' : ' dim'}">${c.motif}</span><span class="tx"><span class="nm">${c.n}&nbsp; ${esc(c.name)}</span><span class="pr">${p.seen}/${p.n} seen · ${p.killed}/${p.n} killed · ${p.cap}/${p.n} captured</span></span>`
          + `<span class="mk">${mark(c, 'stamp', p.stamp)}${mark(c, 'knot', p.knot)}${mark(c, 'seal', p.seal)}</span><span class="ch">›</span></button>`; }).join('') + `</div></div>`; }
  function strip(sel) { const dots = (c) => { const p = prog(c); return `<span class="dots"><i class="${p.stamp ? 's' : ''}"></i><i class="${p.knot ? 'k' : ''}"></i><i class="${p.seal ? 'c' : ''}"></i></span>`; };
    return `<div class="strip">` + `<button class="bm cov${sel === 'cover' ? ' on' : ''}" data-bk="cover">${im(art('tab_book'))}${X.cover}</button>` + Bk.CHAPTERS.map((c) => `<button class="bm${sel === c.n ? ' on' : ''}" data-bk="ch" data-n="${c.n}" aria-label="${esc(c.name)}"><span class="emb">${c.motif}</span>${dots(c)}</button>`).join('') + `</div>`; }
  function cellHTML(id) { const d = info(id), s = B().status(id), k = B().kills(id), n = B().count(id), dark = Bk.DARK.includes(id), ore = Bk.ORE_CHIP[id];
    const cls = `cell well ${s}${d.boss ? ' boss' : ''}${dark ? ' dark' : ''}`, nm = s === 'unseen' ? X.unseen : esc(d.name);
    const q = s === 'captured' ? `<span class="q cap">×${n}</span>` : s === 'killed' ? `<span class="q">⚔ ${fmt(k)}</span>` : s === 'seen' ? `<span class="q sn">${X.seen}</span>` : '';
    const stars = s === 'captured' && BB() && bondBest(id) ? BB().starsHtml(BB().xpOf(bondBest(id)), { size: 12 }) : '';
    return `<button class="${cls}" data-bk="sp" data-id="${id}" data-st="${s}">${d.boss ? `<span class="bp">${X.boss}</span>` : ''}${ore && s !== 'unseen' ? `<img class="ore" src="${Bk.ORE_ICON.replace('{id}', ore)}" alt="">` : ''}${im(icon(id), 'pic')}${stars}<span class="n">${nm}</span>${q}${s === 'captured' ? im(art('knot_badge'), 'kb') : ''}</button>`; }
  function chapterHTML(n) { const c = Bk.CHAPTERS[n - 1], p = prog(c);
    return `<div class="bkP" data-page="ch${n}"><div class="bkHd"><div class="t"><h2>${esc(c.name)}</h2><div class="sub">${sub(X.chapterOf, { n })}</div></div><button class="kX" data-bk="cover" aria-label="${X.back}">‹</button></div>${strip(n)}`
      + `<div class="pills"><span class="pill well">${mark(c, 'stamp', p.stamp)}${p.seen}/${p.n} ${X.seen}</span><span class="pill well">${mark(c, 'knot', p.knot)}${p.killed}/${p.n} ${X.killed}</span><span class="pill well">${mark(c, 'seal', p.seal)}${p.cap}/${p.n} captured</span></div>`
      + `<div class="grid">${c.ids.map(cellHTML).join('')}</div>`
      + `<div class="rw well"><h3>${X.rewards} <small>· ${X.soon}</small></h3>` + [[X.seenAll, X.stamp, 'stamp', p.stamp], [X.killedAll, c.kb, 'knot', p.knot], [X.capAll, c.cb, 'seal', p.seal]].map(([a, b, k, on]) => `<div class="r${on ? ' on' : ''}">${mark(c, k, on)}<div><b>${a}</b><span>${esc(b)}</span></div></div>`).join('') + `</div></div>`; }
  function detailHTML(id) { const d = info(id), c = chapterOf(id), s = B().status(id), n = B().count(id), q = best(id), L = q ? B().level(q) : 1, S = q ? B().stats(q, L) : B().stats(id, L), C = B().CFG, sp = B().spare(id);
    const pity = d.boss ? '' : Math.floor(100 * B().meter(id) + 1e-9);
    const ticks = [25, 50, 75].map((x) => `<u style="left:${x}%"></u>`).join('');
    const bindOn = !!sp, why = n < 2 ? X.lastCopy : !sp ? X.allAssigned : '';
    return `<div class="bkP" data-page="sp:${id}"><div class="bkHd"><div class="t"><h2>${esc(d.name)}</h2><div class="sub">${c ? esc(c.name) + ' · Chapter ' + c.n : ''}</div></div><button class="kX" data-bk="${c ? 'ch' : 'cover'}" data-n="${c ? c.n : ''}" aria-label="${X.back}">‹</button></div>`
      + `<div class="det"><div class="big well ${s}">${im(icon(id), 'pic')}${s === 'captured' ? im(art('knot_badge'), 'kb') + `<span class="lvb">${sub(X.lv, { n: L })}</span>` + (BB() && q ? BB().starsHtml(BB().xpOf(q), { size: 18 }) : '') : ''}</div>`
      + `<div class="stats"><span class="role well">${esc(X.roles[d.role] || d.role)}</span>${[['HP', S.hp], ['Str', S.str], ['Def', S.def], ['Acc', S.acc]].map(([a, v]) => `<div class="sw well">${a}<b>${v}</b></div>`).join('')}</div></div>`
      + (n >= 1 && BB() ? BB().panelHtml(bondBest(id)) : '')
      + `<div class="duo"><div class="sw well">${X.kills}<b>${fmtN(B().kills(id))}</b></div><div class="sw well">${X.owned}<b class="v">×${n}</b></div></div>`
      + (d.boss ? `<div class="pity"><div class="h"><span>${X.noPity}</span></div></div>` : `<div class="pity"><div class="h"><span>${sub(X.pity, { p: pity })}</span><small>${sub(X.pityCaps, { a: fmtN(C.PITY.active), i: fmtN(C.PITY.idle) })}</small></div><div class="bar well"><i style="width:calc(${pity}% - 6px)"></i>${ticks}</div></div>`)
      + (n >= 1 ? `<button class="bind" data-bk="bindq" data-id="${id}"${bindOn ? '' : ' disabled'}><span>${X.bind}</span><span class="pl">+${fmtN(C.KNOTS[d.boss ? 'boss' : 'regular'])} ${im(art('knot'))}</span></button>${why ? `<div class="note">${why}</div>` : ''}` : `<div class="note">${X.notCaught}</div>`) + `</div>`; }
  function html() { css(); if (typeof Beasts === 'undefined') return ''; const p = P.page; let h;
    if (typeof p === 'number') h = chapterHTML(p); else if (typeof p === 'string' && p.startsWith('sp:')) h = detailHTML(p.slice(3)); else if (typeof p === 'string' && p.startsWith(Bk.PETS.page)) h = petHTML(p.slice(Bk.PETS.page.length)); else h = coverHTML();
    return `<div id="bkBook">${h}</div>`; }
  function rerender_() { if (typeof ui !== 'undefined' && ui.tab === 'beasts' && typeof rerender === 'function') rerender(true); }
  function open(page) { P.page = page == null ? 'cover' : page; rerender_(); const v = typeof document !== 'undefined' && document.getElementById('view'); if (v) window.scrollTo(0, 0); fire('page', { page: P.page }); }
  const detail = (id) => open('sp:' + id);
  // ---- sheets: the Bind confirm and the beast picker (one overlay) ----
  function sheetEl() { css(); let d = document.getElementById('bkSheet'); if (!d) { d = document.createElement('div'); d.id = 'bkSheet'; document.body.appendChild(d); d.addEventListener('click', (e) => { if (e.target === d) return close(); onClick(e); }); } return d; }
  function close() { const d = document.getElementById('bkSheet'); if (d) { d.classList.remove('on'); d.innerHTML = ''; } P.sheet = null; }
  function showSheet(h, kind) { const d = sheetEl(); d.innerHTML = h; d.classList.add('on'); d.dataset.k = kind; P.sheet = kind; fire('sheet', { kind }); }
  function bindSheet(id) { const q = B().spare(id); if (!q) return false; const d = info(id), C = B().CFG, n = C.KNOTS[d.boss ? 'boss' : 'regular'], k0 = B().knots(), others = B().owned().filter((o) => o.id === id && o.uid !== q.uid);
    const keep = others.length === 1 ? sub(X.keep, { n: B().level(others[0]) }) : sub(X.keepN, { n: others.length });
    showSheet(`<div class="cs conf" data-uid="${q.uid}"><h3>${sub(X.bindQ, { name: esc(d.name) })}</h3><div class="hr"></div><div class="it"><span class="ic">${im(icon(id))}</span><div><b>${sub(X.lowest, { n: B().level(q) })}</b><span>${keep}</span>${BB() && BB().starsOf(q) ? `<span class="bdLose">${BB().starsHtml(BB().xpOf(q))} ${sub(BOND_CFG.TEXT.lose, { n: BB().starsOf(q) })}</span>` : ''}</div></div><div class="hr"></div>`
      + `<div class="pay">${im(art('knot_badge'))}<div><b>+${fmtN(n)}</b><span>${X.knots}</span></div></div><div class="bal">${im(art('knot'))}${X.yourKnots}<b>${fmtN(k0)} → ${fmtN(k0 + n)}</b></div>`
      + `<div class="btns"><button class="b0" data-bk="x">${X.cancel}</button><button class="b1" data-bk="bind" data-id="${id}" data-uid="${q.uid}">${X.bindBtn}</button></div></div>`, 'bind'); return true; }
  const whereChip = (uid) => { const w = B().where(uid); if (!w) return `<i class="chip f">${X.where.free}</i>`; if (w.mode === 'active') return `<i class="chip a">${im(art('knot'))}${sub(X.where.active, { n: w.slot + 1 })}</i>`; const nm = (typeof LUMEN_CIRCLE_CFG !== 'undefined' && LUMEN_CIRCLE_CFG.NAMES && LUMEN_CIRCLE_CFG.NAMES[w.slot]) || w.slot; return `<i class="chip i">${sub(X.where.idle, { s: esc(nm) })}</i>`; };
  // the Character screen's beast slot i: every owned beast, the one in this slot first (Unequip), then highest level first (Equip into an empty slot, Swap into a full one)
  function pickRows(cur) { const L = B().owned().slice().sort((a, b) => (b.uid === cur) - (a.uid === cur) || B().level(b) - B().level(a) || a.uid - b.uid); return L; }
  function picker(i) { if (typeof Beasts === 'undefined') return false; const cur = B().activeUid(i), L = pickRows(cur);
    const rows = L.map((q) => { const d = info(q.id), on = q.uid === cur; return `<div class="pr${on ? ' on' : ''}" data-uid="${q.uid}"><span class="ic">${im(icon(q.id))}</span><div class="tx"><b>${esc(BB() ? BB().nameOf(q) : d.name)}</b><span>${sub(X.lv, { n: B().level(q) })} · ${esc(X.roles[d.role] || d.role)} ${whereChip(q.uid)}</span>${BB() ? BB().starsHtml(BB().xpOf(q)) : ''}</div>`
      + `<button class="pb${on ? ' un' : ''}" data-bk="${on ? 'uneq' : 'eq'}" data-slot="${i}" data-uid="${q.uid}">${on ? X.unequip : cur != null ? X.swap : X.equip}</button></div>`; }).join('');
    showSheet(`<div class="cs pick" data-slot="${i}"><div class="ph"><h3>${sub(X.slot, { n: i + 1 })}</h3><button class="x" data-bk="x" aria-label="${X.back}">✕</button></div><div class="lst">${rows || `<div class="empty">${X.none}</div>`}</div></div>`, 'pick'); return true; }
  function onClick(e) { const t = e.target.closest('[data-bk]'); if (!t || t.disabled) return; const a = t.dataset.bk, id = t.dataset.id;
    if (a === 'home') { if (typeof Journal !== 'undefined' && Journal.home) return Journal.home(); if (typeof setTab === 'function') return setTab('city'); return; }
    if (a === 'cover') return open('cover'); if (a === 'pets') return open(Bk.PETS.page + t.dataset.id); if (a === 'ch') return open(+t.dataset.n);
    if (a === 'sp') { if (t.dataset.st === 'unseen') { if (typeof toast === 'function') toast('Not seen yet'); return; } return detail(id); }
    if (a === 'bindq') return bindSheet(id); if (a === 'x') return close();
    if (a === 'bind') { const uid = +t.dataset.uid, q = B().spare(id), r = q && q.uid === uid ? B().release(uid) : { ok: false }; close(); if (r.ok) { if (typeof toast === 'function') toast(sub(B().CFG.TEXT.release, { name: info(id).name, n: fmtN(r.knots) })); fire('bound', { id, uid, knots: r.knots }); } rerender_(); return; }
    if (a === 'eq' || a === 'uneq') { const i = +t.dataset.slot, uid = +t.dataset.uid, ok = a === 'eq' ? B().equipActive(uid, i) : B().unequipActive(i); close(); if (typeof Equip !== 'undefined') Equip.render(); fire('pick', { slot: i, uid: a === 'eq' ? uid : null, ok }); return; } }
  if (typeof document !== 'undefined') document.addEventListener('click', (e) => { if (e.target.closest('#bkSheet')) return; if (e.target.closest('#bkBook [data-bk]')) onClick(e); });
  if (typeof window !== 'undefined') window.addEventListener('hd:beast', () => { if (typeof ui !== 'undefined' && ui.tab === 'beasts') rerender_(); if (typeof Equip !== 'undefined' && Equip.render) Equip.render(); });
  if (typeof document !== 'undefined' && document.head) css(); // (the Character screen's filled beast slots use these styles too)
  return { html, open, detail, bindSheet, picker, showSheet, close, prog, totals, chapterOf, get page() { return P.page; }, get sheet() { return P.sheet; } };
})();
