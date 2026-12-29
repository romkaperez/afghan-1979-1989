'use strict';
// ======================= THE SWITCHES FOR THE CODES =======================
// Two switches in the settings: codes when you play alone, codes in a network game. In a network game the host's switch counts for
// everybody. What touches only yourself (god, ammo, speed, a machine) works on your own computer; what changes the battle for all
// (weather, the hour, the scale, kill, win, slow motion) a guest asks of the host.
const CHN = { on: false, t: 0, was: null };
const CHN_ALL = new Set(['day', 'night', 'rain', 'clear', 'fog', 'kill', 'win', 'slow']), chnShared = k => CHN_ALL.has(k) || k.startsWith('nk:');
const chnIds = new Set(Object.values(CHEAT_WORDS)), chnNet = () => MP.on && netLive();
const cheatOK = () => chnNet() ? MP.client ? CHN.on : CFG.cheatNet === 'on' : CFG.cheat !== 'off';
function chnOff() { for (const q of ['god', 'ammo', 'speed', 'jump', 'slow', 'call']) CHEAT[q] = false; CHEAT.v = null; }
function chnSend() { if (MP.host) for (const c of NET.conns) if (c.open) try { c.send({ k: 'cht', on: CFG.cheatNet === 'on', slow: CHEAT.slow }); } catch (e) {} }
// the host carries a shared code out: for himself (c is null) or for a guest
function chnDo(k, c) {
  const a = c && netAvatarOf(c), side = c ? c.side : PL.side, at = c ? a && a.pos : nkMe(), M = MISSION, K = M.nk;
  if (k === 'day' || k === 'night') { setDayTime(k); NET.ev.push(['td', k === 'night' ? 1 : 0]); }
  else if (k === 'rain' || k === 'clear' || k === 'fog') { cheatWeather(k); NET.ev.push(['cw', k]); }
  else if (k === 'slow') { CHEAT.slow = !CHEAT.slow; chnSend(); if (!c) return HUD.msg(tr('ch_slow') + ': ' + tr(CHEAT.slow ? 'chOn' : 'chOff')); }
  else if (k === 'win') M.tickets[other(side)] = 0;   // both sides see the end the usual way
  else if (k === 'kill') { if (!at) return; let n = 0; for (const u of UNITS.slice()) if (u.alive && u.side === other(side) && !u.inVeh && !u.isPlayer && !u.player && !u.remote && u.pos.distanceTo(at) < 400) { kill(u, a || PL.body, 'blast'); n++; } if (!c) return HUD.msg(tr('chKill').replace('%', n)); }   // the soldiers of the game, never another player
  else if (k.startsWith('nk:')) {
    if (!K) { if (!c) HUD.msg(tr('chNuke')); return; } if (!c) return cheatNuke(k.slice(3)); const q = k.slice(3);
    if (CHEAT_ESC[q]) { K.esc = CHEAT_ESC[q]; K.fin = false; } else if (q === 'ch') K.ch[side] += 3; else if (q === 'raid') { if (at) { const e = other(side); K.ch[e]++; nkLaunch(at.x, at.z, e); } } else if (q === 'end') K.esc = 100; else { K.esc = 0; K.fin = false; K.ch.sov = K.ch.muj = 0; }
  }
  if (!c) HUD.msg(tr('chOk'));
}
const _chnRun = cheatRun;
cheatRun = function (w) {
  const k = cheatWord(w); if (!k) { HUD.msg(tr('chNo')); return; }
  if (!cheatOK()) { HUD.msg(tr(chnNet() ? MP.client ? 'chOffHost' : 'chOffNet' : 'chOffSolo')); return; }
  if (!chnNet() || !chnShared(k)) return _chnRun(w);
  SND.click(); if (!MP.client) return chnDo(k, null);
  if (k.startsWith('nk:') && !MISSION.nk) { HUD.msg(tr('chNuke')); return; } NET.ev.push(['cq', k]); HUD.msg(tr('chOk'));
};
const _chnEvent = netEvent;
netEvent = function (e, c) {
  if (e[0] === 'cq') { if (c && MP.host && cheatOK() && GAME.state !== 'end' && chnIds.has(e[1]) && chnShared(e[1])) chnDo(e[1], c); return; }
  if (e[0] === 'cw') { if (!c && ['rain', 'clear', 'fog'].includes(e[1])) cheatWeather(e[1]); return; } return _chnEvent(e, c);
};
const _chnGuest = netGuestData;
netGuestData = function (d) {
  if (d.k !== 'cht') return _chnGuest(d); const was = CHN.on; CHN.on = !!d.on; if (GAME.state === 'play' && was !== CHN.on) HUD.msg(tr(CHN.on ? 'chNetOn' : 'chNetOff')); CHEAT.slow = CHN.on && !!d.slow;
};
const _chnSonic = updateSonic;
updateSonic = function (dt) {
  _chnSonic(dt); if (!MISSION) return; if (!cheatOK()) chnOff();   // switched off in the middle of a battle: everything stops at once
  if (MP.host && chnNet() && (performance.now() - CHN.t > 2000 || CHN.was !== CFG.cheatNet)) { if (CHN.was !== null && CHN.was !== CFG.cheatNet) HUD.msg(tr(cheatOK() ? 'chNetOn' : 'chNetOff')); CHN.was = CFG.cheatNet; CHN.t = performance.now(); chnSend(); }
};
const _chnReset = netReset; netReset = function (...a) { CHN.on = false; CHN.was = null; return _chnReset(...a); };
