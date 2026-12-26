'use strict';
// ======================= BINOCULARS =======================
// Key 8 on foot (or riding on armour): the field glasses go up. RMB changes 8x and 15x, LMB reports what is near the
// crosshair: enemies there show on the map for a while, distant squads of the big war too. The range and the bearing are read
// at the bottom. Running, swimming, bandaging, another weapon or 8 again put them away.
const BN = { on: false, z: 0, fov: [9.5, 5], el: null, txt: null, l: false, r: false, used: false, t: 0, spot: 45 };
const BN_STR = {
  ru: { bnName: 'Бинокль', bnUp: 'Бинокль: ПКМ кратность · ЛКМ отметить врагов · 8 убрать', bnSpot: 'Замечено врагов: %', bnNone: 'Врагов в перекрестии нет', bnFar: 'далеко', bnMil: 'м' },
  uk: { bnName: 'Бінокль', bnUp: 'Бінокль: ПКМ кратність · ЛКМ позначити ворогів · 8 сховати', bnSpot: 'Помічено ворогів: %', bnNone: 'Ворогів у перехресті немає', bnFar: 'далеко', bnMil: 'м' },
  en: { bnName: 'Binoculars', bnUp: 'Binoculars: RMB zoom · LMB report enemies · 8 put away', bnSpot: 'Enemies spotted: %', bnNone: 'No enemies in the crosshair', bnFar: 'far', bnMil: 'm' },
};
{
  const e = BN.el = document.createElement('div'); e.id = 'binoc'; e.style.cssText = 'position:absolute;inset:0;display:none;pointer-events:none';
  let k = ''; for (let i = -6; i <= 6; i++) if (i) { const h = i % 2 ? 9 : 17; k += `<path d="M${800 + i * 40} ${450 - h}V${450 + h}"/>`; if (i < 4 && i > -4) k += `<path d="M${800 - (i % 2 ? 7 : 14)} ${450 + i * 40}h${i % 2 ? 14 : 28}"/>`; }
  e.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" style="position:absolute;inset:0;width:100%;height:100%"><defs><filter id="bnB"><feGaussianBlur stdDeviation="7"/></filter><mask id="bnM"><rect x="-400" y="-400" width="2400" height="1700" fill="#fff"/><g filter="url(#bnB)" fill="#000"><circle cx="620" cy="450" r="405"/><circle cx="980" cy="450" r="405"/></g></mask></defs><rect x="-400" y="-400" width="2400" height="1700" fill="#000" mask="url(#bnM)"/><g stroke="#10140c" stroke-width="2" fill="none" opacity=".85"><path d="M540 450H785M815 450H1060M800 310V435M800 465V600"/>${k}</g><circle cx="800" cy="450" r="2" fill="#10140c"/></svg>`;
  const t = BN.txt = document.createElement('div'); t.style.cssText = 'position:absolute;left:0;right:0;bottom:15%;text-align:center;font:700 17px monospace;color:#ffe9b0;text-shadow:0 0 4px #000,0 0 2px #000'; e.appendChild(t);
  $('hud').insertBefore(e, $('hud').firstChild);   // under the map and the messages
}
function bnSet(on) {
  if (BN.on === on) return; BN.on = on; $('obj').style.visibility = on ? 'hidden' : ''; BN.el.style.display = on ? 'block' : 'none'; VIEW.root && (VIEW.root.visible = !on);
  if (on) { BN.z = 0; BN.t = 0; BN.l = BN.r = true; HUD.msg(tr('bnUp')); } else { camera.fov = 70; camera.updateProjectionMatrix(); }
  SND.click();
}
// enemies within a few degrees of the crosshair with nothing in between
function bnSpot() {
  const c = camera.position, d = V3(0, 0, -1).applyEuler(camera.rotation), cs = Math.cos(BN.fov[BN.z] * Math.PI / 180 * 0.42), v = V3(); let n = 0;
  const sees = (x, y, z) => { v.set(x - c.x, y - c.y, z - c.z); const L = v.length(); return L < 6000 && v.dot(d) > cs * L && losClear(c, V3(x, y, z)); };
  for (const u of UNITS) if (u.alive && u.side !== PL.side && u.side !== 'none' && !u.inVeh && !(u.kind === 'veh' && !u.crew && !u.player && !u.remote)) { const p = unitCenter(u, V3()); if (sees(p.x, p.y, p.z)) { u.spotT = BN.spot; n++; } }
  const hit = castRay(c, d, 6000, PL.body), hq = hit && hit.sq;
  if (WAR.on) for (const q of WAR.sq) if (!q.real && q.n > 0 && q.side !== PL.side && (q === hq || sees(q.rx + (q.truck && q.mv ? Math.sin(q.yaw) * 1.9 : 0), heightAt(q.rx, q.rz) + 1.5, q.rz + (q.truck && q.mv ? Math.cos(q.yaw) * 1.9 : 0)))) { q.seenT = GAME.t + BN.spot; n += q.n; }
  HUD.msg(n ? tr('bnSpot').replace('%', n) : tr('bnNone')); SND.beep(n ? 1100 : 420, 0.06);
}
const _bnFoot = updateOnFoot;
updateOnFoot = function (dt, ...a) {
  if (BN.on && (ATGM.p || PL.swim || PL.bandT > 0 || PL.useT > 0 || (KEY.ShiftLeft || KEY.ShiftRight) && KEY.KeyW)) bnSet(false);
  if (!BN.on) return _bnFoot(dt, ...a);
  BN.used = true;
  const l = MOUSE.l, r = MOUSE.r, k = BN.fov[BN.z] / 70 * 1.3;
  MOUSE.l = MOUSE.r = false; MOUSE.dx *= k; MOUSE.dy *= k;   // the hands are busy: no shooting
  const sw = BN.z ? 1.5 : 1; PL.yaw += Math.sin(GAME.t * 1.1) * 0.00005 * sw; PL.pitch += Math.cos(GAME.t * 1.5) * 0.00004 * sw;
  _bnFoot(dt, ...a);
  MOUSE.l = l; MOUSE.r = r;
  if (r && !BN.r) { BN.z = 1 - BN.z; SND.click(); }
  camera.fov = BN.fov[BN.z]; camera.updateProjectionMatrix(); VIEW.root.visible = false; $('cross').style.display = 'none';
  if (l && !BN.l) bnSpot(); BN.l = l; BN.r = r;
  if ((BN.t -= dt) <= 0) {
    BN.t = 0.15; const h = castRay(camera.position, V3(0, 0, -1).applyEuler(camera.rotation), 6000, PL.body), g = ((-PL.yaw * 180 / Math.PI) % 360 + 360) % 360;
    BN.txt.textContent = `${BN.z ? 15 : 8}×  ·  ${h ? '≈ ' + Math.round(h.t / 10) * 10 + ' ' + tr('bnMil') : tr('bnFar')}  ·  ${String(Math.round(g) % 360).padStart(3, '0')}°`;
  }
};
const _bnPlayer = updatePlayer;
updatePlayer = function (dt) { BN.used = false; _bnPlayer(dt); if (BN.on && (!BN.used || !PL.body || !PL.body.alive)) bnSet(false); else if (BN.on) $('cross').style.display = 'none'; };
const _bnKey = playerKey;
playerKey = function (code) {
  if (code === 'Digit8' && GAME.state === 'play' && PL.body && PL.body.alive && !PL.veh && !(PL.ride && !PL.gunMode) && !ATGM.p) {
    if (!BN.on && (PL.swim || PL.bandT > 0)) return; return bnSet(!BN.on);
  }
  if (BN.on && (/^Digit[1-7]$/.test(code) || code === 'KeyR' || code === 'KeyG' || code === 'KeyH')) bnSet(false);
  _bnKey(code);
};
const _bnClear = clearWorld; clearWorld = function () { bnSet(false); _bnClear(); };
