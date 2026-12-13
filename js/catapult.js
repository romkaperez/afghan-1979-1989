// ======================= CATAPULT =======================
// a steam catapult at each side's base: an aircraft stands on the shuttle, J (the player) or a short wait (AI)
// fires it down the raised deck and off the ski-jump into the air
const CATS = {};
const CAT_L = 90;
function buildCatapults(bases) {
  for (const k in CATS) delete CATS[k];
  const steel = new THREE.MeshStandardMaterial({ color: 0x4a4d50, roughness: 0.7, metalness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.8, metalness: 0.4 });
  const yel = new THREE.MeshStandardMaterial({ color: 0xd8b020, roughness: 0.6 });
  const red = new THREE.MeshBasicMaterial({ color: 0xff3020 }), wht = new THREE.MeshBasicMaterial({ color: 0xfff4d0 });
  for (const s of ['sov', 'muj']) {
    const b = bases[s], dir = s === 'sov' ? 1 : -1;
    // the run starts behind the base, between the base and the road, and points at the enemy
    const z0 = b.z - dir * 40, x0 = (b.x + roadX(z0)) / 2, z1 = z0 + dir * CAT_L, x1 = (b.x + roadX(z1)) / 2;
    const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, yaw = Math.atan2(-dx, -dz);
    let hm = -1e9; for (let i = 0; i <= 18; i++) { const t = i / 18; for (const o of [-3, 0, 3]) hm = Math.max(hm, heightAt(x0 + (x1 - x0) * t + dz * o, z0 + (z1 - z0) * t - dx * o)); }
    const y0 = hm + 1.2, y1 = hm + 4.5;
    const g = new THREE.Group(); g.position.set(x0, y0, z0); g.rotation.y = yaw; WORLD.group.add(g);
    const slope = Math.atan2(y1 - y0, L), deck = new THREE.Group(); deck.rotation.x = slope; g.add(deck);   // local -z runs down the track
    const bx = (w, h, d, m, x, y, z, p = deck) => { const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); e.position.set(x, y, z); e.castShadow = e.receiveShadow = true; p.add(e); return e; };
    bx(7, 0.5, L + 6, steel, 0, -0.25, -L / 2);
    bx(0.5, 0.12, L + 4, dark, 0, 0.03, -L / 2);   // the slot of the piston
    for (const o of [-3.3, 3.3]) bx(0.25, 0.35, L + 6, yel, o, 0.1, -L / 2);
    for (let i = 0; i < L + 6; i += 2.5) bx(5.6, 0.02, 0.5, i % 5 < 2.5 ? steel : dark, 0, 0.01, -i + 2);
    const shuttle = bx(1.0, 0.35, 1.6, yel, 0, 0.2, 0);
    // the blast deflector behind the start
    const jbd = new THREE.Group(); jbd.position.set(0, 0, 9); jbd.rotation.x = -0.9; deck.add(jbd); bx(8, 0.3, 4.5, steel, 0, 0, -2.2, jbd);
    // lights along the edges and at the end
    for (let i = 0; i <= L; i += 15) for (const o of [-3.5, 3.5]) bx(0.3, 0.2, 0.3, i >= L - 1 ? red : wht, o, 0.3, -i);
    // legs down to the ground
    for (let i = -4; i <= L + 2; i += 8) for (const o of [-2.8, 2.8]) {
      const lx = x0 + dx * i + dz * o, lz = z0 + dz * i - dx * o, top = y0 + (y1 - y0) * i / L, gh = heightAt(lx, lz), h = top - gh + 0.5;
      if (h > 0.4) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, 0.6), dark); e.position.set(lx, gh + h / 2 - 0.5, lz); e.castShadow = true; WORLD.group.add(e); }
    }
    CATS[s] = { x0, z0, dx, dz, L, y0, y1, yaw, slope, shuttle, busy: null };
  }
}
const catY = (C, s) => C.y0 + (C.y1 - C.y0) * s / C.L;
const CAT_GEAR = { su25: 2.0, a10: 2.0, mig21: 2.1, f4: 2.3, mig15: 1.7, f86: 1.7, tu22: 3.2, b52: 3.6, an12: 3.4, il76: 3.8, c130: 3.4, c141: 3.8 };
// put an aircraft on the shuttle; false when the catapult is busy
function catMount(u, side) {
  const C = CATS[side]; if (!C || C.busy && C.busy.alive && C.busy.cat) return false;
  C.busy = u; u.cat = { C, s: 0, v: 0, go: false, t: 0 }; u.speed = 0; u.vel.set(0, 0, 0); u.thr = 1;
  catPlace(u); return true;
}
function catPlace(u) {
  const c = u.cat, C = c.C;
  u.pos.set(C.x0 + C.dx * c.s, catY(C, c.s) + (CAT_GEAR[u.type] || 2.2), C.z0 + C.dz * c.s);
  u.yaw = C.yaw; u.pitch = C.slope; u.roll = 0;
  C.shuttle.position.z = -c.s;
}
function catGo(u) { if (u.cat && !u.cat.go) { u.cat.go = true; SND.shot(u.pos, 'big'); if (u.player) HUD.msg(tr('catGo')); } }
// one step on the catapult; true while the aircraft is still on it
function catStep(u, dt) {
  const c = u.cat; if (!c) return false;
  const C = c.C, heavy = !!u.S.high || !!u.S.transport;
  if (!u.alive) { u.cat = null; C.busy = null; C.shuttle.position.z = 0; return false; }
  c.t += dt;
  if (!c.go) {
    if (!u.player && c.t > 2.5) catGo(u);
    if (Math.random() < dt * 6) SMOKE.add(C.x0 + rand(-2, 2), C.y0 + 0.4, C.z0 + rand(-2, 2), rand(-0.5, 0.5), rand(0.5, 1.5), rand(-0.5, 0.5), rand(0.8, 1.6), 0.8, 2, 0xf4f4f4, 0xffffff, 0.35, 0, 1.2, -0.05);
  } else {
    c.v += (heavy ? 42 : 62) * dt; c.s += c.v * dt;
    const px = C.x0 + C.dx * c.s, pz = C.z0 + C.dz * c.s, py = catY(C, Math.min(c.s, C.L)) + 0.4;
    if (Math.random() < dt * 40) SMOKE.add(px + rand(-1, 1), py, pz + rand(-1, 1), -C.dx * c.v * 0.1 + rand(-1, 1), rand(1, 3), -C.dz * c.v * 0.1 + rand(-1, 1), rand(1.5, 3), 1, 2.5, 0xf4f4f4, 0xffffff, 0.5, 0, 1.4, -0.05);
    if (c.s >= C.L) {   // off the end: the aircraft flies
      u.speed = Math.max(c.v, heavy ? 85 : 100); u.pitch = 0.22; u.climbT = 3.5; u.cat = null; C.busy = null; C.shuttle.position.z = 0;
      u.vel.set(0, 0, -u.speed).applyEuler(new THREE.Euler(u.pitch, u.yaw, 0, 'YXZ'));
            return false;
    }
  }
  catPlace(u); if (c.go) u.speed = c.v;
  return true;
}
