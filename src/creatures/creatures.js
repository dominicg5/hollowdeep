/* ===== Creatures: loading, building and animating any CREATURE_DATA entry (src/creatures/data.js) (t661).
   Public API (the Attack Playground in char3d.js uses only this):
     Creatures.get(id)        -> its data row (stats, model, clips, look)
     Creatures.load(id)       -> Promise: fetches + parses its GLB once (cached)
     Creatures.make(id)       -> one instance { id, def, root (Group, feet at y 0, facing +z), model, mixer, clips, names, play(name, once), mats } or null until loaded
     Creatures.ready(id) / Creatures.error(id)
   A minimal GLB reader covers what the Quaternius creature files hold: nodes, one skin, one mesh of several primitives, LINEAR rotation / translation /
   scale clips, tightly packed buffers. (GD-30) Also Art's golems: several skinned mesh nodes, STEP keys, normalized COLOR_0 vertex paint, and a row with
   shade: 'hdToon' gets Art's chalk toon + ink outline (src/creatures/hd_toon.js) from each GLB material's extras (hd_shade / hd_rim / hd_ink / hd_emis / hd_gloss). ===== */
const Creatures = (() => {
  const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, NMAX = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }, NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const ST = {}; // id -> { gl, bin, p, err }
  const XD = {}; // (t718s2692) extra rows registered at runtime (def) - not creatures of their own: the golems' far LOD stand-ins (WorldGolems), kept out of CREATURE_DATA / ids
  const get = (id) => CREATURE_DATA[id] || XD[id] || null, st = (id) => ST[id] || (ST[id] = { gl: null, bin: null, p: null, err: null });
  // (t740u) also interleaved views (byteStride) and KHR_mesh_quantization's normalized integers (read back to floats: positions, normals, uvs, weights, quantized
  // keys); a stride is a multiple of the component size (glTF), so the interleaved copy is read element by element. Sparse accessors (no base bufferView = zeros,
  // then sparse.values written at sparse.indices): Art's Theus v3 morph targets (corr_shoulder_raise) are stored this way.
  function accDense(S, a) { const g = S.gl, T = CT[a.componentType], n = NC[a.type], es = T.BYTES_PER_ELEMENT; if (a.bufferView == null) return new T(a.count * n);
    const bv = g.bufferViews[a.bufferView], st = bv.byteStride || n * es, off = S.bin.byteOffset + (bv.byteOffset || 0) + (a.byteOffset || 0);
    if (st === n * es) return new T(S.bin.buffer.slice(off, off + a.count * n * es)); const src = new T(S.bin.buffer.slice(off, off + (a.count - 1) * st + n * es)), k = st / es, arr = new T(a.count * n); for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) arr[q * n + c] = src[q * k + c]; return arr; }
  function acc(S, i) { const g = S.gl, a = g.accessors[i], T = CT[a.componentType], n = NC[a.type], arr = accDense(S, a);
    if (a.sparse) { const sp = a.sparse, idx = accDense(S, { componentType: sp.indices.componentType, type: 'SCALAR', count: sp.count, bufferView: sp.indices.bufferView, byteOffset: sp.indices.byteOffset || 0 }), val = accDense(S, { componentType: a.componentType, type: a.type, count: sp.count, bufferView: sp.values.bufferView, byteOffset: sp.values.byteOffset || 0 });
      for (let q = 0; q < sp.count; q++) { const at = idx[q] * n; for (let c = 0; c < n; c++) arr[at + c] = val[q * n + c]; } }
    if (a.normalized && T !== Float32Array) { const mx = NMAX[a.componentType], f = new Float32Array(arr.length); for (let q = 0; q < arr.length; q++) f[q] = Math.max(arr[q] / mx, -1); return { arr: f, n, norm: false }; }
    return { arr, n, norm: !!a.normalized }; }
  const PEND = { f: 0, i: 0 }; // (t790u boot) GLB fetches + embedded images still decoding: the boot screen waits for 0
  function load(id) { const D = get(id); if (!D) return Promise.reject(new Error('no creature ' + id)); const S = st(id); if (S.p) return S.p;
    PEND.f++; let pf = true; const pd = () => { if (pf) { pf = false; PEND.f--; } };
    S.p = fetch(D.model).then((r) => { if (!r.ok) throw new Error(id + ' ' + r.status); return r.arrayBuffer(); }).then((ab) => { const dv = new DataView(ab); let o = 12;
      while (o < ab.byteLength) { const len = dv.getUint32(o, true), type = dv.getUint32(o + 4, true); if (type === 0x4e4f534a) S.gl = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, o + 8, len))); else if (type === 0x004e4942) S.bin = new Uint8Array(ab, o + 8, len); o += 8 + len; }
      if (!S.gl || !S.bin) throw new Error(id + ': bad glb'); S.tex = texs(S, D); S.err = null; pd(); return true; }).catch((e) => { pd(); S.err = String(e); S.p = null; throw e; }); return S.p; }
  // (GD-33) the GLB's embedded images as textures (glTF: sRGB colour, no flip), decoded in the background - drawn as soon as each image arrives
  function texs(S, D) { const cap = texCap(D); const g = S.gl; return (g.textures || []).map((t) => { const src = t.source != null ? t.source : t.extensions && t.extensions.EXT_texture_webp ? t.extensions.EXT_texture_webp.source : null, im = g.images && g.images[src], /* (t740u: EXT_texture_webp - the browser decodes the WebP) */ bv = im && g.bufferViews[im.bufferView]; if (!bv) return null; const T = new THREE.Texture(); T.flipY = false; T.encoding = THREE.sRGBEncoding;
      const sp = (g.samplers || [])[t.sampler] || {}; if (sp.wrapS) T.wrapS = sp.wrapS; if (sp.wrapT) T.wrapT = sp.wrapT; if (sp.magFilter) T.magFilter = sp.magFilter; if (sp.minFilter) T.minFilter = sp.minFilter;
      const by = new Uint8Array(S.bin.buffer, S.bin.byteOffset + (bv.byteOffset || 0), bv.byteLength), key = texKey(by, im.mimeType, T); if (TXC.has(key)) return TXC.get(key); TXC.set(key, T); T.userData.texKey = key;
      const url = URL.createObjectURL(new Blob([by], { type: im.mimeType || 'image/jpeg' })), I = new Image(); PEND.i++; I.onerror = () => { PEND.i--; }; I.onload = () => { PEND.i--; T.image = capImg(I, cap); T.needsUpdate = true; URL.revokeObjectURL(url); }; I.src = url; return T; }); }
  /* (t777, iPhone memory - GD-1 was an iPhone reload crash) one Texture per distinct embedded image: keyed by its bytes (FNV-1a over all of them + length + type) and
     sampler, so a far stand-in (Art's lod_far packs the full model's image bytes unchanged, same UVs) draws with the full model's own Texture - one decode, one GPU
     upload - whichever of the two loads first, and images repeated across GLBs (the plain 2048 emissive most of the new monsters carry) are uploaded once */
  const TXC = new Map();
  /* (t891u, iPhone Safari tab crash in the Attack arena) on a phone (QUALITY mobile) an arena / wild creature's embedded image larger than PLAYGROUND_COMBAT.MOBILE_TEX_MAX
     (1024) is resampled to it once, as it decodes: the old 2048 atlases cost ~22 MB of GPU memory each (with mips) and the arena context held ~326 MB of them on top of
     the map's own copies. At phone size and the arena's camera the GPU already samples their 1024 (or smaller) mip level, so what is drawn is the same; the decoded
     16 MB bitmap is not kept either (the 4 MB canvas is the texture's image). Her body (asIs player rows), Theus, NPCs and the skill tree are never touched; nor is desktop. */
  function texCap(D) { try { if (!D || D.asIs || typeof QUALITY === 'undefined' || QUALITY.name !== 'mobile' || typeof PLAYGROUND_COMBAT === 'undefined') return 0; const mx = PLAYGROUND_COMBAT.MOBILE_TEX_MAX; if (!mx) return 0;
      const kind = String(D.id || '').replace(/_lod$/, ''); return PLAYGROUND_COMBAT.CREATURES.some((r) => r.id === kind) ? mx : 0; } catch (e) { return 0; } }
  function capImg(I, cap) { const w = I.naturalWidth || I.width, h = I.naturalHeight || I.height; if (!cap || !w || !h || (w <= cap && h <= cap)) return I;
    try { const k = cap / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(I, 0, 0, c.width, c.height); c.userData = { capFrom: [w, h] }; return c; } catch (e) { return I; } }
  function texKey(by, mime, T) { let h = 0x811c9dc5; for (let i = 0; i < by.length; i++) { h ^= by[i]; h = Math.imul(h, 0x01000193); } return [mime, by.length, (h >>> 0).toString(16), T.wrapS, T.wrapT, T.magFilter, T.minFilter].join('|'); }
  // (colour check, Dominic t628u) glTF base colour and emissive images are sRGB (as Art's viewer's GLTFLoader reads them); they were left at three's Linear default,
  // so on the sRGB-output map they drew lighter than his viewer. Only colour maps go through here - any data map (normal, metal/roughness) stays Linear
  function srgbTex(T) { if (T && T.encoding !== THREE.sRGBEncoding) { T.encoding = THREE.sRGBEncoding; if (T.image) T.needsUpdate = true; } return T; }
  // (GD-30) Art's look, the same settings as his viewer (creature_pipeline/scripts/viewer.html) minus the stone atlas (not shipped with the GLB): vertex paint carries the colour
  function hdMat(D, gm, A, gc, O, TX) { const nm = gm.name || '', ud = gm.extras || {}, T = HDToon, lum = /Lumenite/.test(nm), glow = hasGlow(D, A, gc);
    const m = lum ? T.makeChalkMaterial({ flat: true, grain: 0.1, tooth: 0.06, emissive: ud.hd_emis ?? 0.3, facet: 0.55, shade: ud.hd_shade ?? 0x2c6a74, rim: ud.hd_rim ?? 0xeafff8, rimAmt: 0.7 + (ud.hd_gloss ?? 0) * 0.6, lift: 0.05 })
      : T.makeChalkMaterial({ grain: ud.hd_grain ?? 0.55, tooth: ud.hd_tooth ?? 0.26, stroke: ud.hd_stroke ?? 0.75, scale: 7, rim: ud.hd_srim, rimAmt: ud.hd_srimAmt, shade: ud.hd_sshade, lift: ud.hd_lift,
          rimE: ud.hd_rimE, rimE0: ud.hd_rimE0, rimE1: ud.hd_rimE1, rimMix: ud.hd_rimMix, rimMask: ud.hd_rimMask }); /* (GD-33: his viewer's non-crystal mapping of the material extras; the golem Stone carries none, so its defaults are unchanged) */
    if (!lum) { const pb = gm.pbrMetallicRoughness || {}, tx = (k) => (k && TX && TX[k.index]) || null; if ((ud.hd_usemap || D.useMap) && tx(pb.baseColorTexture)) m.map = srgbTex(tx(pb.baseColorTexture));
      if (ud.hd_useemis && tx(gm.emissiveTexture)) { m.emissiveMap = srgbTex(tx(gm.emissiveTexture)); m.emissive.set(0xffffff); m.emissiveIntensity = ud.hd_emisK ?? 1; } /* (as his viewer: albedo / emissive maps only when the extras ask; D.useMap: a row with a map and no hd_usemap, Art's Theus v3) */
      if (ud.hd_rimMask && A && A._HD_GLOW != null) rimMaskBind(m); if (!A || A.COLOR_0 == null) m.vertexColors = false; } /* (the glowing rim only where Art's _HD_GLOW mask says; his shader reads it only with the stone atlas on) */
    /* (t705u / t542) crackGlow: Art's per-ore glow on the crystals, crack veins and eyes = the golem's hd_glow colour (its Stone material extras) x the _HD_GLOW vertex
       value (0..1) x 1.6, added to the emissive. Art's shader only does this with his stone atlas on (not shipped), so it is bound here on its own (glowBind); Coal's colour is black = none */
    if (glow) glowBind(m, gc, D.glowGain ?? 1.6);
    const bc = (gm.pbrMetallicRoughness && gm.pbrMetallicRoughness.baseColorFactor) || [1, 1, 1]; m.color.setRGB(bc[0], bc[1], bc[2]); /* (glTF: vertex paint x baseColorFactor; Art's t539 files use 1) */
    if (lum && D.crystalGain) m.color.multiply(new THREE.Color().setRGB(...D.crystalGain)); /* (t539: Art's per-variant crystal lift, from the data row) */
    m.side = gm.doubleSided ? THREE.DoubleSide : THREE.FrontSide; m.name = D.id + ':' + (lum ? 'crystal' : 'stone'); m.userData.ink = lum ? { width: 1.4, color: ud.hd_ink ?? 0x123a3c, worldWidth: 0.012 } : { width: 2.8 }; if (D.srgbOut && !(O && O.screenEnc)) srgbOut(m); if (O && O.screenEnc) m.toneMapped = false; if (gm.alphaMode === 'BLEND') { m.transparent = true; m.opacity = ud.hd_alpha ?? (bc[3] ?? 1); m.depthWrite = false; m.userData.ink = null; } /* (26 Nov: the Glassback Dragonfly's WingGlass - glTF BLEND, Art's hd_alpha 0.43, double-sided; glass gets no ink hull) */ return m; }
  // (GD-30 t704u: 'way too dark') Art's viewer renders with outputEncoding = sRGB; the game renders linear. The golems' vertex paint is linear (glTF COLOR_0), so on our
  // linear output it showed as raw linear values (~3x too dark in the mid-tones). Their materials encode their own output to sRGB, exactly as his viewer's final step does.
  // one per-vertex glow attribute for both uses (crack glow, rim mask)
  function glowDecl(sh) { if (!/varying float vHdGlow/.test(sh.vertexShader)) sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float hdGlow; varying float vHdGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHdGlow = hdGlow;');
    if (!/varying float vHdGlow/.test(sh.fragmentShader)) sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHdGlow;'); }
  function rimMaskBind(m) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); glowDecl(sh);
      sh.fragmentShader = sh.fragmentShader.replace(/#ifdef HD_ATLAS\s*\n\s*if \(uRimMask > 0\.5\) rk \*= vGlow;[^\n]*\n#endif/, '    if (uRimMask > 0.5) rk *= vHdGlow;'); };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|rimMask'; m.userData.rimMask = true; return m; }
  function hasGlow(D, A, gc) { return !!(D.crackGlow && A && A._HD_GLOW != null && gc && Math.max(gc[0], gc[1], gc[2]) > 0); }
  function glowBind(m, gc, k) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey, U = { uHdGlowC: { value: new THREE.Vector3(gc[0], gc[1], gc[2]) }, uHdGlowK: { value: k } };
    m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); Object.assign(sh.uniforms, U);
      glowDecl(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uHdGlowC; uniform float uHdGlowK;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uHdGlowC * vHdGlow * uHdGlowK;'); };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|hdGlow'; m.userData.hdGlow = U; return m; }
  function srgbOut(m) { const prev = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { if (prev) prev.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <encodings_fragment>', '#include <encodings_fragment>\n  gl_FragColor = LinearTosRGB(gl_FragColor);'); };
    m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|srgbOut'; m.userData.srgbOut = true; return m; }
  // (t784u) a UV-mapped row (Art's players): each glTF material keeps its own slot - its base colour map (sRGB), normal map (data: Linear), side and
  // roughness / metalness read off the file; the game's own shading (char3d's toon for the players) is built from these (userData.gltf)
  function uvMat(D, gm, TX) { const pb = (gm && gm.pbrMetallicRoughness) || {}, tx = (k) => (k && TX && TX[k.index]) || null, map = srgbTex(tx(pb.baseColorTexture)), nm = tx(gm && gm.normalTexture);
    if (nm && nm.encoding !== THREE.LinearEncoding) { nm.encoding = THREE.LinearEncoding; if (nm.image) nm.needsUpdate = true; }
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map, side: gm && gm.doubleSided ? THREE.DoubleSide : THREE.FrontSide }); m.name = D.id + ':' + ((gm && gm.name) || 'body');
    m.userData.gltf = { name: (gm && gm.name) || '', map, normalMap: nm, normalScale: (gm && gm.normalTexture && gm.normalTexture.scale) || 1, doubleSided: !!(gm && gm.doubleSided), metal: pb.metallicFactor ?? 1, rough: pb.roughnessFactor ?? 1, color: pb.baseColorFactor || [1, 1, 1, 1] }; return m; }
  function mat(D, name) { const L = (D.look || []).find((r) => r.test.test(name)) || { part: 'body', color: 0xcccccc }, m = new THREE.MeshLambertMaterial({ color: L.color });
    if (L.emissive != null) { m.emissive.setHex(L.emissive); m.emissiveIntensity = L.glow == null ? 1 : L.glow; } m.name = D.id + ':' + L.part; return m; }
  // (GD-32) opt.screenEnc: drawn by a renderer that already encodes sRGB (the 3D map: sRGB + ACES) - no srgbOut of its own, and no tone mapping (Art's viewer has none)
  // (t772u) D.reweight: [{ to, from: [bones], box: [x0, y0, z0, x1, y1, z1], axis (0 x / 1 y / 2 z), ramp: [a, b] }] in the model's own metres (feet on y 0, before
  // scaleM): a vertex whose strongest bone is in 'from', inside the box, moves k of its weight onto 'to', k easing 0 -> 1 from ramp a to b along the axis (a > b runs
  // downward). On a copy of the weights (the loaded arrays are shared by every instance)
  function reweight(D, geo, skel) { const P = geo.attributes.position, J0 = geo.attributes.skinIndex, W0 = geo.attributes.skinWeight, nm = skel.bones.map((b) => b.name);
    const J = new THREE.BufferAttribute(J0.array.slice(), J0.itemSize, J0.normalized), W = new THREE.BufferAttribute(W0.array.slice(), W0.itemSize, W0.normalized); geo.setAttribute('skinIndex', J); geo.setAttribute('skinWeight', W);
    const v = [0, 0, 0], j = [0, 0, 0, 0], w = [0, 0, 0, 0]; let moved = 0;
    for (const r of D.reweight) { const to = nm.indexOf(r.to), from = (r.from || []).map((b) => nm.indexOf(b)), B = r.box;
      if (r.snap) { const [a, b] = r.snap.map((x) => nm.indexOf(x)); if (a < 0 || b < 0) continue; /* (a vertex shared by two bones goes wholly to the one it leans to; r.at / r.keepR: not within keepR m of that joint - the joint keeps its own narrow blend) */
        const at = r.at ? skel.bones[nm.indexOf(r.at)] : null, ap = at ? at.getWorldPosition(new THREE.Vector3()) : null;
        for (let i = 0; i < P.count; i++) { v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i); if (v[0] < B[0] || v[0] > B[3] || v[1] < B[1] || v[1] > B[4] || v[2] < B[2] || v[2] > B[5]) continue;
          j[0] = J.getX(i); j[1] = J.getY(i); j[2] = J.getZ(i); j[3] = J.getW(i); w[0] = W.getX(i); w[1] = W.getY(i); w[2] = W.getZ(i); w[3] = W.getW(i); let wa = 0, wb = 0; for (let q = 0; q < 4; q++) { if (j[q] === a) wa += w[q]; else if (j[q] === b) wb += w[q]; }
          if (wa < 0.15 || wb < 0.15) continue; if (ap && Math.hypot(v[0] - ap.x, v[1] - ap.y, v[2] - ap.z) < r.keepR) continue; const keep = wa >= wb ? a : b; let slot = -1; for (let q = 0; q < 4; q++) if (j[q] === a || j[q] === b) { if (slot < 0 && j[q] === keep) slot = q; else w[q] = 0; } if (slot < 0) { slot = j.findIndex((x) => x === a || x === b); j[slot] = keep; } w[slot] = wa + wb;
          const sum = w[0] + w[1] + w[2] + w[3] || 1; J.setXYZW(i, j[0], j[1], j[2], j[3]); W.setXYZW(i, w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum); moved++; } continue; }
      if (to < 0) continue;
      for (let i = 0; i < P.count; i++) { v[0] = P.getX(i); v[1] = P.getY(i); v[2] = P.getZ(i); if (v[0] < B[0] || v[0] > B[3] || v[1] < B[1] || v[1] > B[4] || v[2] < B[2] || v[2] > B[5]) continue;
        j[0] = J.getX(i); j[1] = J.getY(i); j[2] = J.getZ(i); j[3] = J.getW(i); w[0] = W.getX(i); w[1] = W.getY(i); w[2] = W.getZ(i); w[3] = W.getW(i); let dm = 0; for (let q = 1; q < 4; q++) if (w[q] > w[dm]) dm = q; if (from.length && !from.includes(j[dm])) continue;
        const [a, b] = r.ramp, t = Math.max(0, Math.min(1, (v[r.axis] - a) / (b - a))), k = t * t * (3 - 2 * t); if (k <= 0) continue;
        let slot = j.findIndex((x, q) => x === to && w[q] > 0); for (let q = 0; q < 4; q++) w[q] *= 1 - k; if (slot < 0) { slot = 0; for (let q = 1; q < 4; q++) if (w[q] < w[slot]) slot = q; w[slot] = 0; j[slot] = to; } w[slot] += k;
        const sum = w[0] + w[1] + w[2] + w[3] || 1; J.setXYZW(i, j[0], j[1], j[2], j[3]); W.setXYZW(i, w[0] / sum, w[1] / sum, w[2] / sum, w[3] / sum); moved++; } }
    geo.userData.reweighted = moved; }
  function make(id, opt) { const O = opt || {}, D = get(id), S = ST[id]; if (!D || !S || !S.gl) return null; const g = S.gl, J = (g.skins && g.skins[0] && g.skins[0].joints) || [];
    const nodes = g.nodes.map((n, i) => { const o = J.includes(i) ? new THREE.Bone() : new THREE.Object3D(); o.name = n.name || 'n' + i;
      if (n.translation) o.position.fromArray(n.translation); if (n.rotation) o.quaternion.fromArray(n.rotation); if (n.scale) o.scale.fromArray(n.scale); return o; });
    g.nodes.forEach((n, i) => (n.children || []).forEach((c) => nodes[i].add(nodes[c])));
    const model = new THREE.Group(); model.name = D.id + 'Model'; for (const i of g.scenes[g.scene || 0].nodes) model.add(nodes[i]); model.updateMatrixWorld(true);
    let skel = null, TQ = null; if (g.skins && g.skins[0]) { const sk = g.skins[0], ibm = acc(S, sk.inverseBindMatrices).arr, bones = sk.joints.map((j) => nodes[j]), IB = bones.map((_, k) => new THREE.Matrix4().fromArray(ibm, k * 16));
      /* (t740u) KHR_mesh_quantization on a skinned mesh (glTF-Transform): the positions are stored in the quantized box and its de-quantization is folded into every
         inverse bind matrix. In the rest pose joint x IBM is that one transform (TQ): it is moved onto the vertices so the mesh is in model metres again (bounds,
         measures, ink), and taken back out of the IBMs - the skin draws exactly as before */
      if ((g.extensionsUsed || []).includes('KHR_mesh_quantization')) { const m = bones[0].matrixWorld.clone().multiply(IB[0]); if (Math.abs(m.determinant() - 1) > 1e-4 || m.elements[12] ** 2 + m.elements[13] ** 2 + m.elements[14] ** 2 > 1e-10) { TQ = m; const qi = m.clone().invert(); for (const b of IB) b.multiply(qi); } }
      skel = new THREE.Skeleton(bones, IB); }
    const mats = [], gc = D.glowColor || ((g.materials || []).find((q) => q.extras && q.extras.hd_glow) || { extras: {} }).extras.hd_glow; /* (Mosby: his row's glowColor - the GLB's hd_glow is black) */ /* (t542: the golem's glow colour, on its Stone material) */
    g.nodes.forEach((n, i) => { if (n.mesh == null) return; for (const p of g.meshes[n.mesh].primitives) { const geo = new THREE.BufferGeometry(), A = p.attributes, put = (k, nm) => { if (A[k] == null) return; const a = acc(S, A[k]); geo.setAttribute(nm, new THREE.BufferAttribute(a.arr, a.n, a.norm)); };
        put('POSITION', 'position'); put('NORMAL', 'normal'); if (TQ && skel) { geo.attributes.position.applyMatrix4(TQ); if (geo.attributes.normal) { geo.attributes.normal.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(TQ)); /* (applyNormalMatrix renormalises each) */ } } put('JOINTS_0', 'skinIndex'); put('WEIGHTS_0', 'skinWeight'); if (D.reweight && !D.asIs && skel && geo.attributes.skinWeight) reweight(D, geo, skel); if (p.indices != null && !geo.index) geo.setIndex(new THREE.BufferAttribute(acc(S, p.indices).arr, 1)); /* (set before rigFix: Theus's leg repair walks the mesh's triangles) */ if (typeof D.rigFix === 'function' && skel && geo.attributes.skinWeight) D.rigFix(geo, skel); /* (a row's own rig repair on this instance's bones + a copy of its weights: Theus's misplaced hammer-arm joints and chin, FORGE.rigFix) */ /* (t772u) a row's weight fixes (chins on heads, hands on forearms, feet on legs) */ if (D.shade === 'hdToon') { put('COLOR_0', 'color'); if (hasGlow(D, A, gc) || (((g.materials[p.material] || {}).extras || {}).hd_rimMask && A._HD_GLOW != null)) put('_HD_GLOW', 'hdGlow'); put('TEXCOORD_0', 'uv'); } else if (D.uv) put('TEXCOORD_0', 'uv'); /* (t740u: a textured row with its own look, e.g. the player) */ /* (the golems' painted swatches + Art's _HD_GLOW per-vertex glow, t542) */ /* (the index is set above, before rigFix) */
        if (p.targets && p.targets.length) { const tnames = ((g.meshes[n.mesh].extras || {}).targetNames) || p.targets.map((_, i) => 'morph_' + i); const infl = (g.meshes[n.mesh].weights && g.meshes[n.mesh].weights.slice()) || p.targets.map(() => 0);
          const pos = [], nrm = []; p.targets.forEach((t) => { if (t.POSITION != null) { const a = acc(S, t.POSITION); pos.push(new THREE.Float32BufferAttribute(a.arr, 3)); } if (t.NORMAL != null) { const a = acc(S, t.NORMAL); nrm.push(new THREE.Float32BufferAttribute(a.arr, 3)); } });
          if (pos.length) geo.morphAttributes.position = pos; if (nrm.length) geo.morphAttributes.normal = nrm; geo.morphTargetsRelative = true; geo.userData.morphNames = tnames; geo.userData.morphInfl = infl; }
        const m = D.shade === 'hdToon' && typeof HDToon !== 'undefined' ? hdMat(D, g.materials[p.material], A, gc, O, S.tex) : D.uv ? uvMat(D, g.materials[p.material], S.tex) : mat(D, g.materials[p.material].name), sm = skel ? new THREE.SkinnedMesh(geo, m) : new THREE.Mesh(geo, m); sm.name = m.name; sm.castShadow = true; sm.frustumCulled = false;
        if (geo.morphAttributes.position && geo.morphAttributes.position.length) { const infl = (geo.userData.morphInfl || geo.morphAttributes.position.map(() => 0)).slice(), tnames = geo.userData.morphNames || infl.map((_, k) => 'morph_' + k);
          sm.morphTargetInfluences = infl; sm.morphTargetDictionary = Object.fromEntries(tnames.map((nm, k) => [nm, k])); m.morphTargets = true; if (geo.morphAttributes.normal && geo.morphAttributes.normal.length) m.morphNormals = true;
          nodes[i].morphTargetInfluences = infl; nodes[i].morphTargetDictionary = sm.morphTargetDictionary; } /* (glTF morphs: relative displacements; the weights track binds to the mesh node name, so the node shares the same influences array as the skinned mesh) */
        nodes[i].add(sm); mats.push(m); } });
    // (GD-12: the invisible mushroom) glTF skinning ignores the skinned mesh node's own transform - the joints' world matrices x inverse bind matrices already place
    // every vertex. FBX2glTF puts the 100x / -90 deg X export transform on BOTH the armature and the mesh node, so binding with the mesh's matrixWorld applied it twice:
    // a ~60 m mesh around the camera (only shards of it on screen). Identity bind matrix; 'attached' mode cancels the mesh node transform (bindMatrixInverse = its inverse).
    model.updateMatrixWorld(true); if (skel) { model.traverse((o) => { if (o.isSkinnedMesh) o.bind(skel, new THREE.Matrix4()); }); model.updateMatrixWorld(true); }
    if (D.shade === 'hdToon' && typeof HDToon !== 'undefined') { const body = []; model.traverse((o) => { if (o.isMesh && o.material.userData.ink) body.push(o); }); const dpr = (typeof devicePixelRatio !== 'undefined' && devicePixelRatio) || 1;
      for (const o of body) { const ol = HDToon.addInkOutline(o, o.material.userData.ink); if (D.srgbOut && !O.screenEnc) srgbOut(ol.material); if (O.screenEnc) ol.material.toneMapped = false; ol.userData.uniformsRes = true; ol.material.userData.uniforms.uRes.value.set((typeof innerWidth !== 'undefined' ? innerWidth : 1080) * dpr, (typeof innerHeight !== 'undefined' ? innerHeight : 1080) * dpr);
        if (o.morphTargetInfluences && o.geometry.morphAttributes && o.geometry.morphAttributes.position) { ol.geometry.morphAttributes = o.geometry.morphAttributes; ol.geometry.morphTargetsRelative = o.geometry.morphTargetsRelative; ol.morphTargetInfluences = o.morphTargetInfluences; ol.morphTargetDictionary = o.morphTargetDictionary; ol.material.morphTargets = true; if (o.geometry.morphAttributes.normal) ol.material.morphNormals = true; }
        mats.push(ol.material); } }
    // (GD-30 t704u) D.rigid: bones held at their rest pose (riding their parent) in the listed clips - the golems' head, jaw and crystal shards swung 20-70 deg in Walk / Attack
    const RB = (D.rigid && D.rigid.bones) || [], RC = (D.rigid && D.rigid.clips) || []; let stripped = 0;
    const clips = {}; for (const an of g.animations || []) { const tracks = [], kk = an.name.replace(/^.*\|/, ''), rig0 = RC.includes(kk); for (const ch of an.channels) { const s = an.samplers[ch.sampler], nm = nodes[ch.target.node].name; if (rig0 && RB.includes(nm)) { stripped++; continue; } const t = acc(S, s.input).arr, v = acc(S, s.output).arr;
        const ip = s.interpolation === 'STEP' ? THREE.InterpolateDiscrete : undefined; /* (GD-30: the golem clips hold some keys) */
        if (ch.target.path === 'rotation') tracks.push(new THREE.QuaternionKeyframeTrack(nm + '.quaternion', t, v, ip)); else if (ch.target.path === 'translation') tracks.push(new THREE.VectorKeyframeTrack(nm + '.position', t, v, ip)); else if (ch.target.path === 'scale') tracks.push(new THREE.VectorKeyframeTrack(nm + '.scale', t, v, ip)); else if (ch.target.path === 'weights') tracks.push(new THREE.NumberKeyframeTrack(nm + '.morphTargetInfluences', t, v, ip)); }
      const k = an.name.replace(/^.*\|/, ''); clips[k] = new THREE.AnimationClip(k, -1, tracks); }
    // feet on the ground, D.height tall (measured in the bind pose)
    const bb = new THREE.Box3(), pv = new THREE.Vector3(); model.traverse((o) => { if (!o.isMesh || o.userData.isInk) return; const P = o.geometry.attributes.position;
      if (o.isSkinnedMesh) { for (let i = 0; i < P.count; i++) { pv.fromBufferAttribute(P, i); o.boneTransform(i, pv); bb.expandByPoint(pv.applyMatrix4(o.matrixWorld)); } } /* (where the skin really draws it, bones applied) */
      else { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
    const h = Math.max(1e-4, bb.max.y - bb.min.y), k = D.keepOrigin ? 1 : (D.height || 1) / h; model.scale.setScalar(k); if (!D.keepOrigin) model.position.set(-(bb.min.x + bb.max.x) / 2 * k, -bb.min.y * k, -(bb.min.z + bb.max.z) / 2 * k); /* (centred on its root, feet on the ground; t740u keepOrigin: already game size with its feet at its origin - Art's players, whose bones the pose code drives in place) */ const bbM = bb;
    const root = new THREE.Group(); root.name = D.id; root.add(model);
    const rest = {}; if (skel) for (const b of skel.bones) rest[b.name] = b.quaternion.clone(); /* (bind / rest pose, before any clip runs) */
    return player({ id, def: D, root, model, clips, mats, names: Object.keys(clips), stripped, rest, bones: skel ? skel.bones : [], tex: S.tex, box: bbM }); }
  // its mixer + play(): (GD-30 t706u: the golem's feet 'split as if a double animation') one clip at a time: every other running action fades out (not only the last one),
  // and a loop that is still fading out is taken back from where it is instead of being reset to frame 0 under the other clip (walk / idle flicker restarted Walk every switch)
  function player(I) { const mixer = new THREE.AnimationMixer(I.model), clips = I.clips, acts = new Set(); let starts = 0;
    const CS = {}; if (I.def && I.def.clipSpeed) for (const k in I.def.clipSpeed) { const n = (I.def.clips || {})[k]; if (n) CS[n] = I.def.clipSpeed[k]; } /* (arena28) a row's clipSpeed: { walk: 1.6 } plays its Walk clip 1.6x (its walkSpd already counts it) */
    const play = (name, once) => { const c = clips[name]; if (!c) return null; const a = mixer.clipAction(c); acts.add(a); for (const o of acts) if (o !== a && o.enabled && o.getEffectiveWeight() > 0) o.fadeOut(0.12); /* (a finished clamped one-shot counts too) */
      const live = !once && a.isRunning() && a.getEffectiveWeight() > 0.01; if (live) { a.stopFading(); a.setEffectiveWeight(1); } else { a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = !!once; a.timeScale = CS[name] || 1; a.fadeIn(0.12).play(); starts++; } return a; };
    /* (26 Nov, the Skytalon hawk) a row's boneClamp limits a bone's twist about its own axis to downMax deg on its 'down' side of the rest pose, after every
       mixer update (each clip writes the bone afresh, so this never builds up); the swing part of the pose is kept */
    const BC = (I.def.asIs ? [] : I.def.boneClamp || []).map((c) => ({ c, b: (I.bones || []).find((x) => x.name === c.bone), ax: new THREE.Vector3(...c.axis).normalize() })).filter((q) => q.b && I.rest[q.c.bone]);
    if (BC.length) { const up = mixer.update.bind(mixer), d = new THREE.Quaternion(), tw = new THREE.Quaternion(), sw = new THREE.Quaternion(), p = new THREE.Vector3();
      mixer.update = (dt) => { const r = up(dt); for (const q of BC) { const R0 = I.rest[q.c.bone]; d.copy(R0).invert().multiply(q.b.quaternion); p.set(d.x, d.y, d.z); const k = p.dot(q.ax); tw.set(q.ax.x * k, q.ax.y * k, q.ax.z * k, d.w); if (tw.lengthSq() < 1e-12) continue; tw.normalize();
        let a = 2 * Math.atan2(tw.x * q.ax.x + tw.y * q.ax.y + tw.z * q.ax.z, tw.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; const lim = q.c.downMax * Math.PI / 180;
        if (a * q.c.down <= lim) continue; sw.copy(d).multiply(tw.clone().invert()); tw.setFromAxisAngle(q.ax, lim * q.c.down); q.b.quaternion.copy(R0).multiply(sw).multiply(tw); } return r; }; I.clamped = BC.map((q) => q.c.bone); }
    Object.assign(I, { mixer, play, clipRate: (name) => CS[name] || 1 }); Object.defineProperty(I, 'running', { get: () => [...acts].filter((o) => o.isRunning() && o.getEffectiveWeight() > 0.01).map((o) => o.getClip().name) }); Object.defineProperty(I, 'starts', { get: () => starts });
    if (typeof MobFx !== 'undefined' && !I.def.asIs) MobFx.install(I); /* (t784u: never on an asIs row - Art's player: only his clips move her bones) */ /* (t772u) the procedural layer: flight, lunges, flinches, coin-burst deaths, flames (src/creatures/mob_fx.js) */
    I.play((I.def.clips && I.def.clips.idle) || 'Idle'); return I; }
  // (GD-32) another instance of a built one: three's SkeletonUtils.clone (examples/jsm/utils/SkeletonUtils.js, r149 - not in our three.min.js), the same geometry and
  // materials (one GPU copy per ore however many golems), its own bones, skeleton and mixer; the clips are shared
  function clone(T) { const src = T.model, cp = src.clone(), sL = new Map(), cL = new Map(), walk = (a, b) => { sL.set(b, a); cL.set(a, b); for (let i = 0; i < a.children.length; i++) walk(a.children[i], b.children[i]); }; walk(src, cp);
    cp.traverse((n) => { if (!n.isSkinnedMesh) return; const sm = sL.get(n), sk = sm.skeleton.clone(); sk.bones = sm.skeleton.bones.map((b) => cL.get(b)); n.bind(sk, sm.bindMatrix.clone()); });
    const root = new THREE.Group(); root.name = T.id; root.add(cp); const bones = T.bones.map((b) => cL.get(b)), mats = T.mats;
    return player({ id: T.id, def: T.def, root, model: cp, clips: T.clips, mats, names: T.names, stripped: T.stripped, rest: T.rest, bones, clone: true }); }
  return { pending: () => PEND.f + PEND.i, texCache: () => TXC, texCap: (id) => texCap(get(id)), get, load, make, clone, def: (id, row) => (XD[id] = Object.assign({}, row, { id })), gl: (id) => (ST[id] && ST[id].gl) || null, ready: (id) => !!(ST[id] && ST[id].gl), error: (id) => (ST[id] && ST[id].err) || null, get ids() { return Object.keys(CREATURE_DATA); } };
})();
