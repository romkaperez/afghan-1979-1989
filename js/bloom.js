'use strict';
// ======================= BLOOM =======================
// Two glows: the narrow one round every bright thing (gfx.js) and a wide soft halo from the same picture made four times smaller still, so a
// fire, a flash, a lamp or the sun lights the air about it. The setting: off, normal, strong. The low graphics have no second pass, so no glow.
const BLM = { c: null, d: null, k: [[0, 0], [1.1, 1.9], [1.4, 3.6]] };
const blmLv = () => CFG.bloom ?? 1;
BLOOM.bright.fragmentShader = BLOOM.bright.fragmentShader.replace('max(l, max(c.r, c.g) * 0.92)', 'max(l, max(max(c.r, c.g) * 0.96, c.b * 0.82))').replace('smoothstep(0.8, 1.0,', 'smoothstep(0.76, 1.0,'); BLOOM.bright.needsUpdate = true;
BLM.mix = quadMat('uniform sampler2D tA, tC; uniform vec2 k; varying vec2 vUv; void main(){ vec3 w = texture2D(tC, vUv).rgb; gl_FragColor = vec4(texture2D(tA, vUv).rgb * k.x + w * k.y, 1.0); }', { tA: { value: null }, tC: { value: null }, k: { value: new THREE.Vector2(1, 1) } });
const _blmSet = bloomSetup; bloomSetup = function (w, h) {
  _blmSet(w, h); const a = Math.max(1, w >> 4), b = Math.max(1, h >> 4), o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
  if (!BLM.c) { BLM.c = new THREE.WebGLRenderTarget(a, b, o); BLM.d = new THREE.WebGLRenderTarget(a, b, o); } else { BLM.c.setSize(a, b); BLM.d.setSize(a, b); } BLM.px = [1 / a, 1 / b];
};
const _blmPass = bloomPass; bloomPass = function (src) {
  _blmPass(src); const [k1, k0] = BLM.k[blmLv()] || BLM.k[1], k2 = k0 * (CYC.on ? 1 + 2.2 * (1 - clamp(CYC.tw, 0, 1)) : 1);   // the grading darkens the night, so a lamp needs more there
  if (!BLM.c) bloomSetup(POST.size.x, POST.size.y);
  if (k2 && POST.mat.uniforms.mono.value < 0.5) {
    const U = BLOOM.blur.uniforms; let s = BLOOM.a.texture;
    for (let i = 0; i < 4; i++) { U.tD.value = s; U.dir.value.set(BLM.px[0] * (0.8 + i * 0.6), 0); quadPass(BLOOM.blur, BLM.d); U.tD.value = BLM.d.texture; U.dir.value.set(0, BLM.px[1] * (0.8 + i * 0.6)); quadPass(BLOOM.blur, BLM.c); s = BLM.c.texture; }
  }
  if (k1 !== 1 || k2) { const U = BLM.mix.uniforms; U.tA.value = BLOOM.a.texture; U.tC.value = BLM.c.texture; U.k.value.set(k1, POST.mat.uniforms.mono.value < 0.5 ? k2 : 0); quadPass(BLM.mix, BLOOM.b); const t = BLOOM.a; BLOOM.a = BLOOM.b; BLOOM.b = t; }
  POST.quad.material = POST.mat;
};
{ const T = [{ ru: 'Свечение (блум)', uk: 'Світіння (блум)', en: 'Glow (bloom)' }, { ru: 'выкл', uk: 'вимк', en: 'off' }, { ru: 'обычное', uk: 'звичайне', en: 'normal' }, { ru: 'сильное', uk: 'сильне', en: 'strong' }];
  const d = document.createElement('div'); d.className = 'opt'; const lab = document.createElement('label'), row = document.createElement('div'); row.className = 'row'; row.id = 'sBloom'; d.append(lab, row); $('sGrade').parentNode.after(d);
  const put = () => { lab.textContent = Lx(T[0]); [...row.children].forEach((e, i) => { e.textContent = Lx(T[i + 1]); e.classList.toggle('on', i === blmLv()); }); };
  for (let i = 0; i < 3; i++) { const e = document.createElement('button'); e.onclick = () => { CFG.bloom = i; saveCfg(); put(); }; row.appendChild(e); } const _i = i18n; i18n = function () { _i(); put(); }; put(); }
