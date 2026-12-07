/* ---------- THREADS in the Idle Menu v2 (Art's thread_equip_v1, approved by Dominic 3 Dec 2026): the HTML / CSS pieces src/idle_menu.js stitches in.
   One Thread or Braid ring on the rim of every unlocked socket (40 deg clockwise of pure outward; the centre's up to 3 sit over its top rim), a category-coloured
   strand from each filled ring to the centre star, a halo round the centre when it holds one; in the bottom panel a compact Thread row per socket
   (icon, name, one-line effect, Equip / Swap) and an in-panel picker (Back, category chips, a list of owned Threads and Braids). Locked slots get none.
   Public API (window.ThreadUI): CSS, circle(geo) -> html (strands under the sockets) + rings (over them), rows(slotId, o), picker(slotId, sock, cat, name, sel) ---------- */
const THREAD_UI = {
  RIM_DEG: 40,                  // ring offset clockwise of pure outward (Art: clears the East pause badge)
  RIM_R: 31, CENTRE_RIM_R: 46,  // ring centre distance from a socket's centre (px, stage units): the outer bezel edge
  CENTRE_DEG: [-38, 0, 38],     // the centre's three rings over its top rim (deg from 12 o'clock)
  RING: 17, RING_FILLED: 24, RING_LOCK: 15,
  STRAND_BOW: 9,                // the 2D strand's bow (px)
};
const ThreadUI = (() => {
  const U = THREAD_UI, BREE = '"Bree Serif",Georgia,serif', BODY = 'Georgia,serif';
  const CSS = `
#idleMenu .imTh{position:absolute;display:block;transform:translate(-50%,-50%);border-radius:50%;box-sizing:border-box;padding:0;margin:0;-webkit-appearance:none;appearance:none;pointer-events:none;z-index:4}
#idleMenu .imTh.e{width:${U.RING}px;height:${U.RING}px;border:1.6px solid rgba(226,194,120,.9);background:rgba(8,26,26,.25);box-shadow:0 0 0 .8px rgba(43,26,16,.75)}
#idleMenu .imTh.f{width:${U.RING_FILLED}px;height:${U.RING_FILLED}px;border:2px solid #d4ac58;background:#2a1c12;box-shadow:0 0 0 1px #2b1a10,0 0 7px 1px var(--c);overflow:hidden}
#idleMenu .imTh.f img{position:absolute;left:50%;top:50%;width:${U.RING_FILLED + 6}px;height:${U.RING_FILLED + 6}px;transform:translate(-50%,-50%);border-radius:50%}
#idleMenu .imTh.l{width:${U.RING_LOCK}px;height:${U.RING_LOCK}px;border:1.3px solid #8a6a3e;background:#3a2a1a;box-shadow:0 0 0 .8px #2b1a10}#idleMenu .imTh.l img{position:absolute;left:50%;top:50%;width:9px;height:9px;transform:translate(-50%,-50%);opacity:.85}
#idleMenu .imStr{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
#idleMenu .imStr .gl{fill:none;stroke-width:5;opacity:.32;stroke-linecap:round}#idleMenu .imStr .co{fill:none;stroke-width:1.5;opacity:.95;stroke-linecap:round}
#idleMenu .imStr .fl{fill:none;stroke:#fff6dc;stroke-width:1.7;stroke-linecap:round;stroke-dasharray:2.5 11;opacity:.85;animation:imThFlow 1.6s linear infinite}
@keyframes imThFlow{to{stroke-dashoffset:-27}}
#idleMenu .imCHalo{position:absolute;transform:translate(-50%,-50%);width:102px;height:102px;border-radius:50%;pointer-events:none;border:2px solid var(--c);box-shadow:0 0 12px 3px var(--c),inset 0 0 10px 1px var(--c);opacity:.8;animation:imThHalo 2.6s ease-in-out infinite}
@keyframes imThHalo{50%{opacity:.5}}
#idleMenu .imThs{flex:none}#idleMenu .imThs .imRow{min-height:44px;padding:3px 2px}#idleMenu .imThs.cmp .imRow{min-height:38px;padding:1px 2px}
#idleMenu .imRow .med.th{border-radius:7px;border:2.5px solid #b98c3e;background:#3a281a;box-shadow:0 0 0 1px #2b1a10,inset 0 0 0 1px #2b1a10}#idleMenu .imRow .med.th img{width:38px;height:38px}
#idleMenu .imThs.cmp .imRow .med{width:34px;height:34px}#idleMenu .imThs.cmp .imRow .med.th img{width:32px;height:32px}
#idleMenu .imRow .med.hol{border:none;box-shadow:none;background:none}#idleMenu .imRow .med.hol i{width:24px;height:24px;border-radius:50%;border:1.8px solid #8a6a3e;background:rgba(255,248,234,.5)}
#idleMenu .imRow .med.lk{border:none;box-shadow:none;background:none}#idleMenu .imRow .med.lk img{width:20px;height:20px;opacity:.6}
#idleMenu .imRow.lkd .nm,#idleMenu .imRow.lkd .dl{color:#8a7a62}
#idleMenu .imRow .dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 5px 1px 1px;vertical-align:middle;box-shadow:0 0 0 .6px rgba(43,26,16,.6)}
#idleMenu .imRow .ct{font:12px ${BODY};color:#5f4a33;margin-left:5px}
#idleMenu .imTChips{display:flex;gap:4px;margin:6px 0 4px;flex-wrap:nowrap}
#idleMenu .imTChips button{height:22px;padding:0 6px;border-radius:7px;border:1px solid #b9996a;background:#fff8ea;color:#2b1a10;font:700 11.5px ${BODY};cursor:pointer;white-space:nowrap}#idleMenu .imTChips button.on{background:#d4efe5;border-color:#3c8f81;color:#1e5a50}
`;
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const K = () => (typeof ThreadKit !== 'undefined' ? ThreadKit : null), X = () => THREADS_CFG.TEXT;
  const lockImg = '<img src="assets/ui/idle/g_lock.webp" alt="" draggable="false">';
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  // geo: { c (circle centre px), slots: [{ id, x, y, angle }] } (the open ring slots + the centre)
  function circle(geo) { const T = K(); if (!T) return { under: '', over: '' }; const c = geo.cx != null ? geo.cx : geo.c, cy = geo.cy != null ? geo.cy : c; let under = '', over = '', haloH = '';
    for (const s of geo.slots) { if (!T.slotOpen(s.id)) continue; const so = T.sockets(s.id);
      so.forEach((q, i) => { const deg = s.id === 'c' ? U.CENTRE_DEG[i] : s.angle + U.RIM_DEG, r = s.id === 'c' ? U.CENTRE_RIM_R : U.RIM_R, a = deg * Math.PI / 180, x = s.x + Math.sin(a) * r, y = s.y - Math.cos(a) * r;
        if (!q.open) { over += `<i class="imTh l" data-th="${s.id}:${i}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px">${lockImg}</i>`; return; }
        if (!q.item) { over += `<i class="imTh e" data-th="${s.id}:${i}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px"></i>`; return; }
        const it = q.item, col = hex(it.strands[0]);
        over += `<i class="imTh f" data-th="${s.id}:${i}" data-item="${esc(it.id)}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${hex(it.glows[0])}"><img src="${esc(it.icon)}" alt="" draggable="false"></i>`;
        if (s.id === 'c') return; // the centre's own: a halo, below
        // the strand: ring -> centre star, a slight bow; a Braid is three thin strands side by side
        const dx = c - x, dy = cy - y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        it.strands.forEach((h, j) => { const gh = it.glows[j]; const off = (j - (it.strands.length - 1) / 2) * 2.2, x0 = x + nx * off, y0 = y + ny * off, x1 = c + nx * off * 0.4, y1 = cy + ny * off * 0.4, mx = (x0 + x1) / 2 + nx * U.STRAND_BOW, my = (y0 + y1) / 2 + ny * U.STRAND_BOW, d = `M${x0.toFixed(1)} ${y0.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`, cl = hex(h);
          under += `<path class="gl" d="${d}" stroke="${hex(gh)}"/><path class="co" d="${d}" stroke="${cl}"/>` + (j === 0 ? `<path class="fl" d="${d}" style="animation-delay:-${((x + y) % 16 / 10).toFixed(2)}s"/>` : ''); }); });
      if (s.id === 'c') { const f = so.find((q) => q.item); if (f) haloH = `<i class="imCHalo" style="left:${s.x}px;top:${s.y}px;--c:${hex(f.item.glows[0])}"></i>`; } }
    return { under: haloH + (under ? `<svg class="imStr" data-thread-strands width="${c * 2}" height="${c * 2}" viewBox="0 0 ${c * 2} ${c * 2}">${under}</svg>` : ''), over }; }
  // the panel rows for a slot (o.compact: the centre while idle combat runs)
  function rows(id, o) { const T = K(); if (!T || !T.slotOpen(id)) return ''; const so = T.sockets(id), x = X(), multi = so.length > 1;
    return `<div class="imThs${o && o.compact ? ' cmp' : ''}" data-threads="${id}">` + so.map((q) => { const it = q.item;
      if (!q.open) return `<div class="imRow imThr lkd" data-thr="${q.i}"><span class="med lk">${lockImg}</span><div class="txt"><div class="nm">${esc(x.socket.replace('{n}', q.i + 1))}</div><div class="dl">${esc(x.locked.replace('{n}', q.need))}</div></div></div>`;
      const btn = `<button class="imB row teal" data-act="tequip" data-i="${q.i}">${it ? x.swap : x.equip}</button>`;
      if (!it) return `<div class="imRow imThr" data-thr="${q.i}"><span class="med hol"><i></i></span><div class="txt"><div class="nm">${esc(x.empty)}${multi ? `<span class="ct">${esc(x.socket.replace('{n}', q.i + 1))}</span>` : ''}</div></div>${btn}</div>`;
      return `<div class="imRow imThr" data-thr="${q.i}" data-item="${esc(it.id)}"><span class="med th"><img src="${esc(it.icon)}" alt="" draggable="false"></span><div class="txt"><div class="nm">${esc(it.name)}</div><div class="dl"><i class="dot" style="background:${it.col}"></i>${esc(it.effect)}</div></div>${btn}</div>`; }).join('') + `</div>`; }
  // the in-panel picker for one socket
  function picker(id, i, cat, name, sel) { const T = K(); if (!T) return ''; const x = X(), q = T.sockets(id)[i] || {}, cur = q.item, C = T.CFG, cat0 = cat || 'all';
    const headNm = id === 'c' ? x.socket.replace('{n}', i + 1) : (name || '');
    const head = `<div class="imTR"><div class="imT">${esc(headNm)} · ${esc(cur ? cur.short : x.empty)}</div><span style="display:flex;gap:6px">${cur ? `<button class="imB ghost sm" data-act="tremove">${x.remove}</button>` : ''}<button type="button" class="navBtn navBack" data-act="tback" aria-label="${x.back}"></button></span></div>`;
    const chips = `<div class="imTChips">` + C.CHIPS.map((k) => `<button class="${k === cat0 ? 'on' : ''}" data-act="tchip" data-cat="${k}">${esc(k === 'all' ? x.all : C.CATS[k].chip)}</button>`).join('') + `</div>`;
    const L = T.items(cat0).filter((it) => T.owned(it.id) > 0);
    const list = L.length ? `<div class="imList${sel ? ' cardon' : ''}" data-thread-list>` + L.map((it) => `<div class="imRow${sel === it.id ? ' sel' : ''}" data-pick="${esc(it.id)}" data-act="tdetail" data-id="${esc(it.id)}"><span class="med th"><img src="${esc(it.icon)}" alt="" draggable="false"></span><div class="txt"><div class="nm">${esc(it.name)}<span class="ct">\u00d7${T.owned(it.id)}</span></div><div class="dl"><i class="dot" style="background:${it.col}"></i>${esc(it.effect)}</div></div><button class="imB row teal" data-act="tpick" data-id="${esc(it.id)}">${x.equip}</button></div>`).join('') + `</div>`
      : `<div class="imEmpty"><span>${esc(x.none)}</span></div>`;
    return head + chips + list; }
  return { CSS, circle, rows, picker };
})();
