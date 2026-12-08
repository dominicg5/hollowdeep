/* ---------- BEAST FIGHT (Dominic 7 Dec 2026, t1211u): a beast (or pet) on IDLE COMBAT is seen fighting. Every beast combat job - the centre slot when the fighter is a beast (IdleCombat.fighter), and every ring slot
   with a beast combat job (IdleCombat.slotJobs) - is drawn on the map at its job's spawn (job.anchor): the beast's own model and a creature of the job's kind, squared up and trading blows with THE CREATURES' OWN ATTACKS,
   the same as a creature fighting her on the map (src/creatures/world_golems.js): each side swings on its own row's timer (CREATURE_DATA atkS), the hit lands at its atkHitAt, the damage is Combat.creatureAttack (str / acc vs def;
   the beast's numbers are Beasts.stats, the creature's its row), a projectile creature (row.proj, the Caldera Snail's fireball) shoots its MobFx.shoot shot, a hit flinches (MobFx.hit or the Hit clip), a kill plays the Death clip
   (or MobFx.death) and the next one of the kind is up after RESPAWN_S. Health bars are the map's HealthBars. IT IS ONLY THE PICTURE: nothing here pays (the idle timer, IdleCombat.accrue, pays the beast's kills and XP).
   Drawn while she is within SHOW_M of the fight (the reach the map's own creatures animate in) or while it is being VIEWED: Idle Menu > the beast's slot > View -> view(slot) moves the map camera to the fight (drag turns it,
   pinch zooms it, a tap on the map, leaving the map or the job ending returns the camera to her). Paused while the page is hidden. Data: BEAST_FIGHT_CFG (src/beast_fight_data.js).
   API: jobs() view(slot) unview() viewing() state(slot) tick(dt) | CFG ---------- */
const BeastFight = (() => {
  const C = BEAST_FIGHT_CFG, R = {}, TPL = {}, VW = { on: false, key: null, az: 0, tilt: 0, d: 0, P: null, L: null }, NUMS = [];
  let syncT = 0, JOBS = [];
  const have = () => C.ON && typeof S !== 'undefined' && !!S && typeof IdleCombat !== 'undefined' && typeof Explore !== 'undefined' && typeof Creatures !== 'undefined' && typeof Beasts !== 'undefined' && typeof M3 !== 'undefined';
  const WS = () => Explore.WS, U = () => Explore.WS * ((typeof CharView !== 'undefined' && CharView.EXK) || 1);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- the jobs: { key (slot id), uid, id (beast species), kind, anchor } for every beast on idle combat
  function jobs() { if (!have()) return []; const out = [], m = IdleCombat.main();
    const add = (key, j) => { const uid = +j.fighter, b = uid > 0 ? Beasts.get(uid) : null; if (!b || !j.kind || !j.anchor || !Creatures.get(j.kind) || !Creatures.get(b.id)) return; out.push({ key, uid, id: b.id, kind: j.kind, anchor: { x: j.anchor.x, y: j.anchor.y } }); };
    if (m && (m.mode === 'combat' || !m.mode) && m.fighter != null && !IdleCombat.fighterIsHer(m.fighter)) add('c', m);
    if (IdleCombat.slotJobs) for (const j of IdleCombat.slotJobs()) if (j && j.slot) add(j.slot, j);
    return out; }
  const sigOf = (j) => j.key + ':' + j.uid + ':' + j.kind + ':' + j.anchor.x.toFixed(1) + ',' + j.anchor.y.toFixed(1);

  // ---- models: one template per species (Creatures.make, map encoding, as the map's creatures and the followers), a clone per fighter
  function tpl(id) { if (TPL[id]) return TPL[id]; if (typeof WorldGolems !== 'undefined' && WorldGolems.tplFor) { const T = WorldGolems.tplFor(id); if (T) return (TPL[id] = T); return null; }
    if (!Creatures.ready(id)) { Creatures.load(id).catch(() => {}); return null; } return (TPL[id] = Creatures.make(id, { screenEnc: true })); }
  function sizeK(row) { const Z = typeof COMPANION_CFG !== 'undefined' ? COMPANION_CFG.SIZE : null, h0 = row.height || 1; if (!Z) return 1; return clamp(h0, Z.minH, row.boss ? Z.bossMaxH : Z.maxH) / h0; } // the beast is the size it is when it follows her
  function mk(id, k) { const T = tpl(id); if (!T) return null; const I = Creatures.clone(T); I.root.scale.setScalar(U() * k);
    I.root.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.isInk; o.receiveShadow = false; o.frustumCulled = false; o.raycast = () => {}; } });
    const dpr = Math.min((typeof QUALITY !== 'undefined' && QUALITY.dpr) || 2, window.devicePixelRatio || 1); for (const m of T.mats || []) if (m.userData.uniforms && m.userData.uniforms.uRes) m.userData.uniforms.uRes.value.set(innerWidth * dpr, innerHeight * dpr);
    M3.scene.add(I.root); return I; }
  function side(id, k, hp, name, level) { const row = Creatures.get(id); return { id, row, k, hp, max: hp, name, level, I: null, x: 0, y: 0, face: 0, anim: null, once: 0, atkT: C.FIRST_S, bite: 0, dead: 0, sink: 0 }; }

  // ---- one fight: the beast and a creature of the kind, at the job's spawn
  function make(j) { const st = Beasts.stats(j.uid) || {}, b = Beasts.get(j.uid), brow = Creatures.get(j.id), frow = Creatures.get(j.kind);
    const B = side(j.id, sizeK(brow), Math.max(1, st.hp || brow.hp || 10), IdleCombat.fighterName(j.uid), Beasts.level(b) || 1); B.stats = { str: st.str || 0, acc: st.acc || 0, def: st.def || 0 };
    const F = side(j.kind, 1, Math.max(1, frow.hp || 10), frow.name, frow.level || 1); F.stats = { str: frow.str || 0, acc: frow.acc || 0, def: frow.def || 0 };
    const f = { key: j.key, sig: sigOf(j), j, B, F, kills: 0, swings: 0, hits: 0, phase: 'fight', foeG: null }; place0(f);
    if (typeof WorldGolems !== 'undefined' && WorldGolems.list) { let bd = 3 * WS(); for (const g of WorldGolems.list) { if (g.kind !== j.kind) continue; const d = Math.hypot(g.x - j.anchor.x, g.y - j.anchor.y); if (d < bd) { bd = d; f.foeG = g; } } } return f; }
  const reachM = (s) => ((s.row.atkReach || 1) + (s.row.bodyR || 0)) * s.k, bodyM = (s) => (s.row.bodyR || 0) * s.k;
  const SLOTS = ['c', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
  function place0(f) { const a = f.j.anchor, w = WS(), h = Explore.here(), ix = Math.max(0, SLOTS.indexOf(f.key)); let dx = h ? h[0] - a.x : 1, dy = h ? h[1] - a.y : 0; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
    if (ix) { const t = ix * 2 * Math.PI / SLOTS.length, c0 = Math.cos(t), s0 = Math.sin(t); [dx, dy] = [dx * c0 - dy * s0, dx * s0 + dy * c0]; } // (two beasts sent at the same spawn fight side by side, not on top of each other)
    const sm = C.SIDE_M + ix * C.SLOT_M; let c = [a.x + dx * sm * w, a.y + dy * sm * w]; if (Explore.reach) { const k = Explore.reach(c[0], c[1]); if (k) c = k; }
    const gap = (Math.max(reachM(f.B), reachM(f.F)) * C.GAP_K + bodyM(f.B) + bodyM(f.F)) * U(), px = -dy, py = dx; // they face across her line of sight, so both read from where she stands
    f.F.x = c[0] + px * gap / 2; f.F.y = c[1] + py * gap / 2; f.B.x = c[0] - px * gap / 2; f.B.y = c[1] - py * gap / 2; f.cx = c[0]; f.cy = c[1];
    f.B.face = Math.atan2(f.F.x - f.B.x, f.F.y - f.B.y); f.F.face = Math.atan2(f.B.x - f.F.x, f.B.y - f.F.y); }
  function free(f) { for (const s of [f.B, f.F]) if (s.I) { if (s.I.root.parent) s.I.root.parent.remove(s.I.root); s.I.mixer.stopAllAction(); s.I = null; } }

  // ---- the creatures' own clips and timing (world_golems loop / once)
  function loop(s, k) { if (!s.I || s.anim === k) return; const nm = s.row.clips && s.row.clips[k]; if (!nm || !s.I.clips[nm]) return; s.I.play(nm); s.anim = k; }
  function once(s, k) { if (!s.I) return 0; const nm = s.row.clips && s.row.clips[k]; if (!nm || !s.I.clips[nm]) return 0; const a = s.I.play(nm, true); s.anim = k; s.once = a ? a.getClip().duration : 0.6; return s.once; }
  function hurt(f, s, r) { const by = s === f.F ? f.B : f.F; if (!r) return; if (r.parried) return num(s, 'Parry', 'info'); if (!(r.dmg > 0)) return num(s, 'Miss', 'miss'); f.hits++;
    s.hp = Math.max(s === f.B ? Math.ceil(s.max * C.BEAST_FLOOR) : 0, s.hp - r.dmg); num(s, String(Math.round(r.dmg)), 'dmg');
    if (typeof Sfx !== 'undefined' && Sfx.hit && Explore.here() && Math.hypot(Explore.here()[0] - s.x, Explore.here()[1] - s.y) < 30 * WS()) try { Sfx.hit({}); } catch (e) {}
    if (s === f.F && s.hp <= 0) return kill(f); if (s.once > 0 && s.anim === 'attack') return; if (s.I && typeof MobFx !== 'undefined' && MobFx.hit(s.I)) { s.once = MOB_FX.FLINCH.inS + MOB_FX.FLINCH.outS; s.anim = 'hit'; } else once(s, 'hit'); void by; }
  function strike(f, s) { const t = s === f.B ? f.F : f.B; if (t.dead > 0) return; const r = Combat.creatureAttack(s.stats, t.stats); f.swings++;
    if (s.row.proj && s.I && typeof MobFx !== 'undefined' && MobFx.shoot) { const P = s.row.proj, k = U() * s.k, Pm = Object.assign({}, P, { speed: P.speed * k, size: P.size * k, arcM: P.arcM * k, hitR: P.hitR * k, flashM: P.flashM * k, emberSpeed: P.emberSpeed * k, k });
      const aim = (v) => v.set(t.x, Explore.hAt(t.x, t.y) + (t.row.height || 1) * t.k * 0.5 * U(), t.y);
      const o = MobFx.shoot(s.I, Pm, aim, (d) => { if (!R[f.key] || t.dead > 0) return; if (d <= Pm.hitR * 1.5) hurt(f, t, r); else num(t, 'Dodged', 'miss'); }); if (o) return; }
    hurt(f, t, r); }
  function kill(f) { const s = f.F; f.kills++; s.dead = C.RESPAWN_S + (s.row.deathHitAt || 1); s.sink = 0; s.bite = 0; s.atkT = C.FIRST_S;
    if (s.I) { if (!(typeof MobFx !== 'undefined' && MobFx.death(s.I))) once(s, 'death'); s.anim = 'death'; } f.B.bite = 0; f.B.atkT = Math.max(f.B.atkT, C.FIRST_S); }
  // ---- (t1295u) after a kill: the beast walks to the next live creature of its kind at its own species walk speed, and the next foe is there (not spawned in front of it)
  // (GD-179, Dominic 8 Dec 2026) the RAW species move speed from SPECIES_SPEED (src/species_speed_data.js), NOT scaled by the size the beast is drawn at (f.B.k)
  const walkSpdOf = (f) => Math.max(0.05, speciesMoveSpeed(f.B.id, (f.B.row && f.B.row.walkSpd) || 0.45) * (C.WALK_SPEED_K || 1)); // m/s
  function nextFoe(f) { if (typeof WorldGolems === 'undefined' || !WorldGolems.list) return null; const w = WS(), bx = f.B.x, by = f.B.y; let best = null, bd = Infinity;
    for (const g of WorldGolems.list) { if (!g || g.kind !== f.j.kind || g.dead > 0 || g === f.foeG || g.beast || g.ally || g.friendly) continue; const d = Math.hypot(g.x - bx, g.y - by) / w; if (d > C.NEXT_SEARCH_M) continue; if (d < bd) { bd = d; best = g; } }
    return best; }
  // stand spots for the beast and its foe beside creature g: across the line the beast walks in on, GAP apart (as place0)
  function standAt(f, g) { const w = WS(); let dx = f.B.x - g.x, dy = f.B.y - g.y; const L = Math.hypot(dx, dy); if (L < 1e-6) { dx = 1; dy = 0; } else { dx /= L; dy /= L; }
    const gap = (Math.max(reachM(f.B), reachM(f.F)) * C.GAP_K + bodyM(f.B) + bodyM(f.F)) * U(), px = -dy, py = dx, c = [g.x, g.y];
    const bs = [c[0] + dx * gap / 2, c[1] + dy * gap / 2]; if (Explore.reach) { const k = Explore.reach(bs[0], bs[1]); if (k && Math.hypot(k[0] - bs[0], k[1] - bs[1]) > 0.5 * w) { bs[0] = k[0]; bs[1] = k[1]; } }
    return { beast: bs, foe: [c[0] - dx * gap / 2, c[1] - dy * gap / 2], c }; }
  function beginWalk(f) { const g = nextFoe(f); f.walkRetry = C.NO_NEXT_RETRY_S; f.F.gone = true; if (f.F.I) f.F.I.root.visible = false; if (!g) { f.phase = 'wait'; return; }
    const S = standAt(f, g); f.nextG = g; f.nextStand = S; f.phase = 'walk'; f.walkM = 0;
    const P = Explore.plan ? Explore.plan(f.B.x, f.B.y, S.beast[0], S.beast[1]) : null; f.path = P && P.pts && P.pts.length ? P.pts.map((p) => [p[0], p[1]]) : [[S.beast[0], S.beast[1]]]; f.pi = 0;
    if (f.F.I) f.F.I.root.visible = false; }
  function walkStep(f, dt) { const w = WS(), B = f.B, spd = walkSpdOf(f) * w; let left = spd * dt, moved = 0;
    while (left > 0 && f.pi < f.path.length) { const [tx, ty] = f.path[f.pi], dx = tx - B.x, dy = ty - B.y, d = Math.hypot(dx, dy); if (d < 1e-3) { f.pi++; continue; } const k = Math.min(1, left / d); B.x += dx * k; B.y += dy * k; left -= d * k; moved += d * k;
      const fa = Math.atan2(dx, dy), df = Math.atan2(Math.sin(fa - B.face), Math.cos(fa - B.face)); B.face += df * Math.min(1, dt * 8); if (k >= 1) f.pi++; else break; }
    f.walkM = (f.walkM || 0) + moved / w; f.cx = B.x; f.cy = B.y;
    const S = f.nextStand, gone = f.nextG && f.nextG.dead > 0;
    if (gone) { beginWalk(f); return; } /* (its next creature died meanwhile: pick another) */
    if (f.pi >= f.path.length || Math.hypot(S.beast[0] - B.x, S.beast[1] - B.y) <= C.ARRIVE_M * w) { arrive(f); return; }
    loop(B, moved / w / Math.max(dt, 1e-4) > C.WALK_CLIP_MIN ? 'walk' : 'idle'); }
  function arrive(f) { const S = f.nextStand; f.F.gone = false; f.B.x = S.beast[0]; f.B.y = S.beast[1]; f.F.x = S.foe[0]; f.F.y = S.foe[1]; f.cx = S.c[0]; f.cy = S.c[1];
    f.B.face = Math.atan2(f.F.x - f.B.x, f.F.y - f.B.y); f.F.face = Math.atan2(f.B.x - f.F.x, f.B.y - f.F.y); f.foeG = f.nextG; f.nextG = null; f.path = null; f.phase = 'fight';
    revive(f); f.B.atkT = C.FIRST_S; f.F.atkT = C.FIRST_S; loop(f.B, 'idle'); }
  function afterKill(f) { if (!C.WALK_NEXT) return revive(f); f.walks = (f.walks || 0); beginWalk(f); }

  function revive(f) { const s = f.F; s.dead = 0; s.sink = 0; s.hp = s.max; s.once = 0; s.anim = null; if (s.I && typeof MobFx !== 'undefined') MobFx.reset(s.I); f.B.hp = f.B.max; loop(s, 'idle'); }
  function side1(f, s, dt) { const t = s === f.B ? f.F : f.B;
    if (s === f.B && (f.phase === 'walk' || f.phase === 'wait')) { if (f.phase === 'walk') return walkStep(f, dt);
      f.walkRetry = (f.walkRetry || 0) - dt; if (f.walkRetry <= 0) beginWalk(f); if (f.phase === 'wait') loop(f.B, 'idle'); return; }
    if (s === f.F && (f.phase === 'walk' || f.phase === 'wait')) return; /* (the last foe has sunk: no foe until the beast reaches the next) */
    if (s.dead > 0) { s.dead -= dt; const t0 = C.RESPAWN_S + (s.row.deathHitAt || 1) - s.dead, dh = (s.row.deathHitAt || 1) + 0.6; if (s.I && s.I.fx && s.I.fx.dead >= 0) { if (t0 >= MobFx.popS()) s.sink = 0.6; } else if (t0 > dh) s.sink = Math.min(1, (t0 - dh) / 1.0) * 0.6; if (s.dead <= 0) { if (s === f.F) afterKill(f); else revive(f); } return; }
    if (s.once > 0) { s.once -= dt; if (s.bite > 0 && (s.bite -= dt) <= 0) { s.bite = 0; strike(f, s); } if (s.once > 0) return; s.anim = null; }
    const fa = Math.atan2(t.x - s.x, t.y - s.y), df = Math.atan2(Math.sin(fa - s.face), Math.cos(fa - s.face)); s.face += df * (1 - Math.exp(-dt * 8));
    if (t.dead > 0) return loop(s, 'idle');
    if ((s.atkT -= dt) <= 0) { s.atkT = s.row.atkS || 2; if (once(s, 'attack') > 0) { s.bite = s.row.atkHitAt || 0.4; return; } strike(f, s); return; }
    loop(s, 'idle'); }
  function pose(s, dt) { const I = s.I; if (!I) return; let y = Explore.hAt(s.x, s.y); if (s.dead > 0 && s.sink > 0) y -= s.sink * (s.row.height || 1) * s.k * U();
    I.root.position.set(s.x, y, s.y); I.root.rotation.y = s.face; I.root.scale.setScalar(U() * s.k); I.root.visible = !s.gone && !(s.dead > 0 && s.sink >= 0.6 - 1e-6); I.mixer.update(dt); }

  // ---- damage numbers: the map's own golemNum look
  function num(s, txt, cls) { if (typeof document === 'undefined') return; const el = document.createElement('div'); el.className = 'golemNum bfNum ' + (cls || '');
    el.textContent = txt; el.style.cssText = 'position:fixed;z-index:61;pointer-events:none;font:700 15px system-ui,sans-serif;text-shadow:0 1px 2px #000;color:' + (cls === 'miss' ? '#cfcfcf' : cls === 'info' ? '#bfe8ff' : '#fff');
    if (/\bdmg\b/.test(cls || '') && Combat.dmgStyle) Combat.dmgStyle(el, false, false); document.body.appendChild(el); NUMS.push({ el, s, t: 0 }); if (NUMS.length > 12) NUMS.shift().el.remove(); }
  function numsTick(dt) { const cv = M3.renderer && (typeof M3.renderer === 'function' ? M3.renderer() : M3.renderer).domElement, r = cv ? cv.getBoundingClientRect() : { left: 0, top: 0 };
    for (let i = NUMS.length - 1; i >= 0; i--) { const n = NUMS[i]; n.t += dt; if (n.t > C.NUM_S) { n.el.remove(); NUMS.splice(i, 1); continue; } const s = n.s, p = M3.project(s.x, s.y, ((s.row.height || 1) * s.k + 0.2) * U());
      n.el.style.left = (r.left + p[0] - 20) + 'px'; n.el.style.top = (r.top + p[1] - 30 * n.t) + 'px'; n.el.style.opacity = String(1 - Math.max(0, n.t - 0.7) / 0.5); } }
  function clearNums() { for (const n of NUMS) n.el.remove(); NUMS.length = 0; }
  function bars(dt, list) { if (typeof HealthBars === 'undefined' || !M3.camera) return; const items = [], h = Explore.here();
    for (const f of list) for (const s of [f.B, f.F]) { if (!s.I || (s.dead > 0 && s.sink >= 0.6 - 1e-6)) continue; if (s.I.hbHead === undefined) s.I.hbHead = HealthBars.headOf(s.I.root);
      const d = VW.on && VW.key === f.key ? 0 : (h ? Math.hypot(h[0] - s.x, h[1] - s.y) / WS() : 1e9); items.push({ key: 'bf' + f.key + (s === f.B ? 'b' : 'f'), name: s.name, level: s.level, dist: d, hp: s.hp, max: s.max, root: s.I.root, head: s.I.hbHead, fighting: s.dead <= 0 }); }
    const Rn = typeof M3.renderer === 'function' ? M3.renderer() : M3.renderer; HealthBars.frame('beastfight', { myLevel: Combat.playerStats().level, host: document.body, canvas: Rn && Rn.domElement, cam: M3.camera, m: U(), dt, items }); }

  // the map's own creatures (WorldGolems: golems + wild) keep out of a drawn fight: eased back out to CLEAR_M past the fighters' bodies (not the one she is fighting or one hunting her)
  function keepClear(list) { if (typeof WorldGolems === 'undefined' || !WorldGolems.W || !WorldGolems.W.list) return; const W = WorldGolems.W, u = U();
    for (const f of list) { const r = (Math.hypot(f.B.x - f.F.x, f.B.y - f.F.y) / 2) + (C.CLEAR_M + bodyM(f.F)) * u;
      for (const g of W.list) { if (g.dead > 0 || g.hunt || g === W.tgt) continue; const dx = g.x - f.cx, dy = g.y - f.cy, d = Math.hypot(dx, dy); if (d >= r + (g.C && g.C.bodyR || 0) * u) continue;
        const L = d || 1, k = r + (g.C && g.C.bodyR || 0) * u, nx = f.cx + (d ? dx / L : 1) * k, ny = f.cy + (d ? dy / L : 0) * k, e = 0.25; g.x += (nx - g.x) * e; g.y += (ny - g.y) * e; g.wp = null; if (g.inst) g.inst.root.position.set(g.x, Explore.hAt(g.x, g.y), g.y); } } }
  // ---- per map frame
  function near(f) { const h = Explore.here(); return (VW.on && VW.key === f.key) || (!!h && Math.hypot(h[0] - f.cx, h[1] - f.cy) <= C.SHOW_M * WS()); }
  function sync() { JOBS = jobs(); const keep = new Set();
    for (const j of JOBS) { keep.add(j.key); const f = R[j.key]; if (f && f.sig === sigOf(j)) continue; if (f) free(f); R[j.key] = make(j); }
    for (const k of Object.keys(R)) if (!keep.has(k)) { free(R[k]); delete R[k]; }
    if (VW.on && !R[VW.key]) unview(); }
  function tick(dt) { if (!have()) return; if (VW.pend && Explore.on) { const k = VW.pend; if ((VW.pendT -= dt || 0) <= 0) VW.pend = null; else if (Explore.here()) { VW.pend = null; view(k); } } if (!Explore.on || !M3.scene || (typeof document !== 'undefined' && document.hidden)) return; dt = Math.min(dt || 0, 0.1);
    if ((syncT -= dt) <= 0) { syncT = C.SYNC_S; sync(); }
    const shown = []; for (const f of Object.values(R)) { if (!near(f)) { free(f); continue; }
      for (const s of [f.B, f.F]) if (!s.I) { s.I = mk(s.id, s.k); if (s.I) { s.anim = null; loop(s, 'idle'); if (typeof MobFx !== 'undefined') MobFx.combat(s.I, true); } }
      if (!f.B.I || !f.F.I) continue; side1(f, f.B, dt); side1(f, f.F, dt); pose(f.B, dt); pose(f.F, dt); if (typeof LockInHalo !== 'undefined') LockInHalo.tickIdle(f.B.I.root, true, dt, false); /* (t1214u: the lock-in halo, sized to the beast) */ shown.push(f); } keepClear(shown);
    numsTick(dt); if (shown.length || (typeof HealthBars !== 'undefined' && HealthBars.state && HealthBars.state('beastfight').on)) bars(dt, shown); if (!shown.length) clearNums();
    if (VW.on) camStep(dt); }

  // ---- the View camera: after Explore has placed its follow camera this frame, the view moves it to the fight (eased)
  const fightH = (f) => Math.max((f.F.row.height || 1) * f.F.k, (f.B.row.height || 1) * f.B.k);
  function camStep(dt) { const f = R[VW.key]; if (!f || !M3.st || !M3.st.camOv) return; const u = U(), K = C.VIEW, lx = (f.B.x + f.F.x) / 2, ly = (f.B.y + f.F.y) / 2, L = V3(lx, Explore.hAt(lx, ly) + fightH(f) * K.LOOK_UP_K * u, ly);
    const d = VW.d * VW.size * u, P = V3(lx + Math.sin(VW.az) * Math.cos(VW.tilt) * d, L.y + Math.sin(VW.tilt) * d, ly + Math.cos(VW.az) * Math.cos(VW.tilt) * d), gh = Explore.hAt(P.x, P.z) + 1.2 * u; if (P.y < gh) P.y = gh;
    const k = VW.P ? 1 - Math.exp(-dt / K.EASE_S) : 1; if (!VW.P) { VW.P = M3.st.camOv.P.clone(); VW.L = M3.st.camOv.L.clone(); } VW.P.lerp(P, k); VW.L.lerp(L, k);
    M3.st.camOv = Object.assign({}, M3.st.camOv, { P: VW.P.clone(), L: VW.L.clone(), fov: 0 }); hideBlockers(f); }
  // while viewing: a creature of the map's own standing between the camera and the fight is hidden (and its name plate) until it is out of the way; the view picks the clearest side to start from
  const HID = new Set();
  function segD(px, pz, ax, az, bx, bz) { const vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1, t = clamp(((px - ax) * vx + (pz - az) * vz) / L2, 0, 1); return Math.hypot(px - (ax + vx * t), pz - (az + vz * t)); }
  function blockers(f, cx, cz) { const out = []; if (typeof WorldGolems === 'undefined' || !WorldGolems.W || !WorldGolems.W.list) return out; const u = U(), lx = (f.B.x + f.F.x) / 2, ly = (f.B.y + f.F.y) / 2, mx = lx + (cx - lx) * 0.25, mz = ly + (cz - ly) * 0.25;
    for (const g of WorldGolems.W.list) { if (!g.inst || g.dead > 0) continue; const r = ((g.C && g.C.bodyR) || 0.5) * u + 0.8 * u; if (segD(g.x, g.y, mx, mz, cx, cz) < r + ((g.C && g.C.height) || 1) * 0.35 * u) out.push(g); } return out; }
  function showHid(keep) { for (const g of HID) { if (keep && keep.has(g)) continue; if (g.inst) g.inst.root.visible = !(g.dead > 0 && g.sink >= 0.6 - 1e-6); const el = document.querySelector('.hbPlate[data-key="' + g.id + '"]'); if (el) el.style.visibility = ''; HID.delete(g); } }
  function hideBlockers(f) { if (!VW.P) return; const B = new Set(blockers(f, VW.P.x, VW.P.z)); showHid(B); for (const g of B) { g.inst.root.visible = false; const el = document.querySelector('.hbPlate[data-key="' + g.id + '"]'); if (el) el.style.visibility = 'hidden'; HID.add(g); } }
  function view(key) { if (!have()) return false; if (!Explore.on) { const tab = document.querySelector('nav#tabs [data-tab=city]'); if (!tab || !jobs().some((j) => j.key === (key || 'c'))) return false; VW.pend = key || 'c'; VW.pendT = 20; tab.click(); return true; } /* (from the Ledge: out onto the map first, then the view) */ key = key || 'c'; sync(); const f = R[key]; if (!f) return false; const h = Explore.here(), K = C.VIEW;
    VW.on = true; VW.key = key; VW.d = 1; VW.size = Math.max(K.D_M, K.SIZE_K * (Math.hypot(f.B.x - f.F.x, f.B.y - f.F.y) / U() + fightH(f))); VW.tilt = K.TILT; { const base = Math.atan2(f.B.x - f.F.x, f.B.y - f.F.y), u = U(), lx = (f.B.x + f.F.x) / 2, ly = (f.B.y + f.F.y) / 2, d = VW.size * u; let best = null, bn = 1e9;
      for (const o of [K.AZ, -K.AZ, Math.PI - K.AZ, K.AZ - Math.PI]) { const az = base + o, n = blockers(f, lx + Math.sin(az) * Math.cos(VW.tilt) * d, ly + Math.cos(az) * Math.cos(VW.tilt) * d).length; if (n < bn) { bn = n; best = az; } } VW.az = best; } VW.P = null; VW.L = null; void h; return true; }
  function unview() { showHid(null); if (!VW.on) return false; VW.on = false; VW.key = null; VW.P = null; VW.L = null; return true; }
  const viewing = () => (VW.on ? VW.key : null);
  function state(key) { const f = R[key || 'c']; if (!f) return null; const st = (s) => ({ id: s.id, hp: s.hp, max: s.max, built: !!s.I, visible: !!(s.I && s.I.root.visible && s.I.root.parent), anim: s.anim, x: s.x, y: s.y, dead: s.dead > 0, scale: s.I ? s.I.root.scale.x : null });
    const halo = (typeof LockInHalo !== 'undefined' && f.B.I) ? LockInHalo.stats(f.B.I.root) : { built: false };
    return { key: f.key, kind: f.j.kind, uid: f.j.uid, beast: st(f.B), foe: st(f.F), phase: f.phase || 'fight', walkSpd: +walkSpdOf(f).toFixed(3), walkedM: +(f.walkM || 0).toFixed(2), nextFoe: f.nextG ? f.nextG.id : null, kills: f.kills, swings: f.swings, hits: f.hits, shown: near(f), viewing: VW.on && VW.key === f.key, halo }; }

  // hooks: the map frame (after everything else has moved, so the view camera wins), drag / pinch while viewing turn / zoom the view, a tap on the map ends the view (and is not a walk), leaving the map ends it
  if (typeof Explore !== 'undefined' && !Explore.tick._beastFight) { const t0 = Explore.tick, o0 = Explore.orbit, z0 = Explore.zoom, tp0 = Explore.tap, x0 = Explore.exit;
    Explore.tick = function (dt) { const r = t0.apply(this, arguments); try { tick(dt); } catch (e) { console.error(e); } return r; }; Explore.tick._beastFight = true;
    Explore.orbit = function (dx, dy) { if (VW.on) { VW.az -= dx * 0.008; VW.tilt = clamp(VW.tilt + dy * 0.004, 0.08, 1.25); return; } return o0.apply(this, arguments); };
    Explore.zoom = function (f) { if (VW.on) { VW.d = clamp(VW.d / f, C.VIEW.MIN_M / VW.size, C.VIEW.MAX_M / VW.size); return; } return z0.apply(this, arguments); };
    Explore.tap = function () { if (VW.on && Explore.on) { unview(); return 'view'; } return tp0.apply(this, arguments); };
    Explore.exit = function () { unview(); for (const k of Object.keys(R)) free(R[k]); clearNums(); if (typeof HealthBars !== 'undefined') HealthBars.clear('beastfight'); return x0.apply(this, arguments); }; }
  return { CFG: C, jobs, view, unview, viewing, state, tick, sync, sizeK, get R() { return R; } };
})();
