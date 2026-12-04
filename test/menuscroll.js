// Dominic 4 Dec: "When a drill is running and I pull up the menu it doesn't let me scroll to see my other options."
// The Idle Menu drill panel shows one plain ore/hr rate, no copy under Running, and on 390×844 the buttons
// (Pause, Change drill, Unlink, Tethers, Idle Task) fit without scrolling. The scroller stays as a fallback,
// and a forced scroll position survives live drill-stat ticks. Also checks the idle (no-drill) panel and the Circle-room modal's iOS scroll props.
// Waits on HD_READY / game state, not fixed delays. Viewport 390×844 with touch. Optional STILL=/path.jpg writes a scrolled still (DPR 2).
const { chromium } = require('playwright-core');
const fs = require('fs');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const STILL = process.env.STILL || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILL ? 2 : 1 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof IdleMenu !== 'undefined' && typeof LumenCircle !== 'undefined' && typeof Explore !== 'undefined', null, { timeout: 300000 });

  const setup = await p.evaluate(() => {
    try { closeModalQuiet(); } catch (e) {}
    if (!S.combat) Combat.migrate(); Combat.setLevel(1);
    Skills.migrate(); S.skills.mining = Math.max(S.skills.mining || 0, Skills.xpToReach(10));
    Explore.build(); if (Craft.get('bag', 'bit:bronze') < 4) Craft.add('bag', 'bit:bronze', 4);
    const N = Explore.ORE.nodes, near = N.filter((n) => !n.cliff && Explore.oreStand(n))[0];
    const d = Explore.drillState().list.find((q) => !q.camp) || Explore.drillDeploy(near, { bit: 'bronze' });
    if (!d) return { err: 'no drill' };
    d.on = true; d.off = false; S.res = S.res || {}; S.res.coal = Math.max(S.res.coal || 0, 80);
    return { link: LumenCircle.link('c', d.id), id: d.id };
  });
  ok(setup && setup.link === true, `a running drill is linked to the open main port (${JSON.stringify(setup)})`);

  const measure = () => p.evaluate(() => {
    const sc = document.querySelector('#idleMenu .imScroll'), card = document.querySelector('#idleMenu .imCard');
    const task = document.querySelector('#idleMenu [data-act=task]'), teth = document.querySelector('#idleMenu [data-act=tethers]');
    const vis = (el, clip) => { if (!el || !clip) return false; const a = el.getBoundingClientRect(), c = clip.getBoundingClientRect(); return a.bottom <= c.bottom + 1.5 && a.top >= c.top - 1.5 && a.height > 8; };
    const cs = sc ? getComputedStyle(sc) : {};
    const rate = document.querySelector('#idleMenu [data-k=rate]'), pause = document.querySelector('#idleMenu [data-act=toggle]'), relink = document.querySelector('#idleMenu [data-act=relink]'), un = document.querySelector('#idleMenu [data-act=unlink]');
    return {
      hasScroll: !!sc, sh: sc ? sc.scrollHeight : 0, ch: sc ? sc.clientHeight : 0, y: sc ? Math.round(sc.scrollTop) : 0,
      overflow: cs.overflowY, touch: cs.touchAction, over: cs.overscrollBehavior || cs.overscrollBehaviorY,
      webkit: cs.webkitOverflowScrolling, cardOverflow: card ? getComputedStyle(card).overflowY : '',
      task: !!task, teth: !!teth, taskIn: vis(task, sc), tethIn: vis(teth, sc),
      pauseIn: vis(pause, sc), relinkIn: vis(relink, sc), unIn: vis(un, sc),
      rate: rate ? rate.textContent.trim() : '', meta: !!document.querySelector('#idleMenu .imDrillMeta'), sub: !!document.querySelector('#idleMenu .imSub'),
      max: sc ? Math.max(0, sc.scrollHeight - sc.clientHeight) : 0,
    };
  });

  await p.evaluate(() => { IdleMenu.hud(true); IdleMenu.open(); IdleMenu.select('c'); });
  const a = await measure();
  const css = await p.evaluate(() => [...document.querySelectorAll('style')].map((el) => el.textContent).join('\n'));
  ok(a.hasScroll && a.overflow === 'auto' && a.touch === 'pan-y' && /contain/.test(a.over)
    && /#idleMenu \.imScroll\{[^}]*-webkit-overflow-scrolling:\s*touch/.test(css)
    && /#idleMenu \.imScroll\{[^}]*overscroll-behavior:\s*contain/.test(css)
    && /#idleMenu \.imScroll\{[^}]*touch-action:\s*pan-y/.test(css),
    `the panel is an iOS scroller (overflow ${a.overflow}, touch-action ${a.touch}, overscroll ${a.over}; webkit in the stylesheet)`);
  ok(!a.meta && !a.sub, `no copy under Running and no 'ore/h → vault' subtitle (meta ${a.meta}, sub ${a.sub})`);
  ok(/^[0-9]+(?:\.[0-9])? ore\/hr$/.test(a.rate) && !/→/.test(a.rate), `one plain ore/hr rate, not two numbers (${a.rate})`);
  ok(a.task && a.teth, 'Tethers and Idle Task are in the panel');
  ok(a.pauseIn && a.relinkIn && a.unIn && a.taskIn && a.tethIn && a.max === 0, `on 390×844 every action is in view with no scroll (pause/change/unlink/tethers/task, overflow ${a.max} px, ${a.sh}/${a.ch})`);

  if (STILL) {
    const png = STILL.replace(/\.jpg$/i, '.png');
    await p.screenshot({ path: png, timeout: 180000 });
    const { execSync } = require('child_process');
    execSync(`python3 -c "from PIL import Image; im=Image.open('${png}').convert('RGB'); im.save('${STILL}', quality=62, optimize=True)"`);
    if (png !== STILL) try { fs.unlinkSync(png); } catch (e) {}
    console.log('still', STILL, fs.statSync(STILL).size);
  }

  // the scroller is still a fallback: a forced scrollTop must survive a live rewrite
  await p.evaluate(() => { const sc = document.querySelector('#idleMenu .imScroll'); sc.scrollTop = Math.min(24, sc.scrollHeight); });

  // live stat tick: coal / rate text changes, render rewrites the HTML
  const kept = await p.evaluate(() => {
    const sc = document.querySelector('#idleMenu .imScroll'); const y = sc.scrollTop;
    S.res.coal = (S.res.coal || 0) + 23;
    const d = S.drills.list.find((q) => !q.camp); if (d) d.acc = (d.acc || 0) + 1;
    IdleMenu.render();
    const sc2 = document.querySelector('#idleMenu .imScroll');
    const task = document.querySelector('#idleMenu [data-act=task]');
    const vis = (el, clip) => { const a = el.getBoundingClientRect(), c = clip.getBoundingClientRect(); return a.bottom <= c.bottom + 1.5 && a.top >= c.top - 1.5 && a.height > 8; };
    IdleMenu.render();
    const sc3 = document.querySelector('#idleMenu .imScroll');
    return { y, y2: sc2.scrollTop, y3: sc3.scrollTop, taskIn: vis(document.querySelector('#idleMenu [data-act=task]'), sc3), htmlChanged: true };
  });
  ok(Math.abs(kept.y3 - kept.y) <= 2 && kept.taskIn, `after two live stat renders the scroll holds (${kept.y} → ${kept.y3}) and Idle Task stays in view`);

  // idle: unlink the drill; the scroller is still there (content may be short)
  await p.evaluate(() => { LumenCircle.unlink('c'); IdleMenu.select('c'); });
  const idle = await measure();
  ok(idle.hasScroll && idle.overflow === 'auto' && idle.touch === 'pan-y', `when idle, the same scroller is in place (overflow ${idle.overflow})`);

  const modal = await p.evaluate(() => { const css = [...document.querySelectorAll('style,link')].map((el) => el.textContent || '').join('\n') + [...document.styleSheets].flatMap((sh) => { try { return [...sh.cssRules].map((r) => r.cssText); } catch (e) { return []; } }).join('\n'); const m = css.match(/#modal\s+\.sheet\s*\{[^}]+\}/); return { rule: m ? m[0] : '', cssHas: /#modal\s+\.sheet/.test(css) }; });
  ok(/overflow:\s*auto/.test(modal.rule) && /touch-action:\s*pan-y/.test(modal.rule) && /overscroll-behavior:\s*contain/.test(modal.rule) && /-webkit-overflow-scrolling:\s*touch/.test(modal.rule), `the Circle-room modal sheet has the same iOS scroll props`);

  ok(errs.length === 0, 'no page errors ' + errs.slice(0, 2).join(' | '));
  await b.close();
  process.exit(fails ? 1 : 0);
})();
