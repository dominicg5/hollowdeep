// Bakes the Idle Menu creature icons (assets/ui/creatures/<id>.webp, 128 px, transparent) from the real in-game models:
// Creatures.load + Creatures.make (the game's own loader, toon shader and ink), Idle clip frame, 3/4 front view, fitted to its box.
// Usage: URL=http://127.0.0.1:PORT/index.html node tools/bake_creature_icons.js [id ...]   (needs python3 + Pillow for the webp step)
const { chromium } = require('playwright-core'); const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const URL = process.env.URL || 'http://127.0.0.1:8765/index.html', OUT = path.join(__dirname, '..', 'assets', 'ui', 'creatures'), PX = 256;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto(URL); await p.waitForFunction(() => typeof Creatures !== 'undefined' && typeof THREE !== 'undefined', null, { timeout: 120000 });
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(CREATURE_DATA).filter((k) => { const d = CREATURE_DATA[k]; return d && d.model && d.hp > 0 && !/^player|mosby|theus|mole/.test(k); }));
  for (const id of ids) {
    const url = await p.evaluate(async ({ id, PX }) => {
      try { await Creatures.load(id); } catch (e) { return 'ERR ' + e.message; }
      for (let k = 0; k < 200 && Creatures.pending(); k++) await new Promise((r) => setTimeout(r, 50));
      const I = Creatures.make(id, { screenEnc: true }); if (!I) return 'ERR make';
      const cv = document.createElement('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(PX, PX, false); R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.setClearColor(0, 0); /* the 3D map's own output (sRGB + ACES), so screenEnc models read as they do in game */
      const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4236, 0.75)); const L1 = new THREE.DirectionalLight(0xfff0dc, 0.9); L1.position.set(1.4, 2.4, 2.6); sc.add(L1); const L2 = new THREE.DirectionalLight(0xbfd8ff, 0.35); L2.position.set(-2, 1, -1.5); sc.add(L2);
      sc.add(I.root); try { if (I.play) { I.play((CREATURE_DATA[id].clips || {}).idle || 'Idle'); I.mixer.update(0.4); } } catch (e) {}
      I.root.rotation.y = 0.45; I.root.updateMatrixWorld(true);
      const box = new THREE.Box3(); I.root.traverse((o) => { if (o.isMesh && !o.userData.isInk) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); box.union(bb); } });
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), r = Math.max(s.x, s.y, s.z) * 0.5;
      const cam = new THREE.PerspectiveCamera(28, 1, 0.01, 200), d = r / Math.tan((28 / 2) * Math.PI / 180) * 1.12; cam.position.set(c.x, c.y + r * 0.25, c.z + d); cam.lookAt(c);
      I.root.traverse((o) => { const u = o.material && o.material.userData && o.material.userData.uniforms; if (u && u.uRes) u.uRes.value.set(PX, PX); });
      const texOk = () => { let ok = true; I.root.traverse((o) => { const m = o.material; if (m && m.map && !m.map.image) ok = false; }); return ok; }; for (let k = 0; k < 300 && (Creatures.pending() || !texOk()); k++) await new Promise((r) => setTimeout(r, 50)); /* its colour atlas decodes after make() */ R.render(sc, cam); await new Promise((r) => setTimeout(r, 300)); R.render(sc, cam); const out = cv.toDataURL('image/png'); R.dispose(); R.forceContextLoss(); return out; }, { id, PX });
    if (!url.startsWith('data:')) { console.log(id, url); continue; }
    const png = path.join(OUT, id + '.png'); fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}').convert('RGBA'); bb=im.getbbox() or (0,0,${PX},${PX}); w=max(bb[2]-bb[0],bb[3]-bb[1])+16; cx=(bb[0]+bb[2])//2; cy=(bb[1]+bb[3])//2; n=Image.new('RGBA',(w,w)); n.paste(im.crop((cx-w//2,cy-w//2,cx-w//2+w,cy-w//2+w)),(0,0)); n.resize((128,128),Image.LANCZOS).save('${png.replace(/\.png$/, '.webp')}','WEBP',quality=88,method=6)`]);
    fs.unlinkSync(png); console.log('baked', id);
  }
  await b.close();
})();
