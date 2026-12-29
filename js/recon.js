'use strict';
// ======================= RECONNAISSANCE AIRCRAFT AND THE MAP OF PHOTOGRAPHS =======================
// Two for each side: the MiG-21R and the MiG-25RB, the RF-4C and the SR-71. The cameras under the belly work by themselves: the
// ground below is photographed square by square (the game itself seen straight from above), and the squares make up a map that can
// be zoomed; where nobody flew it stays empty. Enemies under the cameras are noted, LMB passes them on to our troops.
const RC = { T: 512, px: CFG.gfx === 'low' ? 512 : 768, tiles: new Map(), q: null, busy: null, con: new Map(), on: false, z: 0.2, cx: 0, cz: 0, l: false, r: false, scan: 0, shot: 0, rep: 0, strike: 0, hot: [], n: 0, draw: 0 };
const RC_KEEP = 240, RC_AGAIN = 90;   // seconds a contact stays on the photographs; when a square is worth another picture

// ---- the aircraft ----
BSKIN.habu = panelSkin(0x15171b, 'rgba(70,76,88,.35)', 0.62, 0.25); BSKIN.habuD = linMat(new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.8, metalness: 0.2 }));
const RC_LENS = linMat(new THREE.MeshStandardMaterial({ color: 0x16243a, roughness: 0.08, metalness: 0.7 }));
// SR-71: a flat body with sharp chines, a delta wing, round nacelles with spikes in the middle of it, two fins leaning inwards
function buildSR71() {
  const root = new THREE.Group(), b = grp(root), W = BSKIN.habu, z0 = -16.4, L = 32.6;
  const fn = t => { const n = clamp(t / 0.34, 0, 1), k = Math.max(0, (t - 0.6) / 0.4), e = Math.sin(n * Math.PI / 2); return [Math.max(0.03, 0.86 * e ** 0.8 * (1 - 0.94 * k ** 1.6)), Math.max(0.03, 0.84 * e ** 0.8 * (1 - 0.94 * k ** 1.6)), lerp(-0.1, 0.1, n)]; };
  b.add(new THREE.Mesh(hullGeo(z0, L, fn, 28, 56), W));
  for (const s of [-1, 1]) {
    part(b, foilGeo([[0.05, -16.0, 24, 0.16], [0.75, -13.2, 21, 0.3], [1.35, -9.2, 17, 0.26], [1.75, -4.6, 13, 0.14]], s), W, 0, -0.06, 0);   // the chine
    part(b, foilGeo([[0.1, -2.6, 15.6, 0.5], [1.0, -1.4, 14.4, 0.5], [4.6, 4.4, 8.4, 0.36], [7.6, 9.1, 3.6, 0.2], [8.4, 10.9, 1.3, 0.1]], s), W, 0, 0, 0);
    const nac = loftGeo(-1.8, 12.4, t => { const r = t < 0.2 ? lerp(0.74, 0.92, t / 0.2) : t < 0.72 ? 0.92 : lerp(0.92, 0.72, (t - 0.72) / 0.28); return [r, r, 0]; }, 26, 24); part(b, nac, W, s * 4.35, 0.05, 0);
    tubeZ(b, 0.7, 0.05, M.black, s * 4.35, 0.05, -1.83, 26); part(b, new THREE.ConeGeometry(0.42, 2.0, 22), BSKIN.habuD, s * 4.35, 0.05, -2.3, -Math.PI / 2);
    tubeZ(b, 0.66, 0.1, M.black, s * 4.35, 0.05, 10.62, 24);
    part(b, finFoil([[0, 6.2, 4.6, 0.3], [2.7, 8.6, 2.3, 0.14]]), W, s * 4.35, 0.75, 0, 0, 0, s * 0.26);
    decal(b, M.mark, s * 5.9, 0.25, 9.4, 1.1, -Math.PI / 2);
    for (const z of [-9.6, -7.9]) part(b, BOX(0.4, 0.03, 0.55), RC_LENS, s * 0.62, -0.36, z);   // the camera windows
  }
  for (const [z, l] of [[-11.6, 1.25], [-9.7, 1.0]]) { const c = new THREE.SphereGeometry(1, 16, 10, 0, 6.2832, 0, Math.PI / 2); c.scale(0.42, 0.34, l); part(b, c, M.glass, 0, 0.5, z); }
  part(b, new THREE.ConeGeometry(0.03, 1.3, 8), M.steel, 0, -0.1, -17.0, -Math.PI / 2);
  bake(b);
  return { root, flameK: 1.5, muz: mark(b, 'muzzle', 0, -1, -8), half: V3(8.4, 1.5, 16.2), cy: 0.2, eye: V3(0, 0.98, -11.5), nozzles: [[-4.35, 0.05, 10.8], [4.35, 0.05, 10.8]] };
}
// the cameras of the others: a pod under the MiG-21R, glazed windows in the noses of the MiG-25RB and the RF-4C
function rcCams(t, m) {
  const g = grp(m.root.children[0]);
  if (t === 'mig21r') { const p = loftGeo(-2.6, 5.4, k => { const r = 0.3 * Math.min(1, Math.sin(Math.min(k * 4, 1) * 1.57), Math.sin(Math.min((1 - k) * 3, 1) * 1.57)) + 0.01; return [r, r, 0]; }, 18, 20); part(g, p, M.silver, 0, -1.02, 0); part(g, BOX(0.09, 0.4, 2.2), M.silver, 0, -0.66, 0.2); for (const z of [-1.5, -0.7, 0.1]) part(g, BOX(0.3, 0.05, 0.4), RC_LENS, 0, -1.31, z); for (const s of [-1, 1]) part(g, BOX(0.04, 0.2, 0.4), RC_LENS, s * 0.29, -1.02, -1.1); }
  else { const [y, z, w, x] = t === 'mig25r' ? [-0.6, -7.2, 0.62, 0.55] : [-0.62, -7.4, 0.5, 0.52]; for (let i = 0; i < 3; i++) part(g, BOX(w, 0.05, 0.42), RC_LENS, 0, y, z + i * 0.62); part(g, BOX(w + 0.14, 0.04, 2.1), M.steel, 0, y + 0.03, z + 0.62); for (const s of [-1, 1]) part(g, BOX(0.05, 0.26, 0.4), RC_LENS, s * x, y + 0.42, z + 0.5); }
  bake(g); for (const o of g.children) o.castShadow = false; return m;
}
for (const [t, base, side, S] of [['mig21r', 'mig21', 'sov', { aam: 2 }], ['mig25r', 'mig25', 'sov', { aam: 0 }], ['rf4', 'f4', 'muj', { aam: 0 }], ['sr71', '', 'muj', 0]]) {
  if (base) {
    const B = VSPEC[base]; VSPEC[t] = Object.assign({}, B, { gun: undefined, rockets: 0, bombs: 0, rad: 0, radK: undefined, fighter: false, recon: true, build: () => rcCams(t, B.build()) }, S);
    for (const T of [GEAR, ENG]) if (T[base]) T[t] = T[base]; COCKPITS[t] = COCKPITS[base];
  } else {
    VSPEC[t] = { cls: 'plane', arm: 0, hp: 520, build: buildSR71, aam: 0, vmax: 980, maxV: 480, ptr: 0.42, rollR: 1.8, mach: 1, high: true, recon: true };
    GEAR[t] = { H: 2.5, n: -8.6, m: [2.6, 2.4], r: 0.4, w: 2 }; ENG[t] = Object.assign({}, ENG.mig25, { roar: [250, 1.6], ab: 1.7, R: 1700 }); AIR.seats[t] = [-11.6, -9.7];
    COCKPITS[t] = () => buildFighterCockpit(Object.assign({ vmax: CK_VM(t) }, CK_FIGHTERS.f4, { name: 'SR-71 BLACKBIRD', panel: 0x2a2c2e, frame: 0x1a1b1d, skin: 0x15171b, two: false }));
    const b = VSPEC[t].build; VSPEC[t].build = () => { const m = b(); for (const o of m.root.children[0].children) if (o.material === M.glass) { o.material = AIR.canopy; o.castShadow = false; o.renderOrder = 1; } try { return detApply(t, m); } catch (e) { console.error('detail ' + t, e); return m; } };
  }
  const V = VEH_CHOICE[side], i = V.findIndex(q => VSPEC[q] && VSPEC[q].high); V.splice(i < 0 ? V.length : i, 0, t);
}
for (const [l, o] of Object.entries({
  ru: { cRecon: 'Мышь — курс · W/S газ · Shift форсаж · A/D крен · ЛКМ передать цели · Б карта снимков · F ловушки · C обзор', veh_mig21r: 'МиГ-21Р (разведчик)', veh_mig25r: 'МиГ-25РБ (разведчик)', veh_rf4: 'RF-4C «Фантом» (разведчик)', veh_sr71: 'SR-71 «Чёрный дрозд» (разведчик)' },
  uk: { cRecon: 'Миша — курс · W/S газ · Shift форсаж · A/D крен · ЛКМ передати цілі · Б карта знімків · F пастки · C огляд', veh_mig21r: 'МіГ-21Р (розвідник)', veh_mig25r: 'МіГ-25РБ (розвідник)', veh_rf4: 'RF-4C «Фантом» (розвідник)', veh_sr71: 'SR-71 «Чорний дрізд» (розвідник)' },
  en: { cRecon: 'Mouse — heading · W/S throttle · Shift afterburner · A/D roll · LMB report targets · comma key photo map · F flares · C look around', veh_mig21r: 'MiG-21R (reconnaissance)', veh_mig25r: 'MiG-25RB (reconnaissance)', veh_rf4: 'RF-4C Phantom (reconnaissance)', veh_sr71: 'SR-71 Blackbird (reconnaissance)' } })) Object.assign(STR[l], o);

// ---- taking the pictures ----
const rcPlane = () => { const u = PL.veh; return u && u.alive && u.S.recon && !u.onGear && GAME.state === 'play' && PL.body && PL.body.alive ? u : null; };
const rcAlt = u => u.pos.y - heightAt(u.pos.x, u.pos.z), rcR = u => clamp(rcAlt(u) * 0.9, 420, 1000), rcKey = (i, j) => i * 1000 + j;
const rcAgo = t => Math.max(0, Math.round((GAME.t || 0) - t));
function rcNext(u) {   // the square nearest to the point under the aircraft that has no fresh picture
  const T = RC.T, R = rcR(u), a = rcAlt(u); if (a < 90 || Math.abs(u.roll) > 1.1) return null; const px = u.pos.x + u.vel.x * 0.4, pz = u.pos.z + u.vel.z * 0.4, n = Math.ceil(R / T), I = Math.floor(px / T), J = Math.floor(pz / T); let b = null, bd = 1e9;
  for (let i = I - n; i <= I + n; i++) for (let j = J - n; j <= J + n; j++) {
    const x = (i + 0.5) * T, z = (j + 0.5) * T; if (Math.max(Math.abs(x), Math.abs(z)) > WORLD.play + T * 0.5) continue; const d = Math.hypot(x - px, z - pz); if (d > R || d >= bd) continue;
    const o = RC.tiles.get(rcKey(i, j)); if (o && rcAgo(o.t) < RC_AGAIN) continue; b = { i, j, x, z }; bd = d;
  }
  return b;
}
const rcCam = new THREE.OrthographicCamera(-256, 256, 256, -256, 1, 3000); rcCam.up.set(0, 0, -1);
function rcShoot(q) {
  const gl = renderer.getContext(), N = RC.px, T = RC.T; if (!gl.fenceSync) return;
  if (!RC.rt) { RC.rt = new THREE.WebGLRenderTarget(N, N, { format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding, stencilBuffer: true }); RC.rt.texture.encoding = THREE.sRGBEncoding; RC.pbo = gl.createBuffer(); RC.buf = new Uint8Array(N * N * 4); }
  let h = -1e9; for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) h = Math.max(h, heightAt(q.x + (a / 8 - 0.5) * T, q.z + (b / 8 - 0.5) * T));
  rcCam.position.set(q.x, h + 300, q.z); rcCam.lookAt(q.x, h, q.z); rcCam.updateMatrixWorld();
  const hid = [], f = scene.fog, sv = [f.density, renderer.toneMappingExposure, hemi.intensity, renderer.shadowMap.needsUpdate, scene.autoUpdate, EF.mirOn.value];
  for (const o of [sky, AT.clouds, CYC.stars, CYC.rain, VIEW.root, PL.veh && PL.veh.root]) if (o && o.visible) { o.visible = false; hid.push(o); }
  f.density = 0; FOGD.value = 0; const dark = 1 - Math.min(1, sun.intensity / 1.2); hemi.intensity = Math.max(hemi.intensity, 1.4 * dark); renderer.toneMappingExposure = Math.max(sv[1], 0.6); renderer.shadowMap.needsUpdate = false; scene.autoUpdate = false; EF.mirOn.value = 0;   // at night they drop flash bombs
  try {
    renderer.setRenderTarget(RC.rt); renderer.render(scene, rcCam);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, RC.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * N * 4, gl.STREAM_READ); gl.readPixels(0, 0, N, N, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
    RC.busy = { q, t: GAME.t || 0, s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), run: RC.run }; gl.flush();   // the picture is fetched some frames later, so that the game does not wait for it
  } finally { renderer.setRenderTarget(null); for (const o of hid) o.visible = true; f.density = FOGD.value = sv[0]; renderer.toneMappingExposure = sv[1]; hemi.intensity = sv[2]; renderer.shadowMap.needsUpdate = sv[3]; scene.autoUpdate = sv[4]; EF.mirOn.value = sv[5]; }
}
const rcCanvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
function rcFetch() {
  const gl = renderer.getContext(), B = RC.busy, N = RC.px, s = gl.clientWaitSync(B.s, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return; gl.deleteSync(B.s); RC.busy = null; if (s === gl.WAIT_FAILED || B.run !== RC.run) return;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, RC.pbo); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, RC.buf); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  const D = RC.buf; RC.buf = null; RC.wait = true;
  const done = (blob, small) => { RC.wait = false; if (B.run !== RC.run) { if (small.close) small.close(); return; } const k = rcKey(B.q.i, B.q.j), was = RC.tiles.get(k); if (was) rcDrop(was); else RC.n++; RC.tiles.set(k, { i: B.q.i, j: B.q.j, t: B.t, small, blob, img: null }); };
  if (RC.work === undefined) try { RC.work = new Worker(URL.createObjectURL(new Blob([`const rcDevelop = ${rcDevelop}; onmessage = async e => { const [D, N] = e.data; try { const [b, s] = await rcDevelop(D, N, n => new OffscreenCanvas(n, n)), i = s.transferToImageBitmap(); postMessage([D, b, i], [D.buffer, i]); } catch (x) { postMessage([D], [D.buffer]); } };`], { type: 'text/javascript' }))); } catch (e) { RC.work = null; }
  const here = E => rcDevelop(E, N, rcCanvas).then(([b, c]) => { RC.buf = E; done(b, c); }, () => { RC.buf = E; RC.wait = false; });
  if (!RC.work) return void here(D);
  RC.work.onmessage = e => { const [E, b, m] = e.data; if (!b) { RC.work = null; return here(E); } RC.buf = E; done(b, m); };
  RC.work.onerror = () => { RC.work = null; RC.wait = false; RC.buf = new Uint8Array(N * N * 4); };
  RC.work.postMessage([D, N], [D.buffer]);
}
// from the bytes of the picture to a small copy and a packed full one; runs in a thread of its own, so the game does not stop for it
async function rcDevelop(D, N, make) {
  for (let i = 3; i < D.length; i += 4) D[i] = 255;
  const a = make(N), b = make(N), c = make(128), x = b.getContext('2d'), y = c.getContext('2d'); a.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(D.buffer), N, N), 0, 0);
  x.setTransform(1, 0, 0, -1, 0, N); x.filter = 'saturate(.72) contrast(1.08)'; x.drawImage(a, 0, 0); y.imageSmoothingQuality = 'high'; y.drawImage(b, 0, 0, 128, 128);
  return [b.convertToBlob ? await b.convertToBlob({ type: 'image/jpeg', quality: 0.86 }) : await new Promise(r => b.toBlob(r, 'image/jpeg', 0.86)), c];
}
function rcDrop(o) { if (o.img) { o.img.close(); o.img = null; } RC.hot = RC.hot.filter(e => e !== o); if (o.small.close) o.small.close(); o.dead = true; }
function rcSharp(o) {   // the full picture of a square, unpacked only while it is looked at closely
  if (o.img) { RC.hot = RC.hot.filter(e => e !== o); RC.hot.push(o); return o.img; }
  if (o.blob && !o.load) { o.load = true; createImageBitmap(o.blob).then(b => { o.load = false; if (o.dead) return b.close(); o.img = b; RC.hot.push(o); while (RC.hot.length > 20) { const e = RC.hot.shift(); e.img.close(); e.img = null; } }, () => { o.load = false; }); }
  return null;
}
const _rcFrame = renderFrame; renderFrame = function (dt) {
  const had = RC.busy; if (had) rcFetch();   // before the frame is drawn: the queue of the graphics card is still short, there is nothing to wait for
  _rcFrame(dt); if (had) return;
  const u = rcPlane(), n = performance.now(); if (!u || RC.busy || RC.wait || !RC.buf && RC.rt || TH.on || n - RC.shot < 220) return; const q = rcNext(u); RC.shot = n; if (q) rcShoot(q);
};

// ---- who was seen under the cameras ----
function rcScan(u) {
  const R = rcR(u) * (0.55 + 0.45 * WVIS), a = rcAlt(u), t = GAME.t || 0; if (a < 40) return; let n = 0; const p = V3();
  const see = (k, x, y, z, kind, m) => { if (!RC.tiles.has(rcKey(Math.floor(x / RC.T), Math.floor(z / RC.T))) || Math.hypot(x - u.pos.x, z - u.pos.z) > R || !losClear(u.pos, p.set(x, y + 1.4, z))) return; let c = RC.con.get(k); if (!c || t - c.t > 45) { c = { rep: false }; n++; } RC.con.set(k, Object.assign(c, { x, z, kind, n: m, t })); };
  for (const e of UNITS) if (e.alive && e.side !== u.side && e.side !== 'none' && !isAir(e) && !e.inVeh && !(e.kind === 'veh' && (vdAt(e.pos) || !e.crew && !e.player && !e.remote))) see(e, e.pos.x, e.pos.y, e.pos.z, e.kind === 'man' ? 'man' : 'veh', 1);
  if (WAR.on) for (const q of WAR.sq) if (!q.real && q.n > 0 && q.side !== u.side && q.side !== 'none') see(q, q.rx, heightAt(q.rx, q.rz), q.rz, q.truck && q.mv ? 'veh' : 'man', q.n);
  if (n) SND.beep(900, 0.04);
}
// the report: our troops know these places for a minute, the guns and the aircraft go for them
function rcTell(side, L) {
  const t = (GAME.t || 0) + 60, near = (x, z, r) => { for (let i = 0; i + 1 < L.length; i += 2) if ((L[i] - x) ** 2 + (L[i + 1] - z) ** 2 < r * r) return true; return false; };
  for (const e of UNITS) if (e.alive && e.side !== side && e.side !== 'none' && !isAir(e) && near(e.pos.x, e.pos.z, 45)) { e.recT = t; e.recS = side; if (side === PL.side) e.spotT = 15; }
  if (WAR.on) for (const q of WAR.sq) if (q.n > 0 && q.side !== side && near(q.rx, q.rz, 60)) { q.recT = t; q.recS = side; if (side === PL.side) q.seenT = t; }
}
function rcReport() {
  const t = GAME.t || 0, N = [...RC.con.values()].filter(c => !c.rep && t - c.t < 60); if (!N.length) { HUD.msg(Lx({ ru: 'Новых целей на снимках нет', uk: 'Нових цілей на знімках немає', en: 'No new targets on the photographs' })); SND.beep(420, 0.06); return; }
  let men = 0, veh = 0; const L = []; for (const c of N) { c.rep = true; if (c.kind === 'veh') veh++; else men += c.n; if (L.length < 240) L.push(Math.round(c.x), Math.round(c.z)); }
  RC.rep += N.length; rcTell(PL.side, L); if (typeof netLive === 'function' && netLive()) NET.ev.push(['rc', PL.side, ...L]);
  SND.beep(1100, 0.06); HUD.radio(Lx({ ru: `Разведка передала цели: пехота ${men}, техника ${veh}`, uk: `Розвідка передала цілі: піхота ${men}, техніка ${veh}`, en: `Reconnaissance reports: ${men} infantry, ${veh} vehicles` }));
  if (MP.client || RC.strike > t) return;   // the battery in the rear fires at the thickest of them, never near our own men
  let b = null, bn = 0; for (const c of N) { let n = 0; for (const e of N) if ((e.x - c.x) ** 2 + (e.z - c.z) ** 2 < 3600) n += e.kind === 'veh' ? 4 : e.n; if (n <= bn || UNITS.some(m => m.alive && m.side === PL.side && !isAir(m) && Math.hypot(m.pos.x - c.x, m.pos.z - c.z) < 160) || WAR.on && WAR.sq.some(q => q.n > 0 && q.side === PL.side && Math.hypot(q.rx - c.x, q.rz - c.z) < 160)) continue; b = c; bn = n; }
  if (!b || bn < 3) return; RC.strike = t + 75; for (let i = 0; i < 8; i++) ARTY.q.push({ t: 7 + i * rand(0.5, 1.1), p: V3(b.x, heightAt(b.x, b.z), b.z) });
  HUD.radio(Lx({ ru: 'Артиллерия: цель принята, открываю огонь', uk: 'Артилерія: ціль прийнято, відкриваю вогонь', en: 'Artillery: target received, opening fire' }));
}
const _rcNet = netEvents; netEvents = function (list, c) {
  _rcNet(list, c); if (!NET.ready || !MISSION || !Array.isArray(list)) return;
  for (const e of list) if (Array.isArray(e) && e[0] === 'rc' && (e[1] === 'sov' || e[1] === 'muj')) { const L = e.slice(2, 242).map(Number); if (L.length % 2 || !L.every(isFinite)) continue; rcTell(e[1], L); if (e[1] === PL.side) HUD.radio(Lx({ ru: 'Разведка передала цели, они на карте', uk: 'Розвідка передала цілі, вони на карті', en: 'Reconnaissance reports targets, they are on the map' })); if (c) NET.rel.push([c, e]); }
};
const _rcFight = warFight; warFight = function (dt) { _rcFight(dt); const t = GAME.t || 0; for (const q of WAR.sq) if (q.recT > t) q.sp |= q.recS === 'sov' ? 1 : 2; };

// ---- the map of photographs ----
const rcEl = document.createElement('canvas'); rcEl.id = 'rcmap'; rcEl.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:none;border:2px solid rgba(230,225,205,.5);background:#15140f;pointer-events:none;z-index:6'; $('hud').appendChild(rcEl);
const rcBox = document.createElement('div'); rcBox.style.cssText = 'position:absolute;left:50%;top:112px;transform:translateX(-50%);display:none;padding:5px 14px;background:rgba(20,17,12,.62);border:1px solid rgba(242,201,76,.35);color:#eee6d0;font:600 14px sans-serif;white-space:nowrap;pointer-events:none'; $('hud').appendChild(rcBox);
function rcOpen(on) {
  if (RC.on === on) return; RC.on = on; rcEl.style.display = on ? 'block' : 'none'; SND.click(); if (!on) return;
  const p = PL.veh ? PL.veh.pos : PL.body.pos; RC.cx = p.x; RC.cz = p.z; RC.l = RC.r = true; RC.draw = 0; if (BN.on) bnSet(false); PL.callMap = PL.evacMap = null; PL.artyMap = false;
  rcEl.width = Math.round(Math.min(1500, innerWidth * 0.88)); rcEl.height = Math.round(innerHeight * 0.84);
}
const rcMin = () => Math.min(rcEl.width, rcEl.height) / (WORLD.play * 2.1);
function rcDraw() {
  const x = rcEl.getContext('2d'), W = rcEl.width, H = rcEl.height, z = RC.z, T = RC.T, S = T * z, X = v => W / 2 + (v - RC.cx) * z, Y = v => H / 2 + (v - RC.cz) * z, t = GAME.t || 0; x.fillStyle = '#15140f'; x.fillRect(0, 0, W, H);
  const step = [256, 512, 1024, 2048, 4096].find(s => s * z > 56) || 4096; x.strokeStyle = 'rgba(230,225,205,.09)'; x.lineWidth = 1; x.beginPath();
  for (let a = Math.ceil((RC.cx - W / 2 / z) / step) * step; X(a) < W; a += step) { x.moveTo(X(a), 0); x.lineTo(X(a), H); } for (let a = Math.ceil((RC.cz - H / 2 / z) / step) * step; Y(a) < H; a += step) { x.moveTo(0, Y(a)); x.lineTo(W, Y(a)); } x.stroke();
  x.imageSmoothingQuality = 'high'; let here = null;
  for (const o of RC.tiles.values()) {
    const px = Math.floor(X(o.i * T)), py = Math.floor(Y(o.j * T)), ex = Math.floor(X((o.i + 1) * T)), ey = Math.floor(Y((o.j + 1) * T)); if (ex < 0 || ey < 0 || px > W || py > H) continue;
    x.drawImage(S > 150 && rcSharp(o) || o.small, px, py, ex - px, ey - py); if (S > 200) { x.strokeStyle = 'rgba(0,0,0,.28)'; x.strokeRect(px + 0.5, py + 0.5, ex - px, ey - py); }
    if (px <= W / 2 && ex > W / 2 && py <= H / 2 && ey > H / 2) here = o;
  }
  const text = (s, a, b, col, f = 13, al = 'center') => { x.font = `bold ${f}px sans-serif`; x.textAlign = al; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.75)'; x.strokeText(s, a, b); x.fillStyle = col; x.fillText(s, a, b); };
  if (MISSION) for (const p of MISSION.pts) { x.strokeStyle = p.owner === PL.side ? '#7fb2e0' : p.owner ? '#e05a45' : '#e6e1cd'; x.lineWidth = 2; x.beginPath(); x.arc(X(p.x), Y(p.z), Math.max(9, p.r * z), 0, 7); x.stroke(); text(p.name, X(p.x), Y(p.z) + 5, '#fff', 15); }
  x.fillStyle = '#7fb2e0'; for (const u of UNITS) if (u.alive && u.side === PL.side && !u.isPlayer && u !== PL.veh && !u.inVeh) { const r = u.kind === 'man' ? 2.5 : 4; x.fillRect(X(u.pos.x) - r, Y(u.pos.z) - r, r * 2, r * 2); }
  for (const [k, c] of RC.con) {   // enemies where the cameras saw them: they pale with time
    const a = t - c.t; if (a > RC_KEEP) { RC.con.delete(k); continue; } const px = X(c.x), py = Y(c.z), r = c.kind === 'veh' ? 9 : 7; if (px < 0 || py < 0 || px > W || py > H) continue; x.globalAlpha = 1 - 0.7 * a / RC_KEEP; x.strokeStyle = c.rep ? '#ff5a3c' : '#ffd24a'; x.lineWidth = 2; x.beginPath(); if (c.kind === 'veh') x.rect(px - r, py - r, r * 2, r * 2); else x.arc(px, py, r, 0, 7); x.stroke(); if (z > 0.25 && (c.n > 1 || c.kind === 'veh')) text(c.kind === 'veh' ? (k.type ? tr('veh_' + k.type) : tr('veh_zil')) : '×' + c.n, px, py - r - 4, x.strokeStyle, 12); x.globalAlpha = 1;
  }
  for (const m of markAll()) text('▼' + m.n, X(m.x), Y(m.z), m.own ? '#5fd3ff' : '#ff9b3d', 15);
  const V = PL.veh || PL.body; x.save(); x.translate(X(V.pos.x), Y(V.pos.z)); x.rotate(-heading()); x.fillStyle = '#fff'; x.strokeStyle = '#111'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -11); x.lineTo(7, 8); x.lineTo(0, 4); x.lineTo(-7, 8); x.closePath(); x.fill(); x.stroke(); x.restore();
  x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { x.moveTo(W / 2 + a * 5, H / 2 + b * 5); x.lineTo(W / 2 + a * 16, H / 2 + b * 16); } x.stroke();
  const s = here ? rcAgo(here.t) : 0; text(here ? Lx({ ru: 'снято ', uk: 'знято ', en: 'taken ' }) + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') + Lx({ ru: ' назад', uk: ' тому', en: ' ago' }) : Lx({ ru: 'снимка нет: здесь не пролетали', uk: 'знімка немає: тут не пролітали', en: 'no photograph: nobody flew here' }), W / 2, H / 2 + 36, here ? '#fff' : '#c9bfa2');
  const m = [50, 100, 200, 500, 1000, 2000, 5000].find(q => q * z > 70) || 5000; x.fillStyle = '#fff'; x.fillRect(18, H - 20, m * z, 3); text(m + ' ' + tr('u_m'), 18 + m * z / 2, H - 26, '#fff', 12);
  x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, 0, W, 26); text(Lx({ ru: `Карта из снимков (${RC.n}) · колесо — ближе и дальше · мышь — двигать · ЛКМ — метка · ПКМ — убрать · Б — закрыть`, uk: `Карта зі знімків (${RC.n}) · коліщатко — ближче й далі · миша — рухати · ЛКМ — мітка · ПКМ — прибрати · Б — закрити`, en: `Photo map (${RC.n}) · wheel: zoom · mouse: move · LMB: marker · RMB: remove · comma key: close` }), W / 2, 18, '#f2c94c', 13);
}

// ---- every frame ----
const _rcPlayer = updatePlayer; updatePlayer = function (dt) {
  const alive = PL.body && PL.body.alive, u = rcPlane(); if (RC.on && !alive) rcOpen(false);
  if (KEY.KeyM && MOUSE.wheel < 0 && !RC.on && markMode()) { KEY.KeyM = false; rcOpen(true); }
  if (RC.on) {
    if (MOUSE.wheel) RC.z = clamp(RC.z * 1.25 ** -clamp(MOUSE.wheel, -4, 4), rcMin(), 3); RC.z = Math.max(RC.z, rcMin()); RC.cx = clamp(RC.cx + MOUSE.dx / RC.z, -WORLD.play, WORLD.play); RC.cz = clamp(RC.cz + MOUSE.dy / RC.z, -WORLD.play, WORLD.play);
    const k = markSc(); if (MOUSE.l && !RC.l) markAdd(RC.cx, RC.cz); if (MOUSE.r && !RC.r) markDel(320 + RC.cx * k, 320 + RC.cz * k); RC.l = MOUSE.l; RC.r = MOUSE.r; MOUSE.dx = MOUSE.dy = 0; MOUSE.l = MOUSE.r = false;
  } else if (u && !KEY.KeyM && !PL.callMap && !PL.evacMap) { if (MOUSE.l && !RC.l) rcReport(); RC.l = MOUSE.l; } else RC.l = MOUSE.l;
  MOUSE.wheel = 0; _rcPlayer(dt);
  if (u && (RC.scan -= dt) <= 0) { RC.scan = 0.4; rcScan(u); let n = 0; for (const c of RC.con.values()) if (!c.rep && (GAME.t || 0) - c.t < 60) n++; const a = rcAlt(u); rcBox.innerHTML = '📷 ' + (a < 90 ? Lx({ ru: 'слишком низко для съёмки', uk: 'занизько для знімання', en: 'too low for the cameras' }) : Lx({ ru: 'снимков ', uk: 'знімків ', en: 'photographs ' }) + RC.n) + (n ? ` · <b style="color:#ffd24a">${Lx({ ru: 'новых целей ', uk: 'нових цілей ', en: 'new targets ' })}${n} — ${Lx({ ru: 'ЛКМ передать', uk: 'ЛКМ передати', en: 'LMB to report' })}</b>` : '') + ' · ' + Lx({ ru: 'Б — карта снимков', uk: 'Б — карта знімків', en: 'comma — photo map' }); }
  const s = u && !RC.on ? 'block' : 'none'; if (rcBox.style.display !== s) rcBox.style.display = s;
  if (RC.on && (RC.draw -= dt) <= 0) { RC.draw = 0.03; rcDraw(); }
};
const _rcKey = playerKey; playerKey = function (code) {
  if (code === 'Comma' && GAME.state === 'play' && PL.body && PL.body.alive) return rcOpen(!RC.on);
  if (RC.on && code === 'Escape') return rcOpen(false); return _rcKey(code);
};
const _rcClear = markClear; markClear = function () { _rcClear(); for (const o of RC.tiles.values()) rcDrop(o); RC.tiles.clear(); RC.con.clear(); RC.run = (RC.run || 0) + 1; RC.n = RC.rep = RC.strike = 0; if (RC.on) rcOpen(false); rcBox.style.display = 'none'; };
// the hints at the side: what the pilot of a reconnaissance aircraft can do
const _rcHints = trHints; trHints = function () {
  const V = PL.veh, L = _rcHints(); if (!V || !V.S.recon || V.onGear || PL.ride) return L; const K = L.filter(e => e[0] !== '1–5');
  K.unshift(['ЛКМ', Lx({ ru: 'передать войскам, где враги', uk: 'передати військам, де вороги', en: 'tell our troops where the enemies are' })], [Lx({ ru: 'Б', uk: 'Б', en: ',' }), Lx({ ru: 'карта из снимков, колесо приближает', uk: 'карта зі знімків, коліщатко наближає', en: 'the photo map, the wheel zooms' })]); return K.slice(0, 7);
};
