'use strict';
// The lighting of every material asks how much daylight reaches a place under the ground (underlight.js fills in the rooms).
// Loaded before anything is drawn: shaders put together earlier would not know of it.
// cvR: [how many, middle x, z, reach], then for each room or corridor three vectors: [x, z, half sizes], [ceiling, height, opening x, z], [way walked by the light, slope of the ceiling]
const UL = { N: 16, U: null, t: 0 }; UL.U = new Float32Array((UL.N * 3 + 1) * 4);
{ const C = THREE.ShaderChunk, rep = (k, a, b) => { if (!C[k].includes(a)) console.error('underlight: ' + a); C[k] = C[k].split(a).join(b); }, n = UL.N;
  C.lights_pars_begin = `uniform vec4 cvR[${n * 3 + 1}];
    vec2 cvLit(vec3 p) {   // what is left here of the sky, and of the sun
      float L = -1.0; int n = distance(p.xz, cvR[0].yz) > cvR[0].w ? 0 : int(cvR[0].x);   // a loop as long as there are rooms here: none, nothing to pay
      for (int i = 0; i < n; i++) { vec4 a = cvR[1 + i * 3]; vec2 d = p.xz - a.xy; if (abs(d.x) > a.z || abs(d.y) > a.w) continue;
        vec4 b = cvR[2 + i * 3], c = cvR[3 + i * 3]; float t = b.x + c.y * d.x + c.z * d.y; if (p.y > t || p.y < t - b.y) continue; L = max(L, exp(-max(c.x + distance(p.xz, b.zw), 0.0) * 0.36)); }
      return L < 0.0 ? vec2(1.0) : vec2(max(L, 0.045), smoothstep(0.4, 0.8, L)); }
` + C.lights_pars_begin;
  rep('lights_fragment_begin', 'geometry.position = - vViewPosition;', 'geometry.position = - vViewPosition; vec2 cvS = cvLit(cameraPosition - vViewPosition * mat3(viewMatrix));');
  rep('lights_fragment_begin', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color *= cvS.y;');
  C.lights_fragment_maps += `
#if defined( RE_IndirectDiffuse )
  irradiance *= cvS.x; iblIrradiance *= cvS.x;
#endif
#if defined( RE_IndirectSpecular )
  radiance *= cvS.x; clearcoatRadiance *= cvS.x;
#endif
`;
  for (const k of ['standard', 'physical', 'phong']) THREE.ShaderLib[k].uniforms.cvR = { value: UL.U }; }   // one array for all the materials: three.js does not copy it
