'use strict';
// ======================= HEADLIGHTS =======================
// L in a vehicle or a helicopter switches its lights on and off: the lamp glass glows and a beam lights the road
// ahead (a helicopter's searchlight looks down in front of it). The AI drivers put theirs on at night and off when
// they fight. Only the few lit vehicles nearest the camera get a real light; the others just glow.
const HL = { pool: null, onMat: new THREE.MeshBasicMaterial({ color: 0xfff1c4 }), t: 0 };
// made on the first frame (the settings are read after this file): a fixed few, so the shaders never change in a fight
function lightPool() {
  HL.pool = [];
  for (let i = 0; i < (CFG.gfx === 'low' ? 1 : 3); i++) {
    const l = new THREE.SpotLight(0xfff0d0, 0, 90, 0.5, 0.55, 1.2); l.castShadow = false;
    scene.add(l); scene.add(l.target); HL.pool.push(l);
  }
}
const canLight = u => !!u && u.kind === 'veh' && u.alive && u.cls !== 'static' && u.cls !== 'plane';
function lightKey() {
  const u = PL.veh; if (!canLight(u)) return;
  u.lights = !u.lights; SND.click(); HUD.msg(tr(u.lights ? 'lightsOn' : 'lightsOff'));
}
const _lightKey = playerKey;
playerKey = function (code) {
  if (code === 'KeyL' && GAME.state === 'play' && PL.body && PL.body.alive && PL.veh && canLight(PL.veh)) { lightKey(); return; }
  return _lightKey(code);
};
function lightPrompt(V) { return canLight(V) ? ' · L — ' + tr(V.lights ? 'lightsOffKey' : 'lightsOnKey') : ''; }
// the glass of its lamps: the meshes in the lamp material (each model's lamps are baked into one mesh per part)
function lightGlass(u, on) {
  if (!u.hlMeshes) {
    u.hlMeshes = []; u.root.traverse(o => { if (o.isMesh && o.material === M.light) u.hlMeshes.push(o); }); u.luna = u.root.getObjectByName('luna') || null;
    if (u.luna) u.hlMeshes = u.hlMeshes.filter(o => o.parent === u.luna.parent);   // a tank with a searchlight by the gun shines with that one
    if (!u.hlMeshes.length) {   // a model without lamps of its own gets two (a helicopter one under its nose), seen only when lit
      const h = u.m.half, g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12); geo.rotateX(Math.PI / 2);
      const xs = u.cls === 'heli' ? [0] : [-h.x * 0.62, h.x * 0.62], y = u.cls === 'heli' ? 0.3 : Math.min(1.3, u.m.cy * 0.9);
      for (const x of xs) { const m = new THREE.Mesh(geo, HL.onMat); m.position.set(x, y, -h.z * (u.cls === 'heli' ? 0.7 : 1) - 0.02); g.add(m); }
      u.root.add(g); u.hlAdd = g;
    }
  }
  for (const m of u.hlMeshes) m.material = on ? HL.onMat : M.light;
  if (u.hlAdd) u.hlAdd.visible = on;
  u.hlOn = on;
}
const _hlP = V3(), _hlT = V3();
function lightBeam(l, u) {
  const h = u.m.half;
  if (u.luna) { l.position.copy(u.luna.getWorldPosition(_hlP)); l.target.position.copy(u.luna.localToWorld(_hlT.set(0, -2.6, -40))); l.angle = 0.4; l.distance = 150; }
  else if (u.cls === 'heli') { l.position.copy(u.root.localToWorld(_hlP.set(0, 0.2, -h.z * 0.5))); l.target.position.copy(u.root.localToWorld(_hlT.set(0, -40, -h.z - 30))); l.angle = 0.42; l.distance = 160; }
  else { l.position.copy(u.root.localToWorld(_hlP.set(0, Math.min(1.6, h.y * 0.9), -h.z - 0.2))); l.target.position.copy(u.root.localToWorld(_hlT.set(0, -1.2, -h.z - 25))); l.angle = 0.55; l.distance = 90; }
  l.target.updateMatrixWorld();
}
// ---- every frame ----
function lightsUpdate(dt) {
  if (!HL.pool) lightPool();
  if (GAME.state !== 'play' && GAME.state !== 'pause') { for (const l of HL.pool) l.intensity = 0; return; }
  const night = !!(CYC.on && CYC.tw < 0.45);
  if ((HL.t -= dt) <= 0) {
    HL.t = 1;
    for (const u of UNITS) if (canLight(u) && !u.player && !u.mirror && !u.remote && u.crew) u.lights = night && !(u.ai && u.ai.target);
  }
  const lit = [];
  for (const u of UNITS) {
    if (u.kind !== 'veh') continue;
    const on = !!u.lights && u.alive;
    if (!!u.hlOn !== on) lightGlass(u, on);
    if (on) lit.push(u);
  }
  const cp = camera.position;
  lit.sort((a, b) => (a === PL.veh ? -1e9 : a.pos.distanceToSquared(cp)) - (b === PL.veh ? -1e9 : b.pos.distanceToSquared(cp)));
  HL.pool.forEach((l, i) => {
    const u = lit[i];
    if (!u || u.pos.distanceToSquared(cp) > 400 * 400) { l.intensity = 0; return; }
    lightBeam(l, u); l.intensity = u.luna || u.cls === 'heli' ? 9 : 6;
  });
}
const LIGHT_STR = {
  ru: { lightsOn: 'Фары включены', lightsOff: 'Фары выключены', lightsOnKey: 'фары', lightsOffKey: 'выключить фары' },
  uk: { lightsOn: 'Фари увімкнено', lightsOff: 'Фари вимкнено', lightsOnKey: 'фари', lightsOffKey: 'вимкнути фари' },
  en: { lightsOn: 'Headlights on', lightsOff: 'Headlights off', lightsOnKey: 'headlights', lightsOffKey: 'headlights off' },
};
