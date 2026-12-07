/* ---------- Fishing rods + the shared magic reel (Dominic via Art, 4 Dec 2026) ----------
   Nine rods (Twig, Bronze, Iron, Steel, Gold, Mithril, Rune, Lumen, Ember Onyx), items only: no Fly Fishing gameplay yet.
   Every number lives in ROD_CFG below (items, levels, costs, shop price, hold, reel placement, shapes, bends, colours, texture files); Craft, Equip, icons and char3d only read it.
   The model of each rod is built from Art's v5 build sheets (concepts/fishing_rods_v5_sheets): the blank is swept along the sheet's slight bow with the sheet's own surface painted on it
   (assets/textures/rods/*.webp, small shared maps unrolled from the sheets: dents, brushed streaks, frost, glyphs, veins, cracks, bark), the grip is real geometry (a spiral of
   overlapping irregular strips, cord X-lash, banded open-tube butt cap); the reel is Fal's raw GLB (assets/models/fishing_reel.glb, used as-is: no remesh, no texture or colour
   change), loaded ONCE on the first rod that is built, shared by every rod.
   Rod frame (metres, her scale): origin at the middle of the grip, +y butt -> tip, +z the side the eyes and the reel are on, +x her right hand's side. */
const ROD_CFG = {
  // the shape in the pickaxe's units (the rod gets the pickaxe's scale on her, PLAYER_MODELS toolK): L = 1.25 x the pickaxe (1.143 = the pickaxe's handle + head)
  L: 1.43,
  GRIP: [0, 0.345], LASH: [0.35, 0.43], EYES: [0.51, 0.71, 0.92], // fractions of L from the butt: the grip, the bare reel seat above the collar, the three eyes
  CAP: [0, 0.059], BAND: [0.059, 0.110], WRAP: [0.110, 0.315], XLASH: [0.217, 0.267], COLLAR: [0.315, 0.345], // the grip's parts, measured on the sheets' side views (fractions of L); v5 (Art): no gap between the cap and the band
  R_CAP: 0.0610, R_BAND: 0.0640, R_WRAP: 0.0580, R_COLLAR: 0.0610, R_GRIP: 0.0250, // R_GRIP: the grip wrap's radius in her hands (Dominic: 'much smaller in hand'); every thickness below is the sheet's x WIDTH = R_GRIP / R_WRAP
  // radii (m): butt cap, band, the wrap, the collar (v5: Art's cutouts less their ink line, the grip ~0.09 L across)
  STRIPS: { n: 10, jit: 0.4, over: 1.5, amp: 0.0042, join: 0.9, across: 7, per: 26, wob: 0.55, wid: 0.25 }, // the wrap: strips (turns), how uneven the pitch is, strip width / pitch (the overlap), the lip height (m), how often a strip ends, mesh density, how much a strip's angle wanders (rad), how much its width wanders (v5, Art: hand-lapped, uneven)
  XL: { r: 0.0068, turns: 2.5, end: 0.0030 }, // the cord X-lash: cord radius, half turns each way, the end rings' radius
  TAPER_U: [0.345, 0.5, 0.8, 1], // where the blank's radius is given (fractions of L); the radii per grade are in GRADES[].taper (fractions of L, measured on the sheets' side views)
  get WIDTH() { return this.R_GRIP / this.R_WRAP; }, // (v6) the one width scale: radii, fittings, wrap, cords, eyes, the blank's taper (lengths, the bow and colours stay the sheet's)
  BEND_POW: 2, // the blank rises toward the tip as t^BEND_POW (t = 0 at the collar, 1 at the tip); GRADES[].bend is the rise at the tip (fraction of L); the grip stays straight
  TIP: { band: [0.958, 0.968], k: 1.12, rune: [0.975, 0.99] }, // v5 (Art): no tip bulb: the sheet's thin band (GRADES[].tip 'band' / 'brass') or the bare end ('bare'); Rune: a glyph ring at rune
  // an eye (Dominic, v4: "the eyes are turned 90 degrees the wrong way"): a loop standing on a brass foot block, its plane ACROSS the rod (the line threads through along the rod) and turned
  // 24 degrees off edge-on (Art's eyes.py PHI: 'slightly open' in the side view); a / b (the loop's radii: a circle, Art's D = 0.047 L), tube (wire radius, 0.15 D), lift (the loop's foot
  // above the blank: it sinks 0.1 D into the foot block), whip (turns, length), twigK (the Twig's smaller loops, Art's D 25 vs 31)
  EYE: { a: 0.0335, b: 0.0335, tube: 0.0050, foot: [0.0280, 0.0160, 0.0120], lift: -0.0040, whip: 3, whipW: 0.026, wire: 0.0065, tilt: 0.16, gem: 0.0135, gemZ: -0.002, yaw: 0.47, self: 0.45, twigK: 0.8 },
  TWIG: { knot: 0.6, stubs: [[0.5, 0.085, 0.9], [0.71, 0.085, 0.9]], nubs: [[0.455, 0.062, 1.25], [0.665, 0.056, 1.25]], rough: 0.09, knobs: [[0.40, 0.18], [0.47, 0.12], [0.6, 0.22], [0.78, 0.14], [0.86, 0.1]], ridges: 0.035, stubR: 0.72, nubR: 0.7, twine: 3 }, // the branch: a knot, two cut stubs carrying eyes 1 + 2 [u, length, angle up from the blank (rad)], two short nubs below, bark roughness, knobs [u, swell], bark ridges (radius share), twine turns crossing the cloth
  SELF: 0.8, // how much of each painted map shows regardless of the scene's light (the sheets' light is painted in; the toon ramp alone would darken the shaded side)
  LIT: 1, // one knob over every grade's lit (the game scenes' light): the sheets' own light is painted into the maps, the scene adds its own
  BRASS: 0xe0b753, // the sheets' brass (the Twig sheet's eye swatch): the saddle blocks on every grade, the eyes and whips where Art asks for brass
  TEX: 'assets/textures/rods/', // <key>_shaft.webp (1024 x 128: along the blank 0.36..0.985 L, round the blank, 0 = the top), <key>_glow.webp, <key>_fit.webp (cap | band | collar, 64 px each)
  TWO_HAND: true, // (v5, Dominic: 'rods are 2H items') a rod fills both tool slots (Equip): both swords come off, no off-hand while it is held; she holds it with both hands (char3d, PLAYER_MODELS rodHold)
  SKILL: 'flyfishing', ENFORCE: false, // the level column is data for the Fly Fishing skill; it gates nothing until that skill exists
  ORDER: ['twig', 'bronze', 'iron', 'steel', 'gold', 'mithril', 'rune', 'lumen', 'onyx'],
  // per grade: name, item colour, tier (the pickaxe's: Bronze 0 ... Ember Onyx 7; Twig -1), need (the pickaxe tier's use level: Skills.PICK_USE_LEVELS), bars (anvil bars, 0.75 x the pickaxe like
  // the swords), price (a fixed shop price, Twig only: the first rod), look = the shaft look, pal = the sheet's swatches (Shaft, shade, light, wrap, fittings, eye ring, twine; wh = the whip),
  // strap = the wrap's colours painted on the sheet [dark, mid, light, highlight], taper = the blank's radius at TAPER_U (fractions of L; v5: Art's cutouts, half the width less the ink line), bend = the rise of the tip (fraction of L),
  // lit = how much of the baked-in sheet light the stage keeps (the stage's light lifts albedo), tex = the file key, glow = the emissive colour of the veins / glyphs / cracks,
  // cal / fcal / sk = the shaft's / the fittings' / the wrap's colour correction (measured: the compare render against the sheet, same regions, v5/cal.py), tip = 'bare' / 'brass' / (default) a thin band, noBand = the wrap runs to the cap, brass = brass eyes and whips, stone = cap / band / collar / tip in the blank's stone
  GRADES: {
    twig:    { name: 'Twig', col: '#8a5a30', tier: -1, need: 1, bars: 0, price: 120, look: 'twig', tex: 'twig', taper: [0.0265, 0.0230, 0.0195, 0.0170], bend: 0.032, lit: 0.62, cal: [0.78, 0.66, 0.6], fcal: [0.43, 0.47, 0.62], sk: 1.31, strap: [0x604227, 0x8c6a46, 0xb69167, 0xe0bb8c], brass: true, pal: { sh: 0x543520, shd: 0x3e2816, shl: 0x976c49, gr: 0x563b22, fit: 0xa77638, eye: 0xe0b753, tw: 0xbf976a, bd: 0xc08a40, cloth: 0x7a6544 } },
    bronze:  { name: 'Bronze', col: '#c07a3c', tier: 0, need: 1, bars: 2, look: 'metal', tex: 'bronze', taper: [0.0382, 0.0314, 0.0236, 0.0227], bend: 0.025, lit: 0.62, tip: 'bare', cal: [0.77, 0.80, 0.84], fcal: [0.41, 0.40, 0.40], sk: 0.81, strap: [0x58331d, 0x6f4427, 0x8e5d3c, 0xb37d57], pal: { sh: 0x8d5c2c, shd: 0x663c15, shl: 0xc89b66, gr: 0x432719, fit: 0x946330, eye: 0x82572c, tw: 0xc09161, bd: 0xb0603a } },
    iron:    { name: 'Iron', col: '#7d8288', tier: 1, need: 10, bars: 4, look: 'metal', tex: 'iron', taper: [0.0351, 0.0303, 0.0229, 0.0221], bend: 0.0176, lit: 0.34, noBand: true, cal: [0.82, 0.82, 0.82], fcal: [0.70, 0.70, 0.70], sk: 1.00, strap: [0x563924, 0x644836, 0x7d5c46, 0x99755d], pal: { sh: 0x55504c, shd: 0x46423e, shl: 0x8b837e, gr: 0x38271d, fit: 0x55514d, eye: 0x605b56, tw: 0xba936e, bd: 0x6c6864 } },
    steel:   { name: 'Steel', col: '#9aa4ae', tier: 2, need: 20, bars: 5, look: 'metal', tex: 'steel', taper: [0.0356, 0.0321, 0.0236, 0.0222], bend: 0.0157, lit: 0.28, fk: 1.15, cal: [0.77, 0.77, 0.77], fcal: [0.48, 0.45, 0.43], sk: 1.23, strap: [0x59524b, 0x847c73, 0xbcb4ab, 0xe2dad2], pal: { sh: 0x837f7d, shd: 0x676463, shl: 0xd2cdc8, gr: 0x6d655e, fit: 0x7c7977, eye: 0x83807e, tw: 0xcdaa73, bd: 0xa8a39e } },
    gold:    { name: 'Gold', col: '#e6b640', tier: 3, need: 35, bars: 8, look: 'metal', tex: 'gold', taper: [0.0369, 0.0302, 0.0229, 0.0214], bend: 0.0267, lit: 0.46, tip: 'brass', cal: [0.69, 0.66, 0.60], fcal: [0.49, 0.49, 0.51], sk: 1.00, strap: [0x662318, 0x813125, 0xab4d3a, 0xe38069], pal: { sh: 0x9d621d, shd: 0x7b4810, shl: 0xe9bb68, gr: 0x55261a, fit: 0xae7125, eye: 0x9f6c2b, tw: 0xe4bd7c, bd: 0xc98a32 } },
    mithril: { name: 'Mithril', col: '#9cc0e6', tier: 4, need: 50, bars: 13, look: 'metal', tex: 'mithril', taper: [0.0356, 0.0321, 0.0236, 0.0222], bend: 0.021, lit: 0.42, fk: 0.95, gem: 0x1e50be, cal: [0.84, 0.84, 0.84], fcal: [0.36, 0.36, 0.38], sk: 1.00, strap: [0x253657, 0x374d77, 0x4b6493, 0x7a99cf], pal: { sh: 0x6b798d, shd: 0x4f5863, shl: 0xc5d2e0, gr: 0x2c394d, fit: 0x7b7b7f, eye: 0x656d7b, tw: 0xcdaa73, bd: 0xa4acb8 } },
    rune:    { name: 'Rune', col: '#7a56c8', tier: 5, need: 65, bars: 20, look: 'rune', tex: 'rune', taper: [0.0321, 0.0290, 0.0238, 0.0212], bend: 0.0176, lit: 0.6, gem: 0xa66cff, glow: 0x9a5be0, cal: [0.69, 0.72, 0.69], fcal: [0.23, 0.23, 0.23], sk: 0.81, strap: [0x432956, 0x5c3c73, 0x744d8e, 0xad80cb], pal: { sh: 0x5b327c, shd: 0x40265b, shl: 0xae7ad1, gr: 0x39273d, fit: 0x704f83, eye: 0x64555c, tw: 0xb9a0c8, bd: 0x8c7c9c, wh: 0xd8c38e } },
    lumen:   { name: 'Lumen', col: '#2f6fe0', tier: 6, need: 95, bars: 32, look: 'lumen', tex: 'lumen', taper: [0.0325, 0.0303, 0.0240, 0.0213], bend: 0.0193, lit: 0.6, glow: 0x48e8dc, tip: 'brass', brass: true, cal: [0.76, 0.72, 0.74], fcal: [0.28, 0.25, 0.24], sk: 0.66, strap: [0x245151, 0x326765, 0x478180, 0x86c5c0], pal: { sh: 0x206360, shd: 0x174746, shl: 0x55b8b5, gr: 0x253732, fit: 0x916335, eye: 0x815f3f, tw: 0xc4a574, bd: 0xa47838 } },
    onyx:    { name: 'Ember Onyx', col: '#ff5a28', tier: 7, need: 120, bars: 48, look: 'ember', tex: 'onyx', taper: [0.0340, 0.0312, 0.0284, 0.0235], bend: 0.0185, lit: 0.62, gem: 0xff7a2e, glow: 0xff6a2a, glowK: 0.5, brass: true, stone: true, strap: [0x1d1b1a, 0x2f2c2a, 0x4a4542, 0x6e6662], pal: { sh: 0x4b2c24, shd: 0x34211d, shl: 0xac5844, gr: 0x39231e, fit: 0x433431, eye: 0x734a30, tw: 0xb89870, bd: 0x5c504c, wh: 0x9a6a3a } },
  },
  // the hold (her hand's frame, like the swords): where the grip sits in the palm, how the rod lies in the fist. roll turns the rod about its own axis: 0 = the eyes and the reel on top
  // as Art drew them (the reel rests on the blank by its foot), PI would hang them underneath.
  // HOLD.two (v5, two-handed): where the grip's middle is held (her own frame, m: her right is -x, forward +z), the rod's line (butt to tip), her left fist at u (a fraction of L)
  HOLD: { pos: [0, 0, 0], roll: 0, aim: [-0.12, 0.5, 0.86], two: { at: [-0.14, 0.78, 0.20], aim: [0.36, 0.634, 0.76], u: 0.05, uL: 0.35, uR: 0.24, gripTilt: 20, reelTop: true, parkCrank: -180, elbowL: [-1.04, -0.83, 0.30], elbowR: [-1.3, -1, 0.1] }, // (Dominic 6 Dec, t1142u-t1144u) ready / retrieve / fight: the rod sits out in front, tip pointing forward toward the water and tipped a little down (not upright or back over her). She holds at uR (upper wrap, next to the reel) so the left hand can reach the crank; right wristR / left wristL let the elbows sit out. Standing / walking (not fishing) uses the pickaxe shoulder carry instead (char3d, motion.carry).
    rest: { P: [0.12, -0.36, 0.14], D: [0.2, 0.64, 0.74], E: [0.3, -0.2, -0.9] } },
  // the shared reel: Fal's GLB as it came (glTF axes: y up, spool axis z, the handle on +z = the reel's RIGHT, the line exit / front +x). Landmarks measured on it (model units):
  // the foot (centre x, underside y, centre z), the plate diameter. Scale makes the plates this fraction of the rod's length; the foot's centre sits at seat (fraction of L).
  // CRANK (model units, measured on the GLB's two handle knobs): the crank bar turns about the spool axis (model z) through hub [x, y], knobs at radius r and height z, one at a0 deg; her left fist turns it (FishRig). cut is the z used to lift the bar's top and the knob caps; the knobs themselves also extend below it (see splitReel)
  REEL: { CRANK: { hub: [0.15, -0.025], r: 0.418, z: 0.43, a0: 58, cut: 0.31 }, url: 'assets/models/fishing_reel.glb', tris: 56300, foot: [-0.194, -0.306, -0.195], plate: 0.6, plateL: 0.072, roll: 0, seat: 0.39, mirror: true },
};
const Rods = (() => {
  const C = ROD_CFG, H = {}; // H: the char3d helpers (bind), used while building
  const key = (g) => (C.GRADES[g] ? g : null), name = (g) => (C.GRADES[g] ? C.GRADES[g].name : String(g));
  const id = (g) => 'tool:rod_' + g, gradeOf = (i) => { const m = /^tool:rod_(\w+)$/.exec(i || ''); return m && C.GRADES[m[1]] ? m[1] : null; };
  const ico = (g) => (C.GRADES[g] ? 'assets/ui/icons/rod_' + g + '.webp' : null);
  const yAt = (u) => (u - C.GRIP[1] / 2) * C.L; // rod y at u (the grip's middle is the origin)
  const tt = (u) => Math.max(0, (u - C.GRIP[1]) / (1 - C.GRIP[1])); // 0 at the collar -> 1 at the tip
  const rAt = (u, g = 'twig') => { const us = C.TAPER_U, t = C.GRADES[g].taper; if (u <= us[0]) return t[0] * C.L * C.WIDTH; for (let i = 1; i < us.length; i++) if (u <= us[i]) return (t[i - 1] + (t[i] - t[i - 1]) * (u - us[i - 1]) / (us[i] - us[i - 1])) * C.L * C.WIDTH; return t[t.length - 1] * C.L * C.WIDTH; }; // the blank's radius at u
  const zAt = (u, g = 'twig') => C.GRADES[g].bend * C.L * Math.pow(tt(u), C.BEND_POW); // the blank's rise toward +z (the eyes' side) at u: the sheet's slight bow
  const slopeAt = (u, g = 'twig') => Math.atan(C.GRADES[g].bend * C.BEND_POW * Math.pow(tt(u), C.BEND_POW - 1) / (1 - C.GRIP[1])); // the blank's angle up from the +y axis
  /* ---- the reel: one GLB, parsed once, shared ---- */
  const RL = { state: 'idle', geo: null, mat: null, tris: 0, bytes: 0, ms: 0, err: null, loads: 0, waiting: [] }; let reelP = null;
  function parseGlb(ab) { const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x46546c67) throw new Error('not a glb'); let o = 12, js = null, bin = null;
    while (o < ab.byteLength) { const len = dv.getUint32(o, true), ty = dv.getUint32(o + 4, true); if (ty === 0x4e4f534a) js = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, o + 8, len))); else if (ty === 0x004e4942) bin = new Uint8Array(ab, o + 8, len); o += 8 + len; }
    const T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }, N = { SCALAR: 1, VEC2: 2, VEC3: 3 };
    const acc = (i) => { const a = js.accessors[i], bv = js.bufferViews[a.bufferView], n = N[a.type], off = (bv.byteOffset || 0) + (a.byteOffset || 0); return { arr: new T[a.componentType](bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * n * T[a.componentType].BYTES_PER_ELEMENT)), n }; };
    const pr = js.meshes[0].primitives[0], geo = new THREE.BufferGeometry(), P = acc(pr.attributes.POSITION), Nn = acc(pr.attributes.NORMAL), U = acc(pr.attributes.TEXCOORD_0), I = acc(pr.indices);
    geo.setAttribute('position', new THREE.BufferAttribute(P.arr, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Nn.arr, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(U.arr, 2)); geo.setIndex(new THREE.BufferAttribute(I.arr, 1)); geo.computeBoundingSphere();
    const im = js.images[js.textures[js.materials[pr.material || 0].pbrMetallicRoughness.baseColorTexture.index].source], bv = js.bufferViews[im.bufferView];
    return { geo, tris: I.arr.length / 3, blob: new Blob([new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0), bv.byteLength)], { type: im.mimeType || 'image/jpeg' }) }; }
  function reelLoad() { if (reelP) return reelP; RL.state = 'loading'; const t0 = performance.now(); RL.loads++;
    reelP = fetch(C.REEL.url).then((r) => { if (!r.ok) throw new Error('reel ' + r.status); return r.arrayBuffer(); }).then(async (ab) => { RL.bytes = ab.byteLength; const q = parseGlb(ab);
      const img = typeof createImageBitmap === 'function' ? await createImageBitmap(q.blob) : await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(q.blob); });
      const t = new THREE.Texture(img); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true;
      RL.geo = q.geo; RL.tris = q.tris; RL.mat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }); RL.mat.name = 'fishing_reel'; RL.ms = Math.round(performance.now() - t0); RL.state = 'ready';
      for (const g of RL.waiting.splice(0)) addReel(g); try { window.dispatchEvent(new CustomEvent('hd:reel', { detail: { ms: RL.ms } })); } catch (e) {} return RL; }).catch((e) => { RL.state = 'error'; RL.err = e; console.warn('fishing reel:', e); reelP = null; return RL; });
    return reelP; }
  // the reel on a rod: model axes -> rod axes (front +x -> the tip +y, up +y -> +z, its right +z -> +x); the foot's underside rests on the bare shaft, the foot's centre at REEL.seat
  const _q = new THREE.Quaternion(), _m = new THREE.Matrix4(), _v = new THREE.Vector3();
  // (v2, Dominic: "mirror the reel so the mechanism is on the other side ... for her left hand") the reel is mirrored across its own spool axis (model z -> -z): the crank
  // and the drag star sit on the rod's -x, her LEFT, while her right hand holds the grip. Only the mesh's scale is negative (three.js flips the winding for a mirrored
  // matrix and the material is double-sided, so faces and normals stay right); the GLB itself is untouched.
  function reelPlace(m, g, mzOv) { const R = C.REEL, s = R.plateL * C.L / R.plate, u = R.seat, mz = mzOv || (R.mirror ? -1 : 1); m.userData.mz = mz; _m.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)); _q.setFromRotationMatrix(_m);
    const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R.roll || 0); _q.premultiply(roll); // (a small roll about the rod so the reel shows beside the blank in the front view, pivoting on its foot)
    const foot = _v.set(mz * R.foot[2], R.foot[0], R.foot[1]).multiplyScalar(s).applyQuaternion(roll); // (rod coords of the foot: x = +-z_m, y = x_m, z = y_m, scaled, then rolled)
    m.scale.set(s, s, mz * s); m.quaternion.copy(_q); m.position.set(-foot.x, yAt(u) - foot.y, rAt(u, g) + zAt(u, g) - foot.z); m.updateMatrix(); }
  // the reel mesh is split once: the crank becomes a second geometry about the hub, so it can turn (Rods.crank); the rest is Fal's mesh as it came.
  // Fal's GLB stacks two overlapping copies of each knob, and those copies extend below CRANK.cut, so a z-only cut left a static double grip while the tops spun with her hand. A connected piece goes wholly to the crank when most of its vertices sit in a knob (around CRANK.r at a0 / a0+180, above cut/2); triangles wholly above CRANK.cut still go with the crank (the bar's top). The reel body and the central cap stay as they were.
  function splitReel() { if (RL.split) return RL.split; const Cc = C.REEL.CRANK, P = RL.geo.attributes.position, ix = RL.geo.index.array, nv = P.count, hx = Cc.hub[0], hy = Cc.hub[1], rK = Cc.r, a0 = Cc.a0 * Math.PI / 180, k0x = hx + Math.cos(a0) * rK, k0y = hy + Math.sin(a0) * rK, k1x = hx + Math.cos(a0 + Math.PI) * rK, k1y = hy + Math.sin(a0 + Math.PI) * rK, ball = rK * 0.43, zMin = Cc.cut * 0.5;
    const near = (i) => { if (P.getZ(i) < zMin) return false; const x = P.getX(i), y = P.getY(i); return Math.hypot(x - k0x, y - k0y) < ball || Math.hypot(x - k1x, y - k1y) < ball; };
    const adj = Array.from({ length: nv }, () => []); for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; adj[a].push(b, c); adj[b].push(a, c); adj[c].push(a, b); }
    const comp = new Int32Array(nv).fill(-1); let nc = 0; for (let s = 0; s < nv; s++) { if (comp[s] >= 0) continue; const st = [s]; comp[s] = nc; while (st.length) { const v = st.pop(); for (const w of adj[v]) if (comp[w] < 0) { comp[w] = nc; st.push(w); } } nc++; }
    const nV = new Uint32Array(nc), nNear = new Uint32Array(nc); for (let i = 0; i < nv; i++) { nV[comp[i]]++; if (near(i)) nNear[comp[i]]++; }
    const take = new Uint8Array(nc); for (let c = 0; c < nc; c++) if (nNear[c] >= 0.8 * nV[c]) take[c] = 1;
    const keepB = [], keepC = []; for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b = ix[i + 1], c = ix[i + 2]; ((take[comp[a]] || (P.getZ(a) > Cc.cut && P.getZ(b) > Cc.cut && P.getZ(c) > Cc.cut)) ? keepC : keepB).push(a, b, c); }
    const mk = (idx, sh) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const at = RL.geo.attributes[n]; if (!at) continue; const arr = at.array.slice(); if (sh && n === 'position') for (let i = 0; i < arr.length; i += 3) { arr[i] -= Cc.hub[0]; arr[i + 1] -= Cc.hub[1]; } g.setAttribute(n, new THREE.BufferAttribute(arr, at.itemSize)); } g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere(); return g; };
    return (RL.split = keepC.length > 30 ? { body: mk(keepB, false), crank: mk(keepC, true) } : { body: RL.geo, crank: null }); }
  function addReel(g) { if (!RL.geo || g.userData.reel) return; const sp = splitReel(), m = new THREE.Mesh(sp.body, RL.mat); m.name = 'reel'; m.userData.shared = true; m.castShadow = true; reelPlace(m, g.userData.rod); g.add(m); g.userData.reel = m;
    if (sp.crank) { const Cc = C.REEL.CRANK, pv = new THREE.Group(); pv.name = 'crank'; pv.position.set(Cc.hub[0], Cc.hub[1], 0); const cm = new THREE.Mesh(sp.crank, RL.mat); cm.userData.shared = true; cm.castShadow = true; pv.add(cm); m.add(pv); g.userData.crank = pv; } }
  // (6 Dec, fishing hold v2) a spinning reel hangs UNDER the rod with its crank on the side away from the rod hand. The rod is rolled reel-down in her hands while she
  // fishes (char3d hangReel), so the reel is shown un-mirrored then (crank on her left again, now under the rod); the carry keeps the mirrored, reel-up look.
  function reelSide(rod, mz) { const m = rod && rod.userData.reel; mz = mz || (C.REEL.mirror ? -1 : 1); if (!m || m.userData.mz === mz) return; reelPlace(m, rod.userData.rod, mz); rod.userData.reelMz = mz; }
  // turn the crank to angle a (rad, model z), and where the gripped knob is (rod frame, m): the knob at a0 + a on the bar's circle, mapped through the reel's placement (reelPlace: model x -> rod y, y -> z, z -> -x mirrored)
  function crank(rod, a) { if (rod.userData.crank) rod.userData.crank.rotation.z = a; rod.userData.crankA = a; }
  function knob(rod, a) { const R = C.REEL, Cc = R.CRANK, s = R.plateL * C.L / R.plate, g = rod.userData.rod, mz = (rod.userData.reel && rod.userData.reel.userData.mz) || (R.mirror ? -1 : 1), ph = Cc.a0 * Math.PI / 180 + a, px = Cc.hub[0] + Math.cos(ph) * Cc.r, py = Cc.hub[1] + Math.sin(ph) * Cc.r, pz = Cc.z;
    return new THREE.Vector3(mz * s * (pz - R.foot[2]), yAt(R.seat) + s * (px - R.foot[0]), rAt(R.seat, g) + zAt(R.seat, g) + s * (py - R.foot[1])); }
  /* ---- the bend: a rod under load (FishRig fight). Rods.bend(rod, amt, dx, dz): the part of the rod above the collar curves by amt m at the tip toward the rod-frame direction (dx, dz) (x, z; the rod's own +y is butt -> tip): each vertex above the
     collar moves sideways by a t^2 (a = amt / span^2, tau = height above the collar) and up by -(2/3) a^2 tau^3 (the rod does not stretch); eyes, whips, bands and the blank all follow (their vertices are baked into the rod's frame on the first bend,
     the shared reel + crank stay). Rods.pointAt(rod, u, out) gives the blank's centre line at u as bent, for the line's start (the tip); writes into out when given one ---- */
  function bendPrep(rod) { if (rod.userData.bnd) return rod.userData.bnd; const L = [], seen = new Set(), yc = yAt(C.GRIP[1]);
    rod.traverse((m) => { if (!m.isMesh || m.userData.shared || m === rod) return; const M = new THREE.Matrix4(); for (let q = m; q && q !== rod; q = q.parent) { q.updateMatrix(); M.premultiply(q.matrix); } const geo = m.geometry.clone(); geo.applyMatrix4(M); m.geometry = geo; seen.add(geo);
      let ymax = -1e9; const P = geo.attributes.position; for (let i = 0; i < P.count; i++) ymax = Math.max(ymax, P.getY(i)); if (ymax > yc) L.push({ m, geo, p0: P.array.slice(), n0: geo.attributes.normal ? geo.attributes.normal.array.slice() : null }); m.userData.baked = M; });
    // the baked meshes sit in the rod's own frame: identity local transforms (their parents may be groups with their own)
    for (const q of L) { const m = q.m; if (m.parent !== rod) { rod.add(m); } m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); m.updateMatrix(); m.frustumCulled = false; }
    return (rod.userData.bnd = { L, amt: 0, dx: 0, dz: 1, yc, span: yAt(1) - yc }); }
  function bend(rod, amt, dx, dz) { const B = rod.userData.bnd; if (!B && amt < 1e-4) return; const b = bendPrep(rod); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; if (Math.abs(amt - b.amt) < 2e-4 && Math.abs(dx - b.dx) < 2e-3 && Math.abs(dz - b.dz) < 2e-3) return; b.amt = amt; b.dx = dx; b.dz = dz;
    const a = amt / (b.span * b.span), yc = b.yc;
    for (const q of b.L) { const P = q.geo.attributes.position, N = q.geo.attributes.normal, p0 = q.p0, n0 = q.n0;
      for (let i = 0; i < P.count; i++) { const x = p0[i * 3], y = p0[i * 3 + 1], z = p0[i * 3 + 2], t = Math.max(0, y - yc), d = a * t * t, sl = 2 * a * t; P.setXYZ(i, x + dx * d, y - (2 / 3) * a * a * t * t * t, z + dz * d);
        if (N && n0) { const nx = n0[i * 3], ny = n0[i * 3 + 1], nz = n0[i * 3 + 2], k = (nx * dx + nz * dz) * sl, X = nx, Y = ny - k, Z = nz, l2 = Math.hypot(X, Y, Z) || 1; N.setXYZ(i, X / l2, Y / l2, Z / l2); } }
      P.needsUpdate = true; if (N) N.needsUpdate = true; } }
  function pointAt(rod, u, out) { const g = rod.userData.rod, B = rod.userData.bnd, y = yAt(u), z = zAt(u, g), v = out || new THREE.Vector3(); if (!B || !B.amt) return v.set(0, y, z); const a = B.amt / (B.span * B.span), t = Math.max(0, y - B.yc), d = a * t * t; return v.set(B.dx * d, y - (2 / 3) * a * a * t * t * t, z + B.dz * d); }

  /* ---- the rod ---- */
  const lin = (c) => new THREE.Color(c).convertSRGBToLinear(), srgb = (t) => { if (t) t.encoding = THREE.sRGBEncoding; return t; };
  // the sheets' painted maps: small webp files, fetched once each and shared by every rod of that grade (flipY off: image row 0 = v 0). A material gets its map the moment the file arrives
  const TX = {}; function texLoad(file, cb, color = true) { let e = TX[file]; if (!e) { const t = new THREE.Texture(); t.flipY = false; t.wrapS = THREE.ClampToEdgeWrapping; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; if (color) srgb(t);
      e = TX[file] = { t, ready: false, cbs: [] }; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; e.ready = true; for (const f of e.cbs.splice(0)) f(t); }; im.onerror = () => { e.err = true; }; im.src = C.TEX + file; }
    if (e.ready) cb(e.t); else e.cbs.push(cb); return e.t; }
  // a canvas map (the wrap's strap, the cord)
  const cvTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return srgb(t); };
  const hexs = (c) => '#' + c.toString(16).padStart(6, '0'), CT = {};
  // one strip of the wrap, across (u = 0 the lapped lower edge ... 1 the tucked upper edge, the lip's dark edge line, the rounded sheen, the stitch line, fibres) x along (v)
  function strapTex(g) { const k = 'st_' + g; if (CT[k]) return CT[k]; const G = C.GRADES[g], S = G.strap, tw = G.look === 'twig', r = H.prng(61 + C.ORDER.indexOf(g)), W = 64, Hh = 64, vis = 1 / C.STRIPS.over;
    return (CT[k] = cvTex(W, Hh, (c) => { const rgb = (h, a = 1) => 'rgba(' + [(h >> 16) & 255, (h >> 8) & 255, h & 255, a].join(',') + ')';
      const gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, rgb(S[0])); gr.addColorStop(0.07, rgb(S[1])); gr.addColorStop(vis * 0.14, rgb(S[2])); gr.addColorStop(vis * 0.26, rgb(S[3])); gr.addColorStop(vis * 0.40, rgb(S[2])); gr.addColorStop(vis * 0.58, rgb(S[1])); gr.addColorStop(vis * 0.9, rgb(S[0], 1)); gr.addColorStop(1, rgb(S[0])); c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
      for (let i = 0; i < 110; i++) { c.fillStyle = r() < 0.5 ? rgb(S[3], 0.10 + 0.12 * r()) : rgb(S[0], 0.2 + 0.2 * r()); c.fillRect(r() * W, r() * Hh, 1 + r() * 1.5, 2 + r() * 14); } // the cloth's fibres
      for (let i = 0; i < 7; i++) { c.strokeStyle = rgb(S[0], 0.08 + 0.1 * r()); c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * Hh; c.moveTo(W * 0.05, y); c.lineTo(W * vis * 0.85, y + (r() - 0.5) * 18); c.stroke(); } // creases across the strip
      c.fillStyle = rgb(0x1a0c06, 0.95); c.fillRect(0, 0, 6, Hh); c.fillStyle = rgb(S[3], 0.28); c.fillRect(6, 0, 1.5, Hh); const sg = c.createLinearGradient(6, 0, 20, 0); sg.addColorStop(0, 'rgba(10,4,2,.55)'); sg.addColorStop(1, 'rgba(10,4,2,0)'); c.fillStyle = sg; c.fillRect(6, 0, 14, Hh); // the lapped edge: a dark line and a lit rim
      c.fillStyle = rgb(S[0], 0.55); c.fillRect(W * vis * 0.86, 0, W, Hh); // the tucked part is in shade
      c.fillStyle = rgb(S[3], 0.2); for (let y = 0; y < Hh; y += 8) c.fillRect(W * vis * 0.66, y + 1, 1.6, 4); c.fillStyle = rgb(S[0], 0.25); for (let y = 0; y < Hh; y += 8) c.fillRect(W * vis * 0.66 + 1.6, y + 1, 1, 4); // the stitch line
      if (tw) { for (let i = 0; i < 14; i++) { c.fillStyle = rgb(S[0], 0.18); c.fillRect(0, r() * Hh, W, 1); } } })); }
  // the cord: slanted strands, so a cord tube repeating it reads as twisted
  function cordTex(g) { const k = 'cd_' + g; if (CT[k]) return CT[k]; const P = C.GRADES[g].pal, t = cvTex(32, 16, (c, w, h) => { c.fillStyle = hexs(P.tw); c.fillRect(0, 0, w, h); for (let i = -2; i < 6; i++) { c.strokeStyle = 'rgba(40,24,10,.62)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8 + 16, h); c.stroke(); c.strokeStyle = 'rgba(255,245,225,.45)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(i * 8 + 4, 0); c.lineTo(i * 8 + 20, h); c.stroke(); } }); t.repeat.set(1, 1); return (CT[k] = t); }

  // Ember Onyx: orange cracks glowing through the wrap (the sheet's grip): the same strip map, cracks only, on the emissive channel
  function crackTex(g) { const k = 'ck_' + g; if (CT[k]) return CT[k]; const r = H.prng(91); return (CT[k] = cvTex(64, 64, (c, w, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.lineJoin = 'round';
      for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 22; y += (r() - 0.5) * 20; c.lineTo(x, y); if (r() < 0.3) { c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 16, y + (r() - 0.5) * 16); c.moveTo(x, y); } } c.stroke(); } })); }
  // a cut end (the Twig's): pale wood, growth rings, the dark bark rim (v5, Art: a pale ringed cut end)
  function cutTex() { if (CT.cut) return CT.cut; const r = H.prng(17); return (CT.cut = cvTex(64, 64, (c, w, h) => { c.fillStyle = '#d8b98a'; c.fillRect(0, 0, w, h);
      for (let i = 1; i < 9; i++) { c.strokeStyle = 'rgba(120,80,40,' + (0.25 + 0.25 * r()) + ')'; c.lineWidth = 0.8 + r(); c.beginPath(); c.ellipse(32 + (r() - 0.5) * 2, 32 + (r() - 0.5) * 2, i * 3.4, i * 3.2, 0, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = '#6b4a2a'; c.beginPath(); c.arc(32, 32, 2, 0, 7); c.fill(); c.strokeStyle = '#3a2414'; c.lineWidth = 4; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.stroke(); })); }
  // Rune's tip ring: glyphs round a dark band (glows)
  function glyphTex(g) { const k = 'gl_' + g; if (CT[k]) return CT[k]; const G = C.GRADES[g], r = H.prng(23); return (CT[k] = cvTex(128, 16, (c, w, h) => { c.fillStyle = '#1a0f26'; c.fillRect(0, 0, w, h); c.strokeStyle = hexs(G.glow); c.lineWidth = 1.4; c.fillStyle = hexs(G.glow); c.fillRect(0, 0, w, 1.2); c.fillRect(0, h - 1.2, w, 1.2);
      for (let i = 0; i < 8; i++) { const x = i * 16 + 4; c.beginPath(); c.moveTo(x, 3); for (let j = 0; j < 3; j++) c.lineTo(x + r() * 8, 3 + r() * 10); c.stroke(); } })); }
  function mats(g) { const G = C.GRADES[g], P = G.pal, lit = G.lit * C.LIT, tw = G.look === 'twig', tone = (v) => new THREE.Color(v, v, v), glowy = !!G.glow, k = G.tex;
    const fk = G.fk || 1.35, toon = (c, o) => H.toon(lin(c), null, o), metal = (c, o = {}) => (tw ? toon(c) : new THREE.MeshPhongMaterial(Object.assign({ color: lin(c), specular: 0x4a4a48, shininess: 36 }, o)));
    // the blank: the sheet's own paint, the stage's light already in it (lit scales it back); the glow map goes on the emissive channel (glyphs / veins / cracks)
    const sh = toon(P.sh, glowy ? { emissive: lin(G.glow), emissiveIntensity: G.look === 'ember' ? 1.5 : G.look === 'lumen' ? 0.8 : 1.25 } : {});
    const sf = G.stone ? toon(P.sh, { emissive: lin(G.glow), emissiveIntensity: 0.15 }) : null, sfc = () => { if (sf) { sf.map = sh.map; sf.color.copy(sh.color); sf.emissiveMap = sh.emissiveMap; sf.emissive.copy(sh.emissive); sf.needsUpdate = true; } }; // (the stone fittings: the blank's map, the cracks dimmer)
    texLoad(k + '_shaft.webp', (t) => { if (tw) { t.wrapS = THREE.RepeatWrapping; t.repeat.set(5.85, 1); } sh.map = t; sh.color.copy(tone(lit)); if (!glowy) { sh.emissiveMap = t; sh.emissive.copy(tone(C.SELF * lit / G.lit)); } if (G.cal) { const k3 = new THREE.Color(...G.cal); sh.color.multiply(k3); if (!glowy) sh.emissive.multiply(k3); } sh.needsUpdate = true; sfc(); }); if (glowy) texLoad(k + '_glow.webp', (t) => { sh.emissiveMap = t; sh.emissive.copy(lin(G.glow)).multiplyScalar(G.glowK || 1); sh.needsUpdate = true; sfc(); }, false);
    // the fittings (cap | band | collar) share one 192 x 64 atlas
    const fit = toon(P.fit); texLoad(k + '_fit.webp', (t) => { fit.map = t; fit.color.copy(tone(Math.min(1, lit * fk))); fit.emissiveMap = t; fit.emissive.copy(tone(C.SELF)); if (G.fcal) { const k3 = new THREE.Color(...G.fcal); fit.color.multiply(k3); fit.emissive.multiply(k3); } fit.needsUpdate = true; });
    const strap = H.toon(0xffffff, strapTex(g), { vertexColors: true, emissiveMap: strapTex(g), emissive: tone(C.SELF * 0.8 * (G.sk || 1)) }); strap.color.copy(tone(Math.min(1, lit * (tw ? 0.75 : 1.9) * (G.sk || 1)))); strap.side = THREE.DoubleSide;
    if (G.look === 'ember') { strap.emissive.copy(lin(G.glow)); strap.emissiveMap = crackTex(g); strap.emissiveIntensity = 0.7; }
    const cord = H.toon(0xffffff, cordTex(g)); cord.color.copy(tone(0.85));
    const brass = () => { const m = new THREE.MeshPhongMaterial({ color: lin(C.BRASS), specular: 0x6a5a3a, shininess: 48 }); m.emissive = lin(C.BRASS).multiplyScalar(C.EYE.self); return m; }; // (v5, Art: bright brass)
    const core = toon(G.strap[0]); core.color.multiplyScalar(lit * 0.6); fit.color.copy(tone(Math.min(1, lit * fk)));
    const glint = (m, c) => { if (!tw) m.emissive = lin(c).multiplyScalar(C.EYE.self); return m; }; // the sheets paint the brass loops and whips bright: a share of their swatch shows in any light
    const band = G.stone ? sf : G.tip === 'brass' ? brass() : glint(metal(P.bd), P.bd);
    return { sh, fit: G.stone ? sf : fit, strap, core, cord, band, eye: G.brass ? brass() : glint(metal(P.eye), P.eye), foot: brass(), whip: G.brass ? brass() : glint(toon(P.wh || P.eye), P.wh || P.eye), gem: G.gem ? new THREE.MeshBasicMaterial({ color: lin(G.gem) }) : null, cut: H.toon(0xffffff, cutTex()), dark: toon(0x1c1410, { side: THREE.DoubleSide }) }; }

  const TPH = [1.3, 4.1, 2.7], twOff = (u) => { const tn = tt(u); return [0.009 * Math.sin(u * 17 + TPH[2]) * tn, 0.006 * Math.sin(u * 29 + TPH[1]) * tn]; }; // the Twig's sideways wander (the branch is not straight)
  // the blank: a tube swept along the bow (centre line = zAt), the tapering radius (rAt), the painted map (u along, v round); the Twig's is lumpy (bark, a knot)
  function sweep(g, u0, u1, n, seg, tw) { const T = C.TWIG, pos = [], uv = [], idx = [], ph = TPH;
    for (let k = 0; k <= n; k++) { const u = u0 + (u1 - u0) * k / n, y = yAt(u), zc = zAt(u, g), tn = tt(u); let rr = rAt(u, g), cx = 0, cz = 0;
      if (tw) { rr *= 1 + T.rough * Math.sin(u * 61 + ph[0]) * 0.5 + 0.22 * Math.exp(-Math.pow((u - T.knot) / 0.035, 2)) + 0.05 * Math.sin(u * 23 + ph[1]) + T.knobs.reduce((a, [ku, kk]) => a + kk * Math.exp(-Math.pow((u - ku) / 0.02, 2)), 0); [cx, cz] = twOff(u); }
      for (let i = 0; i <= seg; i++) { const th = (i / seg) * Math.PI * 2, rg = tw ? rr * (1 + 0.05 * Math.sin(th * 3 + u * 40 + ph[0]) + T.ridges * Math.pow(Math.abs(Math.sin(th * 7 + 0.6 * Math.sin(u * 31))), 3)) : rr; pos.push(cx + Math.sin(th) * rg, y, zc + cz + Math.cos(th) * rg); uv.push(tw ? (u - C.GRIP[1]) / (1 - C.GRIP[1]) : Math.min(1, Math.max(0, (u - 0.36) / 0.625)), i / seg); }
    }
    for (let k = 0; k < n; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const N = geo.attributes.normal; for (let k = 0; k <= n; k++) { const a = k * (seg + 1), b = a + seg; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
    geo.computeBoundingSphere(); return geo; }
  // retarget a lathe's uv to one tile of the fittings atlas (3 tiles side by side; v along y0..y1)
  function atlas(geo, tile, y0, y1) { const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const v = Math.min(1, Math.max(0, (P.getY(i) - y0) / (y1 - y0))); U.setXY(i, (tile + 0.03 + 0.94 * U.getX(i)) / 3, 0.03 + 0.94 * v); } return geo; }
  // the stone grades' fittings: the blank's own map (u along: its first stretch, where the cracks glow most; v round)
  function stoneUV(geo, y0, y1) { const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) { const v = Math.min(1, Math.max(0, (P.getY(i) - y0) / (y1 - y0))); U.setXY(i, 0.01 + 0.1 * v, U.getX(i)); } return geo; }
  // Ember Onyx: sparks drifting off the butt and a faint heat haze (additive, no light)
  function embers(rod, g, yb) { const G = C.GRADES[g], n = 22, r = H.prng(77), sd = [], pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) sd.push([r() * 6.283, r(), 0.5 + r() * 0.7, 0.02 + r() * 0.05]);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: lin(G.glow), size: 0.007, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), pts = new THREE.Points(geo, pm); pts.name = 'embers'; pts.frustumCulled = false;
    pts.onBeforeRender = () => { const t = performance.now() / 1000; for (let i = 0; i < n; i++) { const [a, o, sp, rr] = sd[i], f = (t * 0.25 * sp + o) % 1, ang = a + f * 1.5; pos[i * 3] = Math.sin(ang) * (C.R_CAP * C.WIDTH + rr * f); pos[i * 3 + 1] = yb + 0.02 + f * 0.14; pos[i * 3 + 2] = Math.cos(ang) * (C.R_CAP * C.WIDTH + rr * f); } geo.attributes.position.needsUpdate = true; };
    rod.add(pts); const hz = cvTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,120,50,.55)'); gr.addColorStop(1, 'rgba(255,90,30,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: hz, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); sp.name = 'haze'; sp.scale.set(0.2, 0.2, 1); sp.position.set(0, yb + 0.05, 0); rod.add(sp); }
  // the grip wrap: ONE strap wound in a spiral over the core, strips of uneven pitch, each lapping the one below (a lip standing off the one under it), a join (a different strip, a seam) now and then.
  // dir +1 / -1; the strips' colours come from the sheet's wrap ramp (per strip a little lighter / darker, warmer / cooler)
  function ribbon(g, y0, y1, o) { const S = C.STRIPS, N = o.n, per = o.per || S.per, ac = S.across, r = H.prng(o.seed), pit = [], rs = o.R, A = o.amp ?? S.amp, ramp = C.GRADES[g].strap, base = new THREE.Color(), col = [], pos = [], uvs = [], idx = [];
    let tot = 0; for (let k = 0; k < N + 1; k++) { pit.push(1 + (r() - 0.5) * 2 * (o.jit ?? S.jit)); } for (let k = 0; k < N; k++) tot += pit[k]; const P0 = (y1 - y0 - (o.over ?? S.over) * 0 ) / tot;
    const cum = (tau) => { const k = Math.min(N - 1, Math.floor(tau)); let a = 0; for (let j = 0; j < k; j++) a += pit[j]; return (a + pit[k] * (tau - k)) * P0; }, pt = (tau) => pit[Math.min(N, Math.floor(tau))] * P0;
    const joins = new Set(); for (let tk = 0; tk < N * per; tk++) if (r() < (o.join ?? S.join) / per) joins.add(tk);
    let f = 1, tint = [0, 0]; const fs = []; for (let i = 0; i <= N * per; i++) { if (joins.has(i)) { f = 0.82 + r() * 0.36; tint = [(r() - 0.5) * 0.14, (r() - 0.5) * 0.12]; } fs.push([f * (joins.has(i) ? 0.55 : 1), tint[0], tint[1]]); }
    for (let i = 0; i <= N * per; i++) { const tau = i / per, th = o.dir * tau * Math.PI * 2 + (o.wob ?? S.wob) * (Math.sin(tau * 3.1 + o.seed) + 0.5 * Math.sin(tau * 7.3 + o.seed * 2)), yl = y0 + cum(Math.min(tau, N - 1e-6)) + (tau >= N ? pt(N - 1e-6) * (tau - N) : 0), p = pt(Math.min(tau, N - 1e-6)), w = p * (o.over ?? S.over) * (1 + (o.wid ?? S.wid) * Math.sin(tau * 2.3 + o.seed * 1.7)), endK = Math.min(1, tau * 4, (N - tau) * 4);
      const F = fs[i]; for (let j = 0; j <= ac; j++) { const c = j / ac, x = c * w / p, vis = Math.min(x, 1); let h;
        if (x < 0.07) { const q = x / 0.07; h = -0.12 + 0.57 * q * q * (3 - 2 * q); } else if (x <= 1) { const q = (x - 0.07) / 0.93; h = 0.45 * (1 - q) + 0.55 * Math.pow(Math.sin(Math.PI * q), 0.8); } else h = -0.3 * (x - 1) / (o.over ?? S.over - 1);
        const rad = rs + A * h * (0.25 + 0.75 * endK) - (1 - endK) * 0.0015, yy = Math.min(y1 + 0.002, Math.max(y0 - 0.002, yl + c * w)); pos.push(Math.sin(th) * rad, yy, Math.cos(th) * rad); uvs.push(c, tau * 3);
        base.setRGB(1, 1, 1); const bright = F[0] * (1 + 0.1 * Math.sin(tau * 5.3 + o.seed)); col.push(Math.min(1.5, bright * (1 + F[1])), Math.min(1.5, bright), Math.min(1.5, bright * (1 - F[1] * 0.8 + F[2]))); } }
    for (let i = 0; i < N * per; i++) for (let j = 0; j < ac; j++) { const a = i * (ac + 1) + j, b = a + 1, c = a + ac + 1, d = c + 1; if (o.dir > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere(); return geo; }
  // a cord (or wire) helix round the blank: dir +1 / -1 = which way it winds (two opposite ones make the X-lash)
  function wind(par, y0, y1, turns, r, tr, mat, ph = 0, dir = 1, rep = 0) { const pts = [], n = Math.max(8, Math.ceil(turns * 16)); for (let i = 0; i <= n; i++) { const t = i / n, a = ph + dir * t * turns * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * r, y0 + (y1 - y0) * t, Math.cos(a) * r)); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, tr, 6, false); if (rep) { const U = geo.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, U.getX(i) * rep); } return H.part(par, geo, mat, null, null, null, { ink: false }); }
  // an eye: a brass foot block on the blank, bound by a slanted whip, the loop standing on it with its plane ACROSS the rod (x across, z up), yawed a little; the bead on its crown on the gem grades.
  // It sits on the bow: par gets a group at the blank's centre line, tilted to its tangent (o.z / o.slope), unless the caller already is on the right axis.
  function eyeAt(par, M, y, rr, j, g, o = {}) { const E = C.EYE, sc = (C.GRADES[g].look === 'twig' ? E.twigK : 1) * C.WIDTH, W = C.WIDTH, ea = E.a * sc, eb = E.b * sc, z0 = rr + E.lift * sc, G = new THREE.Group(); G.position.set(0, y, o.z || 0); G.rotation.x = o.slope || 0; par.add(G);
    H.part(G, new THREE.BoxGeometry(E.foot[0] * W, E.foot[1] * W, E.foot[2] * W), M.foot, [0, 0, rr + E.foot[2] * W / 2 - 0.0008 * W], null, null, { ink: false });
    if (!o.noWhip) for (let i = 0; i < E.whip; i++) H.part(G, new THREE.TorusGeometry(rr + E.wire * W * 0.25, E.wire * W * 0.9, 6, 24), M.whip, [0, (i - (E.whip - 1) / 2) * (E.whipW * W / (E.whip - 1)), 0], [Math.PI / 2 + E.tilt, 0, 0], null, { ink: false });
    const pts = []; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; pts.push(new THREE.Vector3(Math.sin(a) * ea, 0, eb - Math.cos(a) * eb)); }
    const ring = new THREE.Group(); ring.position.set(0, 0, z0); ring.rotation.z = E.yaw; G.add(ring); H.part(ring, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 44, E.tube * sc, 6, true), M.eye, null, null, null, { ink: false });
    if (M.gem && (j === 0 || j === 2)) H.part(G, new THREE.SphereGeometry(E.gem * W, 12, 10), M.gem, [0, 0, z0 + 2 * eb + E.gemZ * W], null, null, { ink: false }); return G; }
  // a small group on the blank's centre line at u, tilted to the tangent (the bow), for things that ride on it
  function onBlank(rod, g, u) { const G = new THREE.Group(); G.position.set(0, yAt(u), zAt(u, g)); G.rotation.x = slopeAt(u, g); rod.add(G); return G; }
  // o.reel === false: the rod without its reel (the Reel is a separate item, equipped into Tool 2: FishGear); the default is the rod with the shared reel on its seat (the icons, the sheets, the dev previews)
  function make(g, o) { g = key(g) || 'twig'; const G = C.GRADES[g], M = mats(g), L = C.L, rod = new THREE.Group(); rod.name = 'rod'; rod.userData = { rod: g, L, fx: [] };
    const Y = yAt, y0 = Y(0), y1 = Y(1), gTop = Y(C.GRIP[1]), tw = G.look === 'twig', W = C.WIDTH, RW = C.R_WRAP * W, T = C.TWIG, S = C.STRIPS, uvPart = (geo, tile, a, b) => (G.stone ? stoneUV(geo, a, b) : atlas(geo, tile, a, b));
    // the butt cap: an open tube (a rounded rim, a groove, the dark inside), then the band with a raised lip at each end
    const cA = Y(C.CAP[0]), cB = Y(C.CAP[1]), R1 = C.R_CAP * W;
    H.part(rod, uvPart(H.lathe([[R1 * 0.84, cA], [R1 * 0.96, cA], [R1 * 1.0, cA + 0.003], [R1 * 1.0, cA + 0.022], [R1 * 0.95, cA + 0.0245], [R1 * 0.95, cA + 0.0285], [R1 * 1.0, cA + 0.031], [R1 * 1.0, cB - 0.004], [R1 * 0.96, cB]], 28), 0, cA, cB), M.fit);
    H.part(rod, H.lathe([[R1 * 0.84, cA + 0.0004], [R1 * 0.82, cA + 0.002], [R1 * 0.82, cA + 0.04], [0.0001, cA + 0.04]], 20), M.dark, null, null, null, { ink: false });
    const bA = Y(C.BAND[0]), bB = tw ? Y(C.CAP[1] + 0.012) : Y(C.BAND[1]), R2 = C.R_BAND * W;
    if (tw) H.part(rod, H.lathe([[R2 * 0.80, bA - 0.002], [R2 * 0.86, bA + 0.003], [R2 * 0.86, bB - 0.002], [R2 * 0.80, bB + 0.003]], 18), M.core); // (the Twig: a short dark gap of bare bark between the brass cap and the cloth)
    else if (!G.noBand) H.part(rod, uvPart(H.lathe([[R2 * 0.96, bA], [R2 * 1.04, bA + 0.002], [R2 * 1.04, bA + 0.0065], [R2 * 0.99, bA + 0.0095], [R2 * 1.0, (bA + bB) / 2], [R2 * 0.99, bB - 0.0095], [R2 * 1.04, bB - 0.0065], [R2 * 1.04, bB - 0.002], [R2 * 0.96, bB]], 28), 1, bA, bB), M.fit);
    // the wrap: a dark core, the strap spiralling over it in uneven overlapping strips (the Twig: coarse cloth strips, a second layer criss-crossing them)
    const wA = tw ? bB : G.noBand ? Y(C.CAP[1]) : Y(C.WRAP[0]), wB = Y(C.WRAP[1]), nK = (wB - wA) / ((C.WRAP[1] - C.WRAP[0]) * L); H.part(rod, H.lathe([[RW * 0.84, wA], [RW * 0.89, wA + 0.004], [RW * 0.89, wB - 0.004], [RW * 0.84, wB]], 24), M.core, null, null, null, { ink: false });
    const rib = (o) => H.part(rod, ribbon(g, wA - 0.003, wB + 0.003, o), M.strap);
    if (tw) { rib({ n: 6, dir: 1, seed: 11, R: RW - 0.0026 * W, amp: 0.0044 * W, jit: 0.5, over: 1.7, join: 0.8, wob: 0.7, wid: 0.3 }); // coarse cloth strips, criss-crossed with twine, one real knot
      for (const d of [1, -1]) wind(rod, wA + 0.004, wB - 0.004, T.twine, RW + 0.0042 * W, 0.0021 * W, M.cord, d > 0 ? 0 : 1.1, d, 14);
      H.part(rod, new THREE.SphereGeometry(0.0065 * W, 8, 6), M.cord, [0.004 * W, wB - 0.012, RW + 0.004 * W], null, [1.3, 0.8, 1], { ink: false }); }
    else rib({ n: Math.max(3, Math.round(S.n * nK)), dir: 1, seed: 5 + C.ORDER.indexOf(g), R: RW - 0.0016 * W, amp: S.amp * W });
    // the cord X-lash: half turns crossing over the wrap (an X on either side, twisted cord), a ring of cord at each end
    const xA = Y(C.XLASH[0]), xB = Y(C.XLASH[1]), XL = C.XL, xr = RW + XL.r * W * 1.05 + 0.0006 * W; if (!tw) for (const [ph, dr] of [[Math.PI, -1], [0, 1], [0, -1], [Math.PI, 1]]) wind(rod, xA, xB, 0.5, xr, XL.r * W, M.cord, ph, dr, 7); // each cord runs bottom-to-top over one side face, so both side faces show the sheets' X
    // the collar (a lip at each end), where the bare blank starts
    const kA = Y(C.COLLAR[0]), kB = Y(C.COLLAR[1]), RC = C.R_COLLAR * W; H.part(rod, uvPart(H.lathe([[RC * 0.95, kA], [RC * 1.03, kA + 0.002], [RC * 1.03, kA + 0.005], [RC, kA + 0.008], [RC, kB - 0.009], [RC * 1.05, kB - 0.0055], [RC * 1.05, kB - 0.0015], [rAt(C.GRIP[1], g) * 1.03, kB]], 28), 2, kA, kB), M.fit);
    // the blank, swept along the bow
    H.part(rod, sweep(g, C.GRIP[1] - 0.006, 1, 48, 16, tw), M.sh);
    if (tw) { // the Twig: a knot, two cut stubs leaning toward the tip with an eye on each cut end, two short nubs below, the tip eye on a twine whip
      T.stubs.forEach(([u, len, lean], k) => { const rr = rAt(u, g) * T.stubR, [ox, oz] = twOff(u), st = new THREE.Group(); st.position.set(ox, Y(u), zAt(u, g) + oz + rAt(u, g) * 0.45); st.rotation.set(lean, 0, 0); rod.add(st);
        H.part(st, H.lathe([[rr * 1.45, -0.006], [rr * 1.12, 0.006], [rr * 0.92, len * 0.45], [rr * 0.74, len]], 10), M.sh); H.part(st, H.cyl(rr * 0.69, rr * 0.69, 0.0025, 10), M.cut, [0, len + 0.0012, 0], null, null, { ink: false });
        const tip = new THREE.Group(); tip.position.set(0, len + 0.002, 0); tip.rotation.set(-lean, 0, 0); st.add(tip); wind(st, len - 0.014, len - 0.003, 2.5, rr * 0.72 + 0.0012 * C.WIDTH, 0.0016 * C.WIDTH, M.cord, 0, 1, 5); eyeAt(tip, M, 0, -C.EYE.lift + 0.0008, k, g, { noWhip: true }); });
      for (const [u, len, ang] of T.nubs) { const rr = rAt(u, g) * T.nubR, [ox, oz] = twOff(u), nb = new THREE.Group(); nb.position.set(ox + 0.002, Y(u), zAt(u, g) + oz - rAt(u, g) * 0.4); nb.rotation.set(-ang, 0, 0); rod.add(nb); H.part(nb, H.cyl(rr, rr * 0.7, len, 8), M.sh, [0, len / 2, 0]); H.part(nb, H.cyl(rr * 0.68, rr * 0.68, 0.003, 8), M.cut, [0, len + 0.0012, 0], null, null, { ink: false }); }
      const u2 = C.EYES[2], r2 = rAt(u2, g), tg = onBlank(rod, g, u2), [tx, tz] = twOff(u2); tg.position.x += tx; tg.position.z += tz; eyeAt(tg, M, 0, r2, 2, g, {}); wind(tg, 0.028, 0.040, 1, r2 + 0.0012 * C.WIDTH, 0.0032 * C.WIDTH, M.cord, 1.2, 1, 3);
      const [ex, ez] = twOff(1); H.part(rod, H.cyl(rAt(1, g) * 0.98, rAt(1, g) * 0.98, 0.003, 10), M.cut, [ex, y1 + 0.0012, zAt(1, g) + ez], null, null, { ink: false });
    } else { // three eyes on the bow, two ferrule rings and the tip cap
      C.EYES.forEach((u, j) => eyeAt(rod, M, Y(u), rAt(u, g), j, g, { z: zAt(u, g), slope: slopeAt(u, g) }));
      // (v5, Art) the tip: the sheet's thin band (or the bare end), the blank's end closed flush; Rune: a glyph ring
      const te = onBlank(rod, g, 1), rt = rAt(1, g); H.part(te, H.lathe([[rt * 0.999, -0.0004], [rt * 0.82, 0.0012], [0.0001, 0.0016]], 16), M.sh, null, null, null, { ink: false });
      if (G.tip !== 'bare') { const [a, b] = C.TIP.band, tb = onBlank(rod, g, a), rb = rAt(a, g), h = (b - a) * L; H.part(tb, H.lathe([[rb * 0.99, 0], [rb * C.TIP.k, 0.0015], [rb * C.TIP.k, h - 0.0015], [rb * 0.99, h]], 18), M.band); }
      if (G.look === 'rune') { const [a, b] = C.TIP.rune, tr = onBlank(rod, g, a), rr = rAt(a, g) * 1.06, h = (b - a) * L, gt = glyphTex(g); H.part(tr, H.cyl(rr, rr, h, 18, true), new THREE.MeshBasicMaterial({ map: gt }), [0, h / 2, 0], null, null, { ink: false }); }
    }
    if (G.stone) embers(rod, g, Y(C.CAP[0]));
    rod.userData.grip = { y0, y1, top: gTop }; if (o && o.reel === false) rod.userData.noReel = true; else if (RL.state === 'ready') addReel(rod); else { RL.waiting.push(rod); reelLoad(); }
    return rod; }
  const stats = () => ({ state: RL.state, tris: RL.tris, bytes: RL.bytes, ms: RL.ms, loads: RL.loads, err: RL.err ? String(RL.err) : null });
  return { CFG: C, bind: (h) => Object.assign(H, h), make, reelLoad, reelReady: () => RL.state === 'ready', addReel, reelSide, stats, texReady: () => Object.values(TX).every((e) => e.ready || e.err), texBytes: () => Object.keys(TX).length, id, gradeOf, ico, name, rAt, yAt, zAt, slopeAt, reelPlace, crank, knob, bend, pointAt };
})();
