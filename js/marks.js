'use strict';
// ======================= MAP MARKERS =======================
// Hold M: the big map gets a cursor (the mouse moves it). LMB pins a marker there, RMB takes away the one under the
// cursor (or the last one). Up to five of your own, numbered; they show on the minimap, on the big map and in the world
// with the distance. In a network game your side's players see each other's markers (in orange).
const MARK_MAX = 5;
const MARKS = { own: [], net: new Map(), on: false, l: false, r: false, els: [] };

function markMode() { return !!(KEY.KeyM && GAME.state === 'play' && PL.body && PL.body.alive && !PL.artyMap && !PL.callMap && !PL.evacMap && !(PL.veh && (PL.veh.S.arty || PL.veh.S.spg))); }
const markSc = () => 640 / (WORLD.play * 2.1);
function markSend() {
  if (typeof netLive !== 'function' || !netLive() || !NET.peer) return;
  const e = ['mk', NET.peer.id, PL.side]; for (const m of MARKS.own) e.push(Math.round(m.x), Math.round(m.z));
  NET.ev.push(e);
}
// someone's markers came (the host passes them on to the others)
function markNet(c, e) {
  if (!e[1] || (NET.peer && e[1] === NET.peer.id)) return;
  const list = []; for (let i = 3; i + 1 < e.length; i += 2) list.push({ x: +e[i], z: +e[i + 1] });
  MARKS.net.set(e[1], { side: e[2], list });
  if (c) NET.rel.push([c, e]);
}
function markAdd(x, z) {
  MARKS.own.push({ x, z }); if (MARKS.own.length > MARK_MAX) MARKS.own.shift();
  SND.click(); HUD.msg(tr('markSet').replace('%', MARKS.own.length)); markSend();
}
function markDel(cx, cy) {
  if (!MARKS.own.length) return;
  const sc = markSc(); let bi = MARKS.own.length - 1, bd = 25;
  MARKS.own.forEach((m, i) => { const d = Math.hypot(320 + m.x * sc - cx, 320 + m.z * sc - cy); if (d < bd) { bd = d; bi = i; } });
  MARKS.own.splice(bi, 1); SND.click(); HUD.msg(tr('markDel')); markSend();
}
// every frame: the cursor while M is held, and the markers in the world
const _markPlayer = updatePlayer;
updatePlayer = function (dt) {
  const on = markMode();
  if (on) {
    if (!MARKS.on) { const p = PL.veh ? PL.veh.pos : PL.body.pos, s = markSc(); PL.mapCur = { x: clamp(320 + p.x * s, 0, 640), y: clamp(320 + p.z * s, 0, 640) }; MARKS.l = MOUSE.l; MARKS.r = MOUSE.r; }
    PL.mapCur.x = clamp(PL.mapCur.x + MOUSE.dx * 0.8, 0, 640); PL.mapCur.y = clamp(PL.mapCur.y + MOUSE.dy * 0.8, 0, 640); MOUSE.dx = MOUSE.dy = 0;
    const L = MOUSE.l && !MARKS.l, R = MOUSE.r && !MARKS.r; MARKS.l = MOUSE.l; MARKS.r = MOUSE.r;
    const sc = markSc();
    if (L) markAdd((PL.mapCur.x - 320) / sc, (PL.mapCur.y - 320) / sc);
    if (R) markDel(PL.mapCur.x, PL.mapCur.y);
    MOUSE.l = MOUSE.r = false;   // the map has the buttons
  }
  MARKS.on = on;
  _markPlayer(dt);
};
function markAll() {
  const out = MARKS.own.map((m, i) => ({ x: m.x, z: m.z, n: String(i + 1), own: true }));
  for (const [, o] of MARKS.net) if (o.side === PL.side) o.list.forEach((m, i) => out.push({ x: m.x, z: m.z, n: String(i + 1), own: false }));
  return out;
}
// on the map (called inside drawMap, in its turned frame around P)
function markDrawMap(x, P, scale, R, big, h) {
  for (const m of markAll()) {
    let px = (m.x - P.x) * scale, pz = (m.z - P.z) * scale; const l = Math.hypot(px, pz);
    if (!big && l > R - 8) { px *= (R - 8) / l; pz *= (R - 8) / l; }
    const col = m.own ? '#5fd3ff' : '#ff9b3d', s = big ? 9 : 6;
    x.save(); x.translate(px, pz); x.rotate(-h);
    x.fillStyle = col; x.strokeStyle = '#111'; x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(-s * 0.7, -s * 1.3); x.arc(0, -s * 1.5, s * 0.75, Math.PI * 0.85, Math.PI * 0.15); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#111'; x.font = 'bold ' + (big ? 11 : 8) + 'px sans-serif'; x.textAlign = 'center'; x.fillText(m.n, 0, -s * 1.5 + (big ? 4 : 3));
    x.restore();
  }
}
// the header and the cursor on the big map while placing
function markDrawCursor(x, S, R) {
  if (!MARKS.on || !PL.mapCur) return;
  const c = PL.mapCur;
  x.strokeStyle = '#5fd3ff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(c.x - 12, c.y); x.lineTo(c.x - 3, c.y); x.moveTo(c.x + 3, c.y); x.lineTo(c.x + 12, c.y); x.moveTo(c.x, c.y - 12); x.lineTo(c.x, c.y - 3); x.moveTo(c.x, c.y + 3); x.lineTo(c.x, c.y + 12); x.stroke();
  const p = PL.veh ? PL.veh.pos : PL.body.pos, sc = markSc(), dd = Math.hypot((c.x - 320) / sc - p.x, (c.y - 320) / sc - p.z);
  x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'left'; x.fillText(dd.toFixed(0) + ' ' + tr('u_m'), c.x + 10, c.y - 10);
  x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 0, S, 24); x.fillStyle = '#5fd3ff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText(tr('markHint').replace('%', MARKS.own.length).replace('#', MARK_MAX), R, 16);
}
// in the world: a pin with its number and the distance (called with the objective's marker)
function markWorld() {
  const all = markAll(), hud = $('hud'), fpv = hud.classList.contains('fpv');
  while (MARKS.els.length < all.length) {
    const el = document.createElement('div'); el.style.cssText = 'position:absolute;display:none;transform:translate(-50%,-100%);text-align:center;font:bold 12px sans-serif;text-shadow:0 0 3px #000;pointer-events:none';
    hud.appendChild(el); MARKS.els.push(el);
  }
  MARKS.els.forEach((el, i) => {
    const m = all[i]; if (!m || fpv) { el.style.display = 'none'; return; }
    const p = V3(m.x, heightAt(m.x, m.z) + 2, m.z), s = toScreen(p);
    if (!s || s.off) { el.style.display = 'none'; return; }
    el.style.display = 'block'; el.style.left = s.x + 'px'; el.style.top = s.y + 'px'; el.style.color = m.own ? '#5fd3ff' : '#ff9b3d';
    el.textContent = '▼ ' + m.n + ' · ' + camera.position.distanceTo(p).toFixed(0) + ' ' + tr('u_m');
  });
}
function markClear() { MARKS.own.length = 0; MARKS.net.clear(); MARKS.on = false; for (const el of MARKS.els) el.style.display = 'none'; }

const MARK_STR = {
  ru: { markSet: 'Метка % поставлена', markDel: 'Метка убрана', markHint: 'ЛКМ — метка · ПКМ — убрать · меток %/#' },
  uk: { markSet: 'Мітку % поставлено', markDel: 'Мітку прибрано', markHint: 'ЛКМ — мітка · ПКМ — прибрати · міток %/#' },
  en: { markSet: 'Marker % placed', markDel: 'Marker removed', markHint: 'LMB — marker · RMB — remove · markers %/#' },
};
