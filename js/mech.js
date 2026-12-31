'use strict';
// ======================= THE MECHANIC =======================
// A character for both sides, or the mechanic's bag as the second weapon: a wrench, a hammer, spare parts and a fire extinguisher. He mends a
// machine from outside (H beside it, standing still): first the fire, then what is knocked out, then the hull. That is faster than the crew does it (T,
// parts.js) and the part is as good as new. Aircraft on the ground too. One soldier in thirteen is a mechanic and runs to broken machines by himself.
const MK = { J: null, near: null, tick: 0, ai: 0, say: -99, key: '', el: document.createElement('div'), time: { trL: 10, trR: 10, eng: 13, gun: 8, tur: 8, fuel: 9, rot: 14, tail: 12, wl: 12, wr: 12, hull: 7, fire: 2.6 }, cap: 0.9, gap: 1.9 };
const MK_KIT = { spare: 8, ext: 3 };
const MK_T = {
  fix: { ru: 'чинить', uk: 'лагодити', en: 'repair' }, out: { ru: 'потушить', uk: 'загасити', en: 'put out the fire' }, hull: { ru: 'корпус', uk: 'корпус', en: 'hull' }, go: { ru: 'Чинишь', uk: 'Лагодиш', en: 'Repairing' }, goF: { ru: 'Тушишь пожар', uk: 'Гасиш пожежу', en: 'Putting out the fire' },
  done: { ru: 'починено', uk: 'полагоджено', en: 'repaired' }, doneF: { ru: 'Пожар потушен', uk: 'Пожежу загашено', en: 'The fire is out' }, stop: { ru: 'Ремонт прерван', uk: 'Ремонт перервано', en: 'Repair stopped' }, noSp: { ru: 'Запчасти кончились: возьми в машине с патронами', uk: 'Запчастини скінчилися: візьми в машині з набоями', en: 'Out of spare parts: take some from an ammunition truck' }, noEx: { ru: 'Огнетушители кончились: возьми в машине с патронами', uk: 'Вогнегасники скінчилися: візьми в машині з набоями', en: 'Out of extinguishers: take some from an ammunition truck' },
  move: { ru: 'Машина едет, сначала останови её', uk: 'Машина їде, спершу зупини її', en: 'The machine is moving, stop it first' }, sp: { ru: 'запчасти', uk: 'запчастини', en: 'spare parts' }, ex: { ru: 'огнетушители', uk: 'вогнегасники', en: 'extinguishers' }, ok: { ru: 'исправна', uk: 'справна', en: 'in order' }, run: { ru: 'Механик: стой на месте, сейчас починю!', uk: 'Механік: стій на місці, зараз полагоджу!', en: 'Mechanic: stay there, I will fix it!' }, fin: { ru: 'Механик: готово, можно ехать!', uk: 'Механік: готово, можна їхати!', en: 'Mechanic: done, off you go!' },
};
{ const d = { ru: 'Набор механика: ключ, молоток, 8 запчастей и 3 огнетушителя. Встань у машины и нажми H: чинит быстрее экипажа, тушит пожар, латает корпус.', uk: 'Набір механіка: ключ, молоток, 8 запчастин і 3 вогнегасники. Стань біля машини й натисни H: лагодить швидше за екіпаж, гасить пожежу, латає корпус.', en: 'The mechanic’s bag: a wrench, a hammer, 8 spare parts and 3 extinguishers. Stand by a machine and press H: he mends faster than the crew, puts out fires and patches the hull.' }, n = { ru: 'Механик', uk: 'Механік', en: 'Mechanic' };
  CHARS.sov.splice(2, 0, { id: 'mech', name: n, desc: d, hp: 100, spd: 1, gren: 2, band: 3, hat: 'tank', pri: 'aks74u', sec: 'mechkit' }); CHARS.muj.splice(2, 0, { id: 'mech', name: n, desc: d, hp: 100, spd: 1, gren: 2, band: 3, hat: 'pakol', pri: 'car15', sec: 'mechkit' }); SEC_CHOICE.splice(SEC_CHOICE.indexOf('none'), 0, 'mechkit');
  STR.ru.sec_mechkit = 'Набор механика'; STR.uk.sec_mechkit = 'Набір механіка'; STR.en.sec_mechkit = 'Mechanic’s bag'; }
const _mkLoad = giveLoadout; giveLoadout = function (L) { _mkLoad(L); PL.mech = L.sec === 'mechkit' || L.char === 'mech'; if (PL.mech) PL.kit0 = { ...PL.kit0, ...MK_KIT }; };
const _mkSpawn = spawnPlayer; spawnPlayer = function (...a) { PL.spare = PL.ext = 0; MK.J = null; return _mkSpawn(...a); };   // the kit itself comes with kit0 (wounds.js)

// ---- what a machine needs ----
const mkCan = u => !!u && u.kind === 'veh' && u.alive && !u.gone && !u.hung && u.type !== 'depot' && u.m && u.m.half && (u.side === PL.side || u.side === 'none' || !u.crew && !u.player) && (!isAir(u) || u.pos.y - heightAt(u.pos.x, u.pos.z) < 3);
function mkBad(u) {   // [part, how bad] the worst first
  if (u.mirror || u.remote) return u.hp < u.maxHp * MK.cap ? [['hull', 1 - u.hp / u.maxHp]] : [];   // over the network only the hull is known; the owner picks the part
  const P = pmState(u), L = [], air = isAir(u); if (P.fire > 0 || u.doomT > 0) L.push(['fire', 9]);
  for (const k of air ? ['eng', 'rot', 'fuel', 'tail', 'wl', 'wr'] : u.cls === 'static' ? [] : ['trL', 'trR', 'eng', 'gun', 'tur', 'fuel']) { const v = P[k] || 0; if (v > 0.08 && !(k === 'wl' && P.tipL || k === 'wr' && P.tipR)) L.push([k, v]); }
  L.sort((a, b) => b[1] - a[1]); if (u.hp < u.maxHp * MK.cap - 0.5) L.push(['hull', 1 - u.hp / u.maxHp]); return L;
}
const mkCost = (k, v) => k === 'fire' ? 0 : k === 'hull' || v >= 0.5 ? 1 : 0, mkName = (u, k) => k === 'hull' ? Lx(MK_T.hull) : pmName(u, k);
function mkDo(u, k) {   // the work is done
  if (u.mirror || u.remote) { if (MP.client) NET.ev.push(['mk', u.hid]); else { const c = NET.conns.find(q => q.peer === u.owner); if (c) NET.direct.push([c, ['mk', u.lid]]); } return; }
  const P = u.pm, D = u.dmg;
  if (k === 'fire') { if (P) P.fire = 0; if (D) D.fire = 0; if (u.doomT > 0) { u.doomT = 0; u.doomBy = null; u.hp = Math.max(u.hp, u.maxHp * 0.1); } }
  else if (k === 'hull') u.hp = Math.min(Math.max(u.hp, u.maxHp * MK.cap), u.hp + u.maxHp * 0.15);
  else if (isAir(u)) { if (D) { D[k] = 0; if (k === 'eng') D.engOut = 0; if (k === 'tail') D.tailSoft = 0; } }
  else if (P) { P[k] = 0; if (P.rep && P.rep.k === k) P.rep = null; }
}
function mkNear() {
  const p = PL.body.pos; let b = null, bd = MK.gap; for (const u of UNITS) { if (u.kind !== 'veh' || Math.abs(u.pos.x - p.x) > 32 || Math.abs(u.pos.z - p.z) > 32 || Math.abs(u.pos.y - p.y) > 4 || !mkCan(u)) continue; const d = cgGap(u, p); if (d < bd) { bd = d; b = u; } } return b;
}
const mkFoot = () => PL.mech && PL.body && PL.body.alive && !PL.veh && !PL.ride && !PL.chute && !PL.swim && !PL.armor;
function mkPick(u) { const L = mkBad(u); for (const q of L) if (q[0] === 'fire' ? PL.ext > 0 : mkCost(...q) <= PL.spare) return q; return null; }
function mkStart(u) {
  const L = mkBad(u); if (!L.length) return false; if (Math.abs(u.speed || 0) > 0.6) { HUD.msg(Lx(MK_T.move)); return true; } const q = mkPick(u); if (!q) { HUD.msg(Lx(L[0][0] === 'fire' ? MK_T.noEx : MK_T.noSp)); return true; }
  const p = PL.body.pos; MK.J = { u, k: q[0], c: mkCost(...q), t: 0, T: MK.time[q[0]] * (wdFx(PL.body).armL >= 1 ? 1.5 : 1), x: p.x, z: p.z, hit: 0.3 }; PL.reloadT = 0; SND.click(); return true;
}
function mkStop(say = true) { MK.J = null; if (say) HUD.msg(Lx(MK_T.stop)); }
const _mkHeal = wdHeal; wdHeal = function () {   // H: your own wounds first, then the machine
  if (MK.J) return mkStop(); if (!mkFoot() || PL.bandT > 0 || PL.body.bnF > 0) return _mkHeal(); const n = wdNeed(PL.body), u = mkNear(), fire = u && !u.mirror && !u.remote && (u.doomT > 0 || pmState(u).fire > 0);
  if (!fire && (wdPatient() || n && PL[WD_ITEM[n]] > 0)) return _mkHeal(); if (!u || !mkStart(u)) return _mkHeal();
};
const _mkHint = wdHint; wdHint = function () { const h = _mkHint(); if (h || !mkFoot() || MK.J || !MK.near) return h; const q = mkPick(MK.near); return q ? q[0] === 'fire' ? Lx(MK_T.out) + ' (' + PL.ext + ')' : Lx(MK_T.fix) + ': ' + mkName(MK.near, q[0]) + ' (' + PL.spare + ')' : null; };

// ---- in your hands ----
function mkView(k) {
  const g = new THREE.Group(), U = g.userData, sl = gnSleeve(PL.side, PL.camo ? camoMat(PL.camo) : null), sk = gnSkin(PL.side), st = gnMat(0x8d9496, 'metal', 0.34, 0.75), dk = gnMat(0x3a3c3e, 'metal', 0.5, 0.6); U.k = k;
  const r = U.r = grp(g), h = grp(r); gnArms(h, [0, 0.045, -0.012], null, sl, sk); h.rotation.set(0.35, 0.1, 0); bake(h); const t = U.tool = grp(r); t.rotation.x = 0.18;
  if (k === 'fire') {   // the nozzle in the right hand, the red bottle under the left arm
    part(t, CYL(0.011, 0.011, 0.12, 12), dk, 0, 0.03, 0); part(t, CYL(0.026, 0.012, 0.11, 16), dk, 0, 0.1, -0.05, -0.9); const b = U.bot = grp(g), red = smat(0xb01c14, 0.35); part(b, CYL(0.06, 0.06, 0.3, 22), red, 0, 0, 0); part(b, new THREE.SphereGeometry(0.06, 18, 10), red, 0, 0.15, 0); part(b, CYL(0.018, 0.022, 0.06, 12), dk, 0, 0.22, 0); part(b, BOX(0.02, 0.015, 0.11), dk, 0, 0.255, -0.02); part(b, CYL(0.0605, 0.0605, 0.06, 22, 1), smat(0xe4dcc4, 0.7), 0, 0.03, 0); b.position.set(-0.2, -0.05, 0.02); b.rotation.set(-0.3, 0, 0.25);
  } else if (k === 'hull' || k === 'trL' || k === 'trR') { part(t, CYL(0.011, 0.014, 0.3, 12), MAT.wood, 0, 0.07, 0); part(t, BOX(0.04, 0.045, 0.12), st, 0, 0.225, -0.01); part(t, CYL(0.024, 0.024, 0.022, 14), st, 0, 0.225, -0.075, Math.PI / 2); }
  else { part(t, BOX(0.017, 0.27, 0.009), st, 0, 0.07, 0); part(t, BOX(0.008, 0.2, 0.0105), dk, 0, 0.07, 0); for (const e of [-1, 1]) { const y = 0.07 + e * 0.15; part(t, new THREE.TorusGeometry(0.018, 0.0065, 8, 20, 4.4), st, 0, y + e * 0.012, 0, 0, 0, e > 0 ? 2.5 : -0.65); } }
  U.l = grp(g); gnArms(U.l, null, [0, 0, 0, 0.02], sl, sk); bake(U.l);
  if (k !== 'fire' && k !== 'hull') { const e = U.part = grp(g); if (k === 'trL' || k === 'trR') { part(e, BOX(0.15, 0.025, 0.07), dk, 0, 0, 0); for (const s of [-1, 0, 1]) part(e, CYL(0.012, 0.012, 0.04, 10), st, s * 0.055, 0, 0.045, 0, 0, Math.PI / 2); part(e, BOX(0.02, 0.045, 0.03), dk, 0, 0.03, 0); } else { part(e, CYL(0.026, 0.026, 0.035, 6), st, 0, 0, 0, Math.PI / 2 - 0.4); part(e, CYL(0.036, 0.036, 0.006, 20), st, 0, -0.006, -0.016, Math.PI / 2 - 0.4); part(e, CYL(0.012, 0.012, 0.075, 12), dk, 0, 0, 0, Math.PI / 2 - 0.4); } }
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; } }); return g;
}
function mkHands(dt) {
  const J = MK.J; let g = VIEW.mk; if (!J) { if (g) g.visible = false; return; } if (!g || g.parent !== VIEW.root || g.userData.k !== J.k || g.userData.s !== PL.side + PL.camo) { if (g && g.parent) g.parent.remove(g); g = VIEW.mk = mkView(J.k); g.userData.s = PL.side + PL.camo; VIEW.root.add(g); }
  const U = g.userData, t = J.t, up = Math.min(1, t * 4, (J.T - t) * 5 + 0.05), e = up * up * (3 - 2 * up); g.visible = VIEW.root.visible = true; g.position.set(0, -0.6 + 0.4 * e, -0.5); PL.switchT = Math.max(PL.switchT || 0, 0.2); if (VIEW[PL.w] && VIEW[PL.w].g) VIEW[PL.w].g.position.y -= 0.5 * e;
  const f = V3(0, 0, -1).applyEuler(camera.rotation), at = V3().copy(camera.position).addScaledVector(f, clamp(cgGap(J.u, PL.body.pos) - 0.25, 0.4, 0.95)); at.y -= 0.2;
  if (J.k === 'fire') {
    U.r.position.set(0.1, 0.02 + Math.sin(t * 7) * 0.008, 0); U.r.rotation.set(-0.2, 0.15 * Math.sin(t * 2.4), 0); U.l.position.set(-0.17, 0.02, 0.1); U.l.rotation.set(0.2, 0, -0.3);
    if (t > 0.35) for (let i = 0; i < 2; i++) SMOKE.add(at.x, at.y + 0.1, at.z, f.x * rand(5, 8) + rand(-0.7, 0.7), f.y * 6 + rand(-0.3, 0.8), f.z * rand(5, 8) + rand(-0.7, 0.7), rand(0.5, 1.2), 0.1, 0.8, 0x9a9a96, 0x8c8c88, 0.42, 0, 2.6, 0.4); if (AU.ctx && t > 0.3 && (J.hit -= dt) <= 0) { J.hit = 0.1; burst(AU.master, anow(), 'highpass', 2100, 0.6, 0.16, 0.22, 0.02); } return;
  }
  U.l.position.set(-0.1, -0.035, 0.03); U.l.rotation.set(0.25, 0, -0.25); if (U.part) { U.part.position.set(-0.035, 0.035, -0.05); U.part.rotation.set(0.25, 0.2, 0); }
  if (J.k === 'hull' || J.k === 'trL' || J.k === 'trR') {   // the hammer
    const w = 0.62, q = (t % w) / w, a = q < 0.6 ? smooth(0, 0.6, q) : 1 - smooth(0.6, 0.74, q); U.r.position.set(0.1, 0.0 + 0.09 * a, 0.02); U.r.rotation.set(-0.85 + 1.15 * a, 0.35, 0.35); const n = Math.floor(t / w + 0.27); if (n !== J.n) { J.n = n; if (t > 0.3) { SND.clank(at); for (let i = 0; i < 5; i++) FIRE.add(at.x, at.y, at.z, rand(-1.6, 1.6), rand(0.4, 2.2), rand(-1.6, 1.6), rand(0.12, 0.3), 0.025, 0.01, 0xffe0a0, 0xff7a20, 1, 0, 1, 7); } }
  } else { const w = 0.8, q = (t % w) / w, a = q < 0.6 ? smooth(0, 0.6, q) : 1 - smooth(0.6, 1, q); U.r.position.set(0.055 + 0.05 * a, -0.055 - 0.035 * a, 0.015); U.r.rotation.set(0.1, 0.15, 0.5 - 0.75 * a); if (U.part) U.part.rotation.z = -0.75 * (Math.floor(t / w) + (q < 0.6 ? a : 1)); if ((J.hit -= dt) <= 0) { J.hit = 0.16; if (q < 0.6 && AU.ctx) { burst(AU.master, anow(), 'bandpass', 3300, 5, 0.03, 0.13, 0.001); if (Math.random() < 0.14) SND.clank(at); } } }
}
// ---- the player ----
MK.el.id = 'mkT'; { const s = document.createElement('style'); s.textContent = '#mkT{position:absolute;left:50%;bottom:112px;transform:translateX(-50%);font-size:14px;line-height:1.5;color:#e6dcc0;text-align:center;text-shadow:0 1px 3px #000;pointer-events:none;width:max-content;max-width:290px;background:rgba(12,10,7,.55);padding:4px 12px;display:none}#mkT b{color:#ff6a55;font-weight:600}#mkT i{color:#ffcf6a;font-style:normal}#mkT u{display:block;height:5px;margin:4px 0 2px;background:#3a3427;text-decoration:none}#mkT u span{display:block;height:5px;background:#9fd18a}body.tch #mkT{font-size:11px;bottom:calc(var(--u) * 4.2)}'; document.head.appendChild(s); $('hud').append(MK.el); }
function mkHud() {
  const u = MK.J ? MK.J.u : MK.near, J = MK.J; let h = ''; if (mkFoot() && u && GAME.state === 'play') {
    const L = mkBad(u); if (J || L.length) { h = tr('veh_' + u.type) + ': ' + (L.length ? L.slice(0, 5).map(([k, v]) => v >= 1 ? `<b>${mkName(u, k)}</b>` : `<i>${mkName(u, k)}${k === 'hull' ? ' ' + Math.round(100 - v * 100) + '%' : ''}</i>`).join(', ') : Lx(MK_T.ok)); if (J) h += `<br>${J.k === 'fire' ? Lx(MK_T.goF) : Lx(MK_T.go) + ': ' + mkName(u, J.k)} · ${Math.ceil(J.T - J.t)} ${tr('u_s')}<u><span style="width:${Math.round(J.t / J.T * 50) * 2}%"></span></u>`; }
  } if (h !== MK.key) { MK.key = h; MK.el.innerHTML = h; MK.el.style.display = h ? 'block' : 'none'; }
}
const _mkPlayer = updatePlayer; updatePlayer = function (dt) {
  if (MK.J && MOUSE.l) mkStop(); const V = PL.veh; if (V && PL.mech && V.pm && V.pm.rep && !V.pm.rep.mk) { V.pm.rep.mk = 1; V.pm.rep.T *= 0.6; }   // he hurries his own crew too
  const r = _mkPlayer(dt), B = PL.body; if (!B) return r; if ((MK.tick -= dt) <= 0) { MK.tick = 0.2; MK.near = mkFoot() ? mkNear() : null; } const J = MK.J;
  if (J) {
    const u = J.u; if (!mkFoot() || !UNITS.includes(u) || !mkCan(u) || PL.bandT > 0) { MK.J = null; } else if (Math.hypot(B.pos.x - J.x, B.pos.z - J.z) > 0.7 || Math.abs(u.speed || 0) > 1 || cgGap(u, B.pos) > MK.gap + 1) mkStop();
    else { PL.zoom = false; if ((J.t += dt) >= J.T) { MK.J = null; if (J.k === 'fire') PL.ext = Math.max(0, PL.ext - 1); else PL.spare = Math.max(0, PL.spare - J.c); mkDo(u, J.k); HUD.msg(J.k === 'fire' ? Lx(MK_T.doneF) : mkName(u, J.k) + ': ' + Lx(MK_T.done)); SND.clank(u.pos); if (mkPick(u)) mkStart(u); } }   // and on to the next one
  }
  mkHands(dt); mkHud(); return r;
};
const _mkEv = netEvents; netEvents = function (list, c) {   // somebody else's hands on a machine of ours
  _mkEv(list, c); if (!NET.ready || !MISSION || !Array.isArray(list)) return;
  for (const e of list) if (Array.isArray(e) && e[0] === 'mk') { const u = c ? netUnit(e[1]) : UNITS.find(q => q.id === e[1] && q.kind === 'veh' && !q.mirror); if (!u || u.kind !== 'veh' || !u.alive) continue; if (u.remote) mkDo(u, 'hull'); else { const L = mkBad(u); if (L.length) mkDo(u, L[0][0]); if (L.length > 1) mkDo(u, 'hull'); } }
};

// ---- mechanics among the soldiers ----
function mkMark(u) { const m = u.m; if (!m || !m.torso) return; const st = smat(0x9aa0a2, 0.35), b = smat(0x6a3f1e, 0.85); part(m.torso, BOX(0.09, 0.15, 0.22), b, 0.2, 0.0, 0.03); part(m.torso, BOX(0.094, 0.05, 0.225), smat(0x4e2d14, 0.85), 0.2, 0.06, 0.03); part(m.torso, BOX(0.012, 0.2, 0.022), st, 0.215, 0.11, -0.03); part(m.torso, new THREE.TorusGeometry(0.02, 0.008, 6, 14, 4.4), st, 0.215, 0.225, -0.03, 0, Math.PI / 2, 2.5); part(m.torso, CYL(0.01, 0.01, 0.17, 8), MAT.wood, 0.2, 0.11, 0.08); part(m.torso, BOX(0.03, 0.035, 0.08), st, 0.2, 0.2, 0.08); }
const mkFree = u => wdBot(u) && !u.mjob && !u.fjob && !u.kb && !u.swim && !u.carry && !(u.bnF > 0) && u.hp > 35 && !u.ai.target && !u.ai.sh;
function mkCrew() {   // once a second: who is broken, who is free
  let men = null; for (const v of UNITS) {
    if (v.kind !== 'veh' || !v.alive || v.mkBy || v.mirror || v.remote || isAir(v) || !pmCan(v) || !(v.crew || v.player) || Math.abs(v.speed || 0) > 0.8 || v.doomT > 0) continue; const P = v.pm, q = P && mkBad(v)[0]; if (!q || q[1] < (v === PL.veh ? 0.5 : 1) || q[0] === 'hull') continue;
    men = men || UNITS.filter(u => u.mech && mkFree(u)); let b = null, bd = 70; for (const m of men) { if (m.side !== v.side || m.fjob) continue; const d = m.pos.distanceTo(v.pos); if (d < bd) { bd = d; b = m; } } if (!b) continue;
    v.mkBy = b; b.fjob = { v, t: 0, T: 0, k: null }; if (v === PL.veh && WD.t > MK.say) { MK.say = WD.t + 30; HUD.radio(Lx(MK_T.run)); }
  }
}
const _mkMan = updateMan; updateMan = function (u, dt) {
  if (u.mech === undefined && u.m && u.medic !== undefined && !u.isPlayer) { u.mech = !u.medic && (u.hid || u.id) % 13 === 6 && (u.weapon === 'ak' || u.weapon === 'svd'); if (u.mech) mkMark(u); }
  const J = u.fjob; if (!J) return _mkMan(u, dt); const v = J.v, end = () => { u.fjob = null; if (v.mkBy === u) v.mkBy = null; };
  if (!wdBot(u) || u.kb || u.mjob || u.bnF > 0 || !UNITS.includes(v) || !v.alive || Math.abs(v.speed || 0) > 1.5 || u.ai.target && !J.T || u.hitT < 0.5 || (J.t += dt) > (J.T ? 150 : 30)) { end(); return _mkMan(u, dt); }
  u.hitT = (u.hitT ?? 99) + dt; const g = cgGap(v, u.pos), near = camera.position.distanceToSquared(u.pos) < 4e4;
  if (g > 1.3) { walkTo(u, v.pos.x, v.pos.z, 4.4, dt); u.crouch = false; u.yaw = angLerp(u.yaw, u.moveYaw || 0, Math.min(1, dt * 8)); }
  else {
    u.spd = 0; u.crouch = true; const c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = u.pos.x - v.pos.x, dz = u.pos.z - v.pos.z, z = clamp(dx * s + dz * c, -v.m.half.z, v.m.half.z); u.yaw = angLerp(u.yaw, Math.atan2(u.pos.x - (v.pos.x + s * z), u.pos.z - (v.pos.z + c * z)), Math.min(1, dt * 8));   // he faces the hull beside him
    if (!J.k) { const q = mkBad(v).find(q => q[0] !== 'hull' && (q[1] >= 0.5)); if (!q) { if (v === PL.veh) HUD.radio(Lx(MK_T.fin)); end(); return _mkMan(u, dt); } J.k = q[0]; J.e = 0; } J.T += dt; J.e += dt;
    if (near && Math.floor(J.T / 0.7) !== Math.floor((J.T - dt) / 0.7)) SND.clank(u.pos); if (J.e >= (MK.time[J.k] || 10) * 1.15) { mkDo(v, J.k); J.k = null; }
  }
  u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.root.visible = true;
  if (near) { animSoldier(u.m, dt, u.spd, u.crouch, -0.2, false, false); if (g <= 1.3 && u.m.arms) { const b = Math.abs(Math.sin(J.T * 4.5)); u.m.arms[0].sh.rotation.set(1.0, 0, 0.15); u.m.arms[0].el.rotation.set(0.6, 0, 0); u.m.arms[1].sh.rotation.set(0.8 + b * 0.9, 0, -0.15); u.m.arms[1].el.rotation.set(0.5 + b * 0.6, 0, 0); } }
};
const _mkUnits = updateUnits; updateUnits = function (dt) { _mkUnits(dt); if ((MK.ai -= dt) <= 0) { MK.ai = 1; if (!MP.client) mkCrew(); } for (const u of UNITS) if (u.mkBy && u.mkBy.fjob?.v !== u) u.mkBy = null; };
