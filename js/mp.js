'use strict';
// ======================= MULTIPLAYER =======================
// Peer to peer over WebRTC (PeerJS): no game server of our own, so it works from a static page.
// The host runs the whole battle: AI, points, reserves. A guest runs only his own soldier and machines, sends where
// they are and what they fire, and gets back every unit's place ten times a second.
// Hits: every player counts the hits on his own soldier and machines from the shots he sees; hits on the AI are
// counted by the host, a guest reports his.
const NET = { peer: null, conns: [], host: null, code: '', side: 'sov', ready: false, myId: '',
  map: new Map(), av: new Map(), byId: new Map(), ev: [], rel: [], direct: [], newP: [], nid: 0, rp: new Map(),
  metaQ: [], evT: 0, snapT: 0, stT: 0, gT: 0, cleanT: 0, snap: null };
const PEER_PREFIX = 'afgan79-';
const CALS = Object.keys(CAL), PTYPES = Object.keys(PSPEC), KINDS = ['blast', 'bullet', 'hmg', 'heat', 'ap', 'mine'];
const netLive = () => MP.on && NET.ready && MISSION && GAME.state !== 'menu' && GAME.state !== 'wait' && (MP.client ? !!NET.host : NET.conns.length > 0);
const r2 = x => Math.round(x * 100) / 100;

function loadPeerJS() {
  if (window.Peer) return Promise.resolve();
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('peerjs')); document.head.appendChild(s); });
}
function netStatus(h) { $('nStat').innerHTML = h; }
function netCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
function netReset() {
  voiceStop();
  try { if (NET.peer) NET.peer.destroy(); } catch (e) {}
  NET.peer = null; NET.conns = []; NET.host = null; NET.ready = false; MP.on = MP.host = MP.client = false;
  NET.map.clear(); NET.av.clear(); NET.rp.clear(); NET.ev.length = NET.rel.length = NET.direct.length = NET.newP.length = 0;
}

// ---- the host ----
async function netHost(retry = 0) {
  netReset(); netStatus(tr('netLoading'));
  try { await loadPeerJS(); } catch (e) { netStatus(tr('netErr') + ' PeerJS'); return; }
  NET.code = netCode();
  const peer = NET.peer = new Peer(PEER_PREFIX + NET.code, PEER_OPT); let opened = false;
  peer.on('call', voiceAnswer);
  netKeepAlive(peer);
  peer.on('open', () => {
    opened = true; MP.on = MP.host = true; MP.client = false;
    netStatus(tr('netCode') + ' <b class="code">' + NET.code + '</b><br>' + tr('netHostHint')); $('nSides').style.display = 'flex';
  });
  peer.on('connection', c => {
    c.on('open', () => { NET.conns.push(c); c.known = new Set(); });
    c.on('data', d => netHostData(c, d));
    c.on('close', () => netDrop(c)); c.on('error', () => netDrop(c));
  });
  peer.on('error', e => {
    if (e.type === 'unavailable-id' && retry < 3) return netHost(retry + 1);
    if (NET_SOFT.includes(e.type)) {   // the connection server hiccuped: try again, or (with the code already shown) just reconnect
      if (opened) return;
      if (retry < 6) { netStatus(tr('netRetry').replace('%', retry + 1)); setTimeout(() => { if (NET.peer === peer) netHost(retry + 1); }, 1500 + retry * 1500); return; }
    }
    netStatus(tr('netErr') + ' ' + (e.type || e));
  });
}
// errors that mean the connection server (not the friend) could not be reached for a moment
const NET_SOFT = ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'];
// the public PeerJS server, with a few more STUN servers and its TURN relay for strict home routers
const PEER_OPT = { debug: 0, config: { iceServers: [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } };
// when the link to the connection server drops, get it back with the same id (a game already running goes on directly)
function netKeepAlive(peer) {
  peer.on('disconnected', () => setTimeout(() => { if (NET.peer === peer && !peer.destroyed && peer.disconnected) try { peer.reconnect(); } catch (e) {} }, 2000));
}
function netPeers() { if (!NET.peer) return; const ids = [NET.peer.id, ...NET.conns.filter(c => c.open).map(c => c.peer)]; for (const c of NET.conns) if (c.open) try { c.send({ k: 'peers', ids }); } catch (e) {} }
function netWelcome(c) { c.known = new Set(); try { c.send({ k: 'w', b: MISSION.def.id }); } catch (e) {} }
function netDrop(c) {
  const i = NET.conns.indexOf(c); if (i < 0) return; NET.conns.splice(i, 1); netPeers(); voiceDrop(c.peer);
  for (const [key, a] of [...NET.av]) if (a.owner === c.peer) { netFreeAvatar(a); NET.av.delete(key); }
  if (GAME.state === 'play') HUD.radio(tr('netLeft'));
}
function netFreeAvatar(a) {
  if (a.alive) { if (a.kind === 'veh') unloadTroops(a); removeUnit(a); return; }
  delete a.remote; a.ai = a.kind === 'man' ? { mode: 'hold', t: 0, cool: 1, burst: 0, react: 0, rpgT: 0 } : { t: 0 };   // the body or the wreck stays and fades like any other
}
function netHostData(c, d) {
  if (d.k === 'hi') { c.side = d.side === 'muj' ? 'muj' : 'sov'; if (NET.ready && MISSION) netWelcome(c); if (GAME.state === 'play') HUD.radio(tr('netJoined')); netPeers(); voiceCallAll(); }
  else if (d.k === 'ptt') { voicePtt(d); for (const o of NET.conns) if (o !== c && o.open) try { o.send(d); } catch (e) {} }
  else if (d.k === 'st') netGuestState(c, d.u);
  else if (d.k === 'e') netEvents(d.e, c);
}
// a guest's soldier and machines on the host: puppets that follow what the guest sends
function netGuestState(c, list) {
  if (!NET.ready || !MISSION) return;
  const seen = new Set(); let man = null, veh = null;
  for (const r of list) {
    const key = c.peer + ':' + r[0]; seen.add(key);
    let a = NET.av.get(key);
    if (a && !a.remote) { NET.av.delete(key); a = null; }
    if (!a) {
      if (r[1]) a = addMan(r[3], r[4], r[6], r[2], {}, { camo: r[15] });
      else { if (!VSPEC[r[2]]) continue; a = addVeh(r[2], r[3], r[4], r[6], r[7], { alt: 0 }); }
      a.remote = true; a.owner = c.peer; a.lid = r[0]; a.ai = null; a.bornT = GAME.t || 0; NET.av.set(key, a);
    }
    netSetState(a, r[4], r[5], r[6], r[7], r[8], r[9], r[10], r[11], r[12]);
    a.rvis = r[14]; a.crew = !!(r[12] & 256);
    // the guest's troops: the host's AI rides inside his machine until he lets them out
    if (a.kind === 'veh' && !a.tl) { a.tl = true; if (r[16] > 0 && a.alive && a.S.seats) loadTroops(a, Math.min(r[16], a.S.seats, 12)); }
    if (!(r[12] & 1) && a.alive) { if (a.kind === 'veh') for (const u of UNITS) if (u.inVeh === a && !u.passenger) u.inVeh = null; kill(a, null, 'bullet'); }
    if (a.kind === 'man') man = a; else if (a.crew && a.alive) veh = a;
  }
  if (man) man.inVeh = man.net && (man.net.fl & 16) && veh ? veh : null;
  for (const [key, a] of [...NET.av]) if (a.owner === c.peer && !seen.has(key)) { netFreeAvatar(a); NET.av.delete(key); }
}
const netAvatarOf = c => { let m = null, v = null; for (const a of NET.av.values()) if (a.owner === c.peer && a.alive) { if (a.kind === 'man') m = a; else if (a.crew) v = a; } return m && m.inVeh ? m.inVeh : m || v; };

// ---- the guest ----
async function netJoin(side, retry = 0) {
  const code = $('nCode').value.trim().toUpperCase(); if (!code) { netStatus(tr('netNoCode')); return; }
  netReset(); NET.side = side; netStatus(retry ? tr('netRetry').replace('%', retry) : tr('netConnecting'));
  try { await loadPeerJS(); } catch (e) { netStatus(tr('netErr') + ' PeerJS'); return; }
  const peer = NET.peer = new Peer(PEER_OPT);
  peer.on('call', voiceAnswer);
  netKeepAlive(peer);
  peer.on('open', id => {
    NET.myId = id;
    const c = peer.connect(PEER_PREFIX + code, { reliable: true });
    // the friend's game is found but a direct line never opens: say so instead of waiting for ever
    const slow = setTimeout(() => { if (NET.peer === peer && !NET.host) netStatus(tr('netTimeout')); }, 20000);
    c.on('open', () => { clearTimeout(slow); NET.host = c; MP.on = MP.client = true; MP.host = false; c.send({ k: 'hi', side }); netStatus(tr('netWait')); });
    c.on('data', d => netGuestData(d));
    c.on('close', netLost); c.on('error', netLost);
  });
  peer.on('error', e => {
    if (NET_SOFT.includes(e.type)) {
      if (NET.host) return;   // already playing: the game goes on directly, the server link comes back by itself
      if (retry < 6) { netStatus(tr('netRetry').replace('%', retry + 1)); setTimeout(() => { if (NET.peer === peer) netJoin(side, retry + 1); }, 1500 + retry * 1500); return; }
    }
    netStatus(tr('netErr') + ' ' + (e.type === 'peer-unavailable' ? tr('netNoGame') : e.type || e));
  });
}
function netLost() {
  if (!MP.client) return;
  netReset(); if (GAME.state !== 'menu') { mainMenu(); } show('mNet'); netStatus(tr('netLost'));
}
function netGuestData(d) {
  if (d.k === 'w') {   // the host started a battle: choose the loadout and go
    NET.ready = false; NET.metaQ.length = 0; GAME.side = NET.side; GAME.mission = battleById(d.b) || BATTLES[0];
    if (document.pointerLockElement) document.exitPointerLock();
    clearWorld(); MISSION = null; GAME.state = 'wait'; openLoadout(false);
  } else if (d.k === 's') { for (const m of d.n) NET.metaQ.push(m); NET.snap = d; }   // the unit descriptions come once: keep every one
  else if (d.k === 'e') netEvents(d.e, null);
  else if (d.k === 'wq') { warUnpack(d.s); cycUnpack(d.cy); nkUnpack(d.nk); }   // the big war: the squads far away, the hour and the weather
  else if (d.k === 'peers') { NET.peerIds = d.ids; voiceCallAll(); }
  else if (d.k === 'ptt') voicePtt(d);
}

// ---- mission start ----
const _startMission = startMission;
startMission = function (def, side, L) {
  NET.ready = false; NET.map.clear(); NET.av.clear(); NET.rp.clear(); NET.snap = null;
  _startMission(def, side, L);
  if (!MP.on) return;
  NET.ready = true; voiceMic();   // ask for the microphone now, not in the middle of a fight
  if (MP.host) for (const c of NET.conns) if (c.side) netWelcome(c);
};

// ---- one unit's state: place, angles, two extra values, flags ----
// flags: 1 alive, 2 crouch, 4 prone, 8 visible, 16 in a vehicle, 32 falling, 64 parachute, 128 aiming, 256 crewed, 2048 its doors are open
function netSetState(u, x, y, z, yaw, pitch, roll, a, b, fl) {
  const N = u.net || (u.net = { p: V3(), v: V3(), t: 0 }), now = performance.now() / 1000;
  if (N.t) { const dt = Math.max(0.04, now - N.t); N.v.set((x - N.p.x) / dt, (y - N.p.y) / dt, (z - N.p.z) / dt); }
  N.t = now; N.p.set(x, y, z); N.yaw = yaw; N.pitch = pitch; N.roll = roll; N.a = a; N.b = b; N.fl = fl;
  if (!N.init) { N.init = true; u.pos.set(x, y, z); u.yaw = yaw; u.pitch = pitch; u.roll = roll; }
  u.crouch = !!(fl & 2); u.prone = !!(fl & 4); if (u.kind === 'veh') { u.lights = !!(fl & 512); u.off = !!(fl & 1024); } u.vel.copy(N.v); u.speed = Math.hypot(N.v.x, N.v.z);
}
const _np = V3();
function netPose(u, dt) {
  const N = u.net; if (!N || !N.init) return;
  const k = Math.min(1, dt * 12), lag = Math.min(0.25, performance.now() / 1000 - N.t);
  _np.copy(N.p).addScaledVector(N.v, u.alive ? lag : 0);
  if (u.pos.distanceToSquared(_np) > (isAir(u) ? 6400 : 400)) u.pos.copy(_np); else u.pos.lerp(_np, k);
  u.yaw = angLerp(u.yaw, N.yaw, k); u.pitch = lerp(u.pitch, N.pitch, k); u.roll = lerp(u.roll || 0, N.roll, k);
  if (u.kind === 'man') {
    u.root.position.copy(u.pos); u.root.rotation.y = u.yaw; u.root.visible = !!(N.fl & 8) || !u.alive && !u.inVeh;
    if (!u.remote) u.inVeh = N.fl & 16 ? 1 : null;
    const ws = waterAt(u.pos.x, u.pos.z), swim = u.alive && ws - heightAt(u.pos.x, u.pos.z) > SWIM_DEPTH;
    if (swim) u.root.position.y = ws - 1.2;
    if (u.root.visible && camera.position.distanceToSquared(u.pos) < 260 * 260) animSoldier(u.m, dt, u.alive ? N.a : 0, u.crouch || u.prone, u.pitch, !!(N.fl & 128), !u.alive, swim);
    return;
  }
  u.root.position.copy(u.pos); u.root.rotation.set(u.pitch, u.yaw, u.roll, 'YXZ');
  if (u.m.turret && u.alive) u.m.turret.rotation.y = angLerp(u.m.turret.rotation.y, N.a, k);
  if (u.m.gun && u.alive) u.m.gun.rotation.x = lerp(u.m.gun.rotation.x, N.b, k);
  if (u.m.props) for (const p of u.m.props) p.rotation.z += dt * (u.alive ? 30 : 0);
  if (u.m.rotor && (u.alive || u.falling)) { u.m.rotor.rotation.y += dt * 26; if (u.m.rotor2) u.m.rotor2.rotation.y -= dt * 26; if (u.m.tail) u.m.tail.rotation.x += dt * 45; u.m.disc.material.opacity = 0.18; }
  if (u.alive && u.cls !== 'static') engineSound(u, isAir(u) ? 0.8 : clamp(u.speed / (u.S.maxV || 15), 0.1, 1));
}

// ---- what goes over the wire about units ----
function netFlags(u) {
  let f = 0;
  if (u.alive) f |= 1; if (u.crouch) f |= 2; if (u.prone) f |= 4;
  const vis = u.isPlayer ? !u.inVeh && !(PL.ride) : u.root.visible; if (vis) f |= 8;
  if (u.inVeh) f |= 16; if (u.falling) f |= 32; if (u.chute || u.isPlayer && PL.chute) f |= 64;
  if (u.kind === 'man' && (u.isPlayer ? PL.zoom || PL.lastShot < 1 : u.ai && u.ai.target) || u.remote && u.net && u.net.fl & 128) f |= 128;
  if (u.kind === 'veh' && (u.crew || u.player)) f |= 256; if (u.drO) f |= 2048;
  if (u.lights) f |= 512; if (u.off) f |= 1024;
  return f;
}
function netRowOf(u) {
  const man = u.kind === 'man';
  const yaw = u.isPlayer ? PL.yaw : u.yaw, pitch = u.isPlayer ? PL.pitch : u.pitch || 0;
  const a = man ? (u.isPlayer ? Math.hypot(u.vel.x, u.vel.z) : u.remote && u.net ? u.net.a : u.spd || 0) : u.m.turret ? u.m.turret.rotation.y : 0;
  const b = man ? 0 : u.m.gun ? u.m.gun.rotation.x : 0;
  return [u.pos.x, u.pos.y, u.pos.z, yaw, man ? pitch : u.pitch || 0, u.roll || 0, a, b, netFlags(u)];
}
const netMetaOf = u => ({ i: u.id, m: u.kind === 'man' ? 1 : 0, t: u.kind === 'man' ? u.weapon : u.type, s: u.side, o: u.owner || '', l: u.lid || 0, p: u.isPlayer || u.player || u.remote ? 1 : 0, r: u.role });
function netSnapshot() {
  const M = MISSION, f = new Float32Array(UNITS.length * 10); let n = 0;
  const pts = M.pts.map(p => [p.owner === 'sov' ? 1 : p.owner === 'muj' ? 2 : 0, r2(p.cap), p.contested ? 1 : 0, p.st ? Math.ceil(p.st.food / FEED.cap * 100) : 0, p.st ? Math.ceil(p.st.ammo / FEED.cap * 100) : 0]);
  // on the 25 km map each guest gets only what is within 3 km of him (and everything in the air); a unit that drops
  // out is forgotten, so its description is sent again when it comes back in
  const rows = new Map(); for (const u of UNITS) if (!u.gone && u.root) rows.set(u, netRowOf(u));
  for (const c of NET.conns) {
    if (!c.open || !c.side) continue;
    const av = WAR.on ? netAvatarOf(c) : null; if (av) c.lastAv = { x: av.pos.x, z: av.pos.z };
    const at = WAR.on ? c.lastAv : null;
    const metas = []; n = 0;
    for (const [u, r] of rows) {
      if (at && !isAir(u) && !u.remote && (u.pos.x - at.x) ** 2 + (u.pos.z - at.z) ** 2 > 9e6) { c.known.delete(u.id); continue; }
      if (!c.known.has(u.id)) { c.known.add(u.id); metas.push(netMetaOf(u)); }
      f[n++] = u.id; for (const v of r) f[n++] = v;
    }
    try { c.send({ k: 's', tk: [M.tickets.sov, M.tickets.muj], pt: pts, n: metas, f: f.slice(0, n).buffer }); } catch (e) {}
  }
}
// the guest: put the host's units where the host says they are
function netApply(s) {
  const M = MISSION; if (!M) return;
  M.tickets.sov = s.tk[0]; M.tickets.muj = s.tk[1];
  s.pt.forEach((q, i) => {
    const p = M.pts[i]; if (!p) return;
    const o = q[0] === 1 ? 'sov' : q[0] === 2 ? 'muj' : null; p.cap = q[1]; p.contested = !!q[2]; if (q.length > 4) p.st = { food: q[3], ammo: q[4] };
    if (o !== p.owner) { const old = p.owner; p.owner = o; updateFlags(); if (o === PL.side) HUD.radio(tr('ptTaken').replace('%', p.name)); else if (old === PL.side) HUD.radio(tr('ptLost').replace('%', p.name)); }
  });
  for (const m of NET.metaQ.splice(0)) {
    if (NET.map.has(m.i)) continue;
    if (m.o && m.o === NET.myId) { const own = UNITS.find(u => u.id === m.l && (u.isPlayer || u.own)); if (own) { own.hid = m.i; NET.map.set(m.i, own); } continue; }
    let u;
    if (m.m) u = addMan(m.s, 0, 0, m.t, {}, m.r ? brLook(m.s, m.t, m.r) : undefined);
    else { if (!VSPEC[m.t]) continue; u = addVeh(m.t, m.s, 0, 0, 0, { alt: 0 }); }
    u.mirror = true; u.hid = m.i; u.rplayer = !!m.p; NET.map.set(m.i, u);
  }
  const f = new Float32Array(s.f), seen = new Set();
  for (let i = 0; i + 9 < f.length; i += 10) {
    const id = f[i]; seen.add(id);
    const u = NET.map.get(id); if (!u || !u.mirror) continue;
    netSetState(u, f[i + 1], f[i + 2], f[i + 3], f[i + 4], f[i + 5], f[i + 6], f[i + 7], f[i + 8], f[i + 9]);
    if (!(f[i + 9] & 1) && u.alive) kill(u, null, 'bullet');
  }
  for (const [id, u] of [...NET.map]) if (!seen.has(id)) { if (u.mirror) { if (u.chute && u.chute.g) scene.remove(u.chute.g); removeUnit(u); } NET.map.delete(id); }
}
// the guest's own soldier and machines, for the host
function netOwnState() {
  const list = [];
  for (const u of UNITS) {
    if (!(u === PL.body || u.own) || u.gone) continue;
    const r = netRowOf(u);
    list.push([u.id, u.kind === 'man' ? 1 : 0, u.kind === 'man' ? u.weapon : u.type, u.side, r2(r[0]), r2(r[1]), r2(r[2]), r2(r[3]), r2(r[4]), r2(r[5]), r2(r[6]), r2(r[7]), r[8], 1, u === PL.body ? PL.vis ?? 1 : 1, u === PL.body ? PL.camo : 0, u.kind === 'veh' ? u.cargo || 0 : 0]);
  }
  try { NET.host.send({ k: 'st', u: list }); } catch (e) {}
}

// ---- events: shots, rockets, blasts, hits ----
const netSid = u => !u ? 0 : MP.host ? u.id || 0 : (u === PL.body || u.own) ? u.id : 0;
const netUnit = id => !id ? null : MP.host ? NET.byId.get(id) || UNITS.find(u => u.id === id) || null : NET.map.get(id) || null;
const netFrom = (sid, c) => !sid ? null : c ? NET.av.get(c.peer + ':' + sid) || null : NET.map.get(sid) || null;
const HEAVY = { hmg: 1, kpvt: 1, yakb: 1, gsh30: 1, gsh23: 1, zu: 1, zur: 1, pkm: 1 };
function netEvents(list, c) {
  if (!NET.ready || !MISSION) return;
  MP.replay = true;
  try { for (const e of list) netEvent(e, c); } catch (err) { console.warn(err); } finally { MP.replay = false; }
}
function netEvent(e, c) {
  const t = e[0];
  if (t === 'b') {
    const sh = netFrom(e[1], c), o = V3(e[2], e[3], e[4]), d = V3(e[5], e[6], e[7]), cal = CALS[e[8]] || 'ak';
    fireBullet(o, d, cal, sh, 0); if (sh && isAir(sh) && sh.m.muz) airFlash(sh, cal === 'gau8' ? 3.4 : cal === 'gsh30' ? 2.6 : sh.cls === 'heli' ? 1.5 : 1.9); else muzzleFx(o, d); if (cal === 'gau8' && sh && sh.type === 'a10') hogSound(sh); else SND.shot(o, CAL[cal].pel ? 'sg' : HEAVY[cal] ? 'mg' : 'ak');
    if (c) NET.rel.push([c, ['b', sh ? sh.id : 0, e[2], e[3], e[4], e[5], e[6], e[7], e[8]]]);
  } else if (t === 'p') {
    const sh = netFrom(e[1], c), type = PTYPES[e[2]]; if (!type) return;
    const tg = e[9] ? netUnit(e[9]) : null;
    const p = launch(type, V3(e[3], e[4], e[5]), V3(e[6], e[7], e[8]), sh, tg); p.rep = true;
    const S = p.S;
    if (S.guided === 'los' || S.guided === 'fpv' || S.guided === 'heat' && !tg) p.S = Object.assign({}, S, { guided: null });
    if (type === 'fiber') fiberStart(p, p.pos);
    if (S.tk || type === 'shell115' || type === 'he73') { muzzleFx(p.pos, p.vel.clone().normalize(), 2); SND.shot(p.pos, 'big'); }
    NET.rp.set((c ? c.peer : 'h') + ':' + e[10], p);
    if (c) { p.nid = ++NET.nid; NET.rel.push([c, ['p', sh ? sh.id : 0, e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], p.nid]]); }
  } else if (t === 'g') {
    const p = NET.rp.get((c ? c.peer : 'h') + ':' + e[1]); if (!p || !PROJ.includes(p)) return;
    p.pos.set(e[2], e[3], e[4]); p.vel.set(e[5], e[6], e[7]);
    if (c && p.nid) NET.rel.push([c, ['g', p.nid, e[2], e[3], e[4], e[5], e[6], e[7]]]);
  } else if (t === 'pk') {   // a bomb or a missile was shot down on the screen of the player who launched it
    const p = NET.rp.get((c ? c.peer : 'h') + ':' + e[1]); if (!p || !PROJ.includes(p)) return;
    p.pos.set(e[2], e[3], e[4]); p.down = true;
    if (c && p.nid) NET.rel.push([c, ['pk', p.nid, e[2], e[3], e[4]]]);
  } else if (t === 'x') {
    const from = netFrom(e[1], c);
    blast(V3(e[2], e[3], e[4]), e[5], e[6], e[7], from, KINDS[e[8]] || 'blast');
    if (c) NET.rel.push([c, ['x', from ? from.id : 0, e[2], e[3], e[4], e[5], e[6], e[7], e[8]]]);
  } else if (t === 'tu' && c) {   // a guest lets his troops out: X, getting out, or the drop zone
    const a = NET.av.get(c.peer + ':' + e[1]);
    if (a && a.alive) { if (e[2]) paraTroops(a); else unloadTroops(a); }
  } else if (t === 'd' && c) {   // a guest hit one of the host's units
    const u = netUnit(e[1]); if (!u || !u.alive || u.isPlayer || u.player || u.remote) return;
    MP.applying = true; try { damage(u, e[2], KINDS[e[3]] || 'bullet', netAvatarOf(c), e[4] ? 'head' : 'body'); } finally { MP.applying = false; }
  } else if (t === 'k' && c) {   // a guest's soldier or machine was killed on his screen
    const a = NET.av.get(c.peer + ':' + e[1]); if (!a || !a.alive) return;
    if (a.kind === 'veh') for (const u of UNITS) if (u.inVeh === a) u.inVeh = null;
    kill(a, netUnit(e[2]), KINDS[e[3]] || 'bullet');
  } else if (t === 'c' && c) {   // a guest called for support: the host sends the aircraft or the shells
    const fn = [callAirstrike, callBombers, callMortars, callRockets, (p, s) => callHeavy(p, s, 1), (p, s) => callHeavy(p, s, 2), (p, s) => callHeavy(p, s, 3, netAvatarOf(c)), (p, s) => callHeavy(p, s, 4), (p, s) => callHeavy(p, s, 5, netAvatarOf(c))][e[1]]; if (fn) fn(V3(e[2], e[3], e[4]), e[5] === 'muj' ? 'muj' : 'sov');
  } else if (t === 'td') { if (!c) setDayTime(e[1] ? 'night' : 'day');   // the host's code for day or night
  } else if (t === 'jm') {   // someone switched his missile jammer on
    const u = netFrom(e[1], c); if (u) { jamOn(u, true); if (c) NET.rel.push([c, ['jm', u.id]]); }
  } else if (t === 'nk') { if (!c) nkSay(e[1], e[2], e[3], e[4]);   // nuclear escalation: the host's news
  } else if (t === 'nx') { if (c) cxAim(e[1], +e[2], +e[3]);   // a guest's Kh-102: where it goes
  } else if (t === 'dq' && c) {   // a guest came in: everything dug before him
    for (const f of FELL) if (!f.ru) NET.direct.push([c, ['tf', +f.q.x.toFixed(2), +f.q.z.toFixed(2), +f.a.toFixed(2), 1]]);
    for (const o of CRT.L) NET.direct.push([c, ['cr', +o.x.toFixed(2), +o.z.toFixed(2), +o.R.toFixed(2)]]);
    for (const D of DIG.list) NET.direct.push([c, ['dg', D.k6, +D.x.toFixed(4), D.yy || 0, +D.z.toFixed(4), +D.yaw.toFixed(4)]]);
    for (const C of CH.list) NET.direct.push([c, chEv(C)]);
    for (const t of TRAPS) if (t.bot && t.armed) NET.direct.push([c, tpEv(t)]);
    for (const m of SMN.L) NET.direct.push([c, ['sm', m.id, m.kind, m.side, +m.x.toFixed(2), +m.z.toFixed(2)]]);
  } else if (t === 'sm') { smEvent(c, e);   // mines strewn from the air and the frogs (scatter.js)
  } else if (t === 'ta' || t === 'tr' || t === 'tb' || t === 'tv') { tpNet(c, e);   // the bots' mines and tripwires
  } else if (t === 'ch') { chNet(c, e);   // a chest of food was lifted, set down or opened
  } else if (t === 'dg') {   // someone dug a parapet or a dugout, or set a lamp down
    digBuild(e[1] | 0, +e[2], +e[3], +e[4], +e[5] || 0, true);
    if (c) NET.rel.push([c, e]);
  } else if (t === 'rd') {   // somebody climbed into or onto a machine another player drives: tell the driver
    if (c) { const u = netUnit(e[1]); if (u && PL.veh === u) HUD.radio(tr(e[2] ? 'friendTop' : 'friendIn')); else if (u && u.remote) { const o = NET.conns.find(q => q.peer === u.owner); if (o) NET.direct.push([o, ['rd', u.lid, e[2]]]); } }
    else if (PL.veh && PL.veh.id === e[1]) HUD.radio(tr(e[2] ? 'friendTop' : 'friendIn'));
  } else if (t === 'cr' && !c) { crAdd(+e[1], +e[2], +e[3]);   // a crater made before he came in
  } else if (t === 'tf') { treeNet(e, c);   // a tree was knocked down
  } else if (t === 'mk') {   // a player's map markers
    markNet(c, e);
  } else if (t === 'tw' && c) {   // a guest hitched one of our guns behind his machine, or set it down
    towNet(c, e);
  } else if (t === 'kf' && !c) { HUD.kill({ kind: e[1] ? 'veh' : 'man', side: e[2], type: e[3] }); GAME.kills = (GAME.kills || 0) + 1; }
}

// ---- hooks into the game ----
const _fireBullet = fireBullet;
fireBullet = function (o, dir, cal, shooter, spread = 0) {
  let d = dir;
  if (netLive() && !MP.replay) {
    d = dir.clone(); if (spread) { d.x += rand(-1, 1) * spread; d.y += rand(-1, 1) * spread; d.z += rand(-1, 1) * spread; } d.normalize(); spread = 0;
    if (MP.host || netSid(shooter)) NET.ev.push(['b', netSid(shooter), r2(o.x), r2(o.y), r2(o.z), d.x, d.y, d.z, CALS.indexOf(cal)]);
  }
  MP.q++; try { return _fireBullet(o, d, cal, shooter, spread); } finally { MP.q--; }
};
const _launch = launch;
launch = function (type, o, v, owner, target = null) {
  const p = _launch(type, o, v, owner, target);
  if (netLive() && !MP.replay && (MP.host || netSid(owner))) { p.nid = ++NET.nid; p.o0 = o.clone(); p.v0 = v.clone(); NET.newP.push(p); }
  return p;
};
const _blast = blast;
blast = function (p, size, radius, dmg, from, kind = 'blast') {
  if (netLive() && !MP.replay && MP.q === 0 && (MP.host || netSid(from))) NET.ev.push(['x', netSid(from), r2(p.x), r2(p.y), r2(p.z), size, radius, dmg, KINDS.indexOf(kind)]);
  return _blast(p, size, radius, dmg, from, kind);
};
// the one who launched a munition decides when it is shot down, the others burst their copy where he says
const _mpDown = onProjDown; onProjDown = p => { _mpDown(p); if (netLive() && p.nid && !p.rep) NET.ev.push(['pk', p.nid, r2(p.pos.x), r2(p.pos.y), r2(p.pos.z)]); };
const _updateProjectiles = updateProjectiles;
updateProjectiles = function (dt) { MP.q++; try { _updateProjectiles(dt); } finally { MP.q--; } };
const _damage = damage;
damage = function (u, amount, kind, from, part = 'body', dir = null) {
  if (!MP.on || !NET.ready || MP.applying) return _damage(u, amount, kind, from, part, dir);
  if (MP.host) {
    if (u.remote) return;   // a guest's own soldier or machine: the guest counts those hits
    if (from && from.remote && !(u.isPlayer || u.player)) return;   // the guest reports his hits on the AI himself
    return _damage(u, amount, kind, from, part, dir);
  }
  if (u.isPlayer || u.own || !u.mirror) return _damage(u, amount, kind, from, part, dir);
  if (!u.rplayer && u.alive && from && (from === PL.body || from.own || from.player)) NET.ev.push(['d', u.hid, r2(amount), KINDS.indexOf(kind), part === 'head' ? 1 : 0]);
};
const _kill = kill;
kill = function (u, from, kind) {
  const was = u.alive;
  MP.q++; try { _kill(u, from, kind); } finally { MP.q--; }
  if (!was || !netLive()) return;
  if (MP.client && (u === PL.body || u.own)) NET.ev.push(['k', u.id, from && from.hid ? from.hid : 0, KINDS.indexOf(kind)]);
  if (MP.host && from && from.remote && from.owner !== u.owner) {
    const c = NET.conns.find(q => q.peer === from.owner);
    if (c) NET.direct.push([c, ['kf', u.kind === 'man' ? 0 : 1, u.side, u.type || '']]);
  }
};
// a guest's calls for support go to the host, who has the aircraft
for (const [name, idx] of [['callAirstrike', 0], ['callBombers', 1], ['callMortars', 2], ['callRockets', 3]]) {
  const orig = window[name];
  window[name] = function (p, side, ...rest) {
    if (MP.client && netLive()) { NET.ev.push(['c', idx, r2(p.x), r2(p.y), r2(p.z), side]); return; }
    return orig(p, side, ...rest);
  };
}

// ---- every frame ----
function netTick(dt) {
  voiceTick(dt);
  if (!netLive()) return;
  if (MP.client && NET.snap) { const s = NET.snap; NET.snap = null; netApply(s); }
  if (MP.host && (NET.byIdT = (NET.byIdT || 0) - dt) <= 0) { NET.byIdT = 0.2; NET.byId = new Map(UNITS.map(u => [u.id, u])); }
  // new rockets, shells and bombs; the course of guided ones
  for (const p of NET.newP) {
    if (!p.nid) continue;
    const tg = p.target ? (MP.host ? p.target.id : p.target.hid || 0) : 0;
    NET.ev.push(['p', netSid(p.owner), PTYPES.indexOf(p.type), r2(p.o0.x), r2(p.o0.y), r2(p.o0.z), r2(p.v0.x), r2(p.v0.y), r2(p.v0.z), tg, p.nid]);
  }
  NET.newP.length = 0;
  if ((NET.gT -= dt) <= 0) {
    NET.gT = 0.1;
    for (const p of PROJ) if (p.nid && !p.rep && p.S.guided) NET.ev.push(['g', p.nid, r2(p.pos.x), r2(p.pos.y), r2(p.pos.z), r2(p.vel.x), r2(p.vel.y), r2(p.vel.z)]);
  }
  if ((NET.cleanT -= dt) <= 0) { NET.cleanT = 3; for (const [k, p] of [...NET.rp]) if (!PROJ.includes(p)) NET.rp.delete(k); }
  // send
  if ((NET.evT -= dt) <= 0) {
    NET.evT = 0.05;
    if (MP.host) {
      for (const c of NET.conns) {
        if (!c.open || !c.side) continue;
        const e = NET.ev.concat(NET.rel.filter(r => r[0] !== c).map(r => r[1]), NET.direct.filter(r => r[0] === c).map(r => r[1]));
        if (e.length) try { c.send({ k: 'e', e }); } catch (err) {}
      }
    } else if (NET.ev.length) { try { NET.host.send({ k: 'e', e: NET.ev.slice() }); } catch (err) {} }
    NET.ev.length = NET.rel.length = NET.direct.length = 0;
  }
  if (MP.host && (NET.snapT -= dt) <= 0) { NET.snapT = 0.1; netSnapshot(); }
  if (MP.host && WAR.on && (NET.wqT = (NET.wqT || 0) - dt) <= 0) {   // the big war: squads, hour and weather twice a second
    NET.wqT = 0.5; const s = warPack(), cy = cycPack(), nk = nkPack();
    for (const c of NET.conns) if (c.open && c.side) try { c.send({ k: 'wq', s, cy, nk }); } catch (e) {}
  }
  if (MP.client && (NET.stT -= dt) <= 0) { NET.stT = 0.066; netOwnState(); }
}

// ======================= VOICE: A FIELD RADIO =======================
// Hold K to talk. Every player calls every other one with his microphone; the voice that comes in goes through
// a narrow band, a little distortion and a hiss, with a squelch click at the start and the end. Only your own side hears you.
const VOICE = { stream: null, asking: false, talk: false, calls: new Map(), rx: new Map(), sides: new Map(), noise: null };
const voicePeers = () => MP.host ? NET.conns.filter(c => c.open).map(c => c.peer) : (NET.peerIds || []).filter(id => id && id !== NET.myId);
async function voiceMic() {
  if (VOICE.stream || VOICE.asking) return; VOICE.asking = true;
  try {
    VOICE.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    for (const t of VOICE.stream.getAudioTracks()) t.enabled = VOICE.talk;
  } catch (e) { HUD.msg(tr('micNo')); }
  VOICE.asking = false; voiceCallAll();
}
function voiceCallAll() {
  if (!VOICE.stream || !NET.peer || !MP.on) return;
  for (const id of voicePeers()) {
    if (VOICE.calls.has(id)) continue;
    const call = NET.peer.call(id, VOICE.stream); if (!call) continue;
    VOICE.calls.set(id, call); const off = () => { if (VOICE.calls.get(id) === call) VOICE.calls.delete(id); };
    call.on('close', off); call.on('error', off);
  }
}
function voiceDrop(id) { const c = VOICE.calls.get(id); if (c) { try { c.close(); } catch (e) {} VOICE.calls.delete(id); } voiceRxEnd(id); }
function voiceStop() {
  for (const id of [...VOICE.calls.keys()]) voiceDrop(id);
  for (const id of [...VOICE.rx.keys()]) voiceRxEnd(id);
  if (VOICE.stream) for (const t of VOICE.stream.getTracks()) t.stop();
  VOICE.stream = null; VOICE.talk = false; const v = $('vox'); if (v) v.style.display = 'none';
}
// a call from another player: listen only, our own voice goes out on our own call to him
function voiceAnswer(call) { call.answer(); call.on('stream', s => voiceRx(call.peer, s)); call.on('close', () => voiceRxEnd(call.peer)); }
function voiceRx(id, stream) {
  if (!AU.ctx) initAudio();
  const C = AU.ctx; voiceRxEnd(id);
  const el = new Audio(); el.srcObject = stream; el.muted = true; el.play().catch(() => {});   // Chrome plays a remote stream through Web Audio only while an element holds it
  const src = C.createMediaStreamSource(stream);
  const hp = C.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 480;
  const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2700;
  const pk = C.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1600; pk.Q.value = 1.1; pk.gain.value = 9;
  const ws = C.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 6) * 0.8; } ws.curve = curve;
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -28; comp.ratio.value = 8;
  const gate = C.createGain(); gate.gain.value = 0;
  src.connect(hp); hp.connect(lp); lp.connect(pk); pk.connect(ws); ws.connect(comp); comp.connect(gate); gate.connect(AU.out || C.destination);
  // the hiss of the band under the voice
  if (!VOICE.noise) { const b = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; VOICE.noise = b; }
  const ns = C.createBufferSource(); ns.buffer = VOICE.noise; ns.loop = true;
  const nb = C.createBiquadFilter(); nb.type = 'bandpass'; nb.frequency.value = 2300; nb.Q.value = 0.7;
  const ng = C.createGain(); ng.gain.value = 0.05; ns.connect(nb); nb.connect(ng); ng.connect(gate); ns.start();
  VOICE.rx.set(id, { el, src, gate, ns, on: false });
}
function voiceRxEnd(id) { const r = VOICE.rx.get(id); if (!r) return; try { r.ns.stop(); r.gate.disconnect(); r.src.disconnect(); } catch (e) {} r.el.srcObject = null; VOICE.rx.delete(id); }
function squelch(open) { if (!AU.ctx) return; const t = anow(); burst(AU.out, t, 'bandpass', open ? 2600 : 1900, 0.9, open ? 0.07 : 0.16, 0.22); SND.beep(open ? 1250 : 900, 0.03); }
// someone pressed or let go of the talk button
function voicePtt(d) {
  VOICE.sides.set(d.id, d.side);
  const ally = d.side === PL.side, r = VOICE.rx.get(d.id);
  if (r) { r.on = d.on && ally; r.gate.gain.setTargetAtTime(r.on ? 1.6 : 0, anow(), 0.02); }
  if (ally && GAME.state === 'play') squelch(d.on);
}
function voiceTick() {
  const want = !!KEY.KeyK && MP.on && GAME.state === 'play' && !!PL.body;
  if (want !== VOICE.talk) {
    VOICE.talk = want;
    if (want && !VOICE.stream) voiceMic();
    if (VOICE.stream) for (const t of VOICE.stream.getAudioTracks()) t.enabled = want;
    const msg = { k: 'ptt', id: NET.peer ? NET.peer.id : '', on: want, side: PL.side };
    if (MP.host) { for (const c of NET.conns) if (c.open) try { c.send(msg); } catch (e) {} } else if (NET.host) try { NET.host.send(msg); } catch (e) {}
    squelch(want);
  }
  const anyIn = [...VOICE.rx.values()].some(r => r.on), v = $('vox');
  if (v) { const t = VOICE.talk ? tr('voxMe') : anyIn ? tr('voxAlly') : ''; v.textContent = t; v.style.display = t ? 'block' : 'none'; }
}

// ---- the menu ----
function netMenu() { show('mNet'); if (!MP.on) { netStatus(''); $('nSides').style.display = 'none'; } }
(function netBind() {
  $('bNet').onclick = netMenu;
  $('nHost').onclick = () => netHost();
  $('nJoinSov').onclick = () => netJoin('sov');
  $('nJoinMuj').onclick = () => netJoin('muj');
  $('nSov').onclick = () => missionMenu('sov');
  $('nMuj').onclick = () => missionMenu('muj');
  $('nCode').addEventListener('keydown', e => e.stopPropagation());
  i18n();
})();
