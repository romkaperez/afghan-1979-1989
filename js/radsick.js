'use strict';
// ======================= RADIATION SICKNESS AND THE GAS MASK =======================
// In the nuclear battles the body gathers a dose (in grays). The sickness comes some time after it and goes by stages: nausea and
// weakness, vomiting, bleeding with failing sight, and from 6 Gy on death. The AI-2 kit (H) and the field bed take the dose down.
// The mask saves the lungs and costs the eyes: two small round glasses, blurred, scratched, misting over from every breath.
const RS = { U: { value: new THREE.Vector4() }, L: { value: 1 }, S: { value: 0 }, T: { value: null }, tick: 0, ai: 0, st: 0, vom: 0, next: 20, cough: 8, fog: 0, asp: 0, k: 1, ph: 0, col: '' };
const RS_LV = [0.8, 2, 4, 6];
const rsStage = v => RS_LV.filter(q => v >= q).length;
Object.assign(WD_KIT, { ai2: 1 }); Object.assign(WD_MED, { ai2: 4 }); WD_ITEM.rad = 'ai2'; WD_TIME.rad = 2.5;
WD_ASK.rad = { ru: 'АИ-2: принять от радиации', uk: 'АІ-2: прийняти від радіації', en: 'AI-2 kit: against radiation' };
const _rsNeed = wdNeed; wdNeed = function (u) { const n = _rsNeed(u); if (n || !u.alive) return n; const r = u.isPlayer ? PL.rad || 0 : u.rad || 0; return r - (u.rsCure || 0) >= 0.8 ? 'rad' : null; };
const _rsApply = wdApply; wdApply = function (u, what) { if (what === 'rad') { u.rsCure = (u.rsCure || 0) + 2; if (u.isPlayer) { RS.next = Math.max(RS.next, 60); WD.rev++; } return; } return _rsApply(u, what); };
const _rsSpawn = spawnPlayer; spawnPlayer = function (...a) { const r = _rsSpawn(...a); PL.rad = PL.sick = PL.foul = 0; PL.radK = 1; RS.st = RS.vom = RS.fog = 0; RS.next = 20; if (PL.body) PL.body.rsCure = 0; return r; };
const _rsDress = wdDress; wdDress = function (u) { _rsDress(u); if (wdNeed(u) === 'rad') wdApply(u, 'rad'); };   // a medic gives the tablets too
const RS_TX = [null, { ru: 'Подташнивает, слабость: начинается лучевая болезнь', uk: 'Нудить, слабкість: починається променева хвороба', en: 'Nausea and weakness: radiation sickness begins' }, { ru: 'Лучевая болезнь: рвота, руки трясутся. Прими АИ-2 (H) или антирадин (J)', uk: 'Променева хвороба: блювання, руки тремтять. Прийми АІ-2 (H) або антирадин (J)', en: 'Radiation sickness: vomiting, shaking hands. Take the AI-2 kit (H) or anti-rad (J)' }, { ru: 'Тяжёлая лучевая болезнь: кровь из носа, темнеет в глазах', uk: 'Тяжка променева хвороба: кров з носа, темніє в очах', en: 'Severe radiation sickness: your nose bleeds, your sight fails' }, { ru: 'Смертельная доза! Только антирадин, АИ-2 или медкровать', uk: 'Смертельна доза! Лише антирадин, АІ-2 або медліжко', en: 'A lethal dose! Only anti-rad, the AI-2 kit or a field bed can help' }];
function rsLines() {   // for the list by the figure (wounds.js)
  const v = PL.rad || 0, m = PL.body && PL.body.arT || 0, q = m > 0 ? [`<i>${arT('name')} · ${Math.ceil(m / 60)} ${arT('min')}</i>`] : []; if (v < 0.3) return q; const s = RS.st; return [...q, `<${s > 1 ? 'b' : 'i'}>☢ ${s ? Lx({ ru: 'лучевая болезнь', uk: 'променева хвороба', en: 'radiation sickness' }) + ' ' + ['', 'I', 'II', 'III', 'IV'][s] : Lx({ ru: 'доза', uk: 'доза', en: 'dose' })} · ${v.toFixed(1)} ${Lx({ ru: 'Гр', uk: 'Гр', en: 'Gy' })}</${s > 1 ? 'b' : 'i'}>`];
}
const rsKey = () => Math.round((PL.rad || 0) * 10) + '.' + RS.st + '.' + Math.ceil((PL.body && PL.body.arT || 0) / 60);
const _rsDraw = wdDraw;   // burns of the skin on the figure
wdDraw = function (B) {
  _rsDraw(B); if (RS.st < 2) return; const x = wdEl.getContext('2d'), P = [[47, 27, 4], [58, 20, 3.5], [22, 98, 4], [82, 104, 4.5], [40, 60, 6], [63, 78, 7], [28, 70, 4], [77, 74, 4], [42, 140, 5], [64, 165, 5], [50, 95, 6], [39, 178, 4]];
  x.setTransform(2, 0, 0, 2, 0, 0); for (const [a, b, r] of P.slice(0, RS.st * 4 - 4)) { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, 'rgba(120,28,10,.85)'); g.addColorStop(0.6, 'rgba(150,60,20,.6)'); g.addColorStop(1, 'rgba(150,60,20,0)'); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  if (RS.st > 2) { x.strokeStyle = '#8a0c06'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(52, 25); x.lineTo(52.5, 33); x.stroke(); }
};
// ---- the player: the dose grows, the illness follows it ----
function rsDose(T) {
  const K = foK(), B = PL.body; if (!K || !B || !B.alive || MISSION.ended || K.over) return;
  const safe = MISSION.t - (K.spawnT ?? 0) < 10 || CHEAT.god, V = PL.veh || PL.ride, p = V ? V.pos : B.pos; let z = 0;
  if (!(V && isAir(V) && V.pos.y - heightAt(V.pos.x, V.pos.z) > 150)) for (const q of K.zones || []) z = Math.max(z, (1 - Math.hypot(q.x - p.x, q.z - p.z) / NK.radR) * Math.min(1, q.t / 40));
  const lv = V ? 0 : FO.lv || 0, inn = safe ? 0 : FO.k * 0.12 * (PL.mask ? 0.35 : 1) + Math.max(0, PL.dust - 0.1) * 0.022 + z * 0.17 * (V ? 0.2 : FO_IN[lv]) + (K.aft ? EX.rad : 0);
  const ar = arOn(B); arTick(B, T); PL.rad = Math.min(9, (PL.rad || 0) + inn * (ar ? AR.half : 1) * T); const c = Math.min(B.rsCure || 0, (ar ? AR.fast : 0.08) * T); if (c) { B.rsCure -= c; PL.rad -= c; }
  if (inn < 0.002) PL.rad -= 0.0035 * T; PL.rad = Math.max(0, PL.rad);
  PL.sick = PL.sick || 0; PL.sick += clamp(PL.rad - PL.sick, -(ar ? 0.16 : 0.08) * T, 0.055 * T);   // it shows up later than the dose
  const s = rsStage(PL.sick); if (s !== RS.st) { if (s > RS.st) { if (!ar) HUD.msg(Lx(RS_TX[s])); RS.next = Math.min(RS.next, s > 1 ? 4 : 20); } RS.st = s; WD.rev++; }
  if (s >= 4) { B.hp -= 0.9 * T; if (B.hp <= 0) kill(B, null, 'blast'); } else if (s === 3 && B.hp > 35) B.hp = Math.max(35, B.hp - 0.45 * T);
}
function rsRetch(pos, dir, n) { for (let i = 0; i < n; i++) SMOKE.add(pos.x + rand(-0.03, 0.03), pos.y, pos.z + rand(-0.03, 0.03), dir.x * rand(1, 2.2) + rand(-0.25, 0.25), rand(-0.4, 0.5), dir.z * rand(1, 2.2) + rand(-0.25, 0.25), rand(0.4, 0.75), 0.035, 0.09, 0x8f8a3c, 0x6d6a2a, 0.85, 0, 0.3, 9.8); }
function rsSound(kind) {
  if (!AU.ctx) return; const t = anow(), M = AU.master;
  if (kind === 'cough') for (const d of [0, 0.32, 0.55]) { burst(M, t + d, 'bandpass', 620, 1.1, 0.16, 0.22, 0.004); tone(M, t + d, 'sawtooth', 170, 95, 0.12, 0.05); }
  else for (const d of [0.1, 0.95, 1.6]) { tone(M, t + d, 'sawtooth', 190, 70, 0.45, 0.06, 0.05); burst(M, t + d + 0.05, 'bandpass', 420, 0.9, 0.5, 0.26, 0.05); burst(M, t + d + 0.35, 'bandpass', 1500, 0.7, 0.35, 0.1, 0.03); }
}
const _rsPlayer = updatePlayer;
updatePlayer = function (dt) {
  const B = PL.body, s = RS.st; if (!B || !B.alive || !foK()) { RS.vom = 0; return _rsPlayer(dt); }
  const foot = !PL.veh && !PL.ride && !PL.chute, v = clamp((PL.sick || 0) / 6, 0, 1), t = GAME.t || 0, hp = B.hp, ks = {};
  if (foot) {
    if (RS.vom > 0) { PL.switchT = Math.max(PL.switchT || 0, 0.25); PL.zoom = false; }
    if (s >= 3 || RS.vom > 0) for (const k of ['ShiftLeft', 'ShiftRight']) if (KEY[k]) { ks[k] = 1; KEY[k] = false; }
    const f = RS.vom > 0 ? 0.25 : [1, 0.93, 0.82, 0.62, 0.5][s]; if (f !== PL.radK) { PL.spdK = (PL.spdK || 1) * f / (PL.radK || 1); PL.radK = f; }
  }
  _rsPlayer(dt); for (const k in ks) KEY[k] = true; if (!B.alive) return;
  if (s >= 2 && B.hp > hp && B.hp - hp < 1) B.hp = hp;   // the body no longer mends itself
  if (!foot) return;
  if (s) { const q = v * (PL.zoom ? 0.6 : 1); PL.yaw += (Math.sin(t * 0.8) * 0.05 + Math.sin(t * 7.3) * 0.022) * q * dt * 3; PL.pitch += (Math.cos(t * 0.63) * 0.04 + Math.sin(t * 8.7) * 0.022) * q * dt * 3; camera.rotation.z += Math.sin(t * 0.7) * 0.06 * v; PL.spread += 0.03 * v * Math.min(1, dt * 8); }
  if (PL.mask) { PL.spread += 0.008 * Math.min(1, dt * 8); PL.deaf = Math.max(PL.deaf, 0.35); }
  if (RS.vom > 0) {   // bent double
    const a = RS.vom; RS.vom -= dt; const k = Math.min(1, a, (2.6 - a) * 2.5); PL.pitch = lerp(PL.pitch, -0.95, Math.min(1, dt * 5)); camera.position.y -= 0.28 * Math.max(0, k); camera.rotation.z += Math.sin(a * 9) * 0.03;
    if (!PL.mask && Math.floor(a * 14) !== Math.floor(RS.vom * 14) && (a % 0.85) < 0.5) { const d = V3(0, 0, -1).applyEuler(camera.rotation); rsRetch(V3().copy(camera.position).addScaledVector(d, 0.25).add(V3(0, -0.13, 0)), d, 5); }
  } else if (s >= 2 && (RS.next -= dt) <= 0) {
    RS.next = s >= 4 ? rand(12, 18) : s === 3 ? rand(18, 28) : rand(30, 50); RS.vom = 2.6; rsSound('vomit'); PL.eatT = 0; PL.hunger = Math.max(0, PL.hunger - 6); PL.reloadT = 0;
    if (PL.mask) { PL.foul = 1; HUD.msg(Lx({ ru: 'Тебя вырвало в противогаз! Сними и протри его (0)', uk: 'Тебе знудило в протигаз! Зніми й протри його (0)', en: 'You were sick inside the mask! Take it off and wipe it (0)' })); }
  } else if (s && (RS.cough -= dt) <= 0) { RS.cough = rand(9, 22) / Math.sqrt(s); rsSound('cough'); CAM.shake = Math.max(CAM.shake, 0.12); }
};
const _rsMis = updateMission; updateMission = function (dt) { _rsMis(dt); if ((RS.tick -= dt) <= 0) { RS.tick = 0.25; rsDose(0.25); } if ((RS.ai -= dt) <= 0) { RS.ai = 1; rsBots(1); } };
const _rsKeyFn = playerKey;
playerKey = function (code) { const m = PL.mask; _rsKeyFn(code); if (m && !PL.mask) { PL.foul = 0; RS.fog = 0.05; } else if (!m && PL.mask) RS.fog = 0.12; };
// ---- the others ----
function rsBots(T) {
  const K = foK(); if (!K || MP.client) return; const D = K.dust && K.dust.length;
  for (const u of UNITS) {
    if (!wdBot(u)) continue; if (D) { let k = foDose(u.pos); if (k > 0.05) k *= FO_IN[foLevel(u.pos)]; if (k > 0.05) u.rad = Math.min(9, (u.rad || 0) + k * 0.03 * (arOn(u) ? AR.half : 1) * T); } if (!u.rad) continue;
    if (u.rsCure > 0) { const c = Math.min(u.rsCure, (arOn(u) ? AR.fast : 0.08) * T); u.rsCure -= c; u.rad = Math.max(0, u.rad - c); }
    if (u.rad >= 6) { u.hp -= 0.6 * T; if (u.hp <= 0) { kill(u, null, 'blast'); continue; } }
    if (u.rad >= 2 && !(u.vom > 0) && !(u.ai.target && u.hitT < 3) && Math.random() < 0.02 * u.rad * T) u.vom = 2.6;
  }
}
const _rsWalk = walkTo; walkTo = function (u, x, z, v, dt) { const r = u.rad || 0; return _rsWalk(u, x, z, r >= 4 ? v * 0.5 : r >= 2 ? v * 0.75 : v, dt); };
const _rsMan = updateMan;
updateMan = function (u, dt) {
  if (!(u.vom > 0) || !u.alive || u.mjob || u.kb || u.inVeh || u.chute) return _rsMan(u, dt);
  const a = u.vom; u.vom -= dt; u.spd = 0; u.hitT = (u.hitT ?? 99) + dt; u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; const d2 = camera.position.distanceToSquared(u.pos); if (d2 > 22500) return; animSoldier(u.m, dt, 0, true, -0.5, false, false);
  const k = Math.min(1, a, (2.6 - a) * 2.5); if (u.m.torso) { u.m.torso.rotation.x = -0.25 - 0.65 * k - Math.sin(a * 8) * 0.06; u.m.head.rotation.x = -0.35 * k; } if (d2 < 3600 && Math.floor(a * 9) !== Math.floor(u.vom * 9) && a % 0.85 < 0.5) { const f = V3(-Math.sin(u.yaw), 0, -Math.cos(u.yaw)); rsRetch(V3(u.pos.x + f.x * 0.62, u.pos.y + 0.85, u.pos.z + f.z * 0.62), f, 4); }
};

// ---- what the eyes see: done in the last pass over the picture (gfx.js) ----
// the picture of the mask: red — rubber, green — where the glass mists and smears, blue — scratches and drops
function rsGlass(asp) {
  const H = 540, W = Math.round(H * asp), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), L = [W / 2 - H * 0.265, W / 2 + H * 0.265], R = H * 0.385, cy = H * 0.49; let sd = 5; const rn = () => { const a = Math.sin(++sd * 91.7) * 43758.5; return a - Math.floor(a); };
  const m = document.createElement('canvas'); m.width = W; m.height = H; const y = m.getContext('2d'); y.fillStyle = '#f00'; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'destination-out';
  for (const a of L) { const g = y.createRadialGradient(a, cy, R * 0.8, a, cy, R * 1.06); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.72, 'rgba(0,0,0,.93)'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.beginPath(); y.arc(a, cy, R * 1.06, 0, 7); y.fill(); }
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
  for (const a of L) { x.save(); x.beginPath(); x.rect(a < W / 2 ? 0 : W / 2, 0, W / 2, H); x.clip();   // each eye fills its own half; mist gathers at the rim and low down; greasy smears across
    const g = x.createRadialGradient(a, cy - R * 0.12, R * 0.12, a, cy, R * 1.05); g.addColorStop(0, 'rgba(0,40,0,1)'); g.addColorStop(0.5, 'rgba(0,95,0,1)'); g.addColorStop(1, 'rgba(0,215,0,1)'); x.globalCompositeOperation = 'lighten'; x.fillStyle = g; x.beginPath(); x.arc(a, cy, R * 1.05, 0, 7); x.fill(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const e = rn() * 6.28, r = R * Math.sqrt(rn()), py = cy + Math.sin(e) * r, q = R * (0.1 + rn() * 0.26), pc = a + Math.cos(e) * r, px = a < W / 2 ? Math.min(pc, W / 2 - q) : Math.max(pc, W / 2 + q), h = x.createRadialGradient(px, py, 0, px, py, q), o = 0.12 + rn() * 0.2; h.addColorStop(0, `rgba(0,255,0,${o})`); h.addColorStop(1, 'rgba(0,255,0,0)'); x.fillStyle = h; x.fillRect(px - q, py - q, q * 2, q * 2); }
    x.lineCap = 'round'; for (let i = 0; i < 34; i++) { const e = rn() * 6.28, r = R * Math.sqrt(rn()) * 0.95, px = a + Math.cos(e) * r, py = cy + Math.sin(e) * r, w = rn() * 6.28, l = R * (0.05 + rn() * 0.34); x.strokeStyle = `rgba(0,0,255,${0.18 + rn() * 0.4})`; x.lineWidth = 0.5 + rn() * 0.9; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(w) * l * 0.5 + rn() * 8, py + Math.sin(w) * l * 0.5, px + Math.cos(w) * l, py + Math.sin(w) * l); x.stroke(); }
    for (let i = 0; i < 30; i++) { const e = rn() * 3.14, r = R * (0.45 + 0.5 * rn()), px = a + Math.cos(e) * r, py = cy + Math.sin(e) * r, q = 1.5 + rn() * 4; const h = x.createRadialGradient(px - q * 0.3, py - q * 0.3, 0, px, py, q); h.addColorStop(0, 'rgba(0,0,255,.8)'); h.addColorStop(0.7, 'rgba(0,0,120,.35)'); h.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = h; x.beginPath(); x.arc(px, py, q, 0, 7); x.fill(); }
    x.restore();
  }
  x.globalCompositeOperation = 'lighter'; x.drawImage(m, 0, 0); const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t;
}
{ const m = POST.mat; let f = m.fragmentShader; const rep = (a, b) => { if (!f.includes(a)) console.error('radsick: ' + a); f = f.replace(a, b); };
  Object.assign(m.uniforms, { rsK: RS.U, rsL: RS.L, rsT: RS.T, rsS: RS.S });   // rsK: the mask, the mist, the sickness, the filth on the glass
  rep('uniform mat4 rePr;', '\n#ifdef texture2DLodEXT\n#define rsTex(s, u) texture2DLodEXT(s, u, 0.0)\n#else\n#define rsTex(s, u) texture2D(s, u)\n#endif\nuniform mat4 rePr; uniform vec4 rsK; uniform float rsL; uniform float rsS; uniform sampler2D rsT;');
  rep('vec3 c = texture2D(tD, vUv).rgb;', `vec3 c = texture2D(tD, vUv).rgb; float rz = max(rsK.z, rsS); bool rs = rsK.x + rz > 0.01 && mono < 0.5;
      if (rs) {   // old glass before the eyes, and eyes that do not come together
        vec2 q0 = vUv - 0.5; float r = rsK.x * (0.0026 + 0.012 * dot(q0, q0)) * (1.0 + rsK.y) + rz * 0.0022, a = res.x / res.y; vec2 dv = vec2(rz * (0.006 + 0.004 * sin(t * 1.7)), rz * 0.002 * sin(t * 2.3)); vec3 s = vec3(0.0);
        for (int i = 0; i < 10; i++) { float e = float(i) * 2.4, g = sqrt((float(i) + 0.5) / 10.0) * r; s += rsTex(tD, vUv + vec2(cos(e), sin(e) * a) * g + (i < 5 ? dv : -dv)).rgb; } c = s * 0.1;
      }`);
  rep('gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);', `if (rs) {
        vec3 M = rsTex(rsT, vUv).rgb; float lm = dot(c, vec3(0.3, 0.59, 0.11)); vec2 q1 = vUv - 0.5;
        if (rz > 0.01) { c = mix(c, vec3(lm) * vec3(0.93, 1.0, 0.72), rsK.z * 0.62); float pu = 0.85 + 0.15 * sin(t * 4.2); c *= 1.0 - smoothstep(0.55 - rz * 0.42, 0.8 - rz * 0.22, length(q1)) * rz * pu; }
        if (rsK.x > 0.01) {
          c = mix(vec3(lm), c, 0.62) * vec3(0.86, 0.9, 0.7); float mist = clamp(rsK.y * (0.2 + 1.05 * M.g), 0.0, 0.84); c = mix(c, vec3(0.6, 0.62, 0.55) * rsL, mist);
          c = mix(c, vec3(0.27, 0.25, 0.08) * (0.4 + 0.6 * rsL), rsK.w * smoothstep(0.32, 0.55, M.g + 0.1 * sin(vUv.x * 40.0) * sin(vUv.y * 31.0)) * 0.94);
          c += M.b * (0.05 + 0.2 * lm) * (1.0 - 0.6 * mist); c = mix(c, vec3(0.017, 0.019, 0.015) * (1.0 + 0.6 * sin(q1.y * 190.0) * sin(q1.x * 160.0)), clamp(M.r, 0.0, 1.0));
        }
      }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);`);
  m.fragmentShader = f; m.needsUpdate = true; }
RS.T.value = rsGlass(innerWidth / innerHeight); RS.asp = innerWidth / innerHeight; const rsLow = foMask.style.background;
const _rsFrame = renderFrame;
renderFrame = function (dt) {
  const B = PL.body, d = Math.min(0.1, dt || 0), on = FO.on && B && B.alive && !TH.on, U = RS.U.value, a = innerWidth / innerHeight; if (Math.abs(a - RS.asp) > 0.02) { RS.asp = a; const o = RS.T.value; RS.T.value = rsGlass(a); o.dispose(); }
  if (on) {   // the harder he breathes, the thicker the mist; every breath out adds a little
    const run = (B.spd || 0) > 4 ? 1 : (B.spd || 0) > 2 ? 0.45 : 0, cold = MAP && MAP.biome === 'snow' ? 0.2 : 0, to = clamp(0.3 + run * 0.5 + cold + (100 - B.hp) * 0.002, 0, 0.95); RS.fog += (to - RS.fog) * Math.min(1, d * (to > RS.fog ? 0.09 : 0.035)); RS.ph = BRT.ph;
    U.set(1, RS.fog * (1 + 0.45 * Math.max(0, Math.sin((RS.ph - 0.45) * 6.283))), U.z, PL.foul || 0);
  } else { U.x = U.y = U.w = 0; }
  const s = B && B.alive && foK() && GAME.state !== 'menu' ? clamp(((PL.sick || 0) - 0.8) / 5.2, 0, 1) : 0; U.z += (s - U.z) * Math.min(1, d * 1.5); if (!foK()) U.z = 0; RS.S.value += (skEye(B) - RS.S.value) * Math.min(1, d * 1.5); RS.L.value = 0.1 + 0.9 * (CYC.on ? CYC.tw : 1);
  const bg = POST.on ? 'none' : rsLow.replace(/72%|78%/g, q => q === '78%' ? '66%' : '48%').replace('58%', '46%'); if (RS.col !== bg) { RS.col = bg; foMask.style.background = bg; }   // without the last pass a plain dark rim does
  _rsFrame(dt);
};
