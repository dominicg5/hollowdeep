/* ---------- BEAST PARTY (Dominic 7 Dec 2026, t1290u: "My beast isn't joining in combat while I'm engaged"). A beast (or the Mole) following her on the Explore map
   joins HER fight: while she is engaged (WorldGolems.W.eng, her target W.tgt) every follower that is awake runs to a spot beside the target (on its own side, never between
   her and it), faces it and swings on the beast's own timer (BEAST_PARTY_CFG.ATTACK_S), with its own Attack clip (the creatures' attack moves ride on that clip through MobFx).
   The hit lands at its row's atkHitAt; the damage is Combat.creatureAttack(beast stats, creature row) and lands through WorldGolems.hurt (the same fuse / number / hunt / death /
   flinch as her own strike). When the fight ends (she taps away, walks off, the target dies, she dies) or the target dies, every beast drops the fight and follows her again.
   The followers' own code hands over: Companion (src/companion.js) asks steer(r, dt) in simOne and clip(r) in pose; the Mole (src/pet_mole.js) asks steerMole() in its tick.
   Numbers: BEAST_PARTY_CFG (src/beast_party_data.js). API: target() steer(r, dt) clip(r) steerMole() moleMoving() state() | CFG ---------- */
const BeastParty = (() => {
  const C = BEAST_PARTY_CFG, F = {};
  const onMap = () => typeof Explore !== 'undefined' && Explore.on;
  const WS = () => Explore.WS, U = () => Explore.WS * ((typeof CharView !== 'undefined' && CharView.EXK) || 1);
  const have = () => C.ON && onMap() && typeof WorldGolems !== 'undefined' && WorldGolems.W && typeof Companion !== 'undefined' && typeof Beasts !== 'undefined';
  // her fight: the creature she is engaged with, while it lives and she is not dying
  function target() { if (!have()) return null; const W = WorldGolems.W, g = W.tgt; if (!W.eng || !g || g.dead > 0 || W.dying > 0) return null; return g; }
  const awake = (uid) => !(typeof Beasts !== 'undefined' && Beasts.awake) || Beasts.awake(uid);
  const rowOf = (id) => (typeof Creatures !== 'undefined' && Creatures.get ? Creatures.get(id) : null) || {};
  function fighter(key, slot) { return F[key] || (F[key] = { key, slot, seq: 0, tgt: null, atkT: C.FIRST_S, bite: 0, once: 0, swings: 0, hits: 0, dmg: 0, anim: null, replan: 0, spot: null, lunge: 0, lungeT: 0, moving: false }); }
  // the spot beside the target for fighter k: round from her side by SIDE_DEG[k]
  function spot(k, g, bx, by) { const w = WS(), u = U(), h = Explore.here(); let ax = h ? h[0] - g.x : 1, ay = h ? h[1] - g.y : 0; const L = Math.hypot(ax, ay); if (L < 1e-6) { ax = 1; ay = 0; } else { ax /= L; ay /= L; }
    const a = (C.SIDE_DEG[k % C.SIDE_DEG.length] || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), dx = ax * c - ay * s, dy = ax * s + ay * c;
    const gr = (g.C && g.C.bodyR || 0) * u, br = (bx || 0.3) * u, d = gr + br + C.GAP_M * w; let x = g.x + dx * d, y = g.y + dy * d;
    if (Explore.clsAt && Explore.clsAt(x, y) === 0 && Explore.reach) { const q = Explore.reach(x, y); if (q) { x = q[0]; y = q[1]; } }
    return [x, y]; }
  const bodyR = (id, sc) => ((rowOf(id).bodyR || 0.3) * (sc || 1));
  function inReach(f, x, y, g, br) { const u = U(), cd = Math.hypot(g.x - x, g.y - y) / u, d = cd - (g.C && g.C.bodyR || 0) - br; return d <= (rowOf(f.id).atkReach || 0.8) + C.REACH_PAD_M; }
  function turn(face, tx, ty, x, y, dt) { const fa = Math.atan2(tx - x, ty - y), df = Math.atan2(Math.sin(fa - face), Math.cos(fa - face)); return face + df * (1 - Math.exp(-dt * C.TURN_K)); }
  // ---- the swing: starts the Attack clip, the hit lands at the row's atkHitAt
  function swingStart(f) { const row = rowOf(f.id); f.swings++; f.seq++; f.atkT = C.ATTACK_S; const clip = row.clips && row.clips.attack; f.anim = clip && f.hasClip && f.hasClip(clip) ? 'attack' : null;
    f.once = f.anim ? Math.max(0.3, row.atkHitAt || C.HIT_AT_S) + 0.5 : 0; f.bite = row.atkHitAt || C.HIT_AT_S; if (!f.anim) { f.lunge = C.LUNGE_S; f.lungeT = 0; } }
  function land(f, g) { f.hits++; const st = (f.uid != null && typeof f.uid !== 'string' ? Beasts.stats(f.uid) : null) || Beasts.stats(f.id) || {}; // a beast by its uid (its level, bond), the Mole by his species row
    const r = Combat.creatureAttack({ str: st.str || 0, acc: st.acc || 0 }, { def: g.C.def || 0 });
    const o = WorldGolems.hurt ? WorldGolems.hurt(g, r, 'beast') : null; if (o && o.dmg > 0) f.dmg += o.dmg; return o; }
  // one fighter frame. B = { x, y, face, bodyR, moveTo(x, y, dt) -> moved map units, setFace(v), setMode(m) }
  function run(f, B, g, dt) { const w = WS();
    if (f.tgt !== g) { f.tgt = g; f.atkT = C.FIRST_S; f.bite = 0; f.once = 0; f.anim = null; f.spot = null; f.replan = 0; }
    // a swing under way: the hit at its time, then back to idle when the clip is over
    if (f.bite > 0 && (f.bite -= dt) <= 0) { f.bite = 0; if (g.dead <= 0) land(f, g); }
    if (f.once > 0) { f.once -= dt; if (f.once <= 0) { f.once = 0; f.anim = null; } }
    if (f.lunge > 0) { f.lungeT += dt; f.lunge -= dt; }
    f.moving = false;
    if (!inReach(f, B.x, B.y, g, B.bodyR)) { f.replan -= dt; const s = spot(f.slot, g, B.bodyR); if (!f.spot || f.replan <= 0 || Math.hypot(s[0] - f.spot[0], s[1] - f.spot[1]) > C.REPATH_M * w) { f.spot = s; f.replan = C.REPATH_S; }
      const moved = B.moveTo(f.spot[0], f.spot[1], dt); f.moving = moved > 1e-4; if (!f.moving) B.setFace(turn(B.face, g.x, g.y, B.x, B.y, dt)); B.setMode(f.moving ? 'walk' : 'idle'); return; }
    B.setFace(turn(B.face, g.x, g.y, B.x, B.y, dt)); B.setMode('idle');
    if (f.bite <= 0 && f.once <= 0 && (f.atkT -= dt) <= 0) swingStart(f); }
  function drop(f) { if (!f.tgt) return; f.tgt = null; f.bite = 0; f.once = 0; f.anim = null; f.spot = null; f.lunge = 0; f.moving = false; }
  // ---- Companion followers
  function steer(r, dt) { if (!have() || !r || r.x == null) return false; const g = target(), f = F[r.key];
    if (!g || !awake(r.uid)) { if (f) drop(f); return false; }
    const ff = fighter(r.key, r.slot || 0); ff.id = r.id; ff.uid = r.uid; ff.hasClip = (nm) => !!(r.I && r.I.clips && r.I.clips[nm]);
    const w = WS(), br = bodyR(r.id, r.sc);
    run(ff, { get x() { return r.x; }, get y() { return r.y; }, get face() { return r.face; }, bodyR: br,
      moveTo(x, y, dt) { if (!r.path || !r.goal || Math.hypot(r.goal[0] - x, r.goal[1] - y) > C.REPATH_M * w || r.pi >= r.path.length) Companion.planTo(r, x, y);
        const moved = Companion.stepAlong(r, dt, Explore.runSpeed() * C.SPEED_K * w); r.spd = moved / Math.max(dt, 1e-4) / w; return moved; },
      setFace(v) { r.face = v; }, setMode(m) { r.mode = m; } }, g, dt);
    r.chase = false; r.stuck = 0; return true; }
  // the clip a follower plays while it fights: 'attack' one-shot, else null (Companion's own walk / idle)
  function clip(r) { const f = r && F[r.key]; if (!f || !f.tgt || f.anim !== 'attack' || !r.cl || !r.cl.attack) return null; return r.cl.attack; }
  // ---- the Mole (src/pet_mole.js): B moves him along his own path
  function steerMole() { if (!have() || typeof Mole === 'undefined' || !Mole.on || !Mole.M || !Mole.M.pos) return false; const M = Mole.M, g = target(), f = F['pet:mole'];
    if (!g) { if (f) { drop(f); M.partyLunge = 0; } return false; }
    const ff = fighter('pet:mole', Companion.ids().length); ff.id = 'mole_pet'; ff.uid = (typeof PetView !== 'undefined' && PetView.petRow && PetView.petRow('mole_pet')) || 'mole_pet'; ff.hasClip = () => false;
    const w = WS();
    run(ff, { get x() { return M.pos[0]; }, get y() { return M.pos[1]; }, get face() { return M.face; }, bodyR: 0.3,
      moveTo(x, y) { if (!M.path || !M.goal || Math.hypot(M.goal[0] - x, M.goal[1] - y) > C.REPATH_M * w || M.pi >= M.path.length) Mole.planTo(x, y); return M.partyStep ? M.partyStep(w * 3.4 * C.SPEED_K) : 0; },
      setFace(v) { M.face = v; }, setMode() {} }, g, M.partyDt || 1 / 30);
    // a lunge toward the target (no Attack clip): out to the hit, back after
    if (ff.lunge > 0) { const u = Math.min(1, ff.lungeT / C.LUNGE_S), k = Math.sin(Math.PI * u) * C.LUNGE_M * w, dx = g.x - M.pos[0], dy = g.y - M.pos[1], L = Math.hypot(dx, dy) || 1; M.partyLunge = [dx / L * k, dy / L * k]; } else M.partyLunge = 0;
    return true; }
  const swingSeq = (r) => (r && F[r.key] ? F[r.key].seq : 0);
  const moleMoving = () => !!(F['pet:mole'] && F['pet:mole'].moving);
  function state() { const g = target(), o = { on: !!g, tgt: g ? g.id : null, fighters: {} }; for (const k in F) { const f = F[k]; o.fighters[k] = { fighting: !!f.tgt, swings: f.swings, hits: f.hits, dmg: Math.round(f.dmg), anim: f.anim, moving: f.moving }; } return o; }
  return { CFG: C, target, steer, clip, swingSeq, steerMole, moleMoving, state };
})();
