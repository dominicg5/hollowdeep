// Skills screen v2 (Art's approved layout): rows are spread and the list scrolls,
// Next Unlock chips and detail-unlock cards have icons, display name is Fly Fishing.
// No fixed-delay waits. Set SHOT to a directory to save top, scrolled, and mining-detail stills.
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
  await p.waitForFunction(() => typeof Skills !== 'undefined' && typeof S !== 'undefined' && (window.HD_READY || (typeof Explore !== 'undefined' && Explore.on)), null, { timeout: 240000 });
  await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { if (typeof setTab === 'function') setTab('city'); } catch (e) {} });

  const setup = await p.evaluate(() => {
    S.skills = S.skills || {};
    S.skills.mining = 0; S.skills.smithing = 0; S.skills.fishing = 0;
    if (S.combat) S.combat.xp = 0; else S.combat = { xp: 0 };
    S.skills.cooking = Skills.xpToReach(12) + 2340;
    if (typeof Skills.screen === 'function') Skills.screen(true);
    return { name: Skills.NAMES && Skills.NAMES.fishing, book: Skills.BOOK_KEYS && Skills.BOOK_KEYS.slice(), cfg: typeof SKILL_SCREEN_CFG !== 'undefined' };
  });
  ok(setup.cfg, 'SKILL_SCREEN_CFG layout table is loaded');
  ok(setup.name === 'Fly Fishing', 'display name is Fly Fishing (got ' + setup.name + ')');
  ok(setup.book && setup.book.indexOf('cooking') >= 0 && setup.book.indexOf('fishing') >= 0, 'book rows include Fly Fishing and Cooking: ' + (setup.book || []).join(','));
  await p.waitForSelector('#skillsSheet.on .skRow', { timeout: 20000 });

  const waitIcons = async (sel) => {
    await p.waitForFunction((sel) => {
      const els = [...document.querySelectorAll(sel)];
      if (!els.length) return false;
      return els.every((el) => {
        if (el.tagName === 'IMG') return el.complete && el.naturalWidth > 0;
        const bi = getComputedStyle(el).backgroundImage;
        const m = bi && bi.match(/url\("?([^")]+)"?\)/);
        if (!m) return true;
        const im = [...document.images].find((i) => i.src === m[1] || i.src.endsWith(m[1].split('/').pop()));
        return true;
      });
    }, sel, { timeout: 20000 });
    await p.evaluate(async (sel) => {
      const urls = [...document.querySelectorAll(sel)].map((el) => {
        if (el.tagName === 'IMG') return el.src;
        const bi = getComputedStyle(el).backgroundImage;
        const m = bi && bi.match(/url\("?([^")]+)"?\)/);
        return m ? m[1] : null;
      }).filter(Boolean);
      await Promise.all(urls.map((u) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = u; })));
    }, sel);
  };
  await waitIcons('#skillsSheet .skChipIco, #skillsSheet .skIco img');

  const list = await p.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), r: +(r.x + r.width).toFixed(1), b: +(r.y + r.height).toFixed(1) };
    };
    const overlap = (a, b) => a && b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
    const urlOf = (el) => {
      if (!el) return null;
      if (el.tagName === 'IMG') return el.getAttribute('src') || el.src;
      const bi = getComputedStyle(el).backgroundImage;
      const m = bi && bi.match(/url\("?([^")]+)"?\)/);
      return m ? m[1] : null;
    };
    const rows = [...document.querySelectorAll('#skillsSheet .skRow')];
    const hits = [];
    const map = rows.map((row) => {
      const skill = row.getAttribute('data-sk');
      const st = Skills.skillState(skill);
      const chip = row.querySelector('.skChip');
      const name = row.querySelector('.skName');
      const ico = row.querySelector('.skIco img');
      const bar = row.querySelector('.skBar');
      const main = chip && chip.querySelector('.skChipIco:not(.skThenIco)');
      const thenIco = chip && chip.querySelector('.skThenIco');
      const g = { skill, name: name && name.textContent, level: st.level, ico: urlOf(ico), nextUrl: urlOf(main), thenUrl: urlOf(thenIco), next: st.next && { name: st.next.name, level: st.next.level, kind: st.next.kind, id: st.next.id }, then: st.then && { name: st.then.name, level: st.then.level, kind: st.then.kind, id: st.then.id }, row: box(row), chip: box(chip), bar: box(bar), icoBox: box(row.querySelector('.skIco')) };
      if (overlap(g.bar, g.chip)) hits.push(['bar-chip', skill]);
      if (g.icoBox && g.chip && overlap(g.icoBox, g.chip)) hits.push(['ico-chip', skill]);
      return g;
    });
    for (let i = 0; i < map.length; i++) for (let j = i + 1; j < map.length; j++) {
      if (overlap(map[i].row, map[j].row)) hits.push(['row-row', map[i].skill, map[j].skill]);
      if (overlap(map[i].chip, map[j].row)) hits.push(['chip-nextRow', map[i].skill, map[j].skill]);
    }
    const list = document.querySelector('#skillsSheet .skList');
    const cs = list && getComputedStyle(list);
    const scroll = list ? { top: list.scrollTop, sh: list.scrollHeight, ch: list.clientHeight, overflow: list.scrollHeight > list.clientHeight + 1, gap: cs.gap, overflowY: cs.overflowY } : null;
    const css = document.getElementById('skillScreenCss');
    return { map, hits, scroll, keys: Skills.BOOK_KEYS.slice(), hasCss: !!css };
  });

  ok(list.keys.join() === list.map.map((r) => r.skill).join(), 'rows are in book order: ' + list.map.map((r) => r.skill).join(','));
  const fishing = list.map.find((r) => r.skill === 'fishing');
  const cooking = list.map.find((r) => r.skill === 'cooking');
  const mining = list.map.find((r) => r.skill === 'mining');
  const combat = list.map.find((r) => r.skill === 'combat');
  ok(!!fishing && fishing.name === 'Fly Fishing', 'Fly Fishing row label');
  ok(!!cooking && cooking.name === 'Cooking' && cooking.level === 12, 'Cooking row at Lv 12');
  ok(!!fishing && /skill__(fishing|fly_fishing)\.png/.test(fishing.ico || ''), 'Fly Fishing uses the standalone rod icon (' + (fishing && fishing.ico) + ')');
  ok(!!combat && /skill__combat\.png/.test(combat.ico || ''), 'Combat uses the standalone swords icon');
  ok(!!cooking && /skill__cooking\.png/.test(cooking.ico || ''), 'Cooking uses the standalone pan icon');
  ok(!!mining && mining.next && mining.next.name === 'Drill slot 1' && /drill_bit_bronze\.png/.test(mining.nextUrl || ''), 'Mining Next Unlock for Drill slot 1 uses Art\'s bronze drill bit icon');
  ok(!!mining && mining.then && mining.then.name === 'Coal ore' && /ore__coal\.png/.test(mining.thenUrl || ''), 'Mining secondary then-line has the Coal ore icon');
  ok(!!fishing && fishing.next && fishing.next.name === 'Glowlure' && /fish_glowlure@3x\.png/.test(fishing.nextUrl || ''), 'Fly Fishing chip uses the Glowlure fish icon');
  ok(!!cooking && cooking.next && cooking.next.name === 'Coppercoil' && /food__lv/.test(cooking.nextUrl || ''), 'Cooking chip uses a food icon for Coppercoil');
  ok(!list.hits.length, 'no overlaps between icon, XP bar, chip or rows ' + (list.hits.length ? JSON.stringify(list.hits) : ''));
  ok(list.scroll && list.scroll.overflow && list.scroll.overflowY === 'auto', 'the list scrolls inside the sheet (sh=' + (list.scroll && list.scroll.sh) + ' ch=' + (list.scroll && list.scroll.ch) + ')');
  ok(list.hasCss, 'layout CSS from SKILL_SCREEN_CFG is injected');

  const waitBootGone = async () => {
    await p.waitForFunction(() => {
      const b = document.getElementById('hdBoot');
      if (!b || !b.classList.contains('on') || b.classList.contains('out')) {
        const s = b && getComputedStyle(b);
        return !b || !s || s.display === 'none' || s.opacity === '0' || !b.classList.contains('on');
      }
      return false;
    }, null, { timeout: 240000 });
  };

  if (SHOT) {
    fs.mkdirSync(SHOT, { recursive: true });
    await waitBootGone();
    await p.evaluate(() => { const a = document.getElementById('hdUpd'), b = document.getElementById('hdBuild'); if (a) a.style.display = 'none'; if (b) b.style.display = 'none'; });
    await waitIcons('#skillsSheet .skChipIco, #skillsSheet .skIco img');
    await p.screenshot({ path: SHOT + '/skills_screen_top.png', timeout: 150000 });
    await p.evaluate(() => {
      const list = document.querySelector('#skillsSheet .skList');
      if (list) list.scrollTop = list.scrollHeight;
    });
    await p.waitForFunction(() => {
      const list = document.querySelector('#skillsSheet .skList');
      return list && list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
    }, null, { timeout: 10000 });
    await waitIcons('#skillsSheet .skChipIco, #skillsSheet .skIco img');
    await p.screenshot({ path: SHOT + '/skills_screen_scrolled.png', timeout: 150000 });
  }

  // detail screen: every level-unlock card has an icon slot; missing art stays empty
  const opened = await p.evaluate(() => { Skills.openDetail('mining'); return Skills.view; });
  ok(opened === 'detail', 'tapping through openDetail shows the skill detail screen');
  await p.waitForSelector('#skillsSheet.on .skCard', { timeout: 20000 });
  await waitIcons('#skillsSheet .skCardIco, #skillsSheet .skSum img');

  const detail = await p.evaluate(() => {
    const urlOf = (el) => {
      const bi = getComputedStyle(el).backgroundImage;
      const m = bi && bi.match(/url\("?([^")]+)"?\)/);
      return m ? m[1] : null;
    };
    const pack = (skill) => {
      Skills.openDetail(skill);
      const cards = [...document.querySelectorAll('#skillsSheet .skCard')];
      const entries = Skills.unlockEntries(skill);
      const rows = cards.map((c, i) => {
        const e = entries[i] || {};
        const ico = c.querySelector('.skCardIco');
        const src = ico ? urlOf(ico) : null;
        const want = Skills.unlockSrc(e);
        return { name: e.name, level: e.level, kind: e.kind, id: e.id || null, src, want, empty: !src, slot: !!ico };
      });
      const tabs = [...document.querySelectorAll('#skillsSheet .skTabs button')].map((b) => b.textContent);
      return { skill, title: (document.querySelector('#skillsSheet .skDetHead h2') || {}).textContent, tabs, rows, missing: rows.filter((r) => !r.src).map((r) => ({ skill, level: r.level, kind: r.kind, name: r.name, id: r.id })) };
    };
    const mining = pack('mining');
    const fishing = pack('fishing');
    const cooking = pack('cooking');
    const combat = pack('combat');
    const smithing = pack('smithing');
    Skills.openDetail('mining');
    return { mining, fishing, cooking, combat, smithing };
  });

  const allRows = ['mining', 'fishing', 'cooking', 'combat', 'smithing'].flatMap((k) => detail[k].rows);
  ok(allRows.every((r) => r.slot), 'every detail unlock card keeps an icon slot');
  ok(detail.mining.title === 'Mining unlocks', 'detail title is the skill unlocks header');
  ok(detail.fishing.tabs.indexOf('Fly Fishing') >= 0 && detail.fishing.tabs.indexOf('Cooking') >= 0, 'detail tabs include Fly Fishing and Cooking: ' + detail.fishing.tabs.join(','));
  const filled = allRows.filter((r) => r.src);
  const missing = ['mining', 'fishing', 'cooking', 'combat', 'smithing'].flatMap((k) => detail[k].missing);
  ok(filled.length > 0, 'detail cards with art show their icons (' + filled.length + ' filled)');
  ok(detail.mining.rows.filter((r) => r.kind === 'slot').every((r) => /drill_bit_bronze\.png/.test(r.src || '')) && detail.mining.rows.some((r) => r.kind === 'slot'), 'Mining drill-slot cards use Art\'s bronze drill bit icon (not drill_slot or map_drill)');
  const bits = detail.smithing.rows.filter((r) => /drill bit/i.test(r.name || ''));
  const wantBits = ['bronze','iron','steel','gold','mithril','rune','lumen','onyx'];
  ok(bits.length === wantBits.length && wantBits.every((g, i) => bits[i] && bits[i].id === 'bit:' + g && (bits[i].src || '').indexOf('drill_bit_' + g + '.png') >= 0), 'Smithing drill-bit unlocks use Art\'s per-grade bit icons: ' + bits.map((r) => r.name + ' -> ' + (r.src || '').split('/').pop()).join('; '));
  ok(detail.fishing.rows.filter((r) => r.kind === 'fish').every((r) => /fish_/.test(r.src || '')), 'every fish unlock on the Fly Fishing detail has a fish icon');
  const sites = detail.fishing.rows.filter((r) => r.kind === 'site');
  ok(sites.length === 4 && sites.every((r) => /skill_unlock\/site_/.test(r.src || '')), 'Fly Fishing site unlocks use Art\'s skill_unlock icons: ' + sites.map((r) => (r.id || '') + ' -> ' + (r.src || '')).join('; '));
  ok(detail.cooking.rows.filter((r) => r.kind === 'fish').every((r) => /food__lv/.test(r.src || '')), 'Cooking dish unlocks use food icons');
  const mole = detail.smithing.rows.find((r) => r.name === 'Mole Smithing');
  ok(!!mole && mole.level === 1 && mole.kind === 'role', 'Smithing has Mole Smithing as a Level 1 unlock');
  ok(!!mole && /skill_unlock\/mole_smithing\.png/.test(mole.want || ''), 'Mole Smithing points at the skill_unlock/mole_smithing icon path (got ' + (mole && mole.want) + ')');
  ok(!!mole && /skill_unlock\/mole_smithing\.png/.test(mole.src || ''), 'Mole Smithing uses Art\'s unlock icon (' + (mole && mole.src) + ')');
  console.log('MISSING_ICONS ' + JSON.stringify(missing));

  const shotDetail = async (skill, file) => {
    await p.evaluate((skill) => { Skills.openDetail(skill); }, skill);
    await p.waitForSelector('#skillsSheet.on .skCard', { timeout: 20000 });
    await p.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const list = document.querySelector('#skillsSheet .skUnlocks');
      if (list) list.scrollTop = 0;
      await new Promise((r) => requestAnimationFrame(r));
      if (list) list.scrollTop = 0;
    });
    await p.waitForFunction(() => {
      const list = document.querySelector('#skillsSheet .skUnlocks');
      return list && list.scrollTop <= 1;
    }, null, { timeout: 10000 });
    await waitIcons('#skillsSheet .skCardIco, #skillsSheet .skSum img');
    await p.screenshot({ path: SHOT + '/' + file, timeout: 150000 });
  };
  if (SHOT) {
    await shotDetail('mining', 'skills_screen_detail_mining_slots.png');
    await p.evaluate((skill) => { Skills.openDetail(skill); }, 'smithing');
    await p.waitForSelector('#skillsSheet.on .skCard', { timeout: 20000 });
    await p.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const list = document.querySelector('#skillsSheet .skUnlocks');
      const card = [...document.querySelectorAll('#skillsSheet .skCard')].find((c) => /drill bit/i.test(c.textContent || ''));
      if (list && card) list.scrollTop = Math.max(0, card.getBoundingClientRect().top - list.getBoundingClientRect().top + list.scrollTop - 8);
    });
    await waitIcons('#skillsSheet .skCardIco, #skillsSheet .skSum img');
    await p.screenshot({ path: SHOT + '/skills_screen_detail_smithing_bits.png', timeout: 150000 });
  }

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close();
  process.exit(fails ? 1 : 0);
})();
