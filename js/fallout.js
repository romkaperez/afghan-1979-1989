'use strict';
// ======================= RADIOACTIVE DUST =======================
// Every nuclear blast throws up dust. Thirty seconds later it comes down, 1500 m around, and drifts down the wind. It is gone
// after one day of the game (10, 20 or 40 minutes), weaker by the hour; rain washes it out of the air twice as fast. A man in it breathes it in and carries it away on his clothes: the dust on him goes on
// hurting until he washes it off (in a river or the sea, in the rain, slowly at his own base). 0 puts on the gas mask, for those who took it instead of a second weapon; a closed vehicle keeps the
// dust out, a roof most of it. The host moves the clouds and sends them round with the rest of the crisis.
const FO = { wait: 30, v: 6, r: 1500, top: 260, max: 10, k: 0, lv: 0, sh: 1, tick: 0, ai: 0, puff: 0, br: 0, ash: null, on: false, st: 0 };
const foK = () => MISSION && MISSION.nk || null;
const afOn = () => !!(MISSION && MISSION.nk && MISSION.nk.aft);
const afFin = () => { const K = MISSION && MISSION.nk; return !!(K && K.fin && !K.aft); };   // the race for the last bomb, till the bomb has gone off
const foLife = () => CYC.len || 1200;   // a day and a night
const foR = q => FO.r, foS = q => smooth(0, 15, q.a) * (1 - clamp(q.a / foLife(), 0, 1)) ** 1.5;
const foH = q => Math.max(1, Math.ceil(24 * (1 - Math.max(0, q.a) / foLife())));   // hours of the game it will still lie
const foRain = () => CYC.on && CYC.kind === 'rain' && CYC.rain ? CYC.rain.material.uniforms.op.value : 0;
function foDose(p, up = true) {   // 0..1 in the open at this place
  const K = foK(); if (!K || !K.dust) return 0; let k = 0;
  for (const q of K.dust) { const d2 = ((p.x - q.x) ** 2 + (p.z - q.z) ** 2) / foR(q) ** 2; if (d2 < 1) k = Math.max(k, foS(q) * (1 - d2 * d2)); }
  return k && up ? k * (1 - smooth(FO.top * 0.5, FO.top, p.y - heightAt(p.x, p.z))) : k;
}
const _foBoom = nkBoom;
nkBoom = function (at, by, show = false) {
  _foBoom(at, by, show); const K = foK(); if (!K || show || MP.client) return;
  if (K.wind == null) K.wind = rand(0, 6.283);
  K.dust = K.dust || []; K.dust.push({ x: at.x, z: at.z, a: -FO.wait, w: K.wind }); if (K.dust.length > FO.max) K.dust.shift();
};
const foDir = w => tr('foDirs').split(',')[(Math.round(Math.atan2(Math.cos(w), -Math.sin(w)) / (Math.PI / 4)) + 8) % 8];   // w: the way it goes, x = cos, z = sin; north is -z

const foV = q => FO.v * (0.25 + 0.75 * Math.exp(-Math.max(0, q.a) / 250)) * (q.g || 1);   // it settles: the wind moves it ever less
// the wind turns and changes its strength: a new direction every one to three minutes, reached little by little (the host's wind; all clouds follow it)
function foWind(K, dt) {
  if (K.wind == null) K.wind = rand(0, 6.283); if (K.wT == null) { K.wTo = K.wind; K.gust = K.gTo = 1; K.wT = rand(50, 120); }
  if ((K.wT -= dt) <= 0) { K.wT = rand(60, 180); K.wTo = K.wind + rand(0.6, 2.2) * (Math.random() < 0.5 ? -1 : 1); K.gTo = rand(0.4, 1.8); if (K.dust.some(q => q.a > 0)) HUD.radio(tr('foTurn').replace('%', foDir(K.wTo))); }
  K.wind += clamp(K.wTo - K.wind, -0.05 * dt, 0.05 * dt); K.gust += (K.gTo - K.gust) * Math.min(1, dt / 15);
  for (const q of K.dust) { q.w = K.wind; q.g = K.gust; }
}
function foMove(K, dt) {
  if (!MP.client) foWind(K, dt); const f = 1 + foRain();
  for (let i = K.dust.length - 1; i >= 0; i--) {
    const q = K.dust[i], was = q.a; q.a += dt * (q.a > 0 ? f : 1); if (q.a >= foLife()) { K.dust.splice(i, 1); continue; }
    if (q.a > 0) { const v = foV(q); q.x += Math.cos(q.w) * v * dt; q.z += Math.sin(q.w) * v * dt; if (was <= 0) HUD.radio(tr('foGo').replace('%', foDir(q.w))); }
  }
}
function foRoof(B) { return PIT.roofs.some(R => B.pos.x > R.x0 && B.pos.x < R.x1 && B.pos.z > R.z0 && B.pos.z < R.z1 && B.pos.y < R.y0 + 0.1) || !!rayBld(V3(B.pos.x, B.pos.y + 1.2, B.pos.z), V3(0, 1, 0), 8); }
// how deep in the ground a man is, counted in dugouts: the room at the way in is 1, the one behind it 2, the third takes no dust at all
// (as many rooms from the nearest way in, or as many times the depth of a dugout under the ground)
const FO_IN = [1, 0.25, 0.08, 0];
function foLevel(p) {
  if (!PIT.list.length) return 0; const a = digRoomOf(p); if (!a) return 0;
  const seen = new Set([a]); let row = [a], n = 1;
  for (; n < 3 && row.length; n++) {
    const nx = [];
    for (const q of row) for (const [u, v, l] of [[1, 0, q.hw], [-1, 0, q.hw], [0, 1, q.hl], [0, -1, q.hl]]) for (const t of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const U = u ? u * (q.hl + 0.15) : t * l, V = v ? v * (q.hw + 0.15) : t * l, x = q.cx + q.ax * U - q.az * V, z = q.cz + q.az * U + q.ax * V;
      for (const o of PIT.list) if (!seen.has(o) && pitIn(o, x, z)) { if (o.pool) continue; if (!o.room && !o.pas) return Math.max(n, foDeep(p)); seen.add(o); (o.pas ? row : nx).push(o); }   // a corridor or stairs are no room of their own   // a ramp or a trench: the way in
    }
    row = nx;
  }
  return 3;
}
const foDeep = p => Math.min(3, Math.floor((groundH(p.x, p.z) - p.y) / PIT_DEPTH.dug + 0.1));
function foPlayer(K, T) {
  const B = PL.body; if (!B || !B.alive) { FO.k = 0; return; }
  if (PL.mask && !foHas()) PL.mask = false;
  const lv = FO.lv = PL.veh || PL.ride ? 0 : foLevel(B.pos);
  const V = PL.veh || PL.ride, shut = V && V.cls !== 'static' && V.type !== 'tech' && V.type !== 'jeep' && !V.S.open, k = foDose(V ? V.pos : B.pos) * (shut ? 0.06 : lv ? FO_IN[lv] : foRoof(B) ? 0.25 : 1); FO.k = k;
  const safe = MISSION.t - K.spawnT < 10, wet = !V && (waterAt(B.pos.x, B.pos.z) - heightAt(B.pos.x, B.pos.z) > 0.4 || tnPool(B.pos)), base = MAP.bases[PL.side], home = base && Math.hypot(base.x - B.pos.x, base.z - B.pos.z) < 70;
  if (!safe && !shut) PL.dust = Math.min(1, PL.dust + k * 0.045 * (PL.mask ? 0.5 : 1) * T);
  PL.dust = Math.max(0, PL.dust - (wet ? 0.2 : home ? 0.06 : 0.003 + (shut ? 0 : foRain() * 0.03)) * T);
  if (wet && FO.was > 0 && PL.dust <= 0) HUD.msg(tr('foClean')); FO.was = PL.dust;
  const st = PL.dust > 0.6 ? 3 : PL.dust > 0.25 ? 2 : k > 0.08 && !shut ? 1 : 0; if (st > FO.st) HUD.msg(tr(st === 1 ? PL.mask ? 'foInM' : foHas() ? 'foIn' : 'foInN' : st === 2 ? 'foOn' : 'foMuch')); FO.st = st;
  if (safe || CHEAT.god) return;
  const air = k * 4 * (PL.mask ? 0.12 : 1), own = Math.max(0, PL.dust - 0.25) * 1.6;
  if (AU.ctx && k + PL.dust > 0.05) for (let i = 0; i < (k * 12 + PL.dust * 4) * T * 2; i++) burst(AU.master, anow() + Math.random() * T, 'highpass', 3500, 1, 0.012, 0.2, 0.001);   // the Geiger counter
  if (own && B.hp > 25) B.hp = Math.max(25, B.hp - own * T);   // the dust on the clothes alone does not kill
  if (air) { B.hp -= air * T; if (B.hp <= 0) kill(B, null, 'blast'); }
}
function foOthers(K, T) {   // soldiers and the far squads, alone or on the host
  if (!K.dust.length) return;
  for (const u of UNITS.slice()) if (u.alive && u.kind === 'man' && !u.isPlayer && !u.inVeh && !u.mirror && !u.remote) { let k = foDose(u.pos); if (k > 0.05) k *= FO_IN[foLevel(u.pos)]; if (k > 0.05) damage(u, 0.8 * k * T, 'bullet', null); }
  if (!MP.client) for (const q of WAR.sq) if (!q.real && q.n > 0) { const k = foDose(q, false); if (k > 0.05) warHit(q, q.n * (q.mv ? 0.0015 : 0.0004) * k * T, null); }
}
const _foMission = updateMission;
updateMission = function (dt) {
  _foMission(dt); const K = foK(); if (!K) { PL.dust = 0; FO.k = 0; return; } K.dust = K.dust || []; foMove(K, dt); if (MISSION.ended || K.over) return;
  if ((FO.tick -= dt) <= 0) { FO.tick = 0.25; foPlayer(K, 0.25); } if ((FO.ai -= dt) <= 0) { FO.ai = 1; foOthers(K, 1); }
};
const _foSpawn = spawnPlayer;
spawnPlayer = function (...a) { const r = _foSpawn(...a); PL.dust = 0; PL.mask = false; FO.st = FO.was = 0; return r; };
SEC_CHOICE.splice(SEC_CHOICE.indexOf('none'), 0, 'mask');
const foHas = () => PL.hasMask && (!PL.weapons.kit || afOn());   // whoever picks a folded gun up leaves the mask
const _foLoad = giveLoadout;
giveLoadout = function (L) { _foLoad(L); PL.hasMask = L.sec === 'mask'; };
const _foKey = playerKey;
playerKey = function (code) {
  if (code === 'Digit0' && foK() && GAME.state === 'play' && PL.body && PL.body.alive) { if (!foHas()) { HUD.msg(tr('foNoMask')); return; } PL.mask = !PL.mask; SND.click(); HUD.msg(tr(PL.mask ? 'foMaskOn' : 'foMaskOff')); return; }
  return _foKey(code);
};

// ---- the network ----
const _foPack = nkPack, _foUnpack = nkUnpack;
nkPack = function () { const o = _foPack(), K = foK(); if (o && K.dust) o.f = K.dust.map(q => [Math.round(q.x), Math.round(q.z), r2(q.a), r2(q.w), r2(q.g || 1)]); return o; };
nkUnpack = function (d) { _foUnpack(d); const K = foK(); if (K && d && d.f) K.dust = d.f.map(q => ({ x: q[0], z: q[1], a: q[2], w: q[3], g: q[4] || 1 })); };

// ---- the look: ash falling round the camera, a brown haze inside, low clouds seen from afar, the glasses of the mask ----
function foAsh() {
  const n = CFG.gfx === 'low' ? 900 : 2600, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 60, Math.random() * 34, (Math.random() - 0.5) * 60], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const s = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, cam: { value: V3() }, scale: { value: innerHeight * 0.5 }, op: { value: 0 }, lit: { value: 1 }, w: { value: new THREE.Vector2() } },
    vertexShader: `uniform float t, scale; uniform vec3 cam; uniform vec2 w; varying float vA, vK;
      void main(){ vec3 q = position; float k = fract(position.x * 7.13 + position.z * 3.7); q.y -= t * (0.7 + k * 0.7); q.xz += w * t * 2.0 + vec2(sin(t * 0.9 + k * 30.0), cos(t * 0.7 + k * 21.0)) * 0.7;
        vec3 B = vec3(60.0, 34.0, 60.0), rel = mod(q - cam + B * 0.5, B) - B * 0.5; vec4 mv = viewMatrix * vec4(cam + rel, 1.0); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((0.09 + k * 0.13) * scale / -mv.z, 1.6, 11.0); vA = 1.0 - smoothstep(18.0, 29.0, length(rel)); vK = k; }`,
    fragmentShader: `uniform float op, lit; varying float vA, vK; void main(){ float r = length(gl_PointCoord - 0.5); if (r > 0.5) discard; gl_FragColor = vec4(mix(vec3(0.36, 0.33, 0.27), vec3(0.86, 0.83, 0.72), vK) * lit, vA * op * (1.0 - r * r * 2.0)); }` }));
  s.frustumCulled = false; s.visible = false; scene.add(s); return s;
}
const foMask = document.createElement('div');
foMask.style.cssText = 'position:absolute;inset:0;display:none;pointer-events:none;background:radial-gradient(ellipse 58% 78% at 50% 48%,rgba(0,0,0,0) 72%,rgba(8,9,7,.72) 88%,rgba(6,7,5,.97) 100%)'; $('hud').insertBefore(foMask, $('hud').firstChild);
const foHaze = document.createElement('div');   // the sky takes no fog, so the haze lies over the whole picture
foHaze.style.cssText = 'position:absolute;inset:0;display:none;pointer-events:none'; $('hud').insertBefore(foHaze, $('hud').firstChild);
const _foAtmo = updateAtmo;
updateAtmo = function (dt) {
  _foAtmo(dt); if (GAME.state === 'pause') return; const K = foK(), D = K && K.dust || []; FO.sh += ((K && PL.body && PL.body.alive ? FO_IN[FO.lv] : 1) - FO.sh) * Math.min(1, dt * 2);   // under the logs the air clears
  const k = D.length || afOn() ? foDose(camera.position) * FO.sh : 0;
  if (k > 0.01 && !FO.ash) FO.ash = foAsh();
  if (FO.ash) { FO.ash.visible = k > 0.01; const U = FO.ash.material.uniforms; U.t.value = AT.t; U.op.value = Math.min(1, k * 1.6); U.cam.value.copy(camera.position); U.lit.value = 0.15 + 0.85 * CYC.tw; if (D[0]) U.w.value.set(Math.cos(D[0].w), Math.sin(D[0].w)); }
  if (k > 0.01 && CYC.on) { scene.fog.density *= 1 + 30 * k; WVIS *= 1 - 0.5 * k; FOGD.value = scene.fog.density; scene.fog.color.lerp(_cc2.setRGB(0.36, 0.29, 0.15).multiplyScalar(0.1 + 0.9 * CYC.tw), 0.85 * Math.min(1, k * 1.3)); }
  const hz = k > 0.01 ? Math.round(k * 34) / 100 : 0; if (hz !== FO.hz) { FO.hz = hz; foHaze.style.display = hz ? 'block' : 'none'; }
  if (hz) { const l = 0.12 + 0.88 * CYC.tw; foHaze.style.background = `rgba(${Math.round(122 * l)},${Math.round(98 * l)},${Math.round(50 * l)},${hz})`; }
  if ((FO.puff -= dt) <= 0) {
    FO.puff = 0.3;
    for (const q of D) { const s = foS(q); if (s < 0.05 || Math.hypot(q.x - camera.position.x, q.z - camera.position.z) > 5000) continue;
      for (let n = 0; n < 12 / Math.max(1, D.length / 3); n++) {
      const a = rand(0, 6.283), r = foR(q) * Math.sqrt(Math.random()) * 0.85, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (Math.hypot(x - camera.position.x, z - camera.position.z) < 170) continue;   // near the eye the haze does it
      SMOKE.add(x, heightAt(x, z) + rand(20, 190), z, Math.cos(q.w) * foV(q), rand(-1.2, 0), Math.sin(q.w) * foV(q), rand(10, 15), 120, rand(230, 330), 0x5e4a1e, 0x86703a, 0.85 * s, 0, 0, 0); } }
  }
  const m = !!(K && PL.mask && PL.body && PL.body.alive && GAME.state === 'play' && !(PL.veh && PL.cam !== 'fp')); if (m !== FO.on) { FO.on = m; foMask.style.display = m ? 'block' : 'none'; }
  if (m && AU.ctx && (FO.br -= dt) <= 0) { FO.br = 3.2; burst(AU.master, anow(), 'bandpass', 900, 0.8, 0.9, 0.035, 0.3); burst(AU.master, anow() + 1.5, 'bandpass', 480, 0.8, 1.1, 0.045, 0.3); }   // his own breath
};
const _foMap = warDrawMap;
warDrawMap = function (x, P, scale, R, big) {
  _foMap(x, P, scale, R, big); const K = foK(); if (!K || !K.dust) return;
  for (const q of K.dust) {
    const s = foS(q), px = (q.x - P.x) * scale, pz = (q.z - P.z) * scale, r = Math.max(4, foR(q) * scale); if (s < 0.03) continue;
    x.fillStyle = `rgba(214,190,60,${0.12 + 0.3 * s})`; x.strokeStyle = 'rgba(232,205,80,0.8)'; x.lineWidth = 1.5; x.setLineDash([4, 4]); x.beginPath(); x.arc(px, pz, r, 0, 7); x.fill(); x.stroke(); x.setLineDash([]);
    const c = Math.cos(q.w), n = Math.sin(q.w), e = r + 14; x.beginPath(); x.moveTo(px + c * r, pz + n * r); x.lineTo(px + c * e, pz + n * e); x.lineTo(px + c * (e - 6) - n * 4, pz + n * (e - 6) + c * 4); x.moveTo(px + c * e, pz + n * e); x.lineTo(px + c * (e - 6) + n * 4, pz + n * (e - 6) - c * 4); x.stroke();   // where the wind takes it
  }
};
// the lines in the panel of the crisis (nkHud)
function foHud(K, me) {
  if (!K.dust) return ''; let h = '', b = null, bd = 1e9; const left = q => ' · ' + tr('foHudLeft').replace('%', foH(q));
  for (const q of K.dust) if (foS(q) > 0.05 || q.a < 0) { const d = Math.max(0, Math.hypot(q.x - me.x, q.z - me.z) - foR(q)); if (d < bd) { bd = d; b = q; } }
  const lv = b && bd <= 0 && b.a > 0 ? FO.lv : 0; if (lv) h += `<div style="color:${lv > 2 ? '#8fdc8f' : '#cdbb74'}">${lv > 2 ? tr('foHudDeep') : tr('foHudRoom').replace('%', lv)}${left(b)}</div>`;
  else if (FO.k > 0.02) h += `<div style="color:#e8cd50">☢ ${tr('foHudIn')}${PL.mask || !foHas() ? '' : ' · 0 — ' + tr('foHudMask')}${b ? left(b) : ''}</div>`;
  else if (b && b.a < 0) h += `<div style="color:${bd > 0 ? '#cdbb74' : '#ff8a3c'}">☢ ${tr('foHudFall').replace('%', Math.ceil(-b.a))}${bd > 0 ? ' · ' + Math.round(bd / 50) * 50 + ' ' + tr('u_m') : ' · ' + tr('foHudHide')}</div>`;
  else if (b && bd < 2500) h += `<div style="color:#cdbb74">☢ ${tr('foHudNear')} ${Math.round(bd / 50) * 50} ${tr('u_m')} · ${tr('foHudWind')} ${foDir(b.w)}${left(b)}</div>`;
  if (PL.dust > 0.02) h += `<div style="color:${PL.dust > 0.25 ? '#ff8a3c' : '#e8cd50'}">${tr('foHudOn')} ${Math.round(PL.dust * 100)}%${PL.dust > 0.25 ? ' · ' + tr('foHudWash') : ''}</div>`;
  return h;
}

Object.assign(NUKE_STR.ru, { foDirs: 'север,северо-восток,восток,юго-восток,юг,юго-запад,запад,северо-запад', foGo: 'Радиоактивная пыль поднялась! Ветер несёт её на %', foIn: 'Радиоактивная пыль! Надень противогаз (0) и уходи поперёк ветра', foInM: 'Вокруг радиоактивная пыль, противогаз держит', foOn: 'Пыль осела на одежде и облучает тебя. Смой её в воде', foMuch: 'Сильное заражение! Срочно в воду или на базу', foClean: 'Пыль смыта, ты чист',
  foMaskOn: 'Противогаз надет', foMaskOff: 'Противогаз снят', foHudIn: 'РАДИОАКТИВНАЯ ПЫЛЬ', foHudMask: 'противогаз', foHudNear: 'пыль в', foHudLeft: 'осядет через % ч', foHudWind: 'ветер на', foHudOn: 'Пыль на тебе', foHudWash: 'смой в воде или на базе', foInN: 'Радиоактивная пыль! Уходи поперёк ветра или под землю', foNoMask: 'Противогаза нет: возьми его в снаряжении вместо второго оружия', sec_mask: 'Противогаз (вместо оружия)', foHudFall: 'пыль выпадет через % с', foHudHide: 'уходи или в укрытие!', foHudRoom: 'Блиндаж % из 3: пыль слабее, копай глубже', foHudDeep: 'Глубокий блиндаж: пыль не доходит' });
Object.assign(NUKE_STR.uk, { foDirs: 'північ,північний схід,схід,південний схід,південь,південний захід,захід,північний захід', foGo: 'Радіоактивний пил піднявся! Вітер несе його на %', foIn: 'Радіоактивний пил! Вдягни протигаз (0) і йди впоперек вітру', foInM: 'Навколо радіоактивний пил, протигаз тримає', foOn: 'Пил осів на одязі й опромінює тебе. Змий його у воді', foMuch: 'Сильне зараження! Терміново у воду або на базу', foClean: 'Пил змито, ти чистий',
  foMaskOn: 'Протигаз вдягнено', foMaskOff: 'Протигаз знято', foHudIn: 'РАДІОАКТИВНИЙ ПИЛ', foHudMask: 'протигаз', foHudNear: 'пил за', foHudLeft: 'осяде за % год', foHudWind: 'вітер на', foHudOn: 'Пил на тобі', foHudWash: 'змий у воді або на базі', foInN: 'Радіоактивний пил! Тікай впоперек вітру або під землю', foNoMask: 'Протигаза немає: візьми його у спорядженні замість другої зброї', sec_mask: 'Протигаз (замість зброї)', foHudFall: 'пил випаде через % с', foHudHide: 'тікай або в укриття!', foHudRoom: 'Бліндаж % із 3: пил слабший, копай глибше', foHudDeep: 'Глибокий бліндаж: пил не доходить' });
Object.assign(NUKE_STR.en, { foDirs: 'north,north-east,east,south-east,south,south-west,west,north-west', foGo: 'Radioactive dust is up! The wind carries it %', foIn: 'Radioactive dust! Put the gas mask on (0) and leave across the wind', foInM: 'Radioactive dust all around, the mask holds', foOn: 'Dust has settled on your clothes and irradiates you. Wash it off in water', foMuch: 'Heavy contamination! Get to water or to your base now', foClean: 'The dust is washed off, you are clean',
  foMaskOn: 'Gas mask on', foMaskOff: 'Gas mask off', foHudIn: 'RADIOACTIVE DUST', foHudMask: 'gas mask', foHudNear: 'dust in', foHudLeft: 'gone in % h', foHudWind: 'wind to the', foHudOn: 'Dust on you', foHudWash: 'wash it off in water or at the base', foInN: 'Radioactive dust! Leave across the wind or go underground', foNoMask: 'No gas mask: take it in the loadout instead of a second weapon', sec_mask: 'Gas mask (no second weapon)', foHudFall: 'dust falls in % s', foHudHide: 'get out or take cover!', foHudRoom: 'Dugout % of 3: less dust, dig further in', foHudDeep: 'Deep dugout: the dust does not reach you' });
