// Art nav buttons v3: every Back and Close on the main screens is the 44 CSS parchment tag;
// Cancel stays a plain text pill. STILLS=<dir> writes settings, backpack, skills, skills_detail, idle, idle_back.
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const URL = process.env.URL || 'http://localhost:8765/index.html';
const STILLS = process.env.STILLS || '';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: STILLS ? 2 : 1 })).newPage();
    const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !!window.HD_READY && typeof S !== 'undefined' && S && typeof Craft !== 'undefined' && typeof Skills !== 'undefined' && typeof IdleMenu !== 'undefined' && typeof settingsModal === 'function', null, { timeout: 240000 });
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} try { FirstGoal.dismiss(); } catch (e) {} try { FirstGoal && FirstGoal.hide && FirstGoal.hide(); } catch (e) {} });

    const shot = async (name) => {
      if (!STILLS) return;
      fs.mkdirSync(STILLS, { recursive: true });
      const dest = path.join(STILLS, name + '.png');
      await p.screenshot({ path: dest, type: 'png' });
      console.log('shot', dest, fs.statSync(dest).size);
    };

    // inspect close/back buttons on the current screen; flag leftover visible Close/Back/X text
    const audit = (rootSel) => p.evaluate((rootSel) => {
      const root = rootSel ? document.querySelector(rootSel) : document;
      const visible = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0'; };
      const info = (el) => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el);
        const bg = s.backgroundImage || '';
        return { cls: el.className, tag: el.tagName, text: (el.innerText || '').trim(), w: Math.round(r.width), h: Math.round(r.height),
          closeArt: /btn_close_/.test(bg), backArt: /btn_back_/.test(bg), fs: s.fontSize, color: s.color };
      };
      const nav = [...(root || document).querySelectorAll('button.navBtn, button.kX, button.imX, button.skClose, button.skBack, button.bsx, button.jnX, button.stX0, button.stBk, button.csX, button.smX, button.smBk, button.uX, button.bsX, button.mlX, button.tbX, button.toBack, #idleMenu .imX, #skillsSheet .skClose, #skillsSheet .skBack, [data-cx="close"], [data-sk="close"], [data-sk="back"], [data-act="close"].navBtn, [data-pv="close"].navBtn')].filter(visible).map(info);
      const leftover = [...(root || document).querySelectorAll('button')].filter((el) => {
        if (!visible(el)) return false;
        const t = (el.innerText || '').trim();
        const s = getComputedStyle(el);
        const hidden = s.fontSize === '0px' || s.color === 'transparent' || s.color === 'rgba(0, 0, 0, 0)';
        if (hidden) return false;
        if (/^Cancel( job| travel)?$/.test(t)) return false;
        return t === 'Close' || t === 'Back' || t === 'Exit' || t === '✕' || t === '‹' || t === '×' || t === '✕';
      }).map((el) => ({ text: (el.innerText || '').trim(), cls: el.className, act: el.getAttribute('data-act') || el.getAttribute('data-cx') }));
      return { nav, leftover };
    }, rootSel);

    const expectNav = (A, kind, label) => {
      const hits = A.nav.filter((x) => kind === 'close' ? x.closeArt : x.backArt);
      const sized = hits.filter((x) => x.w === 44 && x.h === 44);
      ok(hits.length > 0, label + ': painted ' + kind + ' art present (' + hits.length + ')');
      ok(sized.length === hits.length && hits.length > 0, label + ': every ' + kind + ' is 44×44 (got ' + hits.map((x) => x.w + 'x' + x.h).join(', ') + ')');
      ok(hits.every((x) => !x.text), label + ': ' + kind + ' has no visible label');
    };

    // 1) Settings
    await p.evaluate(() => settingsModal());
    await p.waitForTimeout(200);
    let A = await audit('#modal:not(.hidden)');
    expectNav(A, 'close', 'Settings');
    ok(!A.leftover.length, 'Settings has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    ok(!A.nav.some((x) => x.backArt), 'Settings has no Back button');
    await shot('settings');
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });

    // 2) Backpack
    await p.evaluate(() => Craft.open('bag'));
    await p.waitForTimeout(200);
    A = await audit('#modal:not(.hidden)');
    expectNav(A, 'close', 'Backpack');
    ok(!A.leftover.length, 'Backpack has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    await shot('backpack');

    // Cancel on an item menu stays a plain pill
    const cancel = await p.evaluate(() => {
      const id = Object.keys(S.backpack || {})[0];
      if (!id) return { none: true };
      const slot = document.querySelector('#modalBody .cxs.full[data-id="' + id + '"], #modalBody .cxs[data-id="' + id + '"]');
      if (slot) slot.click();
      const btn = document.querySelector('#modalBody [data-cx="mclose"]');
      if (!btn) return { noBtn: true, id };
      const s = getComputedStyle(btn), r = btn.getBoundingClientRect();
      return { text: (btn.innerText || '').trim(), cls: btn.className, w: Math.round(r.width), h: Math.round(r.height), bg: s.backgroundImage, closeArt: /btn_close_/.test(s.backgroundImage) };
    });
    if (!cancel.none && !cancel.noBtn) {
      ok(cancel.text === 'Cancel' && !cancel.closeArt, 'backpack Cancel is a plain Cancel pill (text=' + cancel.text + ', closeArt=' + cancel.closeArt + ')');
    } else {
      console.log('  (no backpack item to open a Cancel menu: ' + JSON.stringify(cancel) + ')');
    }
    await p.evaluate(() => { try { closeModalQuiet(); } catch (e) {} });

    // 3) Skills list
    await p.evaluate(() => Skills.screen(true));
    await p.waitForTimeout(250);
    A = await audit('#skillsSheet');
    expectNav(A, 'close', 'Skills list');
    ok(!A.leftover.length, 'Skills list has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    await shot('skills');

    // 4) Skills detail (Back + Close)
    await p.evaluate(() => Skills.openDetail('mining'));
    await p.waitForTimeout(250);
    A = await audit('#skillsSheet');
    expectNav(A, 'close', 'Skills detail');
    expectNav(A, 'back', 'Skills detail');
    ok(!A.leftover.length, 'Skills detail has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    await shot('skills_detail');
    await p.evaluate(() => { try { Skills.screen(false); } catch (e) {} });

    // 5) Idle menu + a Back sub-page
    await p.evaluate(() => { IdleMenu.open(); });
    await p.waitForTimeout(250);
    A = await audit('#idleMenu');
    expectNav(A, 'close', 'Idle');
    ok(!A.leftover.length, 'Idle home has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    const footerClose = await p.evaluate(() => {
      const f = document.querySelector('#idleMenu .imFoot [data-act="close"], #idleMenu .imFoot .imB');
      return !!(f && (f.innerText || '').trim() === 'Close' && f.offsetParent);
    });
    ok(!footerClose, 'Idle footer Close pill is gone');
    await shot('idle');

    await p.evaluate(() => { try { IdleMenu.view('task'); } catch (e) {} });
    await p.waitForTimeout(200);
    A = await audit('#idleMenu');
    const hasBack = A.nav.some((x) => x.backArt && x.w === 44);
    if (!hasBack) {
      // task list may not include Back; open a pick sheet
      await p.evaluate(() => { try { IdleMenu.view('flist'); } catch (e) {} try { IdleMenu.view && IdleMenu.view('pick'); } catch (e) {} });
      await p.waitForTimeout(200);
      A = await audit('#idleMenu');
    }
    expectNav(A, 'back', 'Idle sub-page');
    expectNav(A, 'close', 'Idle sub-page');
    ok(!A.leftover.length, 'Idle sub-page has no leftover Close/Back/X text ' + JSON.stringify(A.leftover));
    await shot('idle_back');
    await p.evaluate(() => { try { IdleMenu.close(); } catch (e) { const m = document.getElementById('idleMenu'); if (m) m.classList.remove('on'); } });

    ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    console.log(fails ? `${fails} FAILED` : 'ALL PASS');
    await b.close();
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    await b.close().catch(() => {});
    process.exit(1);
  }
})();
