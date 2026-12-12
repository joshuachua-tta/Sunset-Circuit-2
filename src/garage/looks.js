// ---------------------------------------------------------------- garage looks
// A soft sky-and-ground picture the shiny paint finishes reflect.
const envTex = (() => {
  const t = canvasTexture(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#6f8fd8'); gr.addColorStop(0.42, '#ffd9b0'); gr.addColorStop(0.5, '#fff6e9'); gr.addColorStop(0.56, '#5a4a52'); gr.addColorStop(1, '#2a2230');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
})();
// Paint finishes (12-11: 5 old + 11 new): the shader finishes (patterns made from the
// car's own coordinates, so they need no textures)
const FINISHES = {
  gloss:    { name: 'Gloss',       spec: 0x5a5a5a, shine: 60,  mix: 0.14 },
  matte:    { name: 'Matte',       spec: 0x0c0c0c, shine: 4,   mix: 0.03 },
  satin:    { name: 'Satin',       spec: 0x2c2c2c, shine: 22,  mix: 0.07, fx: 'satin' },
  metallic: { name: 'Metallic',    spec: 0xa0a0a0, shine: 110, env: 0.22, mix: 0.3 },
  pearl:    { name: 'Pearl',       spec: 'pearl',  shine: 80,  env: 0.12, mix: 0.22 },
  candy:    { name: 'Candy',       spec: 0xffffff, shine: 150, env: 0.15, mix: 0.3, fx: 'candy' },
  flake:    { name: 'Metal Flake', spec: 0xb0b0b0, shine: 120, env: 0.12, mix: 0.25, fx: 'flake' },
  velvet:   { name: 'Velvet',      spec: 0x101010, shine: 6,   mix: 0.02, fx: 'velvet' },
  brushed:  { name: 'Brushed',     spec: 0xc0c0c0, shine: 70,  env: 0.18, mix: 0.35, fx: 'brushed' },
  carbon:   { name: 'Carbon',      spec: 0xffffff, shine: 130, env: 0.1, mix: 0.22, fx: 'carbon' },
  chrome:   { name: 'Chrome',      spec: 0xffffff, shine: 180, env: 0.6, mix: 0.62 },
  chameleon:{ name: 'Chameleon',   spec: 0xffffff, shine: 120, env: 0.12, mix: 0.25, fx: 'chameleon' },
  holo:     { name: 'Holographic', spec: 0xffffff, shine: 140, env: 0.15, mix: 0.3, fx: 'holo' },
  neon:     { name: 'Neon',        spec: 0x606060, shine: 60,  mix: 0.1, fx: 'neon' },
  rust:     { name: 'Barn Find',   spec: 0x080808, shine: 4,   mix: 0.02, fx: 'rust' },
  magma:    { name: 'Magma',       spec: 0x303030, shine: 30,  mix: 0.05, fx: 'magma' },
  // prestige finishes (12-11): hidden until prestige 2 / 4
  gilded:   { name: 'Gold Leaf',   spec: 0xffe0a0, shine: 120, env: 0.2, mix: 0.3, fx: 'gilded' },
  opal:     { name: 'Opal',        spec: 0xffffff, shine: 140, env: 0.15, mix: 0.25, fx: 'opal' }
};
const FX_GLSL = {
  common: `
varying vec3 vObj; varying vec3 vObjN;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
vec2 plane(){ vec3 n = abs(vObjN); return n.x > n.y ? vObj.zy : vObj.zx; }
vec3 hue(vec3 c, float a){ const vec3 k = vec3(0.57735); float ca = cos(a); return c*ca + cross(k, c)*sin(a) + k*dot(k, c)*(1.0-ca); }
vec3 rainbow(float t){ return 0.5 + 0.5*cos(6.2832*(t + vec3(0.0, 0.33, 0.67))); }`,
  diffuse: {
    candy: `diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.6)) * 0.95;`,
    carbon: `{ vec2 p = plane() * 16.0; float cx = floor(p.x), cy = floor(p.y);
      float tw = mod(cx + floor(cy * 0.5), 2.0); vec2 f = fract(p);
      float sh = tw > 0.5 ? 0.55 + 0.45 * sin(f.x * 3.1416) : 0.55 + 0.45 * sin(f.y * 3.1416);
      diffuseColor.rgb = mix(vec3(0.06), diffuseColor.rgb * 0.5, 0.6) * (0.35 + 0.9 * sh); }`,
    brushed: `{ vec2 p = plane(); float s = n2(vec2(p.x * 2.0, p.y * 120.0)) * 0.6 + n2(vec2(p.x * 6.0, p.y * 300.0)) * 0.4;
      diffuseColor.rgb *= 0.55 + 0.6 * s; }`,
    rust: `{ vec2 p = plane(); float m = n2(p * 3.0) * 0.6 + n2(p * 9.0) * 0.3 + n2(p * 30.0) * 0.1;
      float r = smoothstep(0.52, 0.6, m); vec3 rust = mix(vec3(0.42, 0.18, 0.07), vec3(0.62, 0.32, 0.12), n2(p * 50.0));
      diffuseColor.rgb = mix(diffuseColor.rgb * (0.75 + 0.25 * n2(p * 20.0)), rust, r); }`,
    magma: `{ vec2 p = plane() * 2.2; float m = abs(n2(p) - 0.5) + abs(n2(p * 2.3 + 7.0) - 0.5) * 0.5;
      diffuseColor.rgb = mix(vec3(0.05, 0.04, 0.045), diffuseColor.rgb * 0.15, 0.4); }`,
    gilded: `{ vec2 p = plane() * 6.0; float h = h21(floor(p)); vec2 f = fract(p);
      float edge = smoothstep(0.0, 0.07, min(min(f.x, f.y), min(1.0 - f.x, 1.0 - f.y)));
      diffuseColor.rgb = vec3(0.95, 0.68, 0.2) * (0.78 + 0.3 * h) * (0.72 + 0.28 * edge); }`
  },
  final: {
    gilded: `{ vec3 c = floor(vObj * 120.0); float h = h21(c.xy + c.z * 3.1);
      float tw = pow(max(0.0, sin(h * 80.0 + dot(normalize(vViewPosition), vec3(9.0, 13.0, 7.0)))), 30.0);
      gl_FragColor.rgb += vec3(1.0, 0.9, 0.6) * step(0.8, h) * tw; }`,
    opal: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); vec3 rb = rainbow(fr * 1.2 + n2(plane() * 3.0) * 0.9);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(0.95), rb, 0.55) * (0.6 + 0.5 * dot(gl_FragColor.rgb, vec3(0.33))), 0.4 + 0.3 * fr); }`,
    satin: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb *= 0.92 + 0.18 * fr; }`,
    candy: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb += diffuse * 0.35 * pow(fr, 2.0); }`,
    flake: `{ vec3 c = floor(vObj * 160.0); float h = h21(c.xy + c.z * 3.1);
      float tw = pow(max(0.0, sin(h * 80.0 + dot(normalize(vViewPosition), vec3(9.0, 13.0, 7.0)))), 30.0);
      gl_FragColor.rgb += step(0.82, h) * tw * 0.9; }`,
    velvet: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb = gl_FragColor.rgb * 0.8 + diffuse * 0.9 * pow(fr, 2.5); }`,
    chameleon: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb = hue(gl_FragColor.rgb, fr * 3.0); }`,
    holo: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); vec3 rb = rainbow(fr * 1.6 + vObj.z * 0.25 + vObj.y * 0.4);
      gl_FragColor.rgb = mix(gl_FragColor.rgb, rb * (0.5 + 0.6 * dot(gl_FragColor.rgb, vec3(0.33))), 0.6); }`,
    neon: `{ float fr = 1.0 - abs(dot(normalize(vViewPosition), normal)); gl_FragColor.rgb = gl_FragColor.rgb * 0.6 + diffuse * (0.55 + 0.9 * pow(fr, 2.0)); }`,
    magma: `{ vec2 p = plane() * 2.2; float m = abs(n2(p) - 0.5) + abs(n2(p * 2.3 + 7.0) - 0.5) * 0.5;
      float crack = 1.0 - smoothstep(0.02, 0.09, m); gl_FragColor.rgb += mix(diffuse, vec3(1.0, 0.85, 0.4), 0.3) * crack * 1.6; }`
  }
};
function finishShader(mat, fx) {
  mat.onBeforeCompile = fx ? sh => {
    sh.vertexShader = 'varying vec3 vObj; varying vec3 vObjN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vObjN = normal;');
    sh.fragmentShader = FX_GLSL.common + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (FX_GLSL.diffuse[fx] || ''))
      .replace('#include <tonemapping_fragment>', (FX_GLSL.final[fx] || '') + '\n#include <tonemapping_fragment>');
  } : () => {};
  mat.customProgramCacheKey = () => 'fin-' + (fx || 'none');
  mat.needsUpdate = true;
}
// Reflections setting on: paint, glass, chrome and rims mix in the sky picture.
// Off: only the shiny finishes reflect, the old way.
function setEnv(mat, amount, combine) {
  const env = amount > 0 ? envTex : null;
  if (mat.envMap !== env || mat.combine !== combine) { mat.envMap = env; mat.combine = combine; mat.needsUpdate = true; }
  mat.reflectivity = amount;
}
function reflectModel(m) {
  const f = FINISHES[m.finish] || FINISHES.gloss, on = gfx.reflect;
  setEnv(m.paint, on ? f.mix : f.env || 0, on ? THREE.MixOperation : THREE.MultiplyOperation);
  setEnv(m.glass, on ? 0.32 : 0, THREE.MixOperation);
  if (m.parts.chrome) setEnv(m.parts.chrome, on ? 0.5 : 0, THREE.MixOperation);
  if (m.parts.rims) setEnv(m.parts.rims, on ? 0.3 : 0, THREE.MixOperation);
}
const NITRO_COLOURS = {
  orange:  { name: 'Orange',  outer: 0xff8a2a, core: 0xcfe8ff },
  blue:    { name: 'Blue',    outer: 0x2a7bff, core: 0xd8f4ff },
  green:   { name: 'Green',   outer: 0x2aff6a, core: 0xeaffd8 },
  purple:  { name: 'Purple',  outer: 0xa040ff, core: 0xf0d8ff },
  pink:    { name: 'Pink',    outer: 0xff3aa8, core: 0xffe0f2 },
  white:   { name: 'White hot', outer: 0xd8e8ff, core: 0xffffff },
  gold:    { name: 'Gold',    outer: 0xffc030, core: 0xfff4c0 },
  rainbow: { name: 'Rainbow', outer: 0xff4040, core: 0xffffff },
  // 12-12 (Joshua: double the nitro colours): 8 more, the last three two-tone
  red:     { name: 'Racing Red', outer: 0xff2a2a, core: 0xffe2c8 },
  cyan:    { name: 'Ice Cyan',   outer: 0x2ae8ff, core: 0xf2ffff },
  lime:    { name: 'Toxic Lime', outer: 0x9cff1a, core: 0xf4ffd0 },
  magenta: { name: 'Magenta',    outer: 0xff2bf0, core: 0xffe2fb },
  teal:    { name: 'Teal',       outer: 0x00d6b4, core: 0xdcfff6 },
  ember:   { name: 'Ember',      outer: 0xff4a10, core: 0xffe23a },
  plasma:  { name: 'Plasma',     outer: 0x7a3dff, core: 0x6ff8ff },
  aurora:  { name: 'Aurora',     outer: 0x30ffa0, core: 0xff7af0 },
  starfire: { name: 'Starfire', outer: 0xff4fd8, core: 0xfff2a0 },     // prestige 2
  eclipse:  { name: 'Eclipse',  outer: 0x5a22ff, core: 0xffd890 }      // prestige 4
};
// Neon underglow (Joshua 12-01): a coloured pool on the road under the nose and the tail,
// plus a thin glowing strip under each bumper. Level rewards; Rainbow cycles.
const UNDERGLOW = {
  none:   { name: 'Off' },
  orange: { name: 'Sunset Orange', c: 0xff7a1a }, pink: { name: 'Hot Pink', c: 0xff2d95 }, red: { name: 'Racing Red', c: 0xff2a2a },
  gold:   { name: 'Gold', c: 0xffc83d }, lime: { name: 'Toxic Lime', c: 0x8cff2e }, cyan: { name: 'Ice Cyan', c: 0x3ff2ff },
  blue:   { name: 'Electric Blue', c: 0x2e6bff }, violet: { name: 'Ultra Violet', c: 0x9b3dff }, white: { name: 'Pure White', c: 0xf4f7ff },
  // 12-11: 14 more; the last five are animated (anim), like Rainbow
  mint: { name: 'Mint', c: 0x3dffb0 }, teal: { name: 'Teal', c: 0x00c2a8 }, magenta: { name: 'Magenta', c: 0xff2bf0 }, amber: { name: 'Amber', c: 0xffa000 },
  coral: { name: 'Coral', c: 0xff6f61 }, sky: { name: 'Sky', c: 0x6fc8ff }, lavender: { name: 'Lavender', c: 0xc8a0ff }, lemon: { name: 'Lemon', c: 0xffee4a },
  blood: { name: 'Blood Moon', c: 0xb0001a },
  rainbow: { name: 'Rainbow', c: 0xff4040, anim: 'rainbow', css: 'linear-gradient(90deg,#f44,#fd4,#4f6,#4cf,#a4f)' },
  pulse:  { name: 'Pulse', c: 0xff2d95, anim: 'pulse', css: 'radial-gradient(#ff2d95,#3a0a22)' },
  police: { name: 'Police', c: 0xff2030, anim: 'police', css: 'linear-gradient(90deg,#ff2030 50%,#2050ff 50%)' },
  fire:   { name: 'Fire', c: 0xff6a00, anim: 'fire', css: 'linear-gradient(90deg,#ff3a00,#ffc020)' },
  aurora: { name: 'Aurora', c: 0x30ff90, anim: 'aurora', css: 'linear-gradient(90deg,#30ff90,#9040ff)' },
  ocean:  { name: 'Ocean', c: 0x00e0ff, anim: 'ocean', css: 'linear-gradient(90deg,#00e0ff,#2040ff)' },
  // prestige glows (12-11): hidden until prestige 1 / 3 / 5
  halo:   { name: 'Halo', c: 0xfff0c0, anim: 'halo', css: 'radial-gradient(#fffbe8,#ffc93a)' },
  prism:  { name: 'Prism', c: 0xff4040, anim: 'prism', css: 'conic-gradient(#f44,#fd4,#4f6,#4cf,#a4f,#f44)' },
  legend: { name: 'Legend', c: 0xffc93a, anim: 'legend', css: 'linear-gradient(90deg,#ffe066,#ff4f9a,#5a2bd6)' }
};
const _ga = new THREE.Color(), _gb = new THREE.Color();
// animated underglow: sets the pool and strip colours (and pool brightness) for this moment
function animGlow(m, t, base) {
  const a = m.glowAnim, pool = m.ugPool, strip = m.ugStrip;
  if (a === 'rainbow') { pool.color.setHSL((t * 0.15) % 1, 1, 0.55); strip.color.copy(pool.color); return; }
  if (a === 'pulse') { const k = 0.5 + 0.5 * Math.sin(t * 3.2); pool.color.setHex(0xff2d95); strip.color.setHex(0xff2d95); pool.opacity = base * (0.25 + 0.75 * k); return; }
  if (a === 'police') { const red = Math.floor(t * 3) % 2 === 0; pool.color.setHex(red ? 0xff2030 : 0x2050ff); strip.color.setHex(red ? 0x2050ff : 0xff2030); return; }
  if (a === 'fire') { const f = 0.5 + 0.25 * Math.sin(t * 17) + 0.25 * Math.sin(t * 29 + 1.3); pool.color.copy(_ga.setHex(0xff3a00).lerp(_gb.setHex(0xffc020), f)); strip.color.copy(pool.color); pool.opacity = base * (0.75 + 0.25 * f); return; }
  if (a === 'halo') { const k = 0.5 + 0.5 * Math.sin(t * 1.4); pool.color.copy(_ga.setHex(0xffc93a).lerp(_gb.setHex(0xfffbe8), k)); strip.color.setHex(0xfffbe8); pool.opacity = base * (0.7 + 0.3 * k); return; }
  if (a === 'prism') { pool.color.setHSL((t * 0.25) % 1, 1, 0.55); strip.color.setHSL((t * 0.25 + 0.5) % 1, 1, 0.55); return; }
  if (a === 'legend') { const k = (t * 0.2) % 1, c = k < 1 / 3 ? [0xffe066, 0xff4f9a, k * 3] : k < 2 / 3 ? [0xff4f9a, 0x5a2bd6, k * 3 - 1] : [0x5a2bd6, 0xffe066, k * 3 - 2];
    pool.color.copy(_ga.setHex(c[0]).lerp(_gb.setHex(c[1]), c[2])); strip.color.setHex(0xfff3b8); pool.opacity = base * (0.85 + 0.15 * Math.sin(t * 9)); return; }
  const [x, y] = a === 'aurora' ? [0x30ff90, 0x9040ff] : [0x00e0ff, 0x2040ff];
  pool.color.copy(_ga.setHex(x).lerp(_gb.setHex(y), 0.5 + 0.5 * Math.sin(t * 0.9))); strip.color.copy(pool.color);
}
const glowTex = canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.save(); g.translate(w / 2, h / 2); g.scale(1, 0.62);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * 0.5, 0, Math.PI * 2); g.fill(); g.restore();
});
const glowPoolGeo = new THREE.PlaneGeometry(3.0, 2.6);
const DECALS = { none: 'None', circle: 'Roundel', square: 'Plate', bold: 'Racing', star: 'Star', shield: 'Shield', hex: 'Hex', bolt: 'Bolt Box', pixel: 'Pixel', diamond: 'Diamond', flag: 'Flag Tag' };
const decalTex = {};
function numberTexture0(style, num) {
  const key = style + num;
  if (decalTex[key]) return decalTex[key];
  const t = canvasTexture(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (style === 'circle') { g.fillStyle = '#fff6e9'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = '#1a1424'; }
    if (style === 'square') { g.fillStyle = '#fff6e9'; g.beginPath(); g.roundRect ? g.roundRect(8, 14, 112, 100, 14) : g.rect(8, 14, 112, 100); g.fill(); g.fillStyle = '#1a1424'; }
    if (style === 'star') {
      g.fillStyle = '#1a1424'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffb23e'; g.beginPath();
      for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 26 : 58; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
      g.fill(); g.fillStyle = '#1a1424';
    }
    const big = style === 'bold';
    g.font = (big ? 'italic 900 92px' : '800 ' + (String(num).length > 1 ? 66 : 80) + 'px') + ' "Trebuchet MS", sans-serif';
    if (big) { g.lineWidth = 10; g.strokeStyle = '#1a1424'; g.strokeText(num, 64, 68); g.fillStyle = '#fff6e9'; }
    if (style === 'star') { g.font = '800 40px "Trebuchet MS", sans-serif'; g.fillStyle = '#1a1424'; }
    g.fillText(num, 64, style === 'star' ? 68 : 68);
  });
  return (decalTex[key] = t);
}
// number decals (12-11): 6 more styles
function numberTexture(style, num) {
  if (!['shield', 'hex', 'bolt', 'pixel', 'diamond', 'flag'].includes(style)) return numberTexture0(style, num);
  const key = style + num;
  if (decalTex[key]) return decalTex[key];
  return decalTex[key] = canvasTexture(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
    const ink = '#1a1424', cream = '#fff6e9';
    let tx = '#1a1424', y = 68, size = String(num).length > 1 ? 60 : 76;
    if (style === 'shield') { g.fillStyle = cream; g.beginPath(); g.moveTo(14, 12); g.lineTo(114, 12); g.lineTo(114, 62); g.quadraticCurveTo(110, 104, 64, 122); g.quadraticCurveTo(18, 104, 14, 62); g.closePath(); g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); y = 62; }
    if (style === 'hex') { g.fillStyle = ink; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(64 + Math.cos(a * Math.PI / 3) * 62, 64 + Math.sin(a * Math.PI / 3) * 62); g.fill(); g.fillStyle = '#3ff2ff'; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(64 + Math.cos(a * Math.PI / 3) * 52, 64 + Math.sin(a * Math.PI / 3) * 52); g.fill(); }
    if (style === 'bolt') { g.fillStyle = '#ffd23a'; g.fillRect(6, 18, 116, 92); g.fillStyle = ink; g.beginPath(); g.moveTo(30, 18); g.lineTo(14, 66); g.lineTo(26, 66); g.lineTo(12, 110); g.lineTo(40, 56); g.lineTo(28, 56); g.lineTo(42, 18); g.fill(); g.textAlign = 'center'; size -= 6; y = 66; g.translate(10, 0); }
    if (style === 'diamond') { g.fillStyle = '#ff2d7a'; g.beginPath(); g.moveTo(64, 2); g.lineTo(126, 64); g.lineTo(64, 126); g.lineTo(2, 64); g.fill(); tx = cream; size -= 12; }
    if (style === 'flag') { for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? ink : cream; g.fillRect(4 + i * 10, 20 + j * 11, 10, 11); } g.fillStyle = cream; g.fillRect(44, 20, 80, 88); g.translate(20, 0); size -= 10; }
    if (style === 'pixel') {
      const D = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111' };
      g.fillStyle = ink; g.fillRect(4, 14, 120, 100); g.fillStyle = '#8cff2e';
      const s = String(num), px = s.length > 1 ? 11 : 14, totalW = s.length * 3 * px + (s.length - 1) * px, x0 = 64 - totalW / 2;
      [...s].forEach((d, k) => [...D[d]].forEach((b, i) => { if (b === '1') g.fillRect(x0 + k * 4 * px + (i % 3) * px, 64 - 2.5 * px + Math.floor(i / 3) * px, px - 1, px - 1); }));
      return;
    }
    g.font = '800 ' + size + 'px "Trebuchet MS", sans-serif'; g.fillStyle = tx; g.fillText(num, 64, y);
  });
}
const decalGeo = new THREE.PlaneGeometry(1, 1);
const DEFAULT_CUSTOM = { stripes: 'none', body: 0xffb23e, stripe: null, trim: null, chrome: null, rims: null, glass: null, finish: 'gloss', rim: 'stock', decal: 'none', num: 7, nitro: 'orange', glow: 'none', vhue: 0, vinyl: 'none', vinylc: null };
function setPartColour(mat, hex) {
  const vc = hex == null;
  if (mat.vertexColors !== vc) { mat.vertexColors = vc; mat.needsUpdate = true; }
  mat.color.setHex(vc ? 0xffffff : hex);
}
function applyCustom(m, c) {
  c = Object.assign({}, DEFAULT_CUSTOM, c);
  m.paint.color.setHex(c.body);
  const f = FINISHES[c.finish] || FINISHES.gloss;
  if (m.fx !== (f.fx || null)) { m.fx = f.fx || null; finishShader(m.paint, f.fx); }
  if (f.spec === 'pearl') { const h = hexToHSV(c.body); m.paint.specular.setHex(hsvToHex((h[0] + 150) % 360, 0.45, 0.85)); }
  else m.paint.specular.setHex(f.spec);
  m.paint.shininess = f.shine;
  m.finish = FINISHES[c.finish] ? c.finish : 'gloss';
  reflectModel(m);
  for (const k of ['trim', 'chrome', 'stripe', 'rims']) setPartColour(m.parts[k], c[k]);
  m.glass.color.setHex(c.glass == null ? 0x1a2030 : new THREE.Color(c.glass).lerp(new THREE.Color(0x0a0c12), 0.55).getHex());
  const wg = wheelFor(m.design, c.rim);
  m.tyres.forEach(t => { t.geometry = wg.tyre; });
  m.rims.forEach(r => { r.geometry = wg.rim; });
  const n = NITRO_COLOURS[c.nitro] || NITRO_COLOURS.orange;
  m.flame.color.setHex(n.outer); m.flameCore.color.setHex(n.core); m.rainbow = c.nitro === 'rainbow';
  const ugc = UNDERGLOW[c.glow] && UNDERGLOW[c.glow].c;
  m.ug.visible = !!ugc; m.glowAnim = UNDERGLOW[c.glow] && UNDERGLOW[c.glow].anim || null;
  if (ugc) { m.ugPool.color.setHex(ugc); m.ugStrip.color.setHex(ugc); }
  applyStripes(m, c.stripes);           // painted stripes (12-12), see vinyls.js
  applyVinyl(m, c.vinyl, c.vinylc == null ? 0xf2efe6 : c.vinylc, c.vhue);
  for (const d of m.decals) m.chassis.remove(d);
  m.decals = [];
  if (c.decal !== 'none') {
    const mat = new THREE.MeshBasicMaterial({ map: numberTexture(c.decal, c.num), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    for (const sp of decalSpots(m.design)) {
      const d = new THREE.Mesh(decalGeo, mat);
      d.position.copy(sp.p).addScaledVector(sp.n, 0.012);
      d.lookAt(d.position.clone().add(sp.n));
      if (sp.roof) d.rotation.set(-Math.PI / 2, 0, Math.PI);   // reads the right way up from behind
      d.scale.setScalar(sp.size);
      m.chassis.add(d); m.decals.push(d);
    }
  }
}

// The driver list (12-01; the owner's own name removed 12-05). Every race shuffles who drives and which car (paint and model) they get.
const NAMES = ['Helena', 'Jesse', 'Owen', 'Ocean', 'John', 'Zach', 'Caleb', 'Barack', 'Orsay', 'Hanlin', 'Jairus', 'David',
               'Z.Rong', 'Henry', 'Laura', 'Mingrui', 'Andy', 'Richard', 'Cyllee', 'Michelle', 'Rafa', 'Jovian', 'Amelia',
               'Eyres', 'Xavier', 'Arjun', 'Agrim', 'Arissa', 'Dhruv', 'Jolie', 'Daryl', 'Kayley'];
const FIRST_COLOURS = [0x4de1ff, 0xff4d6d, 0x9be564, 0xf4ecdc, 0xb07cff];
const allRivals = NAMES.map((name, i) => {
  // the first five keep their original paint; the rest are spread round the colour wheel
  const colour = i < FIRST_COLOURS.length ? FIRST_COLOURS[i]
    : new THREE.Color().setHSL(((i * 0.381966) + 0.55) % 1, 0.62 + (i % 3) * 0.1, 0.48 + (i % 4) * 0.06).getHex();
  return { name, colour, isPlayer: false, model: makeCarModel(colour, BUILT_CARS[i % BUILT_CARS.length].design), lane: (i % 2 ? -1 : 1) * (2 + (i % 3)), phase: i * 1.7 };
});
// a fresh field for each race: random cars (the slots, each a model and paint) and random names
function shuffleField() {
  const mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  mix(allRivals);
  const names = mix(NAMES.slice());
  allRivals.forEach((car, i) => { car.name = names[i]; });
}
shuffleField();
