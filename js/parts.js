'use strict';
// ======================= WHAT IS BROKEN IN A MACHINE =======================
// A vehicle takes damage part by part, like an aircraft (combat.js): a track or the wheels of one side, the engine, the gun, the drive of the
// turret, the crew, the rack of shells, the fuel. A part that is out is out: no track, no driving. The crew mends it in the field: T, standing
// still; the crews of the AI do it by themselves. On the screen the machine lies seen from above, drawn from its own model, its turret
// turning, every part in the colour of its state. Aircraft have the same picture, with the pilot, the fuel and the rotor added.
const PM = { base: {}, key: '', W: 170, H: 190, say: 0, fix: { trL: 18, trR: 18, eng: 22, tur: 14, gun: 14 }, ai: 1.6, rt: null, lay: {} };
const PM_N = {
  trL: { ru: 'левая гусеница', uk: 'ліва гусениця', en: 'left track' }, trR: { ru: 'правая гусеница', uk: 'права гусениця', en: 'right track' }, whL: { ru: 'левые колёса', uk: 'ліві колеса', en: 'left wheels' }, whR: { ru: 'правые колёса', uk: 'праві колеса', en: 'right wheels' },
  eng: { ru: 'двигатель', uk: 'двигун', en: 'engine' }, gun: { ru: 'пушка', uk: 'гармата', en: 'gun' }, tur: { ru: 'привод башни', uk: 'привід башти', en: 'turret drive' }, crew: { ru: 'экипаж ранен', uk: 'екіпаж поранений', en: 'crew wounded' }, ammo: { ru: 'боекомплект', uk: 'боєкомплект', en: 'ammunition' }, fuel: { ru: 'топливный бак', uk: 'паливний бак', en: 'fuel tank' },
  wl: { ru: 'левое крыло', uk: 'ліве крило', en: 'left wing' }, wr: { ru: 'правое крыло', uk: 'праве крило', en: 'right wing' }, tail: { ru: 'хвост', uk: 'хвіст', en: 'tail' }, tgn: { ru: 'стрелок в хвосте', uk: 'стрілець у хвості', en: 'tail gunner' }, pil: { ru: 'лётчик ранен', uk: 'льотчик поранений', en: 'pilot wounded' }, rot: { ru: 'винт', uk: 'гвинт', en: 'rotor' }, fire: { ru: 'ПОЖАР', uk: 'ПОЖЕЖА', en: 'FIRE' },
};
const PM_T = { fix: { ru: 'T — чинить', uk: 'T — лагодити', en: 'T: repair' }, go: { ru: 'чиним', uk: 'лагодимо', en: 'repairing' }, done: { ru: 'починено', uk: 'полагоджено', en: 'repaired' }, stop: { ru: 'Остановись, на ходу не починить', uk: 'Зупинись, на ходу не полагодиш', en: 'Stop first: no repairs on the move' }, ok: { ru: 'Чинить нечего', uk: 'Лагодити нічого', en: 'Nothing to repair' }, off: { ru: 'Ремонт прерван', uk: 'Ремонт перервано', en: 'Repair stopped' }, enemy: { ru: 'У врага выбито: ', uk: 'У ворога вибито: ', en: 'Enemy part knocked out: ' }, broke: { ru: 'Выбито: ', uk: 'Вибито: ', en: 'Knocked out: ' }, need: { ru: 'сначала почини: T', uk: 'спершу полагодь: T', en: 'repair it first: T' } };
const pmCan = u => !!u && u.kind === 'veh' && u.cls !== 'static' && u.type !== 'depot' && u.m && u.m.half;
const pmTrk = u => u.cls === 'tank' || u.cls === 'ifv' || u.type === 'm113';
const pmNew = () => ({ trL: 0, trR: 0, eng: 0, gun: 0, tur: 0, crew: 0, ammo: 0, fuel: 0, fire: 0, rep: null });
// ---- the crew: every man on his own ----
// A hit wounds one man, seldom two, and nobody dies at once: he bleeds, a comrade bandages him, and if nobody gets to him in time he dies.
// The driver's or the gunner's place is taken by another after a while. A machine whose crew is dead stands there and can be taken.
const CR = { bleed: 1 / 110, wait: 12, band: 12, swap: 8, burn: 9 };
const CR_N = { drv: { ru: 'механик-водитель', uk: 'механік-водій', en: 'driver' }, gun: { ru: 'наводчик', uk: 'навідник', en: 'gunner' }, load: { ru: 'заряжающий', uk: 'заряджальний', en: 'loader' }, com: { ru: 'командир', uk: 'командир', en: 'commander' }, you: { ru: 'ты', uk: 'ти', en: 'you' } };
const CR_T = { hit: { ru: 'ранен', uk: 'поранений', en: 'wounded' }, bad: { ru: 'истекает кровью', uk: 'стікає кров’ю', en: 'bleeding out' }, ok: { ru: 'перевязан', uk: 'перев’язаний', en: 'bandaged' }, band: { ru: 'перевязывают', uk: 'перев’язують', en: 'being bandaged' }, dead: { ru: 'погиб', uk: 'загинув', en: 'dead' }, takes: { ru: 'занимает место: ', uk: 'займає місце: ', en: 'takes over: ' }, none: { ru: 'Экипаж врага погиб: машину можно забрать', uk: 'Екіпаж ворога загинув: машину можна забрати', en: 'The enemy crew is dead: the machine can be taken' }, out: { ru: 'МАШИНА ГОРИТ! ВЫБИРАЙСЯ: E', uk: 'МАШИНА ГОРИТЬ! ВИБИРАЙСЯ: E', en: 'IT IS ON FIRE! GET OUT: E' }, swap: { ru: 'меняются местами', uk: 'міняються місцями', en: 'changing places' } };
const crRoles = u => u.cls === 'tank' ? u.S.auto ? ['drv', 'gun', 'com'] : ['drv', 'gun', 'com', 'load'] : u.S.gun && pmTrk(u) ? ['drv', 'gun', 'com'] : u.S.gun ? ['drv', 'gun'] : ['drv'];
const crOf = (u, P) => P.cr || (P.cr = crRoles(u).map(r => ({ r, h: 1, ok: false, t: 0 }))), crLive = P => P.cr ? P.cr.filter(m => m.h > 0) : [];
const crMine = u => { const n = crRoles(u).length; return n > 2 ? 'com' : n > 1 ? 'gun' : 'drv'; }, crYou = (u, m) => u === PL.veh && m.s0 === undefined && m.r === crMine(u) || m.s0 === 1;   // your own place
function crHit(u, P, v, from) {
  const L = crOf(u, P), live = L.filter(m => m.h > 0); if (!live.length) return; const n = v > 0.7 && live.length > 1 && Math.random() < 0.35 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const m = live.splice(Math.floor(Math.random() * live.length), 1)[0], k = clamp(v * rand(0.45, 1.15), 0.1, 0.88) * (i ? 0.5 : 1), was = m.h;
    if (crYou(u, m)) { const B = PL.body, d = Math.min(12 + k * 42, B.hp - 24); if (d > 1) damage(B, d, 'blast', from); continue; }   // you are hurt too, but you live
    m.h = was > 0.06 ? Math.max(0.16, Math.min(was, was - k)) : 0; if (was < 0.16 && was > 0.06) m.h = was * 0.7; m.ok = false; m.t = 0; if (m.h <= 0) crDead(u, P, m, from); else if (u === PL.veh && was >= 0.6 && m.h < 0.6) HUD.msg(Lx(CR_N[m.r]) + ': ' + Lx(CR_T.hit));
  }
}
function crDead(u, P, m, from) {
  m.h = 0; const me = u === PL.veh; if (me) HUD.msg(Lx(CR_N[m.r]) + ': ' + Lx(CR_T.dead)); if (m.r === 'drv' || m.r === 'gun') (P.sw || (P.sw = [])).push({ r: m.r, t: 0 });
  if (me || u.player || !u.crew || crLive(P).length) return; const f = from || u.lastHit;
  if (u.cargo) unloadTroops(u); onKill(u, f); u.crewGone = 1; u.crew = false; u.goneT = 0; P.sw = null; P.rep = null; if (u.ai) { u.ai.target = null; u.ai.go = false; }
  if (MISSION && MISSION.slots) for (const s in MISSION.slots) for (const q of MISSION.slots[s]) if (q.u === u) { q.u = null; q.t = 55; }   // the army sends another
  if (f && (f === PL.body || f === PL.veh)) HUD.radio(Lx(CR_T.none));
}
const _crKill = onKill; onKill = function (u, from) { if (u.crewGone) return; return _crKill(u, from); };   // it was counted when the crew died
const _crEnter = enterVeh; enterVeh = function (u) { const r = _crEnter(u); if (PL.veh === u && u.crewGone) { u.crewGone = 0; if (u.pm) { u.pm.cr = null; u.pm.sw = null; } } return r; };   // new men, a new machine
function crStep(u, P, dt) {
  if (u.crewGone) { u.goneT += dt; if (u.goneT > 240 && !u.player && camera.position.distanceToSquared(u.pos) > 25e4) removeUnit(u); return; }
  const L = P.cr; if (!L || !u.crew && !u.player) return; let busy = false; const me = u === PL.veh, able = L.some(m => m.h > 0.5 || crYou(u, m));
  for (const m of L) if (m.h > 0 && m.band) { m.band -= dt; busy = true; if (m.band <= 0) { m.band = 0; m.ok = true; if (me) HUD.msg(Lx(CR_N[m.r]) + ': ' + Lx(CR_T.ok)); } }
  for (const m of [...L].sort((a, b) => a.h - b.h)) if (m.h > 0 && m.h < 0.6 && !m.ok) { m.t += dt; m.h -= CR.bleed * (m.band ? 0.5 : 1) * dt; if (m.h > 0 && !m.band) { if (!busy && able && m.t > CR.wait) { m.band = CR.band; busy = true; } } if (m.h <= 0) crDead(u, P, m); }
  if (P.fire > 0) for (const m of L) if (m.h > 0 && !crYou(u, m)) { m.h -= dt * 0.02; if (m.h <= 0) crDead(u, P, m); }
  if (P.sw && P.sw.length) { const q = P.sw[0]; if ((q.t += dt) >= CR.swap) { const c = ['load', 'com', 'gun', 'drv'].filter(r => r !== q.r).map(r => L.find(m => m.r === r && m.h > 0)).find(m => m); P.sw.shift(); if (c) { if (crYou(u, c)) c.s0 = 1; else c.s0 = 0; const old = c.r; c.r = q.r; if (old === 'gun') P.sw.length = 0; if (me) HUD.msg(Lx(crYou(u, c) ? CR_N.you : CR_N[old]) + ' ' + Lx(CR_T.takes) + Lx(CR_N[q.r])); } } }
  let s = 0; for (const m of L) s += m.h > 0.6 ? 1 : m.h > 0 ? 0.5 : 0; P.crew = Math.min(0.99, 1 - s / L.length);
}
const crHas = (P, r) => !P.cr || P.cr.some(m => m.r === r && m.h > 0), crSwap = (P, r) => !!P.sw && P.sw.some(q => q.r === r);
// ---- the last minute of a machine: hit to death it burns first, and there is time to get out ----
const _crDie = kill;
kill = function (u, from, kind) {
  if (!u || !u.alive || u.hp > 0 || !pmCan(u) || isAir(u) || u.mirror || u.remote || MP.applying || !(u.crew || u.player) || u.hp < -u.maxHp * 0.75 || u.doomEnd) return _crDie(u, from, kind);
  const P = u.pm || (u.pm = pmNew()); if (u.doomT > 0) { if (kind !== 'fire') u.doomT -= 1; if (u.doomT > 0) { u.hp = 1; return; } u.doomEnd = 1; u.hp = 0; return _crDie(u, u.doomBy, kind); }
  u.hp = 1; u.doomBy = from; u.doomT = u.player ? CR.burn : rand(3, 7); P.eng = P.gun = 1; P.rep = null; P.fire = Math.max(P.fire, u.doomT + 2); if (u.cargo && !u.player) unloadTroops(u); if (u === PL.veh) { HUD.warn(Lx(CR_T.out)); COCKPIT.say && isAir(u) && COCKPIT.say('fire'); }
};
const pmName = (u, k) => k === 'tgn' && TGN.T[u.type] && TGN.T[u.type].radar ? Lx({ ru: 'хвостовая установка', uk: 'хвостова установка', en: 'tail turret' }) : Lx(PM_N[!pmTrk(u) && !isAir(u) ? { trL: 'whL', trR: 'whR' }[k] || k : k]);
// where things are inside: x, z in halves of the machine (forward is minus)
function pmLay(u) {
  if (PM.lay[u.type]) return PM.lay[u.type]; let L; const t = u.type;
  if (isAir(u)) L = { pil: [[0, clamp((u.m.eye ? u.m.eye.z : 0) / u.m.half.z, -0.85, 0)]] };
  else if (u.cls === 'tank') L = { crew: [[-0.3, -0.62], [0.28, -0.05], [-0.28, 0.02]], eng: [[0, 0.66]], ammo: [[0.35, -0.5], [0, 0.26]], fuel: [[-0.45, 0.3]] };
  else if (t === 'bmp' || t === 'm113') L = { crew: [[-0.4, -0.5], [0, 0]], eng: [[0.4, -0.5]], ammo: [[0.1, 0.2]], fuel: [[0, 0.72]] };
  else if (t === 'btr') L = { crew: [[-0.35, -0.7], [0.35, -0.7]], eng: [[0, 0.7]], ammo: [[0, -0.15]], fuel: [[0.5, 0.35]] };
  else if (pmTrk(u)) L = { crew: [[-0.4, -0.6]], eng: [[0.4, -0.55]], ammo: [[0, 0.3]], fuel: [[-0.4, 0]] };
  else L = { crew: [[-0.35, -0.15]], eng: [[0, -0.72]], fuel: [[0.55, 0.15]], ...(u.S.gun ? { ammo: [[0, 0.5]] } : {}) };
  return PM.lay[u.type] = L;
}
const _pmP = V3();
function pmPick(u, at) {   // which part a hit at this place reaches
  const h = u.m.half, L = pmLay(u); if (!at) return pick(['trL', 'trR', 'eng', 'crew', ...(u.S.gun ? ['gun', 'tur'] : [])]);
  u.root.updateMatrixWorld(true); const p = u.root.worldToLocal(_pmP.copy(at)), x = clamp(p.x / h.x, -1.2, 1.2), z = clamp(p.z / h.z, -1.2, 1.2), y = p.y / (u.m.cy + h.y);
  if (y < 0.5 && Math.abs(x) > 0.55 && Math.random() < 0.8) return x < 0 ? 'trL' : 'trR';
  if (u.m.turret && y > 0.72 && Math.random() < 0.75) return Math.random() < 0.5 ? 'gun' : 'tur';
  let b = 'crew', bd = 1e9; for (const k in L) for (const q of L[k]) { const d = Math.hypot(x * 0.75 - q[0], z * 0.8 - q[1]) * rand(0.6, 1.4) + 0.05; if (d < bd) { bd = d; b = k; } } return b;
}
function pmHurt(u, k, v, from) {
  const P = u.pm || (u.pm = pmNew()), was = P[k]; if (k === 'crew') return crHit(u, P, v, from); P[k] = Math.min(1, was + v); if (P.rep && P.rep.k === k) P.rep = null; if (was >= 1 || P[k] < 1) return;
  const me = u === PL.veh, by = !me && from && (from.isPlayer || from.player) && u.side !== PL.side && from.side === PL.side && (from === PL.body || from === PL.veh);
  if (me) { HUD.msg(Lx(PM_T.broke) + pmName(u, k) + (PM.fix[k] ? ' · ' + Lx(PM_T.fix) : '')); SND.clank(u.pos); } else if (by) HUD.msg(Lx(PM_T.enemy) + pmName(u, k));
  if (k === 'fuel' || k === 'eng' && Math.random() < 0.4) P.fire = Math.max(P.fire, rand(7, 13));
  if (k === 'ammo') { if (u.arm >= 2 && Math.random() < 0.45) return kill(u, from, 'blast'); if (u.tk) u.tk.n = u.tk.n.map(n => Math.ceil(n / 2)); }
}
const _pmDmg = damage;
damage = function (u, amount, kind, from, part = 'body', dir = null) {
  if (!pmCan(u) || isAir(u) || u.mirror || u.remote) return _pmDmg(u, amount, kind, from, part, dir);
  const at = u.hitAt ? u.hitAt.clone() : null, hp = u.hp, r = _pmDmg(u, amount, kind, from, part, dir), d = hp - u.hp; if (!u.alive || u.hp > hp || kind === 'fire') return r;
  const H = u.maxHp;   // what does not go through the armour can still cut a track
  if (d <= 0 && !(u.arm >= 2 && (kind === 'hmg' || kind === 'blast') && at)) return r;
  if (u.god || amount <= 0) return r; if (kind === 'mine') { pmHurt(u, Math.random() < 0.5 ? 'trL' : 'trR', 1, from); return r; }
  if (d < H * 0.004 && Math.random() < 0.6 && kind !== 'hmg') return r;
  const pen = (kind === 'heat' || kind === 'ap') && d > H * 0.25; if (pen && Math.random() < 0.5) pmHurt(u, 'crew', d / H * rand(0.7, 1.5), from);   // splinters inside seldom miss everybody
  const n = pen ? 2 : 1; for (let i = 0; i < n && u.alive; i++) {
    const k = pmPick(u, at); if (k === 'gun' && !u.S.gun || k === 'tur' && !u.m.turret) continue; const tr = k === 'trL' || k === 'trR'; if (!tr && d <= 0) continue;
    pmHurt(u, k, tr ? (kind === 'hmg' ? amount * 0.12 : Math.max(d, kind === 'blast' ? amount * 0.3 : 0)) / (H * 0.3) : d / (H * (k === 'ammo' ? 0.5 : 0.34)) * rand(0.6, 1.2), from);
  } return r;
};
// ---- what a broken part does ----
const _pmDrive = driveVeh;
driveVeh = function (u, thr, steer, dt) {
  const P = u.pm; if (!P) return _pmDrive(u, thr, steer, dt); if (P.rep) { if (u === PL.veh && Math.abs(thr) > 0.1 && P.rep.t > 0.4 && P.trL < 1 && P.trR < 1 && P.eng < 1) { P.rep = null; HUD.msg(Lx(PM_T.off)); } else { u.speed *= Math.max(0, 1 - dt * 4); return _pmDrive(u, 0, 0, dt); } }
  const trk = pmTrk(u), n = (P.trL >= 1) + (P.trR >= 1); let k = (P.eng >= 0.5 ? 0.6 : 1) * (P.trL >= 0.5 || P.trR >= 0.5 ? 0.8 : 1), s = 1; if (P.cr && u.crew !== false) { if (crSwap(P, 'drv')) { k = 0; s = 0; u.speed *= Math.max(0, 1 - dt * 1.5); if (u === PL.veh && (thr || steer) && GAME.t > PM.say) { PM.say = GAME.t + 4; HUD.msg(Lx(CR_N.drv) + ': ' + Lx(CR_T.dead) + ', ' + Lx(CR_T.swap)); } } else if (P.crew > 0.4) k *= 0.8; }
  if (n && !trk) k *= n > 1 ? 0.12 : 0.4;
  if (P.eng >= 1 || trk && n) { if (u === PL.veh && (thr || steer) && GAME.t > PM.say) { PM.say = GAME.t + 4; HUD.msg(pmName(u, P.eng >= 1 ? 'eng' : P.trL >= 1 ? 'trL' : 'trR') + ': ' + Lx(PM_T.need)); } k = 0; s = P.eng >= 1 || n > 1 ? 0 : 0.35; u.speed *= Math.max(0, 1 - dt * 2.5); }
  return _pmDrive(u, thr * k, steer * s, dt);
};
const _pmAim = aimTurret; aimTurret = function (u, p, dt) { const P = u.pm; return _pmAim(u, p, P ? dt * (P.cr && (crSwap(P, 'gun') || !crHas(P, 'gun')) ? 0.35 : 1) * (P.tur >= 1 ? 0.1 : P.tur >= 0.5 ? 0.55 : 1) : dt); };
const _pmFire = vehFire;
vehFire = function (u, which = 'main') {
  const P = u.pm; if (!P || which !== 'main') return _pmFire(u, which);
  if (crSwap(P, 'gun')) { if (u === PL.veh && GAME.t > PM.say) { PM.say = GAME.t + 3; HUD.msg(Lx(CR_N.gun) + ': ' + Lx(CR_T.dead) + ', ' + Lx(CR_T.swap)); } return false; }
  if (P.gun >= 1) { if (u === PL.veh && GAME.t > PM.say) { PM.say = GAME.t + 3; HUD.msg(pmName(u, 'gun') + ': ' + Lx(PM_T.need)); } return false; }
  const r = _pmFire(u, which); if (r && P.cr && u.reload > 0.5) u.reload *= u.cls === 'tank' && !u.S.auto && !crHas(P, 'load') ? 1.7 : P.crew > 0.3 ? 1.25 : 1; return r;
};
const _pmArty = artyFire; artyFire = function (u, ...a) { return u.pm && u.pm.gun >= 1 ? false : _pmArty(u, ...a); };
// ---- repairs and fire ----
const pmNext = P => { let b = null; for (const k in PM.fix) if (P[k] >= 0.5 && (!b || (P[k] >= 1) > (P[b] >= 1))) b = k; return b; };
const _pmKey = playerKey;
playerKey = function (c) {
  const u = PL.veh; if (c !== 'KeyT' || !pmCan(u) || isAir(u) || GAME.state !== 'play' || !PL.body || !PL.body.alive) return _pmKey(c); const P = u.pm;
  if (P && P.rep) { P.rep = null; return HUD.msg(Lx(PM_T.off)); } const k = P && pmNext(P); if (!k) return HUD.msg(Lx(PM_T.ok)); if (Math.abs(u.speed) > 1) return HUD.msg(Lx(PM_T.stop)); P.rep = { k, t: 0, T: PM.fix[k] }; SND.clank(u.pos);
};
function pmStep(u, dt) {
  const P = u.pm; if (!P || !u.alive) return; const me = u === PL.veh; crStep(u, P, dt); if (!u.alive || !UNITS.includes(u)) return;
  if (u.doomT > 0) { u.hp = Math.max(1, u.hp); u.doomT -= dt; if (me && Math.ceil(u.doomT) !== P.dn) { P.dn = Math.ceil(u.doomT); HUD.warn(Lx(CR_T.out) + ' · ' + P.dn); } if (u.doomT <= 0) { u.doomEnd = 1; u.hp = 0; return kill(u, u.doomBy, 'blast'); } }
  if (P.fire > 0) {
    P.fire -= dt; if (!(u.doomT > 0)) u.hp -= u.maxHp * 0.011 * dt; if (u.hp <= 0) return kill(u, u.lastHit, 'fire'); if (camera.position.distanceToSquared(u.pos) < 1e6) {
      const L = pmLay(u), q = (L.eng || [[0, 0.5]])[0], e = u.root.localToWorld(_pmP.set(q[0] * u.m.half.x, u.m.cy + u.m.half.y * 0.8, q[1] * u.m.half.z));
      if (Math.random() < dt * 26) FIRE.add(e.x, e.y, e.z, rand(-0.4, 0.4), 1.6, rand(-0.4, 0.4), rand(0.3, 0.6), 1.1, 0.4, 0xffd080, 0xe07a20, 0.95, 0, 1, 0); if (Math.random() < dt * 14) SMOKE.add(e.x, e.y + 0.4, e.z, 0, 1.8, 0, rand(3, 6), 0.9, 4, 0x1d1a17, 0x55504a, 0.8, 0, 0.4, -0.1); } }
  if (!P.rep && !me && u.crew && !u.player && (P.ai = (P.ai || 0) + dt) > 4) { P.ai = 0; const k = pmNext(P); if (k && P[k] >= 1) P.rep = { k, t: 0, T: PM.fix[k] * PM.ai }; }
  if (P.rep) { const R = P.rep; if ((R.t += dt) >= R.T) { P[R.k] = 0.35; P.rep = null; if (me) { HUD.msg(pmName(u, R.k) + ': ' + Lx(PM_T.done)); SND.clank(u.pos); const k = pmNext(P); if (k && P[k] >= 1) P.rep = { k, t: 0, T: PM.fix[k] }; } } }
  const b = MAP && MAP.bases && MAP.bases[u.side]; if (b && Math.abs(u.speed) < 0.5 && Math.hypot(u.pos.x - b.x, u.pos.z - b.z) < 90) for (const k of ['trL', 'trR', 'eng', 'gun', 'tur', 'ammo', 'fuel']) P[k] = Math.max(0, P[k] - dt * 0.05), P.cr && !(P.cr.every(m => m.h > 0.99)) && (P.cr = u.hp > 0 && (P.cw = (P.cw || 0) + dt) > 60 ? (P.cw = 0, null) : P.cr, P.sw = P.cr ? P.sw : null, P.crew = P.cr ? P.crew : 0);   // at the base everything is put right
}
const _pmVeh = updateVeh; updateVeh = function (u, dt) { const r = _pmVeh(u, dt); if (u.pm && !u.mirror && !u.remote) pmStep(u, dt); return r; };
// ---- aircraft: the pilot, the fuel, the rotor ----
const _pmPart = partHit;
partHit = function (u, dmg, from, at) {
  _pmPart(u, dmg, from, at); if (!u.alive) return; u.root.updateMatrixWorld(true); const p = u.root.worldToLocal(_pmP.copy(at)), h = u.m.half, plane = u.cls === 'plane'; let k = null;
  if (!plane && p.y > u.m.cy + h.y * 0.45 && Math.random() < 0.6) k = 'rot'; else if (Math.abs(p.x) < Math.max(1.4, h.x * 0.3) && p.z < h.z * (pmLay(u).pil[0][1] + 0.18) && Math.random() < 0.55) k = 'pil'; else if (Math.abs(p.z) < h.z * 0.4 && Math.random() < 0.3) k = 'fuel'; if (!k) return;
  const D = u.dmg || (u.dmg = { wl: 0, wr: 0, tail: 0, eng: 0, tipL: 0, tipR: 0, fire: 0, engOut: 0, tailSoft: 0 }), was = D[k] || 0; D[k] = Math.min(1, was + dmg / (u.maxHp * 0.22)); if (was >= 1 || D[k] < 1) return;
  if (k === 'fuel') D.fire = Math.max(D.fire, rand(8, 16)); if (u === PL.veh) { HUD.msg(Lx(PM_T.broke) + pmName(u, k)); if (k === 'pil' && PL.body.hp > 26) damage(PL.body, Math.min(rand(22, 40), PL.body.hp - 24), 'bullet', from); } else if (k === 'pil' && !u.player) D.pilT = rand(20, 45);   // the pilot of the AI holds out for a while
};
const _pmFrame = partFrame;
partFrame = function (u, dt) {
  const r = _pmFrame(u, dt), D = u.dmg; if (!r || !D) return r; if (D.pilT > 0 && (D.pilT -= dt) <= 0 && !u.player && !u.mirror && !u.remote) { kill(u, u.lastHit, 'blast'); return null; } if (D.pil >= 1) r.pitch *= 0.7; if (D.rot) { const k = D.rot >= 1 ? 0.45 : D.rot >= 0.5 ? 0.2 : 0; r.power *= 1 - k; }
  if (u.player && u.cls === 'heli' && !u.onGear && r.power < 1 && u.pos.y - heightAt(u.pos.x, u.pos.z) > 3) u.pos.y -= (1 - r.power) * 4.5 * dt;   // less lift: it sinks unless you pull up
  return r;
};

// ======================= THE PICTURE =======================
const pmEl = document.createElement('canvas'), pmTx = document.createElement('div'); pmEl.id = 'vmap'; pmTx.id = 'vmapT'; pmEl.width = PM.W * 2; pmEl.height = PM.H * 2;
{ const s = document.createElement('style'); s.textContent = `#vmap{position:absolute;left:312px;bottom:14px;width:${PM.W}px;height:${PM.H}px;pointer-events:none;display:none}#vmapT{position:absolute;left:484px;bottom:24px;font-size:13px;line-height:1.45;color:#e6dcc0;text-shadow:0 1px 3px #000;pointer-events:none;white-space:nowrap;background:rgba(12,10,7,.55);padding:3px 9px;display:none}#vmapT:empty{padding:0}#vmapT b{color:#ff6a55;font-weight:600}#vmapT i{color:#ffcf6a;font-style:normal}#vmapT u{display:block;height:4px;margin:3px 0;background:#3a3427;text-decoration:none}#vmapT u span{display:block;height:4px;background:#9fd18a}
body.vfit #wound,body.vfit #woundT{display:none!important}#hud.vtwo #vmap{left:668px}#hud.vtwo #vmapT{left:840px}
body.tch #vmap{left:calc(var(--u) * 3.35 + env(safe-area-inset-left));bottom:44px;width:94px;height:105px}body.tch #vmapT{left:calc(var(--u) * 3.35 + 98px + env(safe-area-inset-left));bottom:92px;font-size:10px;padding:2px 5px}body.tch #hud.vtwo #vmap{left:calc(var(--u) * 3.35 + 54px + env(safe-area-inset-left))}body.tch #hud.vtwo #vmapT{left:calc(var(--u) * 3.35 + 150px + env(safe-area-inset-left))}body.tch #hud.vtwo #woundT{left:calc(var(--u) * 3.35 + env(safe-area-inset-left));bottom:154px}`; document.head.appendChild(s); $('hud').append(pmEl, pmTx); }
const PM_MAT = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying vec3 vN; varying float vY; void main(){ vN = mat3(modelMatrix) * normal; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: 'varying vec3 vN; varying float vY; uniform vec2 yr; void main(){ vec3 n = normalize(vN); float l = 0.42 + 0.34 * abs(n.y) + 0.12 * n.x * sign(n.y + 0.001) + 0.24 * clamp((vY - yr.x) / max(yr.y - yr.x, 0.1), 0.0, 1.0); gl_FragColor = vec4(vec3(l), 1.0); }', uniforms: { yr: { value: new THREE.Vector2(0, 3) } } });
// the machine seen from above, once for each kind: the hull and the turret apart, only their light and shade
function pmBase(u) {
  if (PM.base[u.type]) return PM.base[u.type]; const m = u.m, W = PM.W * 2, H = PM.H * 2, root = u.root, C = root.clone(true), src = [], dst = []; root.traverse(o => src.push(o)); C.traverse(o => dst.push(o)); const twin = o => o ? dst[src.indexOf(o)] : null;
  for (const [o, g, v] of u.torn || []) { const q = twin(o); if (q) { q.geometry = g; q.visible = v; } }   // drawn whole even if this one has lost a wing
  C.position.set(0, 0, 0); C.rotation.set(0, 0, 0); C.visible = true; const T = twin(m.turret), G = twin(m.gun), skip = new Set([twin(m.cock), twin(m.disc)]); if (T) T.rotation.y = 0; if (G) G.rotation.x = 0;
  const kill = []; C.traverse(o => { if (o === C) return; if (skip.has(o) || !o.visible || o.isPoints || o.isLine || o.isSprite || o.isLight || o.isMesh && (Array.isArray(o.material) || o.material.transparent && o.material.opacity < 0.35 || o.material.blending === THREE.AdditiveBlending)) kill.push(o); }); for (const o of kill) if (o.parent) o.parent.remove(o);
  C.traverse(o => { if (o.isMesh) { o.material = PM_MAT; o.castShadow = false; o.frustumCulled = false; o.onBeforeRender = () => {}; o.layers.set(0); } }); C.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(C), hw = Math.min(Math.max(Math.abs(bb.min.x), Math.abs(bb.max.x)), m.half.x * 1.6 + 1), z0 = Math.max(bb.min.z, -m.half.z * 2.2), z1 = Math.min(bb.max.z, m.half.z * 1.7), sc = Math.min((W - 24) / (2 * hw), (H - 20) / (z1 - z0)), cz = (z0 + z1) / 2, S = new THREE.Scene(); S.add(C);
  const cam = new THREE.OrthographicCamera(-W / 2 / sc, W / 2 / sc, H / 2 / sc, -H / 2 / sc, 0.1, 200); cam.position.set(0, 100, cz); cam.up.set(0, 0, -1); cam.lookAt(0, 0, cz); PM_MAT.uniforms.yr.value.set(bb.min.y, bb.max.y);
  const rt = PM.rt || (PM.rt = new THREE.WebGLRenderTarget(W, H)), old = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha(), sh = renderer.shadowMap.needsUpdate, au = renderer.autoClear; renderer.autoClear = true;
  const shot = () => { renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(S, cam); const a = new Uint8Array(W * H * 4), o = new Uint8Array(W * H); renderer.readRenderTargetPixels(rt, 0, 0, W, H, a); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x) * 4; o[y * W + x] = a[i + 3] > 100 ? Math.max(1, a[i]) : 0; } return o; };
  const B = { sc, cz, W, H }; if (T) { const p = T.getWorldPosition(V3()); B.px = p.x; B.pz = p.z; T.visible = false; } B.hull = shot(); if (T) { T.visible = true; C.traverse(o => { if (o.isMesh) o.visible = false; }); T.traverse(o => { o.visible = true; }); B.tur = shot(); }
  renderer.setRenderTarget(old); renderer.setClearColor(cc, ca); renderer.shadowMap.needsUpdate = sh; renderer.autoClear = au; return PM.base[u.type] = B;
}
const PM_C = [[196, 190, 164], [236, 200, 74], [232, 122, 38], [176, 26, 18]];
const pmCol = v => v >= 1 ? PM_C[3] : v >= 0.5 ? PM_C[2] : v > 0.08 ? PM_C[1] : PM_C[0], pmCss = v => `rgb(${pmCol(v).join()})`;
function pmState(u) {
  const H = u.maxHp; if (!isAir(u)) return u.pm || PM.zero || (PM.zero = pmNew()); const D = u.dmg || {}; const f = (v, k) => (v || 0) / (H * k);
  return { wl: D.tipL ? Math.max(0.6, Math.min(0.99, f(D.wl, 0.4))) : f(D.wl, 0.4), wr: D.tipR ? Math.max(0.6, Math.min(0.99, f(D.wr, 0.4))) : f(D.wr, 0.4), tail: D.tailSoft ? Math.max(0.6, f(D.tail, 0.32)) : f(D.tail, 0.32), eng: D.engOut >= 1 ? 1 : Math.max(D.engOut ? 0.6 : 0, Math.min(0.9, f(D.eng, 0.3))), pil: D.pil || 0, fuel: D.fuel || 0, rot: D.rot || 0, tgn: D.tgn || 0, fire: D.fire || 0, tipL: D.tipL || 0, tipR: D.tipR || 0 };
}
function pmTint(u, B, a, zone, hold) {   // light and shade into colours, with a dark edge round it
  const { W, H, sc, cz } = B, c = hold || document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), I = x.createImageData(W, H), D = I.data, Z = (i, y) => zone((i - W / 2) / sc, (y - H / 2) / sc + cz); a = a.slice(); for (let y = 0, k = 0; y < H; y++) for (let i = 0; i < W; i++, k++) if (a[k] && !Z(i, y)) a[k] = 0;   // what has been shot off is not there
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) { const k = y * W + i, l = a[k], o = k * 4; if (l) { const q = zone((i - W / 2) / sc, (y - H / 2) / sc + cz); if (!q) { D[o + 3] = 0; continue; } const e = l / 205; D[o] = q[0] * e; D[o + 1] = q[1] * e; D[o + 2] = q[2] * e; D[o + 3] = 245; }
    else if (i > 2 && y > 2 && i < W - 3 && y < H - 3 && (a[k - 1] || a[k + 1] || a[k - W] || a[k + W] || a[k - 3] || a[k + 3] || a[k - 3 * W] || a[k + 3 * W] || a[k - 2 - 2 * W] || a[k + 2 + 2 * W] || a[k + 2 - 2 * W] || a[k - 2 + 2 * W])) { D[o] = 12; D[o + 1] = 10; D[o + 2] = 7; D[o + 3] = 225; } }
  x.putImageData(I, 0, 0); return c;
}
function pmDraw(u) {
  const B = pmBase(u), P = pmState(u), air = isAir(u), h = u.m.half, L = pmLay(u), hull = pmCol(1 - u.hp / u.maxHp < 0.25 ? 0 : 1 - u.hp / u.maxHp < 0.6 ? 0.2 : 0.7), { W, H, sc, cz } = B;
  const sk = [u.type, Object.values(P).map(v => typeof v === 'number' ? v >= 1 ? 3 : v >= 0.5 ? 2 : v > 0.08 ? 1 : 0 : 0).join(''), hull[0]].join();
  if (PM.sk !== sk) {
    PM.sk = sk; const pl = u.cls === 'plane', trk = pmTrk(u), C = {}; for (const k of ['wl', 'wr', 'tail', 'trL', 'trR', 'gun', 'tur']) C[k] = pmCol(P[k] || 0);
    PM.c1 = pmTint(u, B, B.hull, air ? (x, z) => pl && airWing(h, x, z) ? (P.tipL && x < -h.x * 0.55 || P.tipR && x > h.x * 0.55 ? null : x < 0 ? C.wl : C.wr) : z > h.z * (pl ? 0.58 : 0.3) ? C.tail : hull : (x, z) => Math.abs(x) > h.x * (trk ? 0.62 : 0.7) && Math.abs(z) < h.z * 1.02 ? (x < 0 ? C.trL : C.trR) : hull, PM.c1);
    if (B.tur) PM.c2 = pmTint(u, B, B.tur, (x, z) => z < B.pz - Math.max(0.55, h.x * 0.6) && Math.abs(x - B.px) < h.x * 0.35 ? C.gun : C.tur, PM.c2);
  }
  const x = pmEl.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); x.drawImage(PM.c1, 0, 0); const at = q => [W / 2 + q[0] * h.x * sc, H / 2 + (q[1] * h.z - cz) * sc], s = 11;
  const box = (q, w, g, v, f) => { const [a, b] = at(q); x.save(); x.translate(a, b); x.fillStyle = 'rgba(14,12,8,.88)'; x.strokeStyle = pmCss(v); x.lineWidth = 2.4; x.beginPath(); x.rect(-w, -g, w * 2, g * 2); x.fill(); x.stroke(); x.fillStyle = x.strokeStyle; f(); x.restore(); };
  const eng = (q, v) => box(q, s * 1.25, s, v, () => { for (const e of [-1, 0, 1]) x.fillRect(e * 7 - 2, -6, 4, 12); }), fuel = (q, v) => box(q, s * 0.75, s * 0.9, v, () => { x.beginPath(); x.moveTo(0, -7); x.quadraticCurveTo(6, 1, 0, 6); x.quadraticCurveTo(-6, 1, 0, -7); x.fill(); }), man = (q, v) => { const [a, b] = at(q); x.fillStyle = pmCss(v); x.strokeStyle = 'rgba(14,12,8,.95)'; x.lineWidth = 3; x.beginPath(); x.arc(a, b - 5, 5, 0, 7); x.moveTo(a + 8, b + 8); x.arc(a, b + 8, 8, 0, Math.PI, true); x.closePath(); x.stroke(); x.fill(); }, amm = (q, v) => box(q, s, s * 0.85, v, () => { for (const e of [-1, 0, 1]) { x.beginPath(); x.moveTo(e * 6 - 2, 6); x.lineTo(e * 6 - 2, -2); x.lineTo(e * 6, -7); x.lineTo(e * 6 + 2, -2); x.lineTo(e * 6 + 2, 6); x.fill(); } });
  if (air) {
    if (u.cls === 'heli') { for (const [rz, rr] of u.m.rings || [[0, h.z * 0.78]]) { const [a, b] = at([0, rz / h.z]), R = Math.min(W / 2 - 6, rr * sc); x.strokeStyle = 'rgba(14,12,8,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(a, b, R, 0, 7); x.stroke(); x.strokeStyle = pmCss(P.rot); x.lineWidth = 2.4; x.setLineDash([9, 6]); x.stroke(); x.setLineDash([]); } eng([0, 0.02], P.eng); fuel([0, 0.24], P.fuel); }
    else { const n = u.m.props ? u.m.props.length : (u.m.nozzles || [0]).length, two = u.S.high || u.S.transport || n > 2; if (two) for (const e of [-0.42, 0.42]) eng([e, -0.08], P.eng); else if (n > 1) eng([0, 0.62], P.eng); else eng([0, 0.62], P.eng); fuel([0, 0.05], P.fuel); }
    man(L.pil[0], P.pil); { const Q = TGN_CREW[u.type]; if (Q) { if (Q.nav) man(Q.nav, 0); const far = TGN.T[u.type].radar; if (Q.tgn) man(Q.tgn, far ? 0 : P.tgn); if (far) box([0, 0.9], s * 0.9, s * 0.8, P.tgn, () => { for (const e of [-1, 1]) x.fillRect(e * 4 - 1.5, -6, 3, 12); }); } }   // tailgun.js
  } else { eng(L.eng[0], P.eng); fuel(L.fuel[0], P.fuel); if (L.ammo) for (const q of L.ammo) amm(q, P.ammo); }
  if (B.tur) { const a = W / 2 + B.px * sc, b = H / 2 + (B.pz - cz) * sc; x.save(); x.translate(a, b); x.rotate(-(u.m.turret ? u.m.turret.rotation.y : 0)); x.globalAlpha = 0.93; x.drawImage(PM.c2, -a, -b); x.restore(); }
  if (!air) { const cr = P.cr || crRoles(u).map(r => ({ r, h: 1 })), S = u.cls === 'tank' ? { drv: [-0.3, -0.72], gun: [0.34, -0.12], com: [0.34, 0.24], load: [-0.36, 0.06] } : L.crew.length > 1 ? { drv: L.crew[0], gun: L.crew[1], com: [L.crew[0][0], L.crew[0][1] + 0.34] } : { drv: L.crew[0], gun: [0, 0.35] }; const o = crRoles(u); cr.forEach((m, i) => { const q = S[o[i]]; if (!q) return; man(q, m.h <= 0 ? 1 : m.h < 0.3 ? 0.6 : m.h < 0.6 ? 0.3 : 0); if (m.h <= 0) { const [a, b] = at(q); x.strokeStyle = '#160a06'; x.lineWidth = 3.4; x.beginPath(); x.moveTo(a - 8, b - 9); x.lineTo(a + 8, b + 9); x.moveTo(a + 8, b - 9); x.lineTo(a - 8, b + 9); x.stroke(); } }); }
  if (P.fire > 0) { const [a, b] = at(L.eng ? L.eng[0] : [0, 0.62]); for (const [c, k] of [['#c8300c', 1], ['#ff9a1f', 0.68], ['#ffe9a0', 0.34]]) { x.fillStyle = c; x.beginPath(); x.moveTo(a, b - 26 * k); x.quadraticCurveTo(a + 18 * k, b, a + 9 * k, b + 12 * k); x.quadraticCurveTo(a, b + 18 * k, a - 9 * k, b + 12 * k); x.quadraticCurveTo(a - 18 * k, b - 2, a, b - 26 * k); x.fill(); } }
}
function pmHud() {
  const u = PL.veh, B = PL.body, on = !!(u && u.alive && B && B.alive && pmCan(u) && GAME.state === 'play' && !(PL.fiber)), hurt = on && ((B.wd && B.wd.length) || (B.kon || 0) > 0.02 || Object.keys(B.wdB || {}).length || (PL.rad || 0) > 0.3 || (B.brs && B.brs.length) || wdWeak(B) > 0), hud = $('hud');
  document.body.classList.toggle('vfit', on && !hurt); hud.classList.toggle('vtwo', !!hurt); if (PM.on !== on) { PM.on = on; pmEl.style.display = pmTx.style.display = on ? 'block' : 'none'; PM.key = ''; } if (!on) return;
  const P = pmState(u), key = [u.id, Object.values(P).map(v => typeof v === 'number' ? Math.round(v * 12) : 0).join('.'), Math.round((u.m.turret ? u.m.turret.rotation.y : 0) * 20), Math.round(u.hp / u.maxHp * 25), P.fire > 0 ? 1 : 0, P.cr ? P.cr.map(m => m.r + (m.h <= 0 ? 0 : m.h < 0.3 ? 1 : m.h < 0.6 ? 2 : 3)).join() : ''].join('|');
  if (key !== PM.key) { PM.key = key; pmDraw(u); }
  const out = []; if (P.fire > 0) out.push(`<b>${Lx(PM_N.fire)}</b>`); let fix = false; for (const k in P) if (PM_N[k] && k !== 'fire' && k !== 'crew' && P[k] >= 0.5) { out.push(P[k] >= 1 ? `<b>${pmName(u, k)}</b>` : `<i>${pmName(u, k)}</i>`); if (!isAir(u) && PM.fix[k]) fix = true; }
  for (const m of P.cr || []) if (m.h < 0.6 && !crYou(u, m)) out.push(m.h <= 0 ? `<b>${Lx(CR_N[m.r])}: ${Lx(CR_T.dead)}</b>` : `<i>${Lx(CR_N[m.r])}: ${m.band ? Lx(CR_T.band) + ' ' + Math.ceil(m.band) + ' ' + tr('u_s') : Lx(m.ok ? CR_T.ok : m.h < 0.3 ? CR_T.bad : CR_T.hit)}</i>`);
  if (P.rep) out.push(`${Lx(PM_T.go)}: ${pmName(u, P.rep.k)} ${Math.ceil(P.rep.T - P.rep.t)} ${tr('u_s')}<u><span style="width:${(P.rep.t / P.rep.T * 100).toFixed(0)}%"></span></u>`); else if (fix) out.push(Lx(PM_T.fix)); const t = out.join('<br>'); if (t !== PM.tx) { PM.tx = t; pmTx.innerHTML = t; }
}
{ const _h = HUD.update; HUD.update = function (dt) { _h.call(this, dt); pmHud(); }; }
