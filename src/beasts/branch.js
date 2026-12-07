/* ---------- TETHER BEASTS SKILL BRANCH, logic (data: src/beasts/branch_data.js BEAST_TREE; spec: /workspace/mia/design/tether_beasts/skill_branch_v1_1.md).
   Ranks live in S.beasts.tree { nodeId: rank } (NOT in S.skill: Combat.migrate prunes unknown skill keys). Paid in Beast Knots (Beasts.spendKnots / addKnots), refunded in full,
   one rank per call. Public API (the menu and the other modules only use this):
     NODES NODE LIMBS CAPS rank(id) state(id) -> { ranks, max, cost, reqs, reqMet, canAdd, canRemove, maxed, why, dormant, live }   why: 'max'|'dormant'|'req'|'knots'|''
     add(id) remove(id) reset() spent([limb]) left() check() clean(tree) effectText(node, ranks) needText(id)
     captureBonus(id, source, run) -> additive relative bonus for the pool (Beasts.chance caps it); statBonus(stat, ctx); packHunt(offline) -> 0..0.05
   Limb gate rule: "Hunt 25" = Knots spent on the OTHER nodes of that limb (the spec's "not counting gated nodes" cannot be met by its own numbers: Hunt has 10 Knots of
   ungated nodes and Fang 120, but Crown Scent asks 100 and Alpha 600). Removing a rank is refused when an owned node would lose a node / limb requirement. ---------- */
const BeastTree = (() => {
  const D = BEAST_TREE, N = D.NODES, NODE = {}, LIMB = {}; for (const n of N) { n.sub = n.limb; NODE[n.id] = n; } for (const l of D.LIMBS) LIMB[l.id] = l;
  const BX = () => (typeof Beasts !== 'undefined' ? Beasts : null);
  const fire = (extra) => { try { window.dispatchEvent(new CustomEvent('hd:beast', { detail: Object.assign({ why: 'tree' }, extra || {}) })); } catch (e) {} };
  const save_ = () => { if (typeof save === 'function') try { save(); } catch (e) {} };
  const tree = () => { const b = BX().st(); if (!b.tree || typeof b.tree !== 'object' || Array.isArray(b.tree)) b.tree = {}; return b.tree; };
  const rank = (id) => (NODE[id] ? Math.max(0, Math.min(NODE[id].max, tree()[id] | 0)) : 0);
  const left = () => BX().knots();
  const spentNode = (id) => rank(id) * NODE[id].cost;
  const limbSpent = (limb, except) => N.reduce((a, n) => a + (n.limb === limb && n.id !== except ? spentNode(n.id) : 0), 0);
  const spent = (limb) => (limb ? limbSpent(limb) : N.reduce((a, n) => a + spentNode(n.id), 0));
  const clean = (t) => { const o = {}; if (t && typeof t === 'object' && !Array.isArray(t)) for (const id of Object.keys(t)) { const n = NODE[id], r = Math.floor(+t[id]); if (n && n.live !== 'dormant' && r > 0) o[id] = Math.min(n.max, r); } return o; };

  // ---- requirements: [{ k, ok, txt, have, need }] in table order; the structural ones (node / limb) are the ones a refund must keep true
  const speciesName = (id) => { const b = BX(); return b && b.STATS[id] ? b.STATS[id].name : id; };
  const regularsCaught = () => { const b = BX(); return b.ids.filter((id) => !b.STATS[id].boss && b.status(id) === 'captured').length; };
  function reqs(n, tr) { const r = n.req || {}, out = [], rk = (id) => (tr ? tr[id] | 0 : rank(id)), ls = (limb, ex) => (tr ? N.reduce((a, q) => a + (q.limb === limb && q.id !== ex ? (tr[q.id] | 0) * q.cost : 0), 0) : limbSpent(limb, ex));
    if (r.dormant) out.push({ k: 'dormant', ok: false, txt: `Coming soon: needs ${r.dormant}`, struct: false });
    if (r.combat) { const h = typeof Combat !== 'undefined' ? Combat.level() : 0; out.push({ k: 'combat', ok: h >= r.combat, have: h, need: r.combat, txt: `Combat Lv ${r.combat}` }); }
    if (r.own) { const h = BX().owned().length; out.push({ k: 'own', ok: h >= r.own, have: h, need: r.own, txt: r.own === 1 ? 'Own 1 beast' : `Own ${r.own} beasts` }); }
    if (r.node) for (const id of Object.keys(r.node)) { const need = r.node[id], h = rk(id); out.push({ k: 'node', ok: h >= need, have: h, need, struct: true, txt: need > 1 ? `${NODE[id].name} rank ${need}` : NODE[id].name }); }
    if (r.killed) { const h = BX().kills(r.killed) > 0 ? 1 : 0; out.push({ k: 'killed', ok: h > 0, have: h, need: 1, txt: `${speciesName(r.killed)} killed` }); }
    if (r.regulars) { const h = regularsCaught(); out.push({ k: 'regulars', ok: h >= r.regulars, have: h, need: r.regulars, txt: `${r.regulars} regulars captured` }); }
    if (r.limb) { const h = ls(n.limb, n.id); out.push({ k: 'limb', ok: h >= r.limb, have: h, need: r.limb, struct: true, txt: `${LIMB[n.limb].name} ${r.limb} Knots spent` }); }
    return out; }
  const unmet = (n) => reqs(n).find((q) => !q.ok);
  // would the tree still hold together without one rank of `id`? (owned nodes keep their node / limb requirements)
  function holds(tr) { for (const n of N) if ((tr[n.id] | 0) > 0) for (const q of reqs(n, tr)) if (q.struct && !q.ok) return false; return true; }
  function state(id) { const n = NODE[id]; if (!n) return { ranks: 0, max: 0, cost: 0, reqs: [], reqMet: false, canAdd: false, canRemove: false, maxed: false, why: 'unknown' };
    const r = rank(id), dormant = n.live === 'dormant', rq = reqs(n), reqMet = !dormant && rq.every((q) => q.ok), maxed = r >= n.max;
    const why = dormant ? 'dormant' : maxed ? 'max' : !reqMet ? 'req' : left() < n.cost ? 'knots' : '';
    let canRemove = false; if (r > 0) { const t = Object.assign({}, tree()); t[id] = r - 1; canRemove = holds(t); }
    return { ranks: r, max: n.max, cost: n.cost, reqs: rq, reqMet, canAdd: !why, canRemove, maxed, why, dormant, live: n.live }; }
  function add(id) { const n = NODE[id]; if (!n || !BX() || !state(id).canAdd) return false; if (!BX().spendKnots(n.cost)) return false; tree()[id] = rank(id) + 1; save_(); fire({ id, rank: rank(id), n: -n.cost }); return true; }
  function remove(id) { const n = NODE[id]; if (!n || !BX() || !state(id).canRemove) return false; const r = rank(id); if (r - 1 > 0) tree()[id] = r - 1; else delete tree()[id]; BX().addKnots(n.cost); save_(); fire({ id, rank: r - 1, n: n.cost }); return true; }
  function reset() { const t = tree(), back = spent(); if (!back) return 0; for (const id of Object.keys(t)) delete t[id]; BX().addKnots(back); save_(); fire({ reset: true, n: back }); return back; }

  // ---- the numbers other systems read (all relative, added into one pool; Beasts.chance applies the caps)
  const per = (id) => NODE[id].per / 100;
  function captureBonus(speciesId, source, run) { const b = BX(), d = b.STATS[speciesId]; if (!d) return 0; let s = 0;
    if (d.boss) return rank('crown_scent') * per('crown_scent');
    if (rank('fresh_trail') && b.status(speciesId) !== 'captured') s += rank('fresh_trail') * per('fresh_trail');
    if (rank('stakeout') && (run | 0) >= D.STAKEOUT_RUN) s += rank('stakeout') * per('stakeout');
    if (rank('grand_lure')) s += per('grand_lure');
    if (rank('night_lure') && source === 'idle') s += rank('night_lure') * per('night_lure');
    return s; }
  // one stat's bonus for a beast: ctx { slot: 0 = the beast in active slot 1, others: awake equipped others }
  function statBonus(stat, ctx) { ctx = ctx || {}; let s = ({ hp: rank('hearty') * per('hearty'), str: rank('claws') * per('claws'), def: rank('hide') * per('hide'), acc: rank('aim') * per('aim') })[stat] || 0;
    if (stat === 'str' && rank('pack') && ctx.others > 0) s += rank('pack') * per('pack') * ctx.others;
    if (ctx.slot === 0 && rank('alpha')) s += per('alpha'); return Math.min(D.CAPS.stat, s); }
  function packHunt(offline) { const r = rank('pack_hunt'); if (!r || !BX()) return 0; const bs = (typeof IdleCombat !== 'undefined' && IdleCombat.packBeasts) ? IdleCombat.packBeasts() : BX().idleBeasts(); if (!bs.length || (!offline && !bs.some((q) => BX().awake(q.uid)))) return 0; return Math.min(D.CAPS.packHunt, r * per('pack_hunt')); }

  // ---- labels
  const fmt = (v) => String(+v.toFixed(2));
  function effectText(n, r) { if (n.live === 'dormant') return 'Soon'; if (!n.per) return r ? 'On' : 'Off'; const v = n.per * r; return (v < 0 ? '\u2212' : '+') + fmt(Math.abs(v)) + n.u; }
  const needText = (id) => { const q = unmet(NODE[id]); return q ? (q.k === 'dormant' ? q.txt : 'Needs ' + q.txt) : ''; };
  // the cost table check (spec: 4,325 without Bond, 5,365 with it; per limb 1,235 / 2,270 / 820 / 1,040)
  function check() { const tot = (f) => N.filter(f).reduce((a, n) => a + n.cost * n.max, 0), K = D.COST_CHECK, limbs = {}; for (const l of D.LIMBS) limbs[l.id] = tot((n) => n.limb === l.id);
    const noBond = tot((n) => n.limb !== 'bond'), all = tot(() => true); return { noBond, all, limbs, nodes: N.length, ok: noBond === K.noBond && all === K.all && D.LIMBS.every((l) => limbs[l.id] === K.limbs[l.id]) && N.length === 20 }; }
  return { NODES: N, NODE, LIMBS: D.LIMBS, LIMB, CAPS: D.CAPS, STAKEOUT_RUN: D.STAKEOUT_RUN, rank, state, add, remove, reset, spent, left, check, clean, effectText, needText, reqs, captureBonus, statBonus, packHunt };
})();
