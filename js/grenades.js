'use strict';
// ======================= THE GRENADES =======================
// The loadout has a section of its own for them: one kind or two, the number is shared between them. G throws, V takes the other kind.
// Offensive ones throw few splinters and only near, defensive ones (F-1, Mk 2) far beyond the throw: get down or behind something.
// Some burst on contact, one goes through armour, others only smoke, blind or burn: what those do is in smoke.js.
// (Loaded before mp.js: the network knows a shell by its number in PSPEC.)
const GND = { S: [], T: [], fr: null, boom: 0, white: 0, el: null, max: 2 };
const grFuse = (g, y, c = 0x8d8f86) => { part(g, CYL(0.011, 0.013, 0.05, 8), smat(c, 0.45), 0, y + 0.02, 0); part(g, BOX(0.012, 0.075, 0.005), smat(0x6f7468, 0.5), 0, y - 0.004, -0.032, 0.16); part(g, BOX(0.012, 0.005, 0.03), smat(0x6f7468, 0.5), 0, y + 0.038, -0.014); const r = new THREE.TorusGeometry(0.012, 0.0016, 5, 12); part(g, r, smat(0xb0aea4, 0.4), 0.018, y + 0.03, 0); };
const grBall = (R, k, col, rib) => () => {   // rib: the squares of a cast-iron shell
  const g = new THREE.Group(), n = rib ? 24 : 14, P = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI, q = rib && i > 3 && i < n - 3 ? 1 - 0.08 * (i % 4 === 0) : 1; P.push(new THREE.Vector2(Math.max(0.0005, Math.sin(a) * R * q), -Math.cos(a) * R * k)); }
  const s = new THREE.LatheGeometry(P, rib ? 32 : 18); if (rib) { const A = s.attributes.position; for (let i = 0; i < A.count; i++) { const v = i / (n + 1) | 0, q = v % 4 === 0 && Math.abs(A.getY(i)) < R * k * 0.88 ? 0.93 : 1; A.setX(i, A.getX(i) * q); A.setZ(i, A.getZ(i) * q); } s.computeVertexNormals(); }
  part(g, s, smat(col, 0.7)); if (!rib) { const t = new THREE.TorusGeometry(R * 1.01, 0.0022, 5, 22); t.rotateX(Math.PI / 2); part(g, t, smat(col, 0.7)); } grFuse(g, R * k); return g;
};
const grCan = (R, L, col, band) => () => { const g = new THREE.Group(); part(g, CYL(R, R, L, 16), smat(col, 0.65)); for (const s of [-1, 1]) part(g, CYL(R * 1.04, R * 1.04, 0.006, 16), smat(col, 0.55), 0, s * L / 2, 0); if (band) part(g, CYL(R * 1.012, R * 1.012, 0.016, 16), smat(band, 0.8), 0, L * 0.18, 0); grFuse(g, L / 2); return g; };
const grRkg = () => { const g = new THREE.Group(), m = smat(0x4b5233, 0.7), c = new THREE.ConeGeometry(0.085, 0.12, 12, 1, true); tubeZ(g, 0.036, 0.13, m, 0, 0, -0.05, 14); tubeZ(g, 0.016, 0.12, smat(0x3a3f2a, 0.8), 0, 0, 0.07, 10); part(g, c, new THREE.MeshStandardMaterial({ color: 0x8c8a66, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0.19, -Math.PI / 2); return g; };
PSPEC.grenade.mesh = grBall(0.029, 1.3, 0x46512f);   // the RGD-5
// fr: splinters thrown [how many, how far, how heavy]; gr: what else it does
Object.assign(PSPEC, {
  gr_f1: { v: 0, g: 9.8, size: 1.3, r: 6.5, dmg: 240, kind: 'blast', life: 3.6, trail: 0, bounce: true, fr: [2600, 55, 2.2], mesh: grBall(0.0275, 1.45, 0x39442b, 1) },
  gr_rgo: { v: 0, g: 9.8, size: 1.3, r: 6.5, dmg: 230, kind: 'blast', life: 3.6, trail: 0, fr: [1900, 40, 1.8], mesh: grBall(0.03, 1.12, 0x3f4a30, 1) },
  gr_rkg: { v: 0, g: 9.8, size: 1.8, r: 5, dmg: 900, bl: 260, kind: 'heat', life: 7, trail: 0, mesh: grRkg },
  gr_smk: { v: 0, g: 9.8, size: 1, r: 1, dmg: 0, kind: 'blast', life: 2.2, trail: 0, bounce: true, gr: 'smoke', cl: [10, 70, 0xa8a9a6, 0x949693], mesh: grCan(0.023, 0.2, 0x5b5c49) },
  gr_fb: { v: 0, g: 9.8, size: 1, r: 1, dmg: 0, kind: 'blast', life: 2.4, trail: 0, bounce: true, gr: 'flash', mesh: grCan(0.03, 0.11, 0x2b2d2a, 0xc9c3ac) },
  gr_m67: { v: 0, g: 9.8, size: 1.2, r: 7, dmg: 230, kind: 'blast', life: 4.2, trail: 0, bounce: true, fr: [1500, 30, 1.7], mesh: grBall(0.032, 1, 0x4a5530) },
  gr_mk2: { v: 0, g: 9.8, size: 1.2, r: 6, dmg: 200, kind: 'blast', life: 4.4, trail: 0, bounce: true, fr: [2200, 50, 2], mesh: grBall(0.029, 1.5, 0x4c5230, 1) },
  gr_wp: { v: 0, g: 9.8, size: 0.8, r: 4, dmg: 90, kind: 'blast', life: 4, trail: 0, bounce: true, gr: 'wp', cl: [9, 30, 0xa9aaa7, 0x92948f], mesh: grCan(0.03, 0.13, 0x8a8d86, 0xd0b030) },
  gr_th: { v: 0, g: 9.8, size: 1, r: 1, dmg: 0, kind: 'blast', life: 2, trail: 0, bounce: true, gr: 'heat', mesh: grCan(0.031, 0.135, 0x7b3a30, 0x54202a) },
  gr_m18: { v: 0, g: 9.8, size: 1, r: 1, dmg: 0, kind: 'blast', life: 1.8, trail: 0, bounce: true, gr: 'smoke', cl: [8, 55, 0x7d3f92, 0x86619a], mesh: grCan(0.031, 0.135, 0x5a6340, 0x8a4fa0) },
});
const GRN = {   // t: the shell, v: how fast it is thrown, n: the name, d: what it is for
  rgd: { t: 'grenade', v: 17, n: { ru: 'РГД-5', uk: 'РГД-5', en: 'RGD-5' }, d: { ru: 'наступательная: осколки до 18 м', uk: 'наступальна: осколки до 18 м', en: 'offensive: splinters up to 18 m' } },
  f1: { t: 'gr_f1', v: 15, n: { ru: 'Ф-1 осколочная', uk: 'Ф-1 осколкова', en: 'F-1 fragmentation' }, d: { ru: 'осколки до 55 м: бросай из укрытия', uk: 'осколки до 55 м: кидай з укриття', en: 'splinters up to 55 m: throw it from cover' } },
  rgo: { t: 'gr_rgo', v: 16, n: { ru: 'РГО ударная', uk: 'РГО ударна', en: 'RGO impact' }, d: { ru: 'осколочная, рвётся от удара', uk: 'осколкова, вибухає від удару', en: 'fragmentation, bursts on contact' } },
  rkg: { t: 'gr_rkg', v: 13.5, n: { ru: 'РКГ-3 против танков', uk: 'РКГ-3 проти танків', en: 'RKG-3 anti-tank' }, d: { ru: 'прожигает броню при попадании', uk: 'пропалює броню при влучанні', en: 'burns through armour when it hits' } },
  rdg: { t: 'gr_smk', v: 15, n: { ru: 'РДГ-2 дымовая', uk: 'РДГ-2 димова', en: 'RDG-2 smoke' }, d: { ru: 'завеса на минуту, враг не видит сквозь неё', uk: 'завіса на хвилину, ворог не бачить крізь неї', en: 'a screen for a minute, nobody sees through it' } },
  zar: { t: 'gr_fb', v: 17, n: { ru: '«Заря-2» светозвуковая', uk: '«Зоря-2» світлозвукова', en: 'Zarya-2 stun' }, d: { ru: 'слепит и глушит, не убивает', uk: 'сліпить і глушить, не вбиває', en: 'blinds and deafens, does not kill' } },
  m67: { t: 'gr_m67', v: 17, n: { ru: 'M67 осколочная', uk: 'M67 осколкова', en: 'M67 fragmentation' }, d: { ru: 'осколки до 30 м', uk: 'осколки до 30 м', en: 'splinters up to 30 m' } },
  mk2: { t: 'gr_mk2', v: 15.5, n: { ru: 'Mk 2 осколочная', uk: 'Mk 2 осколкова', en: 'Mk 2 fragmentation' }, d: { ru: 'осколки до 50 м: бросай из укрытия', uk: 'осколки до 50 м: кидай з укриття', en: 'splinters up to 50 m: throw it from cover' } },
  wp: { t: 'gr_wp', v: 15, n: { ru: 'M34 фосфорная', uk: 'M34 фосфорна', en: 'M34 white phosphorus' }, d: { ru: 'поджигает и ставит дым', uk: 'підпалює і ставить дим', en: 'sets fire and makes smoke' } },
  th: { t: 'gr_th', v: 14, n: { ru: 'AN-M14 термитная', uk: 'AN-M14 термітна', en: 'AN-M14 thermite' }, d: { ru: 'прожигает двигатель машины', uk: 'пропалює двигун машини', en: 'burns through the engine of a machine' } },
  m18: { t: 'gr_m18', v: 15, n: { ru: 'M18 дымовая', uk: 'M18 димова', en: 'M18 smoke' }, d: { ru: 'цветная завеса на 55 секунд', uk: 'кольорова завіса на 55 секунд', en: 'a coloured screen for 55 seconds' } },
};
const GR_CHOICE = { sov: ['rgd', 'f1', 'rgo', 'rkg', 'rdg', 'zar'], muj: ['m67', 'mk2', 'rkg', 'wp', 'th', 'm18'] };
const GR_TX = { lab: { ru: 'Гранаты (одна или две на выбор)', uk: 'Гранати (одна або дві на вибір)', en: 'Grenades (one kind or two)' }, sw: { ru: 'сменить', uk: 'змінити', en: 'other' }, none: { ru: 'Гранат нет', uk: 'Гранат немає', en: 'No grenades left' } };
const grList = (L, side) => { const C = GR_CHOICE[side] || GR_CHOICE.sov, l = (L && Array.isArray(L.gren) ? L.gren : []).filter(k => C.includes(k)).slice(0, GND.max); return l.length ? l : [C[0]]; };
// PL.gk: the kinds he carries, PL.gn: how many of each, PL.gc: which one is in the hand. PL.grenades stays the sum of them for the rest of the game
PL.gk = ['rgd']; PL.gn = { rgd: 4 }; PL.gc = 0;
Object.defineProperty(PL, 'grenades', { enumerable: true, configurable: true, get() { let n = 0; for (const k of PL.gk) n += PL.gn[k] || 0; return n; }, set(v) {
  let d = Math.max(0, Math.round(v || 0)) - PL.grenades; const N = PL.gn;
  for (; d > 0; d--) { let b = PL.gk[0]; for (const k of PL.gk) if ((N[k] || 0) < (N[b] || 0)) b = k; N[b] = (N[b] || 0) + 1; }
  for (; d < 0; d++) { const c = N[PL.gk[PL.gc]] > 0 ? PL.gk[PL.gc] : PL.gk.find(k => N[k] > 0); N[c]--; }
} });
const grKit = (L, side) => { PL.gk = grList(L, side); PL.gn = {}; PL.gc = 0; };
function grCur() { if (!(PL.gn[PL.gk[PL.gc]] > 0)) { const i = PL.gk.findIndex(k => PL.gn[k] > 0); if (i >= 0) PL.gc = i; } return PL.gk[PL.gc] || 'rgd'; }
function grSwap() { if (PL.gk.length < 2) return; PL.gc = (PL.gc + 1) % PL.gk.length; if (!(PL.gn[PL.gk[PL.gc]] > 0)) grCur(); SND.click(); }
function grHud() { const c = grCur(); return PL.gk.map(k => { const s = `${Lx(GRN[k].n)} <b>${PL.gn[k] || 0}</b>`; return k === c ? `<span style="color:#f2c94c">${s}</span>` : `<span style="opacity:.6">${s}</span>`; }).join(' · ') + (PL.gk.length > 1 ? ` <span style="opacity:.6">V ${Lx(GR_TX.sw)}</span>` : '') + '<br>'; }
function grLoadout(L, side) {   // called by renderLoadout
  const box = $('lGren'); if (!box) return; $('lGrenL').textContent = Lx(GR_TX.lab); box.innerHTML = ''; L.gren = grList(L, side);
  for (const k of GR_CHOICE[side]) optBtn(box, `${Lx(GRN[k].n)}<small style="display:block;opacity:.75">${Lx(GRN[k].d)}</small>`, L.gren.includes(k), () => { const l = L.gren.filter(q => q !== k); if (l.length === L.gren.length) { l.push(k); if (l.length > GND.max) l.shift(); } L.gren = l.length ? l : [k]; renderLoadout(); });
}
// what a soldier of the AI throws: the far splinters only at a man far enough away
const grAi = (u, d) => { const r = Math.random(); return u.side === 'muj' ? d > 24 && r < 0.35 ? 'gr_mk2' : 'gr_m67' : d > 24 && r < 0.35 ? 'gr_f1' : r > 0.8 ? 'gr_rgo' : 'grenade'; };
