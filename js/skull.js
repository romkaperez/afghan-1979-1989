'use strict';
// ======================= A BROKEN SKULL =======================
// A bullet or a splinter in the head, a near blast, a bad fall or a flight before a nuclear front can crack the skull. Until the
// head is fixed (H: a splint and gauze) you see double, the sight throbs and darkens, you cannot run, the hands drift and blood goes
// slowly. The bone knits like the others, only longer; the men at your side get it too, and their medics look after them.
const SK_ASK = { ru: 'зафиксировать голову: перелом черепа', uk: 'зафіксувати голову: перелом черепа', en: 'fix the head: broken skull' };
const skOpen = u => !!(u.wdB && u.wdB.head && u.wdB.head.st === 'open');
const wdBrk = u => Object.keys(u.wdB || {}).find(p => u.wdB[p].st === 'open') || '';
const skEye = B => { const q = B && B.alive && GAME.state !== 'menu' && B.wdB && B.wdB.head; return !q ? 0 : q.st === 'open' ? 0.75 : 0.3 * (1 - (q.k || 0)); };
function skHit(u, q) {
  u.kon = Math.max(u.kon || 0, 0.7); u.kon0 = u.kon; u.konT = WD.t;
  if (u.isPlayer) { PL.deaf = Math.max(PL.deaf, 3); BW.sway = 1; BW.st = 0; HUD.msg(Lx({ ru: 'Перелом черепа! Зафиксируй голову (H) или зови медика', uk: 'Перелом черепа! Зафіксуй голову (H) або клич медика', en: 'Your skull is broken! Fix your head (H) or find a medic' })); return; }
  if (!q.S) return; const o = q.o = new THREE.Mesh(wdHole(0, 0.105, 2), WD_MAT); o.position.set(-0.055, 0.03, -0.074); o.rotation.y = Math.atan2(-0.055, -0.074); o.scale.setScalar(0.7); q.S[0].add(o);   // blood from under the hat, over the temple
}
function skCap(u, q) {   // gauze round the brow and under the chin; the medic adds a collar that holds the neck
  wdOff(q); if (!q.S || u.isPlayer) return; const g = q.o = new THREE.Group(), a = new THREE.Mesh(wdBand(0.094, 0.104, 0.05, 2, 4), WD_CLOTH), b = new THREE.Mesh(wdBand(0.087, 0.126, 0.045, 2, -10), WD_CLOTH); a.position.y = 0.045; a.rotation.x = 0.12; b.rotation.x = Math.PI / 2; b.position.set(0, 0, -0.022); g.add(a, b);
  if (q.med) { const c = new THREE.Mesh(wdBand(0.068, 0.074, 0.07, 1, -10), WD_CLOTH); c.position.set(0, -0.125, 0.008); g.add(c); } g.traverse(o => { if (o.isMesh) o.castShadow = true; }); q.S[0].add(g);
}
function skDraw(x, ln, q) {   // on the figure
  if (q.st === 'open') { for (const [c, w] of [['#7a0f08', 4.4], ['#fff6e0', 1.7]]) { ln(c, w, 48, 5.5, 50.5, 10, 47.5, 13.5, 52, 17, 50, 22); ln(c, w * 0.75, 52, 17, 56.5, 15.5, 58, 11.5); ln(c, w * 0.6, 47.5, 13.5, 43.5, 15); } return; }
  for (const y of [11, 15, 19]) { ln('#2b271d', 4.2, 40.5, y + 1, 63.5, y - 0.6); ln('#f3edd8', 2.8, 40.5, y + 1, 63.5, y - 0.6); } for (const s of [-1, 1]) ln('#efe8d0', 2.6, 52 + s * 11, 20, 52 + s * 9.5, 28, 52 + s * 4, 35);
}
const skLine = q => q.st === 'open' ? `<b>${Lx({ ru: 'перелом черепа', uk: 'перелом черепа', en: 'broken skull' })}</b>` : `${Lx({ ru: 'череп срастается', uk: 'череп зростається', en: 'the skull knits' })} ${Math.floor((q.k || 0) * 100)}%`;
