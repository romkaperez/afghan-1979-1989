'use strict';
// ======================= CHEAT CODES =======================
// The key left of 1 (~, Ё) opens a line to type a code in: day or night. In the big war the clock jumps and runs on; on
// the other maps the hour stands still. In a network game only the host's codes work, and his guests see the same sky.
const CHEAT = { hold: null, snow: 1 };
const CHEAT_WORDS = { day: 'day', 'день': 'day', ltym: 'day', 'вфн': 'day', night: 'night', 'ночь': 'night', 'ніч': 'night', yjxm: 'night', 'тшпре': 'night', ysx: 'night' };
const cheatIn = document.createElement('input');
cheatIn.maxLength = 12; cheatIn.autocomplete = 'off'; cheatIn.spellcheck = false;
cheatIn.style.cssText = 'position:absolute;left:50%;top:26%;transform:translateX(-50%);width:11em;display:none;padding:6px 12px;background:rgba(20,18,14,.85);border:1px solid rgba(242,201,76,.5);border-radius:6px;color:#f2c94c;font:600 18px monospace;text-align:center;outline:none;z-index:20';
$('hud').appendChild(cheatIn);
function cheatShow(on) {
  cheatIn.value = ''; cheatIn.style.display = on ? 'block' : 'none';
  for (const k in KEY) KEY[k] = false;
  if (on) cheatIn.focus(); else cheatIn.blur();
}
const cheatOpen = () => cheatIn.style.display === 'block';
cheatIn.addEventListener('blur', () => { if (cheatOpen()) cheatShow(false); });
// ahead of the game's own keys: while the line is open they only type
addEventListener('keydown', e => {
  if (!cheatOpen()) { if (e.code === 'Backquote' && !e.repeat && GAME.state === 'play') { e.preventDefault(); e.stopImmediatePropagation(); cheatShow(true); } return; }
  if (e.code === 'Escape') { cheatShow(false); return; }
  e.stopImmediatePropagation();
  if (e.code === 'Backquote') { e.preventDefault(); cheatShow(false); }
  else if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); const w = cheatIn.value.trim().toLowerCase(); cheatShow(false); if (w) cheatRun(w); }
}, true);
function cheatRun(w) {
  const k = CHEAT_WORDS[w]; if (!k) { HUD.msg(tr('chNo')); return; }
  if (MP.client && netLive()) { HUD.msg(tr('chHost')); return; }
  setDayTime(k); if (MP.host && netLive()) NET.ev.push(['td', k === 'night' ? 1 : 0]);
  SND.click(); HUD.msg(tr(k === 'night' ? 'chNight' : 'chDay'));
}
function setDayTime(k) {
  if (!MISSION || !MAP) return;
  const night = k === 'night';
  if (MISSION.def.war) CYC.p = night ? 0.92 : 0.36;
  else {
    const own = !night && SUN_Y0() >= 0.3;   // by day most maps have their own light: back to it
    if (own) { CHEAT.hold = null; cycleStop(); return; }
    if (!CYC.on) { if (AT.snow) CHEAT.snow = AT.snow.material.uniforms.op.value; cycleStart(MAP); }
    CHEAT.hold = CYC.p = night ? 0 : 0.36;
  }
  CYC.envT = 0; CYC.tw = night ? 0 : 1;
}
const SUN_Y0 = () => { const s = AT.cur.sun; return s[1] / Math.hypot(s[0], s[1], s[2]); };
const _chCycle = cycleUpdate;
cycleUpdate = function (dt) {
  if (CHEAT.hold == null || !CYC.on) return _chCycle(dt);
  CYC.p = CHEAT.hold; CYC.next = 1e6; _chCycle(dt);
  if (AT.snow) AT.snow.material.uniforms.op.value = CHEAT.snow;   // the map's own snowfall goes on
};
const _chStop = cycleStop;
cycleStop = function () { CHEAT.hold = null; _chStop(); };

const CHEAT_STR = {
  ru: { chNo: 'Нет такого кода', chHost: 'Коды вводит только хозяин игры', chDay: 'Код принят: день', chNight: 'Код принят: ночь' },
  uk: { chNo: 'Немає такого коду', chHost: 'Коди вводить лише господар гри', chDay: 'Код прийнято: день', chNight: 'Код прийнято: ніч' },
  en: { chNo: 'No such code', chHost: 'Only the host can enter codes', chDay: 'Code accepted: day', chNight: 'Code accepted: night' },
};
