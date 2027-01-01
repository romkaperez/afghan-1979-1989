'use strict';
// ======================= THE ENEMY'S GENERAL =======================
// The enemy answers. When the player's side takes the lead, the other one sends its reserves sooner, brings its armour back faster, and
// gathers a counterattack: mortars first, then men and machines together at one point the player holds (the radio warns of it). And it learns:
// every victory makes the next battle harder by a step, every defeat easier, so battles stay in doubt. All of it is men, machines and
// orders: nobody shoots better than the difficulty says. The recruit's difficulty has none of this.
const GN = { m: null, p: 0, t: 0, at: 0, pt: null, tk0: null, lvl: 0, own: new Map(), base: { norm: 3, hard: 5 }, max: 10 };
const GN_T = {
  set: { ru: 'Враг подстраивается под твои победы', uk: 'Ворог підлаштовується під твої перемоги', en: 'The enemy adapts to your victories' }, on: { ru: 'Да', uk: 'Так', en: 'Yes' }, off: { ru: 'Нет', uk: 'Ні', en: 'No' },
  counter: { ru: 'Противник готовит контратаку на точку %! Возвращайся и держи её.', uk: 'Противник готує контратаку на точку %! Повертайся і тримай її.', en: 'The enemy is preparing a counterattack on point %! Go back and hold it.' },
  force: { ru: 'Сила врага', uk: 'Сила ворога', en: 'Enemy strength' }, why: { ru: 'растёт после побед, падает после поражений', uk: 'зростає після перемог, падає після поразок', en: 'grows after victories, falls after defeats' },
};
// (friends who all fight on one side meet the same general; with people on both sides there is none)
const gnOn = () => MISSION && !MP.client && CFG.adapt !== 'off' && CFG.diff !== 'easy' && !MISSION.def.tut && !MISSION.def.solo && !(typeof afOn === 'function' && afOn()) && !(MP.host && NET.conns.some(c => c.side && c.side !== PL.side));
const gnW = s => CFG['gnl_' + s] || 0;   // counted apart for each side
const gnLvl = (s = GAME.side) => clamp((GN.base[CFG.diff] ?? 3) + gnW(s), 0, GN.max);
function gnStart(M) {
  GN.m = M; GN.p = 0; GN.t = 0; GN.at = 100; GN.pt = null; GN.lvl = gnLvl(M.side); GN.own.clear(); const e = other(M.side);
  M.tickets[e] = Math.round(M.tickets[e] * (1 + 0.12 * GN.lvl)); GN.tk0 = Object.assign({}, M.tickets); for (const p of M.pts) GN.own.set(p, p.owner);
}
function gnCounter(M, e) {
  const mine = M.pts.filter(p => p.owner === M.side), B = MAP.bases[e]; if (!mine.length) return false;
  mine.sort((a, b) => Math.hypot(a.x - B.x, a.z - B.z) - Math.hypot(b.x - B.x, b.z - B.z)); const p = mine[0]; GN.pt = p;
  const men = UNITS.filter(u => u.kind === 'man' && u.side === e && u.alive && u.ai && !u.squad && !u.post && !u.inVeh && !u.evac).sort((a, b) => a.pos.distanceTo(p) - b.pos.distanceTo(p)).slice(0, 8 + Math.round(GN.lvl * 1.5));
  if (men.length < 4) return false; HUD.radio(Lx(GN_T.counter).replace('%', p.name)); callMortars(p, e, null, 5 + Math.min(5, GN.lvl));
  const go = u => { orderUnit(u); const A = u.ai; A.pt = p; A.bt = 75; if (u.kind === 'man') { A.mode = 'advance'; A.goal = V3(p.x + rand(-1, 1) * p.r * 0.6, 0, p.z + rand(-1, 1) * p.r * 0.6); A.home = A.goal.clone(); } };
  for (const u of men) go(u);
  for (const u of UNITS) if (u.kind === 'veh' && u.side === e && u.alive && u.crew && !u.player && !isAir(u) && u.cls !== 'static' && u.ai && u.ai.path && !(u.S && (u.S.arty || u.S.aa)) && !u.evac) u.ai.bt = 0;   // the armour takes new orders at once
  return true;
}
const _gnMis = updateMission;
updateMission = function (dt) {
  const M = MISSION; _gnMis(dt); if (!M || M !== MISSION || M.ended || !gnOn()) return; if (GN.m !== M) gnStart(M);
  if ((GN.t -= dt) > 0) return; GN.t = 1; const s = M.side, e = other(s), n = M.pts.length || 1, a = M.pts.filter(p => p.owner === s).length, b = M.pts.filter(p => p.owner === e).length;
  const lead = M.tickets[s] / GN.tk0[s] - M.tickets[e] / GN.tk0[e]; GN.p = clamp(lead * 3 + (a - b) / n * 0.6 + GN.lvl * 0.1, 0, 1.5);
  if (GN.p > 0) for (const q of M.slots[e]) if (!q.u || !q.u.alive) q.t -= GN.p;   // a machine that was lost is replaced sooner
  if (M.def.war) return;   // the big war has its own staff
  M.waveT[e] -= GN.p * 0.7; const F = M.def.force[e].inf, cap = F + Math.min(12, Math.round(F * 0.4 * GN.p));
  if ((GN.wt = (GN.wt || 0) - 1) <= 0) { GN.wt = 12; const live = UNITS.filter(u => u.kind === 'man' && u.alive && u.side === e && !u.isPlayer).length; if (live >= F && live < cap) spawnSquad(e, Math.min(5, cap - live)); }
  if ((GN.at -= 0.5 + GN.p) <= 0) GN.at = gnCounter(M, e) ? 110 : 30;
};
const _gnEnd = endMission;
endMission = function (win, why) {
  const was = GAME.state, M = MISSION, on = M && GN.m === M && gnOn() && !M.cheat; _gnEnd(win, why); if (!on || GAME.state !== 'end' || was === 'end') return;
  const b = GN.base[CFG.diff] ?? 3; CFG['gnl_' + M.side] = clamp(gnW(M.side) + (win ? 1 : -1), -b, GN.max - b); saveCfg(); $('eStats').textContent += ` · ${Lx(GN_T.force)}: ${GN.lvl} → ${gnLvl(M.side)}`;
};
const _gnCheat = cheatRun; cheatRun = function (...a) { if (MISSION) MISSION.cheat = true; return _gnCheat(...a); };   // a victory by cheats teaches the enemy nothing
const _gnBrief = briefing; briefing = function (d) { _gnBrief(d); if (CFG.adapt !== 'off' && CFG.diff !== 'easy') { const e = document.createElement('div'); e.style.cssText = 'margin-top:10px;color:#e3c27a;font-size:14px'; e.textContent = `${Lx(GN_T.force)}: ${gnLvl()} / ${GN.max} (${Lx(GN_T.why)})`; $('bText').appendChild(e); } };
{ const d = document.createElement('div'); d.className = 'opt'; const lab = document.createElement('label'), row = document.createElement('div'); row.className = 'row'; row.id = 'sAdapt'; d.append(lab, row); $('sDiff').parentNode.after(d);
  const put = () => { lab.textContent = Lx(GN_T.set); for (const e of row.children) { e.textContent = Lx(GN_T[e.dataset.v]); e.classList.toggle('on', e.dataset.v === (CFG.adapt || 'on')); } };
  for (const v of ['on', 'off']) { const e = document.createElement('button'); e.dataset.v = v; e.onclick = () => { CFG.adapt = v; saveCfg(); put(); }; row.appendChild(e); } const _i = i18n; i18n = function () { _i(); put(); }; put(); }
