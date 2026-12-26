'use strict';
// ======================= THERMAL CAMERA =======================
// The picture from the nose of a guided missile. Warm things are drawn with their own heat: running machines and people
// white, wrecks and empty vehicles grey; the land is a dim grey of its own by day and by night, the sky is cold and black.
// Only the frame itself is different: light, fog and materials are put back right after it is drawn.
const TH = { on: false, mats: {}, swaps: [], col: new THREE.Color(), fog: new THREE.Color(), sunC: new THREE.Color(), hemC: new THREE.Color(), hemG: new THREE.Color(), clear: new THREE.Color(), lbl: null };
function thMat(heat, skin) {
  const k = heat + (skin ? 's' : ''); if (TH.mats[k]) return TH.mats[k];
  return TH.mats[k] = new THREE.ShaderMaterial({
    uniforms: { heat: { value: heat } }, skinning: !!skin, side: THREE.DoubleSide, toneMapped: false, fog: false,
    vertexShader: `varying vec3 vN; varying vec3 vP;
      #include <common>
      #include <skinning_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        vN = transformedNormal;
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        #include <logdepthbuf_vertex>
        vP = -mvPosition.xyz; }`,
    fragmentShader: `uniform float heat; varying vec3 vN; varying vec3 vP;
      #include <common>
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        float f = abs(dot(normalize(vN), normalize(vP))); gl_FragColor = vec4(vec3(heat * (0.72 + 0.28 * f)), 1.0); }`,
  });
}
function thHeat(u) {
  if (u.kind === 'man') return u.alive ? 0.95 : (u.deadT || 0) < 60 ? 0.7 : 0.45;
  if (!u.alive) return 0.8;                                  // it burns
  return u.crew || u.player || u.remote || u.mirror ? 1 : 0.5;
}
const _thFrame = renderFrame;
renderFrame = function (dt) {
  const on = $('fpv').style.display === 'block' && GAME.state !== 'menu';
  if (on !== TH.on) {
    TH.on = on; renderer.domElement.style.filter = on && !POST.on ? 'grayscale(1) contrast(1.15)' : '';
    if (!TH.lbl) { TH.lbl = document.createElement('div'); TH.lbl.style.cssText = 'position:absolute;right:26px;top:50%;font:700 14px monospace;color:rgba(230,255,230,.9);text-shadow:0 0 3px #000'; $('fpv').appendChild(TH.lbl); } TH.lbl.textContent = tr('thLbl');
  }
  if (!on) return _thFrame(dt);
  const sv = { exp: renderer.toneMappingExposure, si: sun.intensity, hi: hemi.intensity, fd: scene.fog.density, bloom: POST.mat.uniforms.bloom.value, ca: renderer.getClearAlpha(), env: [], hid: [], bg: scene.background };
  TH.fog.copy(scene.fog.color); TH.sunC.copy(sun.color); TH.hemC.copy(hemi.color); TH.hemG.copy(hemi.groundColor); renderer.getClearColor(TH.clear);
  renderer.toneMappingExposure = 0.34; sun.intensity = 1.1; hemi.intensity = 1.5; sun.color.setHex(0xffffff); hemi.color.setHex(0xffffff); hemi.groundColor.setHex(0x9a9a9a);
  scene.fog.density = Math.min(scene.fog.density, 0.0002); scene.fog.color.setRGB(0.05, 0.05, 0.05); FOGD.value = scene.fog.density;
  scene.background = null; renderer.setClearColor(0x080808, 1); POST.mat.uniforms.bloom.value = 0.3;
  for (const o of [sky, AT.clouds, CYC.stars, CYC.rain]) if (o && o.visible) { o.visible = false; sv.hid.push(o); }
  const own = PL.fiber || ATGM.p; if (own && own.mesh && own.mesh.visible) { own.mesh.visible = false; sv.hid.push(own.mesh); }   // the camera sits in its nose
  const S = TH.swaps, seen = u => {
    const m = u.root, heat = thHeat(u); if (!m || !m.visible || camera.position.distanceToSquared(u.pos) > 1.6e7) return;
    m.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return; S.push(o, o.material); o.material = thMat(heat, o.isSkinnedMesh); });
  };
  try { for (const u of UNITS) seen(u); for (const o of [WAR.imp, WAR.truck, ...(WAR.near || [])]) if (o && o.visible) { S.push(o, o.material); o.material = thMat(0.94); }   // the distant squads of the big war
    _thFrame(dt); }
  finally {
    for (let i = 0; i < S.length; i += 2) S[i].material = S[i + 1]; S.length = 0;
    renderer.toneMappingExposure = sv.exp; sun.intensity = sv.si; hemi.intensity = sv.hi; scene.fog.density = FOGD.value = sv.fd; scene.fog.color.copy(TH.fog);
    sun.color.copy(TH.sunC); hemi.color.copy(TH.hemC); hemi.groundColor.copy(TH.hemG); scene.background = sv.bg; renderer.setClearColor(TH.clear, sv.ca); POST.mat.uniforms.bloom.value = sv.bloom;
    for (const o of sv.hid) o.visible = true;
  }
};
