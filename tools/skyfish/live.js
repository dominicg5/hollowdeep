// dev helper: keep one game page open and run JS snippets dropped into /tmp/sfq/*.js (result -> .out); a snippet starting with '//shot <path>' also saves a screenshot
const { chromium } = require('playwright-core'); const fs = require('fs');
const URL = process.env.URL || 'http://127.0.0.1:19581/index.html', Q = '/tmp/sfq';
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /SkyFish/.test(m.text())) errs.push(m.type() + ': ' + m.text()); });
  p.on('crash', () => { fs.writeFileSync(Q + '/CRASHED', 'crash ' + new Date()); process.exit(3); });
  await p.addInitScript(() => { window.addEventListener('hd:ready', () => { window.__ready = 1; }); });
  await p.goto(URL + '?t=' + Date.now(), { timeout: 120000, waitUntil: 'load' });
  await p.waitForFunction(() => window.__ready, null, { timeout: 420000, polling: 500 }).catch(() => {});
  fs.writeFileSync(Q + '/READY', 'ready ' + new Date());
  for (;;) { const fsn = fs.readdirSync(Q).filter((f) => f.endsWith('.js')).sort();
    for (const f of fsn) { const src = fs.readFileSync(Q + '/' + f, 'utf8'); fs.unlinkSync(Q + '/' + f); let out;
      try { out = await p.evaluate(`(async () => { ${src} })()`); out = JSON.stringify(out, null, 0); } catch (e) { out = 'ERR ' + e.message; }
      const m = src.match(/^\/\/shot (\S+)/); if (m) { try { await p.screenshot({ path: m[1], type: 'jpeg', quality: 92, timeout: 180000 }); } catch (e) { out += ' SHOTERR ' + e.message; } }
      fs.writeFileSync(Q + '/' + f.replace(/\.js$/, '.out'), out + '\nERRS ' + JSON.stringify(errs.splice(0))); }
    if (fs.existsSync(Q + '/STOP')) break; await new Promise((r) => setTimeout(r, 300)); }
  await b.close();
})();
