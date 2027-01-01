'use strict';
// ======================= WHERE TO COME IN =======================
// The loadout screen has a small map: the player picks the point he wants to start at, before the battle and after every death. At a point his side
// holds he starts on the point itself, at a contested, neutral or enemy one some 300 m short of it on his own side. In the big war only points near
// the front can be picked. The choice lasts for the battle. Everything that looks for the front (frontSpawn, pickPoint, snPoint) is told the picked
// point while the player is being placed (SPT.use); machines are moved there afterwards, planes start from their airfield.
const SPT = { key: '', at: null, use: null, hit: [], k: 1, t: 0 };
const SPT_TX = {
  label: { ru: 'Где появиться', uk: 'Де з’явитися', en: 'Where to start' }, auto: { ru: 'Автоматически: где идёт бой', uk: 'Автоматично: де йде бій', en: 'Automatic: where the fighting is' },
  aut: { ru: 'Игра сама найдёт место у фронта. Нажми на точку, чтобы выбрать своё.', uk: 'Гра сама знайде місце біля фронту. Натисни на точку, щоб вибрати своє.', en: 'The game finds a place at the front. Click a point to choose your own.' },
  own: { ru: 'Точка % наша: появишься прямо на ней.', uk: 'Точка % наша: з’явишся просто на ній.', en: 'Point % is ours: you start right on it.' }, fight: { ru: 'За точку % идёт бой: появишься рядом, со своей стороны.', uk: 'За точку % йде бій: з’явишся поруч, зі свого боку.', en: 'Point % is being fought for: you start close by, on your own side.' },
  foe: { ru: 'Точка % у врага: появишься метрах в 300 от неё.', uk: 'Точка % у ворога: з’явишся метрів за 300 від неї.', en: 'Point % is the enemy’s: you start about 300 m short of it.' }, free: { ru: 'Точка % ничья: появишься метрах в 300 от неё.', uk: 'Точка % нічия: з’явишся метрів за 300 від неї.', en: 'Point % is nobody’s: you start about 300 m short of it.' },
  plane: { ru: 'Самолёт взлетает со своего аэродрома, точка для него не нужна.', uk: 'Літак злітає зі свого аеродрому, точка для нього не потрібна.', en: 'A plane starts from its own airfield and needs no point.' }, mine: { ru: 'Ты вернёшься к своей машине.', uk: 'Ти повернешся до своєї машини.', en: 'You return to your own machine.' },
  ride: { ru: 'Тебя повезут к точке %.', uk: 'Тебе повезуть до точки %.', en: 'You will be taken to point %.' },
};
const sptLive = () => MISSION && !MISSION.ended && GAME.mission && MISSION.def === GAME.mission && GAME.loadRespawn ? MISSION : null;
function sptPts() {   // the points of the chosen battle with their owners: as they are now, or as the battle will begin
  const d = GAME.mission, M = sptLive(), D = MAPS[d.map], out = []; if (!D || !D.points) return out;
  const xz = o => ({ x: o.x !== undefined ? o.x : D.road(o.z) + (o.dx || 0), z: o.z });
  if (M) for (const p of M.pts) out.push({ id: p.id, name: p.name, x: p.x, z: p.z, owner: p.owner, fight: p.contested }); else D.points.forEach((id, i) => { let o = null; for (const k of ['villages', 'posts', 'ruins', 'forts', 'quarters', 'trenches']) o = o || (D[k] || []).find(q => q.id === id); const q = o ? xz(o) : D.airfield ? { x: D.airfield.x + 50, z: D.airfield.z + 20 } : { x: 0, z: 0 }; out.push({ id, name: LETTERS[i], x: q.x, z: q.z, owner: d.own[i], fight: false }); });
  const s = GAME.side, b = D.bases[s], bz = b.z; for (const p of out) p.ok = !d.war || p.owner === s || p.fight || Math.abs(p.z - bz) < 5200 || out.some(o => o.owner === s && Math.hypot(o.x - p.x, o.z - p.z) < 5200);
  out.bases = { sov: xz(D.bases.sov), muj: xz(D.bases.muj) }; return out;
}
function sptGet() { const d = GAME.mission, k = d && d.id + GAME.side; if (SPT.key !== k) { SPT.key = k; SPT.at = null; } return SPT.at; }
function sptSet(id) { sptGet(); SPT.at = id; SND.click(); sptRender(); }

// ---- the picker ----
const sptBox = document.createElement('div'); sptBox.id = 'lSpt'; sptBox.innerHTML = '<label></label><div class="in"><canvas width="480" height="480"></canvas><div><div class="grid at"></div><div class="grid pts"></div><div class="tx"></div></div></div>'; document.querySelector('#mLoad .lcols').appendChild(sptBox);
{ const s = document.createElement('style'); s.textContent = `.lcols{grid-template-columns:320px 240px 220px 260px 250px}#lSpt canvas{width:250px;height:250px;display:block;border:1px solid #8a7a55;cursor:pointer;touch-action:manipulation!important}#lSpt .pts{display:grid;grid-template-columns:repeat(6,1fr);gap:3px;margin-top:4px}#lSpt .pts button{margin:0;padding:4px 0;text-align:center;font-weight:700}#lSpt .pts .o{color:#9cc8f0}#lSpt .pts .e{color:#f08a76}#lSpt .tx{font-size:13px;color:#c9bd98;margin-top:6px;line-height:1.35;min-height:3em}#lSpt.off canvas,#lSpt.off .grid{opacity:.4;pointer-events:none}
@media(max-width:1440px){.lcols{grid-template-columns:320px 240px 220px 260px}#lSpt{grid-column:1/-1;order:-1}#lSpt .in{display:flex;gap:16px}#lSpt canvas{width:200px;height:200px;flex-shrink:0}#lSpt .in>div{flex:1;max-width:420px}}body.tch #lSpt{grid-column:1/-1;order:-1}body.tch #lSpt .in{display:flex;gap:10px}body.tch #lSpt canvas{width:170px;height:170px;flex-shrink:0}body.tch #lSpt .in>div{flex:1}`; document.head.appendChild(s); }
const sptCan = sptBox.querySelector('canvas');
function sptDraw(P) {
  const d = GAME.mission, D = MAPS[d.map], x = sptCan.getContext('2d'), S = 480, R = S / 2, s = GAME.side; let m = 0; for (const p of P) m = Math.max(m, Math.abs(p.x), Math.abs(p.z)); const k = SPT.k = (R - 58) / (m || 1), edge = v => clamp(v, 14, S - 14), px = q => edge(R + q.x * k), pz = q => edge(R + q.z * k), r = P.length > 8 ? 17 : 25;
  const at = P.map(p => [px(p), pz(p)]); for (let n = 0; n < 30; n++) for (let i = 0; i < at.length; i++) for (let j = 0; j < i; j++) { const a = at[i], b = at[j], dx = a[0] - b[0] || 0.1, dy = a[1] - b[1], l = Math.hypot(dx, dy), w = (r * 2 + 5 - l) / 2; if (w > 0) { a[0] += dx / l * w; a[1] += dy / l * w; b[0] -= dx / l * w; b[1] -= dy / l * w; } }   // circles that would lie on one another move apart
  x.clearRect(0, 0, S, S); x.fillStyle = 'rgba(40,36,28,.8)'; x.fillRect(0, 0, S, S); const line = (f, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 120; i++) { const z = (i / 60 - 1) * R / k; x[i ? 'lineTo' : 'moveTo'](R + f(z) * k, R + z * k); } x.stroke(); };
  if (!D.dry) line(D.river, 'rgba(90,130,150,.75)', 4); line(D.road, 'rgba(200,185,150,.6)', 4); x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const q of ['sov', 'muj']) { const b = P.bases[q]; x.fillStyle = q === s ? '#7fb2e0' : '#e05a45'; x.fillRect(px(b) - 9, pz(b) - 9, 18, 18); }
  SPT.hit = []; for (const [i, p] of P.entries()) {
    const [X, Z] = at[i]; x.globalAlpha = p.ok ? 1 : 0.35; x.fillStyle = p.owner === s ? '#3f78ad' : p.owner ? '#b04432' : '#8d8568'; x.beginPath(); x.arc(X, Z, r, 0, 7); x.fill(); if (p.fight) { x.strokeStyle = '#ff9a3c'; x.lineWidth = 5; x.stroke(); }
    if (p.id === SPT.at) { x.strokeStyle = '#f2c94c'; x.lineWidth = 6; x.beginPath(); x.arc(X, Z, r + 6, 0, 7); x.stroke(); } x.fillStyle = '#fff'; x.font = `bold ${Math.round(r * 1.15)}px sans-serif`; x.fillText(p.name, X, Z + 1); x.globalAlpha = 1; if (p.ok) SPT.hit.push([X, Z, p.id]);
  }
}
function sptRender() {
  const d = GAME.mission, L = curLoad(), P = sptPts(), T = SPT_TX, V = VSPEC[L.veh], ride = L.role === 'ride' || L.role === 'snipe'; sptBox.style.display = P.length && !d.tut && !d.solo ? '' : 'none'; if (!P.length || d.tut || d.solo) return;
  sptGet(); if (SPT.at && !P.some(p => p.id === SPT.at && p.ok)) SPT.at = null; const c = P.find(p => p.id === SPT.at), plane = V && V.cls === 'plane' && !ride, off = plane || !!GAME.respOwn;
  sptBox.classList.toggle('off', off); sptBox.querySelector('label').textContent = Lx(T.label); const a = sptBox.querySelector('.at'), b = sptBox.querySelector('.pts'); a.innerHTML = b.innerHTML = ''; optBtn(a, Lx(T.auto), !c, () => sptSet(null));
  for (const p of P) optBtn(b, p.name, p === c, () => sptSet(p.id), !p.ok).classList.add(p.owner === GAME.side ? 'o' : p.owner ? 'e' : 'n');
  sptBox.querySelector('.tx').textContent = Lx(GAME.respOwn ? T.mine : plane ? T.plane : !c ? T.aut : ride && V && V.seats ? T.ride : c.fight ? T.fight : c.owner === GAME.side ? T.own : c.owner ? T.foe : T.free).replace('%', c ? c.name : ''); sptDraw(P);
}
sptCan.addEventListener('click', e => { const r = sptCan.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 480, z = (e.clientY - r.top) / r.height * 480; let b = null, bd = 44; for (const [X, Z, id] of SPT.hit) { const d = Math.hypot(X - x, Z - z); if (d < bd) { bd = d; b = id; } } if (b) sptSet(b === SPT.at ? null : b); });
{ const f = renderLoadout; renderLoadout = function () { f(); sptRender(); }; }
setInterval(() => { if (GAME.state === 'respawn' && sptBox.offsetParent && MISSION) guard('spawnpt', sptRender); }, 1000);   // the owners change while he chooses

// ---- the place itself ----
function sptSpot(side, p, kind) {   // kind: foot, car, gun (stands farther back), heli
  const b = MAP.bases[side], a0 = Math.atan2(b.x - p.x, b.z - p.z), sg = side === 'sov' ? 1 : -1, own = p.owner === side && !p.contested && p.cap * sg > 0.9, foot = kind === 'foot', E = other(side), W = WORLD.play - 100, add = kind === 'gun' ? 700 : kind === 'heli' ? 500 : 0;
  const foe = (x, z, R) => UNITS.some(u => u.alive && u.side === E && !isAir(u) && !u.inVeh && Math.hypot(u.pos.x - x, u.pos.z - z) < R) || WAR.on && WAR.sq.some(q => q.n > 0 && q.side === E && Math.hypot(q.x - x, q.z - z) < R + 40);
  for (let k = 0; k < 60; k++) {
    const d = own && foot ? p.r * rand(0.15, 0.9) + Math.max(0, k - 20) * 6 : p.r + add + (own ? rand(30, 90) : rand(230, 320)) + k * 7, a = a0 + rand(-1, 1) * (own ? 1.2 : 0.5) * (1 + k / 20), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d;
    if (Math.abs(x) > W || Math.abs(z) > W || swimDepthAt(x, z) > 0.3 || normalAt(x, z, _v1).y < (foot ? 0.78 : 0.88) || foe(x, z, k > 45 ? 50 : own ? 80 : 150)) continue;
    if (MISSION.pts.some(o => o !== p && o.owner === E && Math.hypot(o.x - x, o.z - z) < o.r + 120)) continue;
    if (kind !== 'heli' && (collideCircle(V3(x, heightAt(x, z), z), foot ? 0.7 : 4) || !foot && woodNear(x, z, 5).length)) continue;
    return { x, z, r: 0, to: own ? MISSION.pts.filter(o => o.owner !== side).sort((q, o) => Math.hypot(q.x - x, q.z - z) - Math.hypot(o.x - x, o.z - z))[0] || p : p };
  }
  return null;
}
{ const f = frontSpawn; frontSpawn = function (side) { const p = SPT.use; return p && side === MISSION.side && sptSpot(side, p, 'foot') || f(side); }; }
{ const f = pickPoint; pickPoint = function (side, from) { return SPT.use && side === MISSION.side ? SPT.use : f(side, from); }; }
{ const f = snPoint; snPoint = function (c) { return SPT.use || f(c); }; }
{ const f = spawnPlayerBattle; spawnPlayerBattle = function (L) {
  const M = MISSION, d = M.def, at = !d.tut && !d.solo && SPT.key === d.id + M.side ? M.pts.find(p => p.id === SPT.at) : null; if (!at) return f(L);
  SPT.use = at; let r; try { r = f(L); } finally { SPT.use = null; }
  const u = PL.veh; if (!u || !u.playerVeh || u.cls === 'plane') return r; const heli = u.cls === 'heli', q = sptSpot(M.side, at, heli ? 'heli' : u.S.arty || u.S.how ? 'gun' : 'car'); if (!q) return r;
  const y = heightAt(q.x, q.z), h = heli ? Math.max(25, u.pos.y - heightAt(u.pos.x, u.pos.z)) : 0; u.pos.set(q.x, y + h, q.z); u.yaw = Math.atan2(-(q.to.x - q.x), -(q.to.z - q.z)); if (!heli) placeVeh(u, 0); else u.root.position.copy(u.pos); u.ai.path = null;
  for (const m of UNITS) if (m.inVeh === u) m.pos.copy(u.pos); PL.body.pos.copy(u.pos); PL.yaw = PL.camYaw = u.yaw; return r;
}; }
