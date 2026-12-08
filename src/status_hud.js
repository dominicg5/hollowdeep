/* ---------- STATUS HUD (Art hud_status_v4 final: C glass heart + B miner's lantern, approved by Dominic)
   Two standalone painted objects at the bottom left, side by side, each with its number underneath, no frame:
   the HEART (Health) fills with liquid red; the LANTERN (Lumenescence) fills with flickering lumen light.
   Painted shells (empty / full / glass highlights / glass mask) live in assets/ui/hud4; fill height follows glass AREA so each point adds equal liquid; the fill is composited live in SVG
   (clip by a wobbling wave at the fill level, meniscus line masked to the glass, slosh on change). No labels, numbers only.
   Takes: A crystal vial heart + crystal lantern in brass filigree, B brass locket heart + ornate miner's lantern, C glossy cartoon heart + lumen-crystal lantern. */
const STATUS_HUD = {
  TAKE: 'F',                                     // 'A' | 'B' | 'C'
  LEFT_PT: 8, ABOVE_NAV_PT: 6, GAP_PT: 5,        // left edge 8 pt from the screen edge; numbers' bottom 6 pt above the nav bar (#tabs top)
  HEART_H: { A: 58, B: 52, C: 50, F: 66 },       // F: heart 66 pt = 1.32x the v4 Take C 50 pt              // object heights in pt (width follows the painting)
  LAMP_H: { A: 64, B: 66, C: 60, F: 72 },
  LOW: 0.25, FILL_S: 0.9, SLOSH_S: 1.5, DROP_S: 0.95, SHIMMER_S: 1.5, GAIN_MIN: 0.5,
  ART: 'assets/ui/hud4/',
  META: {"A_heart":{"w":120,"h":180,"gy0":61,"gy1":148,"gx0":10,"gx1":109,"tipx":60,"tipy":178,"vol":[149.0,135.5,129.8,125.1,120.8,116.9,113.1,109.6,106.2,102.9,99.6,96.4,93.3,90.2,87.0,83.7,80.2,76.5,72.6,68.4,61.0],"vw":[4,23,31,34,37,40,42,44,46,46,48,48,49,49,48,45,43,40,39,33,4]},"A_lamp":{"w":115,"h":210,"gy0":87,"gy1":172,"gx0":11,"gx1":103,"tipx":57,"tipy":208,"vol":[173.0,161.6,155.5,150.4,145.9,141.9,138.0,134.4,130.8,127.4,124.0,120.8,117.6,114.4,111.2,108.0,104.7,101.2,97.6,93.4,87.0],"vw":[4,19,24,29,32,34,36,37,39,40,41,42,42,42,42,41,40,39,35,29,10]},"B_heart":{"w":143,"h":180,"gy0":67,"gy1":144,"gx0":30,"gx1":112,"tipx":71,"tipy":178,"vol":[145.0,133.3,127.5,123.0,119.0,115.3,111.9,108.7,105.6,102.7,99.8,96.9,94.1,91.3,88.6,85.8,83.0,80.2,77.1,73.4,67.0],"vw":[4,17,23,26,30,32,35,36,38,39,40,41,41,41,41,41,41,39,35,28,4]},"B_lamp":{"w":110,"h":210,"gy0":88,"gy1":157,"gx0":22,"gx1":87,"tipx":55,"tipy":208,"vol":[158.0,151.2,147.3,143.6,140.2,136.9,133.8,130.7,127.6,124.6,121.6,118.4,115.3,112.3,109.4,106.3,103.2,99.9,96.5,93.0,88.0],"vw":[4,23,23,26,27,29,29,30,31,30,29,28,29,31,31,30,29,27,26,25,4]},"C_heart":{"w":154,"h":180,"gy0":38,"gy1":177,"gx0":2,"gx1":151,"tipx":77,"tipy":177,"vol":[178.0,158.9,149.1,141.1,134.0,127.5,121.4,115.6,110.1,104.6,99.3,94.1,88.9,83.8,78.6,73.4,68.0,62.6,56.8,50.5,38.0],"vw":[4,34,44,51,57,62,65,68,70,72,74,75,75,75,75,74,72,69,65,58,4]},"C_lamp":{"w":126,"h":210,"gy0":70,"gy1":183,"gx0":9,"gx1":115,"tipx":63,"tipy":207,"vol":[184.0,175.2,168.9,163.2,157.6,152.1,146.8,141.6,136.4,131.4,126.3,121.4,116.4,111.5,106.5,101.6,96.5,91.3,85.9,79.9,70.0],"vw":[4,38,45,46,48,49,50,51,51,52,53,53,53,53,53,53,51,50,47,41,4]},"F_heart":{"w":201,"h":234,"gy0":50,"gy1":231,"gx0":2,"gx1":198,"tipx":101,"tipy":231,"vol":[232.0,206.6,193.9,183.5,174.2,165.8,157.9,150.3,143.1,136.0,129.1,122.3,115.6,108.9,102.2,95.4,88.5,81.3,73.8,65.7,50.0],"vw":[4,44,58,67,75,81,85,89,92,94,96,97,98,98,97,96,94,90,85,76,4]},"F_lamp":{"w":141,"h":270,"gy0":108,"gy1":199,"gx0":27,"gx1":112,"tipx":70,"tipy":267,"vol":[200.0,192.8,188.0,183.6,179.5,175.5,171.6,167.8,163.9,160.1,156.2,152.4,148.0,143.9,139.7,135.6,131.3,127.0,122.5,117.9,108.0],"vw":[4,31,35,39,40,41,42,43,42,43,43,42,38,40,40,39,38,37,36,34,4]}},
};
const StatusHud = (() => {
  const T = STATUS_HUD; let root = null, tm = null, over = null, uid = 0, styled = false; const prev = {};
  // proportional fill: the level is looked up in the glass's volume table (vol[i] = level y when i/20 of the glass AREA is filled),
  // so every HP / Lumenescence point adds the same amount of liquid / light whatever the vessel's shape. vw = surface half-width there.
  const lerpT = (a, f) => { const x = Math.max(0, Math.min(1, f)) * 20, i = Math.min(19, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const lvlY = (m, f) => (f <= 0 ? m.gy1 + 3 : f >= 1 ? m.gy0 - 6 : Math.min(m.gy1 - 1.5, lerpT(m.vol, f)));
  const surfW = (m, f) => (f <= 0 || f >= 1 ? 0 : Math.max(3, lerpT(m.vw, f) * 0.94));
  const visH = (f) => Math.max(0, Math.min(1, f)), visL = visH;
  const B = "'Bree Serif',Georgia,serif";
  function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.id = 'stHudCss'; s.textContent = `
#stHud{position:fixed;left:${T.LEFT_PT}px;bottom:70px;z-index:30;display:none;align-items:flex-end;gap:${T.GAP_PT}px;pointer-events:auto;-webkit-user-select:none;user-select:none}
#stHud.on{display:flex}
@property --f{syntax:'<number>';inherits:true;initial-value:0}
.s4Lm{transition:--f \${T.FILL_S}s ease-out}
.s4Surf{transition:rx \${T.FILL_S}s cubic-bezier(.3,1.25,.5,1),ry \${T.FILL_S}s cubic-bezier(.3,1.25,.5,1)}
.s4Col{position:relative;display:flex;flex-direction:column;align-items:center}
.s4It{position:relative;overflow:visible}
.s4It>svg{display:block;overflow:visible;filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}
.s4N{position:relative;z-index:6;margin-top:2px;min-width:30px;padding:1px 6px 2px;border-radius:9px;text-align:center;font:400 14px/1.1 ${B};color:#fff3d8;
 background:linear-gradient(rgba(20,12,8,.82),rgba(8,5,4,.86));box-shadow:0 0 0 1px rgba(242,207,124,.45),0 1px 2px rgba(0,0,0,.6);text-shadow:0 1px 0 #000}
.s4Lm+.s4N,.s4N.l{color:#b9fff9;text-shadow:0 0 6px rgba(63,240,228,.85),0 1px 0 #000;box-shadow:0 0 0 1px rgba(63,240,228,.5),0 1px 2px rgba(0,0,0,.6)}
.s4Lv{transition:transform ${T.FILL_S}s cubic-bezier(.3,1.25,.5,1)}
.s4Wv{animation:s4Wave 1.9s linear infinite}.s4Wv.b{animation-duration:2.7s;animation-direction:reverse}
@keyframes s4Wave{to{transform:translateX(calc(var(--wl) * -1px))}}
.s4Wb{animation:s4Wob 3.1s ease-in-out infinite}@keyframes s4Wob{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.45)}}
.s4It.slosh .s4Sl{animation:s4Slosh ${T.SLOSH_S}s cubic-bezier(.2,.6,.3,1)}
@keyframes s4Slosh{0%{transform:rotate(0) scaleY(1)}12%{transform:rotate(-9deg) scaleY(2.4)}30%{transform:rotate(7deg) scaleY(2)}48%{transform:rotate(-4.5deg) scaleY(1.6)}66%{transform:rotate(2.5deg) scaleY(1.3)}84%{transform:rotate(-1deg)}100%{transform:rotate(0) scaleY(1)}}
.s4Men{fill:none;stroke-linecap:round}
.s4Bub{opacity:0}.s4It.slosh .s4Bub{animation:s4Bub 1.3s ease-out}.s4It.slosh .s4Bub:nth-child(2){animation-delay:.15s}.s4It.slosh .s4Bub:nth-child(3){animation-delay:.3s}
@keyframes s4Bub{0%{opacity:0;transform:translateY(0)}20%{opacity:.9}100%{opacity:0;transform:translateY(-34px)}}
/* heart: hurt flash, shake, low pulse */
.s4Hp .s4Fl{opacity:0}.s4Hp.hit .s4Fl{animation:s4Flash .35s ease-out}@keyframes s4Flash{0%{opacity:.5}100%{opacity:0}}
.s4Hp.hit>svg{animation:s4Shake .32s ease-out}@keyframes s4Shake{0%{transform:none}15%{transform:translateX(-2.5px) scale(.93)}35%{transform:translateX(2px) scale(.98)}55%{transform:translateX(-1px)}75%{transform:translateX(.6px)}100%{transform:none}}
.s4Hp.low>svg{animation:s4Beat .9s ease-in-out infinite}@keyframes s4Beat{0%,100%{transform:scale(1)}12%{transform:scale(1.08)}24%{transform:scale(.98)}36%{transform:scale(1.05)}}
.s4Hp.low>svg{filter:drop-shadow(0 0 4px rgba(255,40,30,.8)) drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}
/* the damage drop: swells at the tip, stretches on a neck, snaps and falls away under gravity, two specks fly off */
.s4Drop{position:absolute;width:0;height:0;pointer-events:none;z-index:8}
.s4Drop>*{position:absolute;opacity:0}
.s4Drop .nk{left:-1.6px;top:-3px;width:3.2px;height:7px;border-radius:2px;background:linear-gradient(90deg,#6d0a10,#d42a28 50%,#7a0c12);transform-origin:50% 0}
.s4Drop .dr{left:-5px;top:-2px;width:10px;height:14px;transform-origin:50% 0}
.s4Drop .sp{left:-1.5px;top:4px;width:3px;height:3px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ff9a88,#c41f22 60%,#5d070b)}
.s4Hp.hit .s4Drop .nk{animation:s4Neck ${T.DROP_S}s linear forwards}
.s4Hp.hit .s4Drop .dr{animation:s4Dr ${T.DROP_S}s forwards}
.s4Hp.hit .s4Drop .sp{animation:s4Sp1 ${T.DROP_S}s forwards}.s4Hp.hit .s4Drop .sp.b{animation-name:s4Sp2}
@keyframes s4Neck{0%{opacity:0;transform:scaleY(.2)}10%{opacity:1;transform:scaleY(.6)}30%{opacity:1;transform:scaleY(.9) scaleX(.7) rotate(25deg)}36%{opacity:1;transform:scaleY(1) scaleX(.25) rotate(45deg)}38%{opacity:0;transform:scaleY(.4)}100%{opacity:0}}
@keyframes s4Dr{0%{opacity:0;transform:translateY(-3px) scale(.15);animation-timing-function:ease-out}
 12%{opacity:1;transform:translateY(0) scale(.6,.55);animation-timing-function:ease-in-out}
 30%{opacity:1;transform:translateY(2px) scale(.82,1.12);animation-timing-function:ease-in}
 37%{opacity:1;transform:translate(-5px,3px) scale(.95,1.02) rotate(18deg);animation-timing-function:cubic-bezier(.3,.1,.8,.6)}
 70%{opacity:.95;transform:translate(-24px,5px) scale(.85,1.05) rotate(55deg)}
 100%{opacity:0;transform:translate(-40px,7px) scale(.7,.85) rotate(80deg)}}
@keyframes s4Sp1{0%,36%{opacity:0;transform:none}40%{opacity:1;transform:translate(-2px,2px)}100%{opacity:0;transform:translate(-16px,5px) scale(.6)}}
@keyframes s4Sp2{0%,38%{opacity:0;transform:none}42%{opacity:1;transform:translate(2px,3px) scale(.8)}100%{opacity:0;transform:translate(-20px,8px) scale(.5)}}
/* heal: rose sheen up the heart */
.s4Hp .s4Sw,.s4Lm .s4Sw{opacity:0}
.s4Hp.heal .s4Sw{animation:s4Sweep 1s ease-out}
/* lantern: flicker, glow, light motes; gain = flash, sweep, ring, sparks, number pop */
.s4Lm .s4Full{animation:s4Flick 2.6s steps(1,end) infinite}
.s4Lm>svg{filter:drop-shadow(0 0 calc(var(--f,0) * 7px) rgba(63,240,228,calc(var(--f,0) * .9))) drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}
.s4EmG{opacity:calc(.15 + var(--f,0) * .85)}
.s4Cast{position:absolute;left:50%;bottom:-7px;width:calc(70% + var(--f,0) * 90%);height:12px;transform:translateX(-50%);border-radius:50%;pointer-events:none;z-index:-1;background:radial-gradient(closest-side,rgba(110,255,245,.75),rgba(63,240,228,.25) 60%,rgba(63,240,228,0));opacity:calc(var(--f,0) * var(--f,0))}
.s4Emit{opacity:.55;animation:s4Emit 2.6s steps(1,end) infinite}@keyframes s4Emit{0%{opacity:.6}7%{opacity:.35}11%{opacity:.62}29%{opacity:.45}33%{opacity:.6}52%{opacity:.28}55%{opacity:.55}58%{opacity:.4}62%{opacity:.62}81%{opacity:.46}86%{opacity:.6}}
@keyframes s4Flick{0%{opacity:1}7%{opacity:.86}11%{opacity:1}29%{opacity:.93}33%{opacity:1}52%{opacity:.82}55%{opacity:.97}58%{opacity:.9}62%{opacity:1}81%{opacity:.92}86%{opacity:1}}
.s4Halo{position:absolute;left:50%;top:56%;width:150%;height:110%;transform:translate(-50%,-50%);border-radius:50%;pointer-events:none;
 background:radial-gradient(closest-side,rgba(110,255,245,.62),rgba(63,240,228,.26) 50%,rgba(63,240,228,0));opacity:calc(var(--f,0) * var(--f,0) * .95);width:calc(95% + var(--f,0) * 85%);height:calc(75% + var(--f,0) * 55%);z-index:-1;animation:s4Halo 2.6s ease-in-out infinite}
@keyframes s4Halo{0%,100%{transform:translate(-50%,-50%) scale(1)}23%{transform:translate(-50%,-50%) scale(.93)}47%{transform:translate(-50%,-50%) scale(1.05)}70%{transform:translate(-50%,-50%) scale(.97)}}
.s4Mote{animation:s4Mote 2.8s linear infinite;opacity:0}.s4Mote:nth-of-type(2){animation-delay:.9s;animation-duration:3.3s}.s4Mote:nth-of-type(3){animation-delay:1.7s;animation-duration:2.5s}.s4Mote:nth-of-type(4){animation-delay:.4s;animation-duration:3.7s}
@keyframes s4Mote{0%{opacity:0;transform:translateY(0)}15%{opacity:1}85%{opacity:.8}100%{opacity:0;transform:translateY(calc(var(--mr) * -1px))}}
.s4GFl{opacity:0;mix-blend-mode:screen}
.s4Lm.gain .s4GFl{animation:s4GainG ${T.SHIMMER_S}s ease-out}
@keyframes s4GainG{0%{opacity:0}12%{opacity:.85}45%{opacity:.4}100%{opacity:0}}
/* net-rate signs: + rises in teal when gaining, - sinks in muted red-amber when losing; spawn period --sg (s) shrinks as |net| grows */
.s4Sg{position:absolute;inset:0;pointer-events:none;z-index:7}
.s4Sg i{position:absolute;font:800 15px/1 system-ui,sans-serif;opacity:0}
.s4Lm.up .s4Sg i{color:#5ffbf0;text-shadow:0 0 4px rgba(63,240,228,.9),0 1px 1px rgba(0,0,0,.7);animation:s4Plus var(--sg,2.4s) linear infinite}
.s4Lm.down .s4Sg i{color:#e39a62;text-shadow:0 0 3px rgba(120,50,10,.6),0 1px 1px rgba(0,0,0,.7);animation:s4Minus var(--sg,2.4s) linear infinite}
.s4Sg i:nth-child(2){animation-delay:calc(var(--sg,2.4s) * .33)}.s4Sg i:nth-child(3){animation-delay:calc(var(--sg,2.4s) * .66)}
@keyframes s4Plus{0%{opacity:0;transform:translate(0,6px) scale(.6)}15%{opacity:1;transform:translate(1px,0) scale(1)}70%{opacity:.85}100%{opacity:0;transform:translate(4px,-22px) scale(.9)}}
@keyframes s4Minus{0%{opacity:0;transform:translate(0,-8px) scale(.6)}15%{opacity:1;transform:translate(-1px,0) scale(1)}70%{opacity:.9}100%{opacity:0;transform:translate(-5px,22px) scale(.9)}}
.s4Lm.pulse>svg{animation:s4Pulse .7s ease-out}
@keyframes s4Pulse{0%{filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}30%{filter:brightness(1.12) drop-shadow(0 0 5px #3FF0E4)}100%{filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}}
.s4Lm.down .s4Mote{animation-name:s4MoteDn;animation-duration:calc(var(--md,2.8s) * 1.3)}
.s4Lm.up .s4Mote{animation-duration:var(--md,2.8s)}
.s4Lm.bal .s4Mote{animation-duration:6s;opacity:.5}
@keyframes s4MoteDn{0%{opacity:0;transform:translateY(calc(var(--mr) * -1px))}15%{opacity:.7}85%{opacity:.5}100%{opacity:0;transform:translateY(0)}}
.s4Lm.gain .s4Halo,.s4Lm.gain .s4Cast{animation:s4GainGlow ${T.SHIMMER_S}s ease-out}
@keyframes s4GainGlow{0%{filter:none}12%{filter:brightness(2.2) saturate(1.2)}45%{filter:brightness(1.5)}100%{filter:none}}
@keyframes s4Gain{0%{filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}12%{filter:brightness(1.9) saturate(1.3) drop-shadow(0 0 9px #3FF0E4) drop-shadow(0 0 3px #fff)}45%{filter:brightness(1.35) drop-shadow(0 0 7px #3FF0E4)}100%{filter:drop-shadow(0 1.5px 1.5px rgba(0,0,0,.6))}}
.s4Lm.gain .s4Sw{animation:s4Sweep ${T.SHIMMER_S * .7}s ease-out .05s}
@keyframes s4Sweep{0%{opacity:0;transform:translateY(40%)}15%{opacity:1}100%{opacity:0;transform:translateY(-70%)}}
.s4Ring{position:absolute;left:50%;top:55%;width:100%;padding-top:100%;margin:-50% 0 0 -50%;border-radius:50%;border:2px solid #9ffff7;box-shadow:0 0 8px #3FF0E4,inset 0 0 8px #3FF0E4;opacity:0;pointer-events:none}
.s4Lm.gain .s4Ring{animation:s4Ring ${T.SHIMMER_S * .8}s ease-out}@keyframes s4Ring{0%{opacity:.95;transform:scale(.35)}100%{opacity:0;transform:scale(1.7)}}
.s4Spk{position:absolute;left:50%;top:55%;width:9px;height:9px;margin:-4.5px;opacity:0;pointer-events:none;background:radial-gradient(circle,#fff 0 18%,transparent 22%),linear-gradient(transparent 42%,#c8fffb 42% 58%,transparent 58%),linear-gradient(90deg,transparent 42%,#c8fffb 42% 58%,transparent 58%);filter:drop-shadow(0 0 2px #3FF0E4)}
.s4Lm.gain .s4Spk{animation:s4Spk ${T.SHIMMER_S}s ease-out forwards}
@keyframes s4Spk{0%{opacity:0;transform:rotate(var(--a)) translateY(0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(calc(var(--d) * -1px)) scale(1.1) rotate(90deg)}}
.s4Lm.gain+.s4N{animation:s4Pop .6s ease-out}.s4Hp.heal+.s4N{animation:s4Pop .5s ease-out}
@keyframes s4Pop{0%{transform:scale(1)}30%{transform:scale(1.28);filter:brightness(1.6)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.s4Wv,.s4Wb,.s4Mote,.s4Halo,.s4Lm .s4Full,.s4Hp.low>svg{animation:none!important}.s4It.slosh .s4Sl{animation:none}}
`; document.head.appendChild(s); }
  function wavePath(m, A, open) { const wl = Math.round(m.w * 0.55), x0 = -wl, x1 = m.w + wl * 2; let d = `M${x0} 0`;
    for (let x = x0; x < x1; x += wl / 2) d += ` Q${x + wl / 4} ${(((x - x0) / (wl / 2)) % 2 ? A : -A).toFixed(2)} ${x + wl / 2} 0`;
    return { d: open ? d : d + ` L${x1} ${m.h * 2} L${x0} ${m.h * 2} Z`, wl }; }
  function object(kind, take, v) { const k = take + '_' + kind, m = T.META[k], H = (kind === 'heart' ? T.HEART_H : T.LAMP_H)[take], W = +(m.w * H / m.h).toFixed(1), id = 's4' + (++uid), ART = T.ART + k;
    const heart = kind === 'heart', A = heart ? 2.6 : 1.8, wv = wavePath(m, A, false), wo = wavePath(m, A, true), wb = wavePath(m, A * 0.7, true), y = lvlY(m, v), cx = m.w / 2;
    const men = heart ? `<path class="s4Wv s4Men" d="${wo.d}" stroke="#ffb3a6" stroke-width="2.2" opacity=".9"/><path class="s4Wv s4Men" d="${wo.d}" stroke="#4a0207" stroke-width="2.4" opacity=".55" transform="translate(0 3.2)"/><path class="s4Wv b s4Men" d="${wb.d}" stroke="#fff" stroke-width="1" opacity=".55" transform="translate(0 1)"/>`
      : `<path class="s4Wv s4Men" d="${wo.d}" stroke="#eafffd" stroke-width="3.4" opacity=".55" filter="url(#${id}b)"/><path class="s4Wv s4Men" d="${wo.d}" stroke="#ffffff" stroke-width="1.1" opacity=".85"/>`;
    const gx = (m.gx0 + m.gx1) / 2, gw = m.gx1 - m.gx0, sw = surfW(m, v);
    const surf = `<ellipse class="s4Surf" cx="${gx}" cy="0" style="rx:${sw.toFixed(1)}px;ry:${(sw * 0.17).toFixed(1)}px" fill="url(#${id}t)" stroke="${heart ? '#ffb3a6' : '#f0fffe'}" stroke-width="${heart ? 1.1 : 1.3}" stroke-opacity=".8"/>`;
    const extra = heart ? [0.35, 0.55, 0.7].map((p, i) => `<circle class="s4Bub" cx="${(m.gx0 + gw * p).toFixed(1)}" cy="${m.gy1 - 8 - i * 6}" r="${2.2 - i * .4}" fill="none" stroke="#ffd0c6" stroke-width="1"/>`).join('')
      : [0.3, 0.62, 0.45, 0.75].map((p, i) => `<circle class="s4Mote" style="--mr:${Math.round((m.gy1 - m.gy0) * .8)}" cx="${(m.gx0 + gw * p).toFixed(1)}" cy="${m.gy1 - 6}" r="${[4.6, 3.6, 3.0, 4.0][i]}" fill="#ffffff" filter="url(#${id}mg)"/>`).join('');
    const svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${m.w} ${m.h}">
  <defs><mask id="${id}c" maskUnits="userSpaceOnUse" x="-20" y="-20" width="${m.w + 40}" height="${m.h + 40}"><g class="s4Lv" style="transform:translateY(${y.toFixed(1)}px)"><g class="s4Sl" style="transform-origin:${gx}px 0px"><g class="s4Wb"><path class="s4Wv" style="--wl:${wv.wl}" d="${wv.d}" fill="#fff"/></g></g></g></mask>
   <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${m.w}" height="${m.h}"><image href="${ART}_mask.png" width="${m.w}" height="${m.h}"/></mask>
   <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${heart ? '#ff8070' : '#f2fffe'}"/><stop offset="1" stop-color="${heart ? '#a3121a' : '#3FF0E4'}"/></linearGradient><linearGradient id="${id}v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".34" stop-color="#fff" stop-opacity="${heart ? .16 : .22}"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient><radialGradient id="${id}r" cx=".5" cy=".9" r=".6"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient><filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter><filter id="${id}b" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="1.4"/></filter><filter id="${id}mg" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur in="SourceGraphic" stdDeviation="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 0.25  0 0 0 0 1  0 0 0 0 0.95  0 0 0 1.6 0" result="gc"/><feMerge><feMergeNode in="gc"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <linearGradient id="${id}s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <image href="${ART}_empty.webp" width="${m.w}" height="${m.h}"/>
  <g mask="url(#${id}c)"><image class="s4Full" href="${ART}_full.webp" width="${m.w}" height="${m.h}"/>${heart ? '' : `<image class="s4GFl" href="${ART}_glass.png" width="${m.w}" height="${m.h}"/>`}<g mask="url(#${id}m)"><rect x="${m.gx0}" y="${m.gy0}" width="${gw}" height="${m.gy1 - m.gy0 + 2}" fill="url(#${id}v)"/><rect x="${m.gx0}" y="${m.gy0}" width="${gw}" height="${m.gy1 - m.gy0 + 2}" fill="url(#${id}r)"/></g>${heart ? "" : `<g mask="url(#${id}m)" class="s4EmG"><ellipse class="s4Emit" cx="${gx}" cy="${m.gy1 - (m.gy1 - m.gy0) * .3}" rx="${gw * .42}" ry="${(m.gy1 - m.gy0) * .45}" fill="#d8fffb" filter="url(#${id}g)" style="mix-blend-mode:screen"/></g>`}</g>
  <g mask="url(#${id}m)"><g class="s4Lv" style="transform:translateY(${y.toFixed(1)}px)"><g class="s4Sl" style="transform-origin:${gx}px 0px"><g class="s4Wb">${surf}${men.replace(/class="s4Wv/g, `style="--wl:${wv.wl}" class="s4Wv`)}</g></g></g>
   ${extra}<rect class="s4Sw" x="0" y="${m.gy0}" width="${m.w}" height="${(m.gy1 - m.gy0) * .5}" fill="url(#${id}s)" opacity="0" style="transform-box:fill-box"/>
   ${heart ? `<rect class="s4Fl" width="${m.w}" height="${m.h}" fill="#ffd6cc"/>` : ''}</g>
  <image href="${ART}_hi.webp" width="${m.w}" height="${m.h}"/>${heart ? '' : `<image href="${ART}_fg.webp" width="${m.w}" height="${m.h}"/>`}</svg>`;
    const sc = H / m.h;
    if (heart) return `<div class="s4It s4Hp" data-k="${k}" style="width:${W}px;height:${H}px">${svg}<div class="s4Drop" style="left:${(m.w * 0.30 * sc).toFixed(1)}px;top:${(m.h * 0.66 * sc).toFixed(1)}px"><i class="nk"></i><svg class="dr" viewBox="0 0 10 14"><path d="M5 0 C5 0 .6 6 .6 9.2 A4.4 4.4 0 0 0 9.4 9.2 C9.4 6 5 0 5 0Z" fill="#c41f22" stroke="#4a0207" stroke-width=".7"/><path d="M3 8.2 A2.2 2.2 0 0 0 4.2 11.6" fill="none" stroke="#ffb8ac" stroke-width="1" stroke-linecap="round"/><path d="M5 1.5 C4 3.5 2.6 5.6 2.2 7.4" fill="none" stroke="#ff6a5a" stroke-width=".6" opacity=".7"/></svg><i class="sp"></i><i class="sp b"></i></div></div>`;
    return `<div class="s4It s4Lm${v > 0 ? ' on' : ''}" data-k="${k}" style="width:${W}px;height:${H}px;--f:${v}"><div class="s4Halo"></div><div class="s4Cast"></div>${svg}<div class="s4Sg"><i style="right:-12px;top:30%">+</i><i style="right:-15px;top:52%">+</i><i style="right:-6px;top:8%">+</i></div><div class="s4Ring"></div>${[0, 60, 120, 180, 240, 300].map((a, i) => `<i class="s4Spk" style="--a:${a + 15}deg;--d:${26 + (i % 2) * 8}"></i>`).join('')}</div>`; }
  function markup(o) { o = o || {}; const take = o.take || T.TAKE, f = o.f == null ? 1 : o.f, l = o.l == null ? 0 : o.l;
    return `<div class="s4Col">${object('heart', take, visH(f))}<span class="s4N">${o.hp == null ? '' : o.hp}</span></div><div class="s4Col">${object('lamp', take, visL(l))}<span class="s4N l">${o.ln == null ? '' : o.ln}</span></div>`; }
  function setLevel(el, v) { const m = T.META[el.dataset.k], y = lvlY(m, v).toFixed(1) + 'px', sw = surfW(m, v); el.querySelectorAll('.s4Lv').forEach((g) => { g.style.transform = `translateY(${y})`; }); el.querySelectorAll('.s4Surf').forEach((e) => { e.style.rx = sw.toFixed(1) + 'px'; e.style.ry = (sw * 0.17).toFixed(1) + 'px'; }); if (el.classList.contains('s4Lm')) { el.style.setProperty('--f', v); el.classList.toggle('on', v > 0); } }
  function kick(el, cls, ms) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el['_t' + cls]); el['_t' + cls] = setTimeout(() => el.classList.remove(cls), ms); }
  // ---- live (from v2/v3)
  function live() { const o = {}, st = (typeof Combat !== 'undefined' && Combat.playerStats) ? Combat.playerStats() : { level: 1, hp: 1 };
    const F = (typeof WorldGolems !== 'undefined' && WorldGolems.W && WorldGolems.W.F) || null; o.max = F ? F.max : st.hp; o.hp = F ? F.hp : st.hp;
    const k = (typeof AlchemyBook !== 'undefined' && AlchemyBook.nums) ? AlchemyBook.nums() : { lum: 0, cap: 1 }; o.lum = k.lum; o.cap = k.cap; o.net = k.net; if (over) Object.assign(o, over); return o; }
  // net Lumenescence rate (u/min) from the Book's own numbers: refill from running tether ports minus circle drain. Shown only as + / - signs, never a number.
  // Tuned to the game's real rates: refill/drain scale with potency(level) exactly like the lantern's capacity (src/alchemy_upkeep.js: L1 cap 20, refill 0.07..2.2/min; L5 cap 30, 0.1..3.3/min; L40 cap 156, 0.5..16.8/min),
  // so the rate is judged as a share of the lantern per minute (net / cap), which reads the same at every level.
  // balanced below 0.15 %/min (the idle floor is 0.33 %/min at any level); signs come fastest at 6 %/min (about 3 running ports at once, or one prime circle with no port).
  const RATE_EPS = 0.0015, RATE_REF = 0.06;   // |net / cap| per minute
  function rate(lm, net, lf, cap) { if (!lm || net == null) return; net = net / Math.max(1, cap || 1); const full = lf >= 0.999, up = net > RATE_EPS && !full, dn = net < -RATE_EPS && lf > 0.0005;
    lm.classList.toggle('up', up); lm.classList.toggle('down', dn); lm.classList.toggle('bal', !up && !dn);
    const k = Math.min(1, Math.abs(net) / RATE_REF), sg = (3.2 - 2.2 * k).toFixed(2) + 's', md = (4.2 - 2.8 * k).toFixed(2) + 's';
    if (lm.style.getPropertyValue('--sg') !== sg) lm.style.setProperty('--sg', sg); if (lm.style.getPropertyValue('--md') !== md) lm.style.setProperty('--md', md);
    lm.querySelectorAll('.s4Sg i').forEach((i) => { const ch = dn ? '\u2212' : '+'; if (i.textContent !== ch) i.textContent = ch; }); }
  function build() { if (!root) { style(); root = document.createElement('div'); root.id = 'stHud'; root.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.s4Lm') && typeof AlchemyBook !== 'undefined') AlchemyBook.open(); }); } return root; }
  function mount() { build(); if (root.parentNode !== document.body) document.body.appendChild(root); return root; }
  function place() { if (!root) return; const nav = document.getElementById('tabs'); const nb = nav ? nav.getBoundingClientRect().top : innerHeight - 60; const b = Math.round(innerHeight - nb + T.ABOVE_NAV_PT) + 'px'; if (root.style.bottom !== b) root.style.bottom = b; }
  function paint(v) { const r = root; if (!r) return; const f = Math.max(0, Math.min(1, v.hp / Math.max(1, v.max))), lf = Math.max(0, Math.min(1, v.lum / Math.max(1, v.cap)));
    if (!r.firstChild || r.dataset.sig !== T.TAKE) { r.dataset.sig = T.TAKE; r.innerHTML = markup({ f, l: lf, hp: Math.ceil(v.hp), ln: Math.floor(v.lum) }); prev.hp = v.hp; prev.lum = v.lum; rate(r.querySelector('.s4Lm'), v.net, lf, v.cap); return; }
    const hp = r.querySelector('.s4Hp'), lm = r.querySelector('.s4Lm'), n = r.querySelectorAll('.s4N');
    if (hp && v.hp !== prev.hp) { setLevel(hp, visH(f)); n[0].textContent = Math.ceil(v.hp); kick(hp, 'slosh', T.SLOSH_S * 1000);
      if (prev.hp != null && v.hp < prev.hp - 1e-6) kick(hp, 'hit', T.DROP_S * 1000 + 50); else if (prev.hp != null) kick(hp, 'heal', 1100); }
    if (hp) hp.classList.toggle('low', f > 0 && f < T.LOW);
    if (lm && v.lum !== prev.lum) { setLevel(lm, visL(lf)); n[1].textContent = Math.floor(v.lum); if (prev.lum != null && v.lum >= prev.lum + T.GAIN_MIN) { kick(lm, 'gain', T.SHIMMER_S * 1000 + 100); kick(lm, 'slosh', T.SLOSH_S * 1000); } }
    if (lm) { rate(lm, v.net, lf, v.cap); if (prev.lum != null && Math.floor(v.lum) > Math.floor(prev.lum) && !(prev.lum != null && v.lum >= prev.lum + T.GAIN_MIN)) kick(lm, 'pulse', 750); prev.lumInt = Math.floor(v.lum); }
    prev.hp = v.hp; prev.lum = v.lum; }
  function shimmer() { const lm = root && root.querySelector('.s4Lm'); if (lm) { kick(lm, 'gain', T.SHIMMER_S * 1000 + 100); kick(lm, 'slosh', T.SLOSH_S * 1000); } }
  function hud(show) { if (!show) { if (root) root.classList.remove('on'); if (tm) { clearInterval(tm); tm = null; } return; } mount(); root.classList.add('on'); place(); paint(live()); if (!tm) tm = setInterval(() => { try { if (root && root.classList.contains('on')) { place(); paint(live()); } } catch (e) {} }, 150); }
  function set(o) { over = o; if (root && root.classList.contains('on')) paint(live()); }
  return { hud, set, markup, shimmer, style, live, paint, setLevel, kick, rate, get root() { return root; }, T };
})();
