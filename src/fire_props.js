/* ---------- FireProps (Dominic via Art, 6 Dec 2026: cooking_fires_v1 - home_fireplace_prop_v5 + campfire_prop_v4). Numbers: FIRE_CFG (src/fire_props_data.js).
   hearth(o) / camp(o) build a prop as one merged, vertex-coloured, mottled-stone mesh (one draw) + a flame mesh (crossed tongue quads), a soft glow and a few embers, all driven by
   ONE shader clock (tick / step): no lights, no per-frame allocation. The Ledge room asks for hearth() (src/char3d.js); the dock campfires are placed by tick(o) from M3.render and
   collide through cols() (src/explore.js). Per-scope materials ('room' / 'world') so the room's occlusion fade never touches the world's fires. ---------- */
const FireProps = (() => {
  const C = FIRE_CFG, TAU = Math.PI * 2, PI = Math.PI;
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // ---- geometry helpers (build time only: allocation is fine here)
  function rb(w, h, d, r, seg) { seg = seg || 2; const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), P = g.attributes.position, N = g.attributes.normal, hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < P.count; i++) { v.set(P.getX(i), P.getY(i), P.getZ(i)); c.set(clamp(v.x, -hw, hw), clamp(v.y, -hh, hh), clamp(v.z, -hd, hd)); v.sub(c); if (v.lengthSq() > 1e-12) { N.setXYZ(i, v.x, v.y, v.z); N.setXYZ(i, v.x / v.length(), v.y / v.length(), v.z / v.length()); v.setLength(r); } v.add(c); P.setXYZ(i, v.x, v.y, v.z); } return g; }
  function rock(seed) { const g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, r = rng(seed * 977 + 3), k = new Map();
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), key = x.toFixed(3) + ',' + y.toFixed(3) + ',' + z.toFixed(3); if (!k.has(key)) k.set(key, 0.82 + hash(x * 3.1 + seed, y * 2.7, z * 3.9 + seed * 1.3) * 0.36); const f = k.get(key); P.setXYZ(i, x * f, Math.max(y * f, -0.42), z * f); }
    g.computeVertexNormals(); return g; }
  function flip(g) { g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N = g.attributes.normal, t = [0, 0, 0];
    for (let i = 0; i + 2 < P.count; i += 3) { for (const a of ['position', 'normal', 'uv']) { const A = g.attributes[a]; if (!A) continue; for (let q = 0; q < A.itemSize; q++) { t[0] = A.array[(i + 1) * A.itemSize + q]; A.array[(i + 1) * A.itemSize + q] = A.array[(i + 2) * A.itemSize + q]; A.array[(i + 2) * A.itemSize + q] = t[0]; } } }
    for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); return g; }
  // ---- merge builder: parts -> positions / normals / vertex colours / planar-triplanar uvs
  const _m = new THREE.Matrix4(), _pm = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3(), _nn = new THREE.Vector3(), _c = new THREE.Color(), _c2 = new THREE.Color();
  const mkB = () => ({ p: [], n: [], c: [], uv: [] });
  // add(b, geo, colour, pos, rot, scl, o): o.M parent matrix, o.j colour jitter, o.top top-light, o.topHex colour toward the top faces, o.f(x, y, z, ny) extra multiplier, o.uvk uv per metre
  function add(b, geo, hex, pos, rot, scl, o) { o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, N = g.attributes.normal;
    _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, 'YXZ'); _q.setFromEuler(_e); _p.set(pos ? pos[0] : 0, pos ? pos[1] : 0, pos ? pos[2] : 0); _s.set(scl ? scl[0] : 1, scl ? scl[1] : 1, scl ? scl[2] : 1); _m.compose(_p, _q, _s); if (o.M) _m.premultiply(o.M); _n3.getNormalMatrix(_m);
    const j = o.j != null ? o.j : 0.1, top = o.top != null ? o.top : 0.24, uvk = o.uvk || 1.6; _c.set(hex); if (o.topHex != null) _c2.set(o.topHex);
    for (let i = 0; i < P.count; i++) { _v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(_m); _nn.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(_n3).normalize();
      let r = _c.r, gg = _c.g, bb = _c.b; if (o.topHex != null) { const t = clamp((_nn.y - 0.4) / 0.5, 0, 1); r += (_c2.r - r) * t; gg += (_c2.g - gg) * t; bb += (_c2.b - bb) * t; }
      let f = (0.80 + top * clamp(_nn.y, -0.3, 1)) * (1 + (hash(_v.x * 9.1, _v.y * 7.3, _v.z * 8.7) - 0.5) * j * 2) * (0.9 + 0.1 * clamp(_v.y / 0.5, 0, 1)); if (o.f) f *= o.f(_v.x, _v.y, _v.z, _nn.y);
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_nn.x, _nn.y, _nn.z); b.c.push(r * f, gg * f, bb * f);
      const ax = Math.abs(_nn.x), ay = Math.abs(_nn.y), az = Math.abs(_nn.z); if (ay >= ax && ay >= az) b.uv.push(_v.x * uvk, _v.z * uvk); else if (ax >= az) b.uv.push(_v.z * uvk, _v.y * uvk); else b.uv.push(_v.x * uvk, _v.y * uvk); } }
  function finish(b) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.computeBoundingSphere(); return g; }
  const mat4 = (pos, rot) => { _e.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0, 'YXZ'); _q.setFromEuler(_e); return new THREE.Matrix4().compose(new THREE.Vector3(pos[0], pos[1], pos[2]), _q, new THREE.Vector3(1, 1, 1)); };
  // a split log along local z (cut ends with a darker ring), placed at [x, y, z] with yaw about y and pitch (+z end up)
  function logPart(b, K, x, y, z, len, rad, yaw, pitch, ci, o) { const M = mat4([x, y, z], [-pitch, yaw, 0]), rot = [0, 0, 0];
    add(b, new THREE.CylinderGeometry(rad, rad * 0.94, len, 9, 1, true).rotateX(PI / 2), K.log[ci % K.log.length], null, null, null, Object.assign({ M, j: 0.12, top: 0.2, uvk: 4 }, o));
    for (const s of [-1, 1]) { const E = mat4([0, 0, s * len / 2], [0, s > 0 ? 0 : PI, 0]); E.premultiply(M); add(b, new THREE.CircleGeometry(rad * 0.97, 9), K.cut, null, null, null, { M: E, j: 0.05, top: 0.1 });
      const E2 = mat4([0, 0, s * (len / 2 + 0.002)], [0, s > 0 ? 0 : PI, 0]); E2.premultiply(M); add(b, new THREE.RingGeometry(rad * 0.45, rad * 0.55, 9), K.cutRing, null, null, null, { M: E2, j: 0.03, top: 0.1 }); } }
  // a tuft of moss / fern blades
  function tuft(b, K, x, y, z, size, seed) { const r = rng(seed), n = 9 + ((r() * 4) | 0);
    for (let i = 0; i < n; i++) { const a = r() * TAU, tl = 0.25 + r() * 0.55, L = (0.15 + r() * 0.12) * size, w = (0.016 + r() * 0.009) * size; const g = new THREE.ConeGeometry(w * 1.3, L, 4).translate(0, L / 2, 0); add(b, g, K.moss[(r() * K.moss.length) | 0], [x + Math.cos(a) * 0.012 * size, y, z + Math.sin(a) * 0.012 * size], [tl * Math.sin(a), 0, -tl * Math.cos(a)], [1, 1, 0.45], { j: 0.12, top: 0.3 }); } }
  // ---- the shared look: stone mottling + the flame / glow / ember shaders (one clock, per-scope materials)
  let TEX = null; const CLK = { uTime: { value: 0 }, uViewH: { value: 800 } };
  function tex() { if (TEX) return TEX; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), r = rng(5); x.fillStyle = '#ece7e0'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 520; i++) { const v = 200 + (r() * 55) | 0; x.fillStyle = `rgba(${v},${v - 4},${v - 10},${0.25 + r() * 0.3})`; x.beginPath(); x.ellipse(r() * 128, r() * 128, 1 + r() * 7, 1 + r() * 5, r() * 3, 0, TAU); x.fill(); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(40,34,28,${0.05 + r() * 0.1})`; x.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1); }
    x.strokeStyle = 'rgba(40,34,28,.18)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { x.beginPath(); let px = r() * 128, py = r() * 128; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 22; py += (r() - 0.5) * 22; x.lineTo(px, py); } x.stroke(); }
    TEX = new THREE.CanvasTexture(c); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.anisotropy = 2; return TEX; }
  const VS_FLAME = 'uniform float uTime,uSway,uSpeed;attribute vec4 aF;varying vec2 vUv;varying vec3 vF;void main(){vUv=uv;vF=aF.xyz;float t=uTime*uSpeed;float h=uv.y;float s=sin(t*5.1+aF.x*6.2831)*0.6+sin(t*8.7+aF.x*17.0)*0.4;vec3 p=position;p.y*=1.0+0.10*sin(t*7.3+aF.x*11.0)+0.05*sin(t*12.1+aF.x*5.0);p.x+=(0.30+aF.z*0.25+s*uSway*3.0)*aF.w*h*h;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}';
  const FS_FLAME = 'uniform float uTime,uSpeed,uF;varying vec2 vUv;varying vec3 vF;void main(){float t=uTime*uSpeed;float y=vUv.y;float x=vUv.x-0.5;x+=sin(y*8.0-t*6.5+vF.x*6.2831)*0.05*y+sin(y*15.0-t*9.0+vF.x*3.0)*0.02*y;float hw=0.5*pow(1.0-y,0.75);float m=1.0-smoothstep(hw*0.55,hw,abs(x));m*=smoothstep(0.0,0.06,y);m*=1.0-smoothstep(0.92,1.0,y);vec3 c;if(vF.y<0.5)c=mix(vec3(0.96,0.27,0.04),vec3(1.0,0.62,0.10),smoothstep(0.0,0.7,y));else if(vF.y<1.5)c=mix(vec3(1.0,0.55,0.08),vec3(1.0,0.86,0.28),1.0-y*0.6);else c=mix(vec3(1.0,0.82,0.25),vec3(1.0,0.98,0.75),1.0-y);float a=m*(vF.y<0.5?0.93:1.0)*uF;if(a<0.02)discard;gl_FragColor=vec4(c,a);}';
  const VS_GLOW = 'attribute float aA;varying vec2 vUv;varying float vA;void main(){vUv=uv;vA=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
  const FS_GLOW = 'uniform float uTime,uF,uPulse;varying vec2 vUv;varying float vA;void main(){float d=length((vUv-0.5)*2.0);float g=pow(max(0.0,1.0-d),1.7);float fl=1.0+uPulse*(sin(uTime*9.0)*0.5+sin(uTime*14.3+1.7)*0.5);float a=g*vA*fl*uF;if(a<0.004)discard;gl_FragColor=vec4(1.0,0.52,0.16,a);}';
  const VS_EMB = 'uniform float uTime,uRise,uPx,uViewH;attribute vec4 aE;varying float vT;void main(){float t=fract(uTime*aE.w*0.35+aE.z);vec3 p=position;p.y+=t*uRise;p.x+=sin(uTime*1.7+aE.z*9.0)*0.07*t+aE.x*0.12*t;p.z+=cos(uTime*1.3+aE.z*7.0)*0.05*t+aE.y*0.12*t;vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.5,uPx*(1.0-t*0.7)*projectionMatrix[1][1]*uViewH*0.5/max(0.01,-mv.z));vT=t;}';
  const FS_EMB = 'uniform float uF;varying float vT;void main(){float d=length(gl_PointCoord-0.5)*2.0;float a=(1.0-d)*(1.0-vT)*uF;if(a<0.03)discard;gl_FragColor=vec4(1.0,0.62-0.3*vT,0.18,a);}';
  const SC = {}; // per scope: { flame, glow, ember, stoneMat }
  function scope(name, scale, stoneMat) { if (SC[name]) return SC[name]; const F = C.FLAME, U = (extra) => Object.assign({ uTime: CLK.uTime, uViewH: CLK.uViewH, uF: { value: 1 } }, extra || {});
    const mk = (vs, fs, u, add) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
    return (SC[name] = { scale, stoneMat,
      flame: mk(VS_FLAME, FS_FLAME, U({ uSway: { value: F.SWAY }, uSpeed: { value: F.SPEED } }), false),
      glow: mk(VS_GLOW, FS_GLOW, U({ uPulse: { value: F.GLOW_PULSE } }), true),
      ember: mk(VS_EMB, FS_EMB, U({ uRise: { value: F.EMBER_RISE }, uPx: { value: F.EMBER_PX * scale } }), true) }); }
  function flameMesh(sc, F) { const P = [], A = [], UV = [], I = [], T = F.TONGUES; T.forEach(([ox, oz, hk, wk, yaw, ph, layer], i) => { const w = F.W * wk, h = F.H * hk, cs = Math.cos(yaw), sn = Math.sin(yaw), o = P.length / 3, lean = Math.sin(yaw * 3 + ph * 5);
      for (const [vx, vy, u, v] of [[-0.5, 0, 0, 0], [0.5, 0, 1, 0], [0.5, 1, 1, 1], [-0.5, 1, 0, 1]]) { P.push(F.X + ox + vx * w * cs, F.Y + vy * h, F.Z + oz - vx * w * sn); A.push(ph, layer, lean, h); UV.push(u, v); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(A, 4)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I);
    const m = new THREE.Mesh(g, sc.flame); m.frustumCulled = false; m.renderOrder = 4; m.name = 'fireFlame'; return m; }
  function glowMesh(sc, cx, cy, cz, sx, sy, alpha, flat) { const g = new THREE.PlaneGeometry(1, 1); if (flat) g.rotateX(-PI / 2); g.scale(sx, flat ? 1 : sy, flat ? sy : 1).translate(cx, cy, cz); g.setAttribute('aA', new THREE.Float32BufferAttribute(new Array(4).fill(alpha), 1));
    const m = new THREE.Mesh(g, sc.glow); m.frustumCulled = false; m.renderOrder = 3; m.name = 'fireGlow'; return m; }
  function emberPoints(sc, cx, cy, cz, spread, seed) { const n = C.FLAME.EMBERS, r = rng(seed), P = [], A = []; for (let i = 0; i < n; i++) { P.push(cx + (r() - 0.5) * spread, cy, cz + (r() - 0.5) * spread); A.push(r() * 2 - 1, r() * 2 - 1, r(), 0.6 + r() * 0.8); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(A, 4)); const m = new THREE.Points(g, sc.ember); m.frustumCulled = false; m.renderOrder = 5; m.name = 'fireEmbers'; return m; }
  const bodyMesh = (sc, geo, name) => { const m = new THREE.Mesh(geo, sc.sm || (sc.sm = sc.stoneMat(tex()))); m.name = name; m.castShadow = false; m.receiveShadow = false; return m; };

  // ---- the home fireplace (home_fireplace_prop_v5). o.stoneMat(map) -> a lit material that uses vertex colours (the room passes its toon material)
  function hearth(o) { const H = C.HEARTH, K = H.COL, B = H.BODY, PL = H.PLINTH, M = H.MANTEL, FB = H.FIREBOX, b = mkB(), r = rng(11), sc = scope('room', 1, o.stoneMat), SEAM = H.SEAM;
    const stone = () => K.stone[(r() * K.stone.length) | 0], yA = PL.A_H, yB = FB.FLOOR_Y, yT = yA + B.H, hw = B.OPEN_HW, ySp = yB + B.ARCH_H, W2 = B.W / 2, D = B.D;
    // 1 the stepped stone hearth: a mortar core under each tier, slabs on top
    add(b, new THREE.BoxGeometry(PL.X * 2 - 0.03, yA - 0.01, PL.Z - 0.03), K.mortar, [0, (yA - 0.01) / 2, PL.Z / 2 - 0.005], null, null, { j: 0.04 });
    for (const [x0, x1, z0, z1] of H.A_ROWS) add(b, rb(x1 - x0 - SEAM, yA, z1 - z0 - SEAM, 0.02, 2), stone(), [(x0 + x1) / 2, yA / 2, (z0 + z1) / 2], null, null, { j: 0.09 });
    for (const [x0, x1, z0, z1] of H.B_ROWS) add(b, rb(x1 - x0 - SEAM, PL.B_H + 0.005, z1 - z0 - SEAM, 0.02, 2), stone(), [(x0 + x1) / 2, yA + PL.B_H / 2, (z0 + z1) / 2], null, null, { j: 0.09 });
    // 2 the body: a mortar-dark extruded plate with the arched opening cut through, then block faces laid over it
    { const s = new THREE.Shape(); s.moveTo(-W2, yA); s.lineTo(W2, yA); s.lineTo(W2, yT); s.lineTo(-W2, yT); s.lineTo(-W2, yA); const h = new THREE.Path(); h.moveTo(-hw, yB); h.lineTo(hw, yB); h.lineTo(hw, ySp); h.absarc(0, ySp, hw, 0, PI, false); h.lineTo(-hw, yB); s.holes.push(h);
      add(b, new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false, curveSegments: 16 }), K.stoneDark, null, null, null, { j: 0.05 }); }
    const zf = D + 0.025, tk = 0.12, veneer = (x0, x1, y0, y1, zc, th) => add(b, rb(x1 - x0 - SEAM, y1 - y0 - SEAM, th || tk, 0.03, 2), stone(), [(x0 + x1) / 2, (y0 + y1) / 2, zc != null ? zc : zf - tk / 2], null, null, { j: 0.1 });
    const R = H.PIER_ROWS, oc = H.OUTER_COL, outerRows = [R[0], R[1] - 0.05, R[2] - 0.06, R[3]], NR = R.length - 1, rg = (i) => K.ring[i % K.ring.length], ringBlock = (x0, x1, y0, y1, ci) => add(b, rb(x1 - x0 - SEAM, y1 - y0 - SEAM, tk + 0.02, 0.03, 2), rg(ci), [(x0 + x1) / 2, (y0 + y1) / 2, zf + 0.018 - (tk + 0.02) / 2], null, null, { j: 0.08, top: 0.3 });
    for (const s of [-1, 1]) { const X = (a0, a1) => (s > 0 ? [a0, a1] : [-a1, -a0]), jx = hw + B.RING, [wx0, wx1] = X(jx, W2 - oc), [ox0, ox1] = X(W2 - oc, W2), [jx0, jx1] = X(hw, jx);
      for (let i = 0; i < NR; i++) { veneer(wx0, wx1, R[i], R[i + 1]); veneer(ox0, ox1, outerRows[i], outerRows[i + 1]); }
      // the pale jamb stones: the arch ring carried straight down the sides of the opening to the hearth
      const jy = [R[0], 0.40, ySp]; for (let i = 0; i < jy.length - 1; i++) ringBlock(jx0, jx1, jy[i], jy[i + 1], i + (s > 0 ? 1 : 0));
      // spandrel filler between the ring and the wide column, a touch behind the ring
      { const [fx0, fx1] = X(hw + 0.02, jx + 0.02); add(b, rb(fx1 - fx0, yT - ySp - 0.01, tk, 0.025, 2), K.stoneDark, [(fx0 + fx1) / 2, (ySp + yT) / 2, zf - 0.02 - tk / 2], null, null, { j: 0.06 }); }
      // the pier's outer face (the wall side): a block per course, full depth
      for (let i = 0; i < NR; i++) add(b, rb(0.12, R[i + 1] - R[i] - SEAM, D - 0.05, 0.03, 2), stone(), [s * (W2 - 0.04), (R[i] + R[i + 1]) / 2, D / 2], null, null, { j: 0.1 }); }
    // the arch ring: wedge stones round the opening, a touch proud of the piers; the top row of blocks above it
    { const n = H.VOUSSOIRS, rm = hw + B.RING / 2, tl = 2 * rm * Math.sin(PI / (2 * n)) * 0.97; for (let i = 0; i < n; i++) { const a = PI * (i + 0.5) / n; add(b, rb(tl, B.RING - SEAM, 0.14, 0.028, 2), K.ring[i % K.ring.length], [Math.cos(a) * rm, ySp + Math.sin(a) * rm, zf + 0.018 - 0.07], [0, 0, a - PI / 2], null, { j: 0.08, top: 0.3 }); }
      const yc = ySp + hw + B.RING; for (const [x0, x1] of [[-0.40, -0.14], [-0.14, 0.14], [0.14, 0.40]]) veneer(x0, x1, yc - 0.03, yT, zf - tk / 2 + (x0 === -0.14 ? 0.012 : 0)); }
    // 3 the firebox: hearth floor, brick back wall and side walls in courses (sooted toward the top), the arched ceiling
    { const sootF = (x, y) => 1 - 0.38 * clamp((y - yB) / 0.8, 0, 1), cy = FB.COURSE, bw = 0.15; add(b, rb(hw * 2 - 0.01, yB - yA - 0.003, D - 0.01, 0.008, 2), K.stoneDark, [0, (yA + yB) / 2 - 0.0015, D / 2 + 0.005], null, null, { j: 0.06 });
      const wallW = (y) => (y <= ySp ? hw : Math.sqrt(Math.max(0.0001, hw * hw - (y - ySp) * (y - ySp))));
      for (let y = yB, row = 0; y < ySp + hw - 0.05; y += cy, row++) { const w = wallW(y + cy * 0.5) * 2 - 0.01; if (w < 0.08) break; const n = Math.max(1, Math.round(w / bw)), bwid = w / n, off = (row % 2) * bwid * 0.5;
        for (let i = 0; i <= (row % 2 ? n : n - 1); i++) { const x0 = -w / 2 + i * bwid + (row % 2 ? -bwid * 0.5 : 0), x1 = x0 + bwid, a = Math.max(x0, -w / 2), z = Math.min(x1, w / 2); if (z - a < 0.02) continue; const cc = (r() < 0.45 ? K.brickD : K.brick);
          add(b, new THREE.BoxGeometry(z - a - 0.008, cy - 0.008, 0.02), cc, [(a + z) / 2, y + cy / 2, FB.BACK_Z + 0.01], null, null, { j: 0.12, f: sootF, top: 0.05 }); } }
      for (const s of [-1, 1]) for (let y = yB, row = 0; y < ySp + 0.02; y += cy, row++) { const n = 3, dz = (D - FB.BACK_Z) / n; for (let i = 0; i <= (row % 2 ? n : n - 1); i++) { const e0 = FB.BACK_Z + (i - (row % 2 ? 0.5 : 0)) * dz, z0 = Math.max(e0, FB.BACK_Z), z1 = Math.min(e0 + dz, D); if (z1 - z0 < 0.03) continue;
          add(b, new THREE.BoxGeometry(0.02, cy - 0.008, z1 - z0 - 0.008), r() < 0.45 ? K.brickD : K.brick, [s * (hw - 0.01), y + cy / 2, (z0 + z1) / 2], null, null, { j: 0.12, f: sootF, top: 0.05 }); } }
      add(b, flip(new THREE.CylinderGeometry(hw, hw, D - FB.BACK_Z, 18, 1, true, PI / 2, PI).rotateX(PI / 2)), K.brickD, [0, ySp, (D + FB.BACK_Z) / 2], null, null, { j: 0.1, f: () => 0.62, top: 0 }); }
    // 4 the iron hearth plate, the andirons (post, ball top, scroll foot, bar to the back) and the logs
    const PLt = yB + H.PLATE.H; add(b, rb(H.PLATE.W, H.PLATE.H, H.PLATE.D, 0.012, 2), K.plate, [0, yB + H.PLATE.H / 2, H.PLATE.Z + H.PLATE.D / 2], null, null, { j: 0.06 }); add(b, rb(H.PLATE.W - 0.07, 0.014, H.PLATE.D - 0.07, 0.006, 2), K.plateRim, [0, PLt, H.PLATE.Z + H.PLATE.D / 2], null, null, { j: 0.05 });
    { const A = H.ANDIRON; [-1, 1].forEach((s, i) => { const x = s * A.X, ph = A.POST_H[i], zf2 = A.Z;
        add(b, new THREE.CylinderGeometry(0.017, 0.022, ph, 8), K.iron, [x, PLt + ph / 2, zf2], null, null, { j: 0.04 }); add(b, new THREE.SphereGeometry(A.BALL, 10, 8), K.iron, [x, PLt + ph + A.BALL * 0.55, zf2], null, null, { j: 0.04, top: 0.5 });
        add(b, new THREE.TorusGeometry(0.026, 0.007, 5, 10), K.ironHi, [x, PLt + ph * 0.72, zf2], [PI / 2, 0, 0], null, { j: 0.03 }); add(b, rb(A.BAR, A.BAR, A.BAR_L, 0.012, 2), K.iron, [x, PLt + A.BAR / 2, zf2 - A.BAR_L / 2 + 0.02], null, null, { j: 0.04 });
        add(b, rb(0.12, 0.03, 0.04, 0.012, 2), K.iron, [x, PLt + 0.016, zf2 + 0.01], null, null, { j: 0.04 }); add(b, new THREE.TorusGeometry(0.038, 0.011, 5, 12, PI * 1.5), K.iron, [x + s * 0.06, PLt + 0.018, zf2 + 0.02], [PI / 2, 0, s > 0 ? 0 : PI], null, { j: 0.04 }); }); }
    for (const [x, z, y, len, rad, yaw, pitch, ci] of H.LOGS) logPart(b, K, x, PLt + y, z, len, rad, yaw, pitch, ci);
    // 5 the mantel: one thick slab in the copper-brown of the concept, lighter top and edge
    add(b, rb(M.W, M.T, M.D, M.R, 3), K.mantel, [0, M.Y + M.T / 2, M.D / 2], null, null, { j: 0.06, top: 0.28, topHex: K.mantelTop, uvk: 2.5 });
    add(b, rb(M.W - 0.05, 0.02, M.D - 0.05, 0.008, 2), K.mantelEdge, [0, M.Y + M.T - 0.002, M.D / 2], null, null, { j: 0.05, top: 0.2 });
    // 6 moss and fern tufts in the joints
    H.MOSS.forEach(([x, y, z, sz], i) => tuft(b, K, x, y, z, sz, 31 + i * 7));
    const g = new THREE.Group(); g.name = 'hearth'; g.add(bodyMesh(sc, finish(b), 'hearthStone'));
    const F = H.FLAME; g.add(flameMesh(sc, F)); const G = H.GLOW; for (const [gx, gy, gz, rx, rz, ga] of G.FLOOR) g.add(glowMesh(sc, gx, gy, gz, rx * 2, rz * 2, ga, true)); g.add(glowMesh(sc, G.BOX[0], G.BOX[1], FB.BACK_Z + 0.03, G.BOX[2], G.BOX[3], G.BOX[4], false)); g.add(emberPoints(sc, F.X, F.Y + 0.25, F.Z, 0.22, 3));
    return g; }

  // ---- the dock campfire (campfire_prop_v4)
  function camp(o) { const K = C.CAMP.COL, CP = C.CAMP, b = mkB(), r = rng(23), sc = scope(o.scope || 'world', o.scale || 1, o.stoneMat), R0 = CP.RING_R;
    // packed earth + pebbles inside the ring
    add(b, new THREE.CylinderGeometry(R0 * 0.93, R0 * 1.0, 0.06, 18), K.dirt, [0, 0.03, 0], null, null, { j: 0.12, top: 0.1, uvk: 3 }); add(b, new THREE.CylinderGeometry(0.34, 0.4, 0.07, 14), K.dirtD, [0, 0.036, 0.0], null, null, { j: 0.1, top: 0.05 });
    for (let i = 0; i < CP.PEBBLES; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R0 * 0.82, s = 0.025 + r() * 0.035; add(b, new THREE.IcosahedronGeometry(1, 0), K.pebble[(r() * K.pebble.length) | 0], [Math.cos(a) * d, 0.062, Math.sin(a) * d], [r() * 3, r() * 3, 0], [s * 1.2, s * 0.7, s], { j: 0.1 }); }
    // the ring of boulders
    CP.STONES.forEach(([deg, rk, w, h, d, jy, seed], i) => { const a = deg * PI / 180, rr = R0 * rk; add(b, rock(seed), K.stone[i % K.stone.length], [Math.cos(a) * rr, h * 0.42, -Math.sin(a) * rr], [0, -a + PI / 2 + jy, 0], [w / 2, h / 1.42, d / 2], { j: 0.1, top: 0.34, topHex: K.stoneTop, uvk: 1.8 }); });
    for (const [x, z, y, len, rad, yaw, pitch, ci] of CP.LOGS) logPart(b, K, x, y + 0.04, z, len, rad, yaw, pitch, ci);
    { const S = CP.STUB; add(b, new THREE.CylinderGeometry(S.r, S.r * 1.05, S.h, 9), K.log[1], [S.x, S.h / 2 + 0.04, S.z], null, null, { j: 0.12, top: 0.2, uvk: 4 }); add(b, new THREE.CircleGeometry(S.r * 0.98, 9).rotateX(-PI / 2), K.cut, [S.x, S.h + 0.042, S.z], null, null, { j: 0.05 }); add(b, new THREE.RingGeometry(S.r * 0.4, S.r * 0.5, 9).rotateX(-PI / 2), K.cutRing, [S.x, S.h + 0.044, S.z], null, null, { j: 0.03 }); }
    CP.MOSS.forEach(([deg, rk, sz], i) => { const a = deg * PI / 180, rr = R0 * rk; tuft(b, K, Math.cos(a) * rr, 0.0, -Math.sin(a) * rr, sz * 1.6, 90 + i * 5); });
    const g = new THREE.Group(); g.name = 'campfire'; g.add(bodyMesh(sc, finish(b), 'campStone')); const F = CP.FLAME; g.add(flameMesh(sc, F)); const G = CP.GLOW; g.add(glowMesh(sc, G[0], 0.09, G[1], G[2] * 2, G[2] * 2, G[3], true)); g.add(emberPoints(sc, F.X, F.Y + 0.3, F.Z, 0.3, 7));
    return g; }

  // ---- clock: one tick for every fire (uniform writes only)
  function step() { CLK.uTime.value = (performance.now() / 1000) % 3600; const h = (typeof innerHeight === 'number' ? innerHeight : 800) * (typeof devicePixelRatio === 'number' ? Math.min(devicePixelRatio, 2) : 1); if (CLK.uViewH.value !== h) CLK.uViewH.value = h; }
  // ---- the dock campfires: placed beside each dock's bank end once the docks exist, shown with the dock
  let SPOTS = null, FIRES = null, ROOT = null, COLS = null;
  function spots() { if (SPOTS) return SPOTS; if (typeof FishDocks === 'undefined' || !C.CAMP.ON) return []; const D = FishDocks.list(); if (!D || !D.length) return []; const S = C.CAMP.SPOT, WS = FishDocks.CFG.M; SPOTS = D.map((d) => { const w = FishDocks.world(d, S.u, S.v, 0); return { d, x: w[0], z: w[2], r: C.CAMP.COL_R * C.CAMP.SCALE * WS }; }); return SPOTS; }
  function cols() { if (COLS) return COLS; const L = spots(); if (!L.length) return []; COLS = L.map((q) => ({ x: q.x, y: q.z, r: q.r, key: 'campfire' })); return COLS; }
  function hit(x, y, pad) { if (!C.ON || !C.CAMP.ON) return false; for (const q of spots()) if (Math.hypot(x - q.x, y - q.z) < q.r + (pad || 0) + FishDocks.CFG.M * 0.6) return true; return false; }
  function tick(o) { if (!C.ON || !C.CAMP.ON || !o || !o.scene || !o.camera || typeof THREE === 'undefined' || typeof FishDocks === 'undefined') return; const L = spots(); if (!L.length) return; step();
    if (!ROOT) { ROOT = new THREE.Group(); ROOT.name = 'campfires'; FIRES = []; o.scene.add(ROOT); } else if (!ROOT.parent) o.scene.add(ROOT); const cp = o.camera.position, DC = FishDocks.CFG;
    for (const q of L) { const dist = Math.hypot(cp.x - q.d.cx, cp.z - q.d.cy, (cp.y - q.d.h0) * 0.5);
      if (!q.g && !q.dead && dist < DC.BUILD_R * C.CAMP.BUILD_K) { try { const WS = DC.M, CS = C.CAMP.SCALE, f = camp({ scope: 'world', scale: WS * CS, stoneMat: (map) => new THREE.MeshLambertMaterial({ vertexColors: true, map, color: C.CAMP.TONE }) }), mh = o.meshH || M3.meshH; let gy = 0, n = 0; for (let a = 0; a < 6; a++) { const rr = a ? C.CAMP.RING_R * CS * WS : 0; gy += mh(q.x + Math.cos(a * 1.047) * rr, q.z + Math.sin(a * 1.047) * rr); n++; }
          f.scale.setScalar(WS * CS); f.position.set(q.x, gy / n - C.CAMP.SINK * WS, q.z); f.rotation.y = C.CAMP.SPOT.yaw; ROOT.add(f); q.g = f; q.gy = gy / n; } catch (e) { q.dead = true; console.warn('FireProps camp failed', e && e.message || e); } }
      if (q.g) q.g.visible = dist < DC.SHOW_R; } }
  return { CFG: C, hearth, camp, step, tick, cols, hit, spots, info: () => ({ camps: SPOTS ? SPOTS.filter((q) => q.g).length : 0 }) };
})();
