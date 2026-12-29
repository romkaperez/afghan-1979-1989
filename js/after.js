'use strict';
// ======================= THE WAR AFTER THE NUCLEAR WAR =======================
// At 100% escalation everybody gets a gas mask and digs in: four floors down. Whoever sits on the third floor or deeper when the last
// bomb goes off lives through it and may go on ("Continue" on the last screen; there is no way here from the menu). Above, the dust
// never settles: brown haze, a mask on every face. Only tanks with sealed hulls still run, the T-62 and the M60; no aircraft, no
// lorries. The medics stay underground by their field beds. Now and then acid rain falls: whoever has no roof over him burns.
const AF = { can: false, need: 3, max: 4, dose: 0.6, men: 600, tickets: 900, tank: { sov: 't62', muj: 'm60' }, tanks: 6, t: 0, bt: 0, warn: 25, at: null, geo: null };
const afFloor = p => digRoomOf(p) ? clamp(Math.floor((groundH(p.x, p.z) - p.y) / PIT_DEPTH.dug + 0.15), 1, AF.max) : 0;   // which floor of a dugout he is on, 0 on the ground
const afWet = () => { const R = afOn() && MISSION.nk.rain; return !!R && (R.on || R.t < AF.warn); };
const AF_TX = {
  dig: { ru: 'Сейчас упадёт последняя бомба! Противогазы всем, копайте вниз: спасут только 3-й и 4-й этажи!', uk: 'Зараз упаде остання бомба! Протигази всім, копайте вниз: врятують лише 3-й і 4-й поверхи!', en: 'The last bomb is coming! Masks for everyone, dig down: only the 3rd and 4th floors will save you!' },
  up: { ru: 'Ты наверху: копай блиндаж и вниз, нужен 3-й этаж', uk: 'Ти нагорі: копай бліндаж і вниз, потрібен 3-й поверх', en: 'You are above ground: dig a dugout and go down, you need the 3rd floor' },
  low: { ru: 'Этаж % из 4: копай ниже, нужен 3-й', uk: 'Поверх % з 4: копай нижче, потрібен 3-й', en: 'Floor % of 4: dig deeper, you need the 3rd' },
  ok: { ru: 'Этаж % из 4: здесь ты выживешь', uk: 'Поверх % з 4: тут ти виживеш', en: 'Floor % of 4: you will survive here' },
  lived: { ru: 'Ты был глубоко под землёй и выжил. Наверху радиоактивная пыль, но война не кончилась.', uk: 'Ти був глибоко під землею і вижив. Нагорі радіоактивний пил, але війна не скінчилась.', en: 'You were deep underground and you lived. Above there is radioactive dust, but the war is not over.' },
  died: { ru: 'Ты был слишком близко к поверхности. Выжили только те, кто сидел на 3-м этаже и глубже.', uk: 'Ти був надто близько до поверхні. Вижили лише ті, хто сидів на 3-му поверсі й глибше.', en: 'You were too close to the surface. Only those on the 3rd floor or deeper survived.' },
  go: { ru: 'Продолжить', uk: 'Продовжити', en: 'Continue' }, quit: { ru: 'Выйти в главное меню', uk: 'Вийти в головне меню', en: 'Exit to main menu' },
  start: { ru: 'Кто выжил, поднимайтесь! Не снимать противогазы. Захватить точки!', uk: 'Хто вижив, піднімайтесь! Не знімати протигази. Захопити точки!', en: 'Whoever is alive, come up! Keep your masks on. Take the points!' },
  soon: { ru: 'Идёт кислотный дождь! Все в блиндажи!', uk: 'Іде кислотний дощ! Усі в бліндажі!', en: 'Acid rain is coming! Everybody into the dugouts!' },
  over: { ru: 'Дождь прошёл, можно выходить', uk: 'Дощ минув, можна виходити', en: 'The rain has passed, you can come out' },
  burn: { ru: 'Дождь жжёт кожу! Под крышу!', uk: 'Дощ пече шкіру! Під дах!', en: 'The rain burns your skin! Get under a roof!' },
  no: { ru: 'После ядерной войны нет ни авиации, ни подвоза, ни артиллерии', uk: 'Після ядерної війни немає ні авіації, ні підвозу, ні артилерії', en: 'After the nuclear war there are no aircraft, supplies or artillery' },
  title: { ru: 'ПОСЛЕ ЯДЕРНОЙ ВОЙНЫ', uk: 'ПІСЛЯ ЯДЕРНОЇ ВІЙНИ', en: 'AFTER THE NUCLEAR WAR' }, mask: { ru: 'Надень противогаз (0)', uk: 'Вдягни протигаз (0)', en: 'Put the gas mask on (0)' },
  in: { ru: 'Кислотный дождь через', uk: 'Кислотний дощ через', en: 'Acid rain in' }, now: { ru: 'КИСЛОТНЫЙ ДОЖДЬ, ещё', uk: 'КИСЛОТНИЙ ДОЩ, ще', en: 'ACID RAIN, for another' }, safe: { ru: 'ты в укрытии', uk: 'ти в укритті', en: 'you are sheltered' }, hide: { ru: 'в блиндаж!', uk: 'у бліндаж!', en: 'into a dugout!' },
};
const afT = (k, v) => Lx(AF_TX[k]).replace('%', v);

// ---- before the last bomb: masks, and down ----
// what a soldier has to hide from (shelter.js): null — only from the clouds of dust
function afRisk(u) { if (afFin()) return 1; if (!afOn()) return null; return u.medic || afWet() ? 1 : 0; }
const afDeep = () => afFin() ? AF.max : 3;
const _afHud = foHud;
foHud = function (K, me) {
  let h = _afHud(K, me); if (!K.fin || K.aft || K.over || !PL.body || !PL.body.alive) return h; const f = PL.veh ? 0 : afFloor(PL.body.pos);
  return h + `<div style="color:${f >= AF.need ? '#8fdc8f' : '#ff8a3c'}">${f ? afT(f >= AF.need ? 'ok' : 'low', f) : afT('up')}</div>`;
};
const _afLoad = giveLoadout; giveLoadout = function (L) { _afLoad(L); if (afOn() || afFin()) PL.hasMask = true; };
const _afSpawn = spawnPlayer; spawnPlayer = function (...a) { const r = _afSpawn(...a); if (afOn()) PL.mask = true; return r; };
const _afBlast = doomBlast;
doomBlast = function (B) { const b = PL.body; AF.can = !!(b && b.alive && !PL.veh && !PL.ride && GAME.state !== 'respawn' && afFloor(b.pos) >= AF.need && !netLive()); _afBlast(B); };

// ---- the last screen: two buttons for those who lived, one for the rest ----
const afBtn = document.createElement('button'); afBtn.id = 'eCont'; afBtn.style.display = 'none'; $('eRetry').parentNode.insertBefore(afBtn, $('eRetry')); afBtn.onclick = () => afGo();
const _afEnd = endMission;
endMission = function (win, why) {
  const was = GAME.state; _afEnd(win, why); if (GAME.state !== 'end' || was === 'end') return;
  const doom = !!(DOOM.b && DOOM.b.hit && !afOn() && !netLive()), can = doom && AF.can; afBtn.textContent = afT('go'); afBtn.style.display = can ? '' : 'none';
  $('eRetry').style.display = $('eMenu').style.display = doom ? 'none' : ''; $('eMain').textContent = doom ? afT('quit') : tr('toMenu'); if (doom) $('eWhy').textContent = (why && !win ? why + ' ' : '') + afT(can ? 'lived' : 'died');
};

// ---- the world above: who and what is left ----
function afGo() {
  const M = MISSION, K = M && M.nk; if (!K || !AF.can || GAME.state !== 'end' || !PL.body || !PL.body.alive) return; AF.can = false;
  doomClear(); NK_FX.flash = 0; $('hud').style.opacity = ''; CAM.shake = 0;
  Object.assign(K, { aft: true, fin: false, finS: false, over: false, esc: 100, step: 1, ch: { sov: 0, muj: 0 }, was: 0, inc: [], waves: [], zones: [], dust: [], booms: 6, rain: { on: false, t: rand(110, 170), k: 0, said: false }, h: '' }); NK_FX.ash = 6;
  evacClear(); reinClear(); supClear(); artyClear(); fdStart(M); FEED.next = { sov: 1e9, muj: 1e9 }; M.ad = [];
  // the ones who sat deep live; the dead lie where they stood, the machines burn
  const tk = { sov: [], muj: [] }, me = PL.body.pos;
  for (const u of UNITS.slice()) {
    if (u.isPlayer) continue; const near = Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 900;
    if (u.kind === 'man') { if (u.alive && (u.inVeh || afFloor(u.pos) < AF.need)) { if (near && !u.inVeh && !(u.ai && u.ai.sh)) { u.hp = 0; kill(u, null, 'blast'); } else removeUnit(u); } else if (u.alive) u.rad = 0; continue; }
    if (!u.alive || !u.S) continue;
    if (u.type === AF.tank[u.side] && tk[u.side].length < AF.tanks) { u.hp = Math.min(u.hp, u.maxHp * 0.7); tk[u.side].push(u); continue; }
    if (u.cls === 'static' && !u.S.aa && !u.S.arty && !u.post) continue;
    if (near && !isAir(u)) { u.hp = 0; kill(u, null, 'blast'); } else removeUnit(u);
  }
  for (const s of ['sov', 'muj']) { const t = AF.tank[s]; M.slots[s] = Array.from({ length: AF.tanks }, (_, i) => ({ type: t, kind: 'veh', u: tk[s][i] || null, t: 4 + i * 9 })); }
  M.dropT = { sov: 1e9, muj: 1e9 }; M.raidT = { sov: 1e9, muj: 1e9 }; M.vcd = {}; M.ended = false; M.why = ''; M.respawnT = 0; M.tickets = { sov: AF.tickets, muj: AF.tickets };
  afSquads(M);
  CYC.kind = 'rain'; if (!CYC.rain) CYC.rain = rainLayer(); CYC.rain.material.uniforms.rc.value.setRGB(0.5, 0.47, 0.2);
  PL.hasMask = PL.mask = true; PL.dust = 0; PL.hunger = Math.max(PL.hunger || 0, 60); GAME.state = 'play'; show(null); lockMouse(); afBtn.style.display = 'none'; HUD.radio(afT('start'));
}
function afSquads(M) {   // each side still has some hundreds of men: garrisons on its points, the rest between them
  WAR.size = AF.men; for (let i = WAR.sq.length - 1; i >= 0; i--) { const q = WAR.sq[i], live = q.real ? q.men.filter(u => u.alive && UNITS.includes(u)) : []; if (!live.length) { for (const u of q.men) u.squad = null; WAR.sq.splice(i, 1); } else { q.men = live; q.n = live.length; q.loss = 0; } }
  const me = PL.body.pos;
  for (const s of ['sov', 'muj']) {
    const b = MAP.bases[s]; let n = Math.ceil(WAR.sq.reduce((a, q) => a + (q.side === s ? q.n : 0), 0) / SQ_N);
    const put = (x, z, r, p) => { for (let k = 0; k < 6; k++) { const q = warSpot(x, z, r); if (s !== PL.side && Math.hypot(q.x - me.x, q.z - me.z) < 260) continue; const g = warSquad(s, q.x, q.z, SQ_N, p ? 'hold' : undefined); if (p) { g.pt = p; g.hold = rand(200, 500); } else warOrder(g); n++; return; } n++; };
    for (const p of M.pts) if (p.owner === s) for (let k = 0; k < 3; k++) put(p.x, p.z, p.r * 0.8, p);
    while (n < AF.men / SQ_N) { const p = pick(M.pts), dx = b.x - p.x, dz = b.z - p.z, L = Math.hypot(dx, dz) || 1, d = Math.min(rand(500, 1700), L); put(p.x + dx / L * d, p.z + dz / L * d, 250, null); }
  }
}
// only what keeps the dust out may drive; nothing flies, nothing is brought up
for (const f of ['evacCall', 'reinCall', 'supCall', 'artyCall', 'towCall', 'callAir', 'callHeavy', 'callBombers', 'airDrop', 'bomberRaid']) {
  const old = window[f], quiet = f === 'airDrop' || f === 'bomberRaid' || f === 'callBombers'; if (typeof old !== 'function') { console.error('after: ' + f); continue; }
  window[f] = function (...a) { if (!afOn()) return old.apply(this, a); PL.callMap = PL.evacMap = null; if (!quiet) HUD.msg(afT('no')); return null; };
}
const _afStrike = strikeShow; strikeShow = function (on) { if (on && afOn()) { HUD.msg(afT('no')); return; } return _afStrike(on); };
const _afReady = vehReady; vehReady = function (t) { return _afReady(t) && (!afOn() || t === 'foot' || t === AF.tank[MISSION.side]); };
const _afJets = nkLoadout; nkLoadout = function () { if (!afOn()) _afJets(); };   // no bombers among the choices
const _afRender = renderLoadout;
renderLoadout = function () { if (!afOn()) return _afRender(); const s = GAME.side, l = VEH_CHOICE[s]; VEH_CHOICE[s] = ['foot', AF.tank[s]]; try { _afRender(); } finally { VEH_CHOICE[s] = l; } };
const _afRule = nkRule; nkRule = function (M, K, dt) { if (!K.aft) _afRule(M, K, dt); };

// ---- the dust that never settles, and the rain ----
const _afDose = foDose; foDose = function (p, up = true) { return afOn() ? AF.dose + 0.05 * Math.sin((GAME.t || 0) * 0.05 + p.x * 0.004) + 0.05 * Math.sin((GAME.t || 0) * 0.037 + p.z * 0.005) : _afDose(p, up); };
const afDry = u => !!(foLevel(u.pos) || foRoof(u));
const _afPlayer = foPlayer;
foPlayer = function (K, T) {
  if (!K.aft) return _afPlayer(K, T); const B = PL.body; if (!B || !B.alive) { FO.k = 0; return; } PL.hasMask = true;
  const V = PL.veh || PL.ride, shut = V && V.type === AF.tank[V.side], lv = FO.lv = V ? 0 : foLevel(B.pos), roof = lv || !V && foRoof(B), wet = K.rain.k > 0.4 && !roof && !shut, m = PL.mask, safe = MISSION.t - K.spawnT < 10 || CHEAT.god; AF.wet = wet; AF.in = !!(roof || shut);
  const d = shut ? 0 : lv ? FO_IN[lv] : roof ? 0.25 : 1; FO.k = safe ? 0 : d * (m ? 0.02 : 0.35) + (wet ? m ? 0.4 : 0.6 : 0);
  PL.dust = clamp(PL.dust + (wet && !safe ? 0.008 : -0.004) * T, 0, 1);
  if (AU.ctx) for (let i = 0; i < (d * 3 + (wet ? 9 : 0)) * T * 2; i++) burst(AU.master, anow() + Math.random() * T, 'highpass', 3500, 1, 0.012, 0.14, 0.001);
  if (safe) return; const hurt = d * (m ? 0 : 1.6) + (wet ? m ? 1.3 : 2.2 : 0); if (wet && !(AF.bt > GAME.t)) { AF.bt = GAME.t + 12; HUD.warn(afT('burn')); }
  if (hurt) { B.hp -= hurt * T; if (B.hp <= 0) kill(B, null, 'blast'); }
};
const _afOthers = foOthers;
foOthers = function (K, T) { if (!K.aft) return _afOthers(K, T); if (K.rain.k > 0.4) for (const u of UNITS.slice()) if (u.alive && u.kind === 'man' && !u.isPlayer && !u.inVeh && !afDry(u)) damage(u, 0.8 * T, 'bullet', null); };   // they all wear masks: only the rain hurts them
function afRain(K, dt) {
  const R = K.rain; R.t -= dt;
  if (!R.on && R.t < AF.warn && !R.said) { R.said = true; HUD.radio(afT('soon')); HUD.warn(afT('soon')); nkSiren(); }
  if (R.t <= 0) { R.on = !R.on; R.t = R.on ? rand(55, 85) : rand(150, 260); if (!R.on) { R.said = false; HUD.radio(afT('over')); } }
  R.k = clamp(R.k + (R.on ? dt : -dt) / 8, 0, 1); CYC.from = 'overcast'; CYC.to = 'rain'; CYC.k = R.k; CYC.next = 1e9;
}
const _afNk = nkHud;
nkHud = function () {
  const K = MISSION.nk; if (!K.aft) return _afNk(); const R = K.rain, t = Math.max(0, Math.ceil(R.t)), c = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); let h = `<span style="color:#d8b850">☢ ${afT('title')}</span>`;
  if (R.on) h += `<div style="color:${AF.in ? '#8fdc8f' : '#ff5a3c'}">${afT('now')} ${c} · ${afT(AF.in ? 'safe' : 'hide')}</div>`; else if (R.t < 60) h += `<div style="color:${R.t < AF.warn && !AF.in ? '#ff8a3c' : '#e8cd50'}">${afT('in')} ${c}</div>`;
  if (!PL.mask) h += `<div style="color:#ff8a3c">${afT('mask')}</div>`; if (h !== K.h) { nkBox.innerHTML = h; K.h = h; } nkBox.style.display = 'block';
};

// the sky takes no fog: a brown shell the colour of the haze hides it
const _afAtmo = updateAtmo;
updateAtmo = function (dt) {
  _afAtmo(dt); const on = afOn(); if (!on && !AF.dome) return;
  if (!AF.dome) { AF.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 0.97); }' })); AF.dome.renderOrder = -1; AF.dome.frustumCulled = false; scene.add(AF.dome); }
  AF.dome.visible = on; if (!on) return; AF.dome.position.copy(camera.position); AF.dome.scale.setScalar(camera.far * 0.9); AF.dome.material.uniforms.c.value.copy(scene.fog.color);
};

// everything green is dead: done in the last pass over the picture
AF.U = { value: 0 }; { const m = POST.mat, a = 'if (rs) {\n        vec3 M'; let f = m.fragmentShader; if (!f.includes(a)) console.error('after: post'); m.uniforms.afK = AF.U; m.fragmentShader = 'uniform float afK;\n' + f.replace(a, 'if (afK > 0.01 && mono < 0.5) { float al = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, al * vec3(1.17, 0.98, 0.68), afK * (0.4 + 0.5 * smoothstep(0.0, 0.12, c.g - c.b))); }\n      ' + a); m.needsUpdate = true; }
const _afFrame = renderFrame; renderFrame = function (dt) { AF.U.value = afOn() && GAME.state !== 'menu' ? 1 : 0; _afFrame(dt); };

// ---- the medics put up their beds below; a mask on every face ----
function afBeds() {
  for (const u of UNITS) {
    const s = u.medic && u.alive && u.ai && u.ai.sh; if (!s || s.st !== 'sit' || !s.R || !s.R.room || WD.beds.some(D => Math.hypot(D.x - u.pos.x, D.z - u.pos.z) < 14)) continue;
    const n = PL.beds, sub = DIG.sub, live = SH.side; SH.side = u.side; try { for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (!wdBedDig(s.R, u.pos, x, z)) { const D = WD.beds[WD.beds.length - 1]; D.sd = u.side; break; } } finally { SH.side = live; PL.beds = n; DIG.sub = sub; } return;
  }
}
function afMaskGeo() {   // the Soviet one is grey rubber over the whole head, the American one black with a canister at the cheek
  const mk = (muj, P) => { const g = []; for (const [G, c, x, y, z, rx, ry] of P) { const q = (G.index ? G.toNonIndexed() : G); q.rotateX(rx || 0); q.rotateY(ry || 0); q.translate(x, y, z); const n = q.attributes.position.count, C = new THREE.Color(c).convertSRGBToLinear(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k)) q.deleteAttribute(k); g.push(q); } return THREE.BufferGeometryUtils.mergeBufferGeometries(g); };
  const S = (x, y, z) => { const g = new THREE.SphereGeometry(1, 22, 16); g.scale(x, y, z); return g; }, C = (a, b, h) => new THREE.CylinderGeometry(a, b, h, 18), H = Math.PI / 2;
  const face = (c, hose) => [[S(0.089, 0.124, 0.112), c, 0, -0.008, -0.012], [S(0.05, 0.045, 0.05), c, 0, -0.056, -0.088], ...[-1, 1].flatMap(s => [[C(0.029, 0.031, 0.022), 0x4a4c48, s * 0.036, 0.018, -0.112, -H, -s * 0.28], [C(0.024, 0.024, 0.026), 0x0c1210, s * 0.036, 0.018, -0.113, -H, -s * 0.28]]), ...hose];
  return { sov: mk(0, face(0x8f9288, [[C(0.024, 0.024, 0.03), 0x4a4c48, 0, -0.07, -0.142, -H * 0.8], [C(0.046, 0.046, 0.075), 0x4d5a3c, 0, -0.088, -0.188, -H * 0.8], [C(0.047, 0.047, 0.008), 0x39432c, 0, -0.081, -0.166, -H * 0.8]])), muj: mk(1, face(0x23251f, [[C(0.022, 0.026, 0.03), 0x33352e, 0, -0.066, -0.14, -H * 0.85], [C(0.04, 0.04, 0.055), 0x3f4a30, -0.075, -0.07, -0.085, -H * 0.9, 0.9]])) };
}
function afMasks() {
  AF.geo = AF.geo || afMaskGeo(); AF.mat = AF.mat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  for (const u of UNITS) {
    if (u.kind !== 'man' || u.isPlayer || !u.m || !u.m.head || !AF.geo[u.side]) continue; const near = camera.position.distanceToSquared(u.pos) < 60 * 60 * (PL.zoom ? 9 : 1);
    if (!u.m.afM) { if (!near) continue; const o = u.m.afM = new THREE.Mesh(AF.geo[u.side], AF.mat); o.castShadow = true; u.m.head.add(o); } u.m.afM.visible = near;
  }
}
const _afMis = updateMission;
updateMission = function (dt) {
  const M = MISSION, K = M && M.nk; if (K && K.aft && !M.ended && !MP.client) afRain(K, dt);
  _afMis(dt); if (!K || M !== MISSION || M.ended) return;
  if (K.fin && !K.aft && !K.afS) { K.afS = true; K.aiB = rand(45, 70); if (!PL.hasMask) PL.hasMask = true; HUD.radio(afT('dig')); }
  if (!(K.aft || K.fin) || (AF.t -= dt) > 0) return; AF.t = 0.7; afMasks(); if (MP.client) return; afBeds();
  if (K.aft) { for (const p of M.pts) if (p.st && p.owner) { p.st.food = Math.max(p.st.food, FEED.cap * 0.4); p.st.ammo = Math.max(p.st.ammo, FEED.cap * 0.4); } }   // they live on what lies in the cellars
};
