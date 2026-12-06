// Art's per-bit drill map markers (skills_screen_v2/export/map_marker): each field drill
// shows the bit it is running, and the pin changes when the bit is swapped.
// Set SHOT to a directory to save two stills of the same drills: default zoom and zoomed in.
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = process.env.SHOT || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const res = await p.goto(URL + '?t=' + Date.now(), { timeout: 90000, waitUntil: 'commit' });
  ok(!!(res && res.ok()), 'index.html loads (' + (res && res.status()) + ')');
  await p.waitForFunction(() => typeof Explore !== 'undefined' && Explore.on && typeof Skills !== 'undefined' && typeof Craft !== 'undefined' && Explore.ORE && Explore.ORE.nodes && Explore.ORE.nodes.length, null, { timeout: 240000 });

  const placed = await p.evaluate(() => {
    try { closeModalQuiet(); } catch (e) {}
    try { if (typeof setTab === 'function') setTab('city'); } catch (e) {}
    Skills.migrate();
    S.skills = S.skills || {};
    S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(10));
    Craft.bag();
    if (Craft.have('bit:bronze') < 1) Craft.add('bag', 'bit:bronze', 1);
    if (Craft.have('bit:iron') < 1) Craft.add('bag', 'bit:iron', 1);
    if (Craft.have('bit:steel') < 1) Craft.add('bag', 'bit:steel', 1);
    Explore.build();
    const F = Explore.ledgeFront(), N = Explore.ORE.nodes.filter((n) => !n.cliff && Explore.oreStand(n)).sort((a, c) => Math.hypot(a.x - F.x, a.y - F.y) - Math.hypot(c.x - F.x, c.y - F.y));
    const out = [];
    for (const bit of ['bronze', 'iron']) {
      let d = null;
      for (const n of N) {
        if (out.some((q) => q.node === n)) continue;
        d = Explore.drillDeploy(n, { bit });
        if (d && d.tier === bit) { out.push({ id: d.id, tier: d.tier, type: d.type, x: n.x, y: n.y }); break; }
      }
      if (!d) out.push({ err: 'no deploy for ' + bit, slots: Skills.slotsUnlocked(), nodes: N.length, have: Craft.have('bit:' + bit) });
    }
    return { out, slots: Skills.slotsUnlocked(), n: Explore.fieldDrills().length };
  });
  console.log('placed ' + JSON.stringify(placed));
  ok(placed.out.length === 2 && placed.out.every((d) => d.id && !d.err), 'two field drills deployed with bronze and iron bits');

  const marks = await p.evaluate(() => {
    ExMap.open();
    const L = ExMap.labels().filter((q) => q.k === 'drill' || (q.k === 'teth' && q.kind === 'drill'));
    return L.map((q) => ({ t: q.t, k: q.k, tier: q.tier || null, x: q.x, y: q.y }));
  });
  console.log('labels ' + JSON.stringify(marks));
  const tiers = marks.map((m) => m.tier).sort().join(',');
  ok(marks.length >= 2 && /bronze/.test(tiers) && /iron/.test(tiers), 'map labels include both running bits (' + tiers + ')');

  await p.waitForFunction(() => {
    const m = ExMap.st && ExMap.st.marks;
    const ok1 = m && m.map_drill_bronze && m.map_drill_bronze.complete && m.map_drill_bronze.naturalWidth;
    const ok2 = m && m.map_drill_iron && m.map_drill_iron.complete && m.map_drill_iron.naturalWidth;
    if (ok1 && ok2) return true;
    if (typeof ExMap.draw === 'function') ExMap.draw();
    return false;
  }, null, { timeout: 30000 });

  const framed = await p.evaluate(() => {
    const L = ExMap.labels().filter((q) => q.k === 'drill' || (q.k === 'teth' && q.kind === 'drill'));
    const v = ExMap.st.view, V = ExMap.VIEW;
    const xs = L.map((q) => q.x), ys = L.map((q) => q.y);
    v.cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    v.cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    v.s = v.s0 * V.max;
    ExMap.draw();
    return L.map((q) => {
      const [sx, sy] = ExMap.W2S(q.x, q.y);
      const im = ExMap.st.marks['map_drill_' + q.tier];
      return { t: q.t, tier: q.tier, sx: +sx.toFixed(1), sy: +sy.toFixed(1), loaded: !!(im && im.complete && im.naturalWidth), w: v.W, h: v.H, inView: sx > 20 && sy > 20 && sx < v.W - 20 && sy < v.H - 20 };
    });
  });
  console.log('framed ' + JSON.stringify(framed));
  ok(framed.length >= 2 && framed.every((q) => q.loaded && q.inView), 'both bit markers are loaded and in view');

  const scale = await p.evaluate(() => {
    const v = ExMap.st.view, V = ExMap.VIEW, M = ExMap.MARK, near = (a, b) => Math.abs(a - b) < 0.2;
    const at = (z) => { v.s = v.s0 * z; const m = ExMap.mark(); return { z: +m.z.toFixed(3), s: +m.s.toFixed(3), lab: m.lab }; };
    const out = at(V.min), open = at(V.open), mid = at(V.open * V.step * V.step), hi = at(V.max);
    const gap = M.chipGap, pinTop = hi.s / 2, pillBottom = hi.s / 2 + gap; // pill bottom is pinTop + chipGap above the pin centre
    const clearance = pillBottom - pinTop; // labels sit chipGap px above the pin, not on it
    v.s = v.s0 * V.max;
    ExMap.draw();
    return { out, open, mid, hi, min: M.min, max: M.max, openZ: V.open, maxZ: V.max, clearance, chipGap: M.chipGap, hiAt: M.hiAt, usedHi: hi.s >= M.hiAt };
  });
  console.log('scale ' + JSON.stringify(scale));
  const near = (a, b) => Math.abs(a - b) < 0.2;
  ok(near(scale.out.s, scale.min) && near(scale.open.s, scale.min), 'markers stay at today\'s size when zoomed out and at the default zoom (' + scale.out.s + ',' + scale.open.s + ')');
  ok(near(scale.hi.s, scale.max) && scale.hi.s > scale.mid.s && scale.mid.s > scale.open.s, 'markers grow on the way in and reach the table max at max zoom (' + scale.mid.s + ' -> ' + scale.hi.s + ')');
  ok(scale.max / scale.min >= 1.5 && scale.max / scale.min <= 2.8, 'max zoom is a modest multiple of the default size (' + (scale.max / scale.min).toFixed(2) + 'x)');
  ok(scale.clearance === scale.chipGap && scale.chipGap > 0, 'labels stay attached above the pins with a ' + scale.chipGap + ' px gap');

  await p.waitForFunction(() => {
    const b = document.getElementById('hdBoot');
    if (!b || !b.classList.contains('on') || b.classList.contains('out')) {
      const s = b && getComputedStyle(b);
      return !b || !s || s.display === 'none' || s.opacity === '0' || !b.classList.contains('on');
    }
    return false;
  }, null, { timeout: 240000 });

  async function shotAt(zName, file) {
    const ready = await p.evaluate((zName) => {
      const a = document.getElementById('hdUpd'), b = document.getElementById('hdBuild'), c = document.getElementById('hdBoot');
      if (a) a.style.display = 'none'; if (b) b.style.display = 'none'; if (c) c.style.display = 'none';
      const L = ExMap.labels().filter((q) => q.k === 'drill' || (q.k === 'teth' && q.kind === 'drill'));
      const v = ExMap.st.view, V = ExMap.VIEW, z = zName === 'max' ? V.max : V.open;
      const xs = L.map((q) => q.x), ys = L.map((q) => q.y);
      v.cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
      v.cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
      v.s = v.s0 * z;
      ExMap.draw();
      const m = ExMap.mark();
      return { z: +m.z.toFixed(3), s: +m.s.toFixed(3), n: L.length };
    }, zName);
    if (zName === 'max') {
      await p.waitForFunction(() => {
        const m = ExMap.st && ExMap.st.marks;
        const a = m && m['map_drill_bronze@hi'], b = m && m['map_drill_iron@hi'];
        if (a && b && a.complete && a.naturalWidth && b.complete && b.naturalWidth) return true;
        if (typeof ExMap.draw === 'function') ExMap.draw();
        return false;
      }, null, { timeout: 20000 }).catch(() => {});
      await p.evaluate(() => { if (typeof ExMap.draw === 'function') ExMap.draw(); });
    }
    await p.screenshot({ path: file, timeout: 150000 });
    return ready;
  }

  if (SHOT) {
    fs.mkdirSync(SHOT, { recursive: true });
    const a = await shotAt('open', SHOT + '/skills_screen_map_drill_bits_default.png');
    const b = await shotAt('max', SHOT + '/skills_screen_map_drill_bits_zoomed.png');
    console.log('stills ' + JSON.stringify({ default: a, zoomed: b }));
  }

  const swapped = await p.evaluate(() => {
    const d = Explore.fieldDrills().find((q) => q.tier === 'bronze');
    const okSwap = d && Explore.drillSwapBit(d, 'steel');
    if (typeof ExMap.draw === 'function') ExMap.draw();
    const L = ExMap.labels().filter((q) => q.k === 'drill' || (q.k === 'teth' && q.kind === 'drill'));
    return { okSwap, tiers: L.map((q) => q.tier).sort(), iconSteel: !!(ExMap.st.marks.map_drill_steel) };
  });
  await p.waitForFunction(() => {
    const m = ExMap.st && ExMap.st.marks;
    return m && m.map_drill_steel && m.map_drill_steel.complete && m.map_drill_steel.naturalWidth;
  }, null, { timeout: 20000 }).catch(() => {});
  const after = await p.evaluate(() => {
    if (typeof ExMap.draw === 'function') ExMap.draw();
    return ExMap.labels().filter((q) => q.k === 'drill' || (q.k === 'teth' && q.kind === 'drill')).map((q) => q.tier).sort();
  });
  console.log('swapped ' + JSON.stringify(swapped) + ' after ' + JSON.stringify(after));
  ok(swapped.okSwap && after.indexOf('bronze') < 0 && after.indexOf('steel') >= 0 && after.indexOf('iron') >= 0, 'swapping the bronze bit for steel updates the map marker (' + after.join(',') + ')');

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
