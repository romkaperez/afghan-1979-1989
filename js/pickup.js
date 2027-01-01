'use strict';
// ======================= WEAPONS FROM THE GROUND =======================
// The rifle of a dead man can be taken (hold E): his weapon with the rounds left in it, the player's own stays on the ground in its place and can be
// taken back. The same weapon as in the hands gives its rounds only. A grenade launcher or a missile goes to the second weapon.
const PK = { g: [] };
const pkKind = id => ({ ak74: 'ak74', aks74u: 'ak74', rpk: 'ak74', m16: 'm16', car15: 'm16', fal: 'm16', pkm: 'pkm', m60: 'm60', svd: 'svd', bur: 'svd', ks23: 'ks23', r870: 'r870' }[id] || 'ak');
function pkOf(u) {   // what this man had: decided once
  if (u.pkW) return u.pkW; const w = u.weapon, s = u.side === 'sov', r = ((u.hid || u.id || 1) * 7919) % 97 / 97, big = w === 'rpg' || w === 'stinger'; if (big) return u.pkW = { slot: w, id: w, mag: 1, res: r < 0.5 ? 1 : 2 };
  const id = { ak: s ? (r < 0.3 ? 'akm' : 'ak74') : 'm16', pkm: s ? 'pkm' : 'm60', svd: s ? 'svd' : 'bur', bur: s ? 'svd' : 'bur', sg: s ? 'ks23' : 'r870' }[w]; if (!id) return null; const S = WSPEC[id]; return u.pkW = { slot: 'pri', id, mag: Math.max(1, Math.round(S.mag * (0.3 + 0.7 * r))), res: S.mag * (1 + Math.floor(r * 7) % 3), sight: 'iron' };
}
const pkName = W => W.slot === 'pri' ? enText(WSPEC[W.id].name) : W.slot === 'stinger' ? (PL.side === 'sov' ? '«Стрела-2М»' : tr('w_stinger')) : tr('w_rpg');
function pkNear() {
  const B = PL.body; let b = null, bd = 1.8; for (const g of PK.g) { const d = Math.hypot(g.pos.x - B.pos.x, g.pos.z - B.pos.z); if (d < bd && Math.abs(g.pos.y - B.pos.y) < 1.4) { bd = d; b = { g, W: g.W }; } }
  for (const u of UNITS) { if (u.kind !== 'man' || u.alive || u.pkOff || u.inVeh || u === B || Math.abs(u.pos.x - B.pos.x) > 2 || Math.abs(u.pos.z - B.pos.z) > 2 || Math.abs(u.pos.y - B.pos.y) > 1.4 || dwIn(u)) continue; const d = Math.hypot(u.pos.x - B.pos.x, u.pos.z - B.pos.z); if (d < bd) { const W = pkOf(u); if (W) { bd = d; b = { u, W }; } } } if (b) b.d = bd; return b;
}
{ const f = nearestUse; nearestUse = function () {
  const b = f(), B = PL.body; if (!B || !B.alive || PL.veh || PL.ride || PL.armor || PL.swim || PL.chute || RAG.drag || CH.held || b && (b.kind !== 'mission' || b.d === undefined)) return b; const q = pkNear(); if (!q || b && b.d <= q.d) return b;
  const W = q.W, own = W.slot === 'pri' ? PL.weapons.pri && PL.weapons.pri.id === W.id : !!PL.weapons[W.slot]; return { kind: 'mission', d: q.d, time: own ? 0.35 : 0.6, label: Lx(own ? { ru: 'взять патроны', uk: 'взяти набої', en: 'take the rounds' } : { ru: 'взять', uk: 'взяти', en: 'take' }) + ': ' + pkName(W), done: () => pkTake(q) };
}; }
function pkTake(q) {
  const B = PL.body, W = q.W; if (!B.alive || q.u && q.u.pkOff || q.g && !PK.g.includes(q.g)) return; if (q.u) { q.u.pkOff = true; if (q.u.m.gun) q.u.m.gun.visible = false; } else pkDel(q.g); SND.clank(B.pos);
  if (W.slot !== 'pri') { const w = PL.weapons[W.slot]; if (w) w.res = Math.min(6, w.res + W.mag + W.res); else { const o = W.slot === 'rpg' ? 'stinger' : 'rpg'; if (PL.weapons[o]) { pkDrop({ slot: o, id: o, ...PL.weapons[o] }); delete PL.weapons[o]; } PL.weapons[W.slot] = { mag: W.mag, res: W.res }; } PL.w = W.slot; PL.switchT = 0.5; PL.reloadT = 0; PL.zoom = false; return; }
  const P = PL.weapons.pri, S = WSPEC[W.id]; if (P && P.id === W.id) { P.res = Math.min(Math.round(S.res * 1.3), P.res + W.mag + W.res); return; }
  if (P) pkDrop({ slot: 'pri', id: P.id, mag: P.mag, res: P.res, sight: PL.sight }); PL.weapons.pri = { id: W.id, mag: W.mag, res: W.res }; PL.sight = W.sight || 'iron'; PL.spdK = ((PL.char && PL.char.spd) || 1) * (S.spd || 1); B.weapon = S.ai || 'ak';
  PL.w = 'pri'; PL.reloadT = 0; PL.switchT = 0.6; PL.fireT = 0; PL.zoom = false; const see = VIEW.root.visible; setupViewModels(PL.side); VIEW.root.visible = see;
}
function pkDrop(W) {
  const B = PL.body, o = new THREE.Group(), g = gunModel(o, W.slot === 'pri' ? pkKind(W.id) : gunKind(PL.side, W.slot)); g.position.set(0, 0, 0); g.rotation.set(0, 0, Math.PI / 2 - 0.06); const a = PL.yaw + rand(-0.6, 0.6); o.position.set(B.pos.x - Math.sin(PL.yaw) * 0.45, B.pos.y + 0.05, B.pos.z - Math.cos(PL.yaw) * 0.45); o.rotation.y = a; bake(o); scene.add(o);
  PK.g.push({ W, pos: o.position, o }); if (PK.g.length > 16) pkDel(PK.g[0]);
}
function pkDel(g) { const i = PK.g.indexOf(g); if (i < 0) return; PK.g.splice(i, 1); scene.remove(g.o); }
{ const f = kill; kill = function (u, ...a) { const own = u === PL.body && u.alive && PL.weapons.pri; const r = f(u, ...a); if (own && !u.alive) { const P = PL.weapons.pri; u.pkW = { slot: 'pri', id: P.id, mag: P.mag, res: P.res, sight: PL.sight }; } return r; }; }   // one's own rifle waits where one fell
{ const f = clearWorld; clearWorld = function () { for (const g of PK.g.slice()) pkDel(g); f(); }; }
