// ---------------------------------------------------------------- renderer
const canvas = $('view');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch (err) {
  $('splash').remove();
  $('panel').innerHTML = '<h1>Sunset Circuit 2</h1><p>This browser could not start 3D graphics (WebGL). ' +
    'Try a current version of Chrome, Safari, Firefox or Edge, and check that hardware acceleration is on.</p>';
  return;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();

// Graphics settings: each effect can be switched off in the Settings menu
// (saved in localStorage 'gfx'). All are on by default.
const GFX_OPTS = [
  ['grade', 'Colour grading', 'Richer colours and softer highlights'],
  ['glass', 'Frosted race display', 'Blurs the road behind the race display. Off: plain dark cards'],
  ['vignette', 'Vignette', 'Slightly darker screen corners'],
  ['bloom', 'Soft bloom', 'Bright things glow: the sun, lamps, white lines'],
  ['reflect', 'Reflections', 'Paint, chrome and glass reflect the sky'],
  ['shadows', 'Sun shadows', 'Car shadows fall away from the sun, dark tyre contact'],
  ['sceneryLight', 'Scenery lighting', 'Tree and building shadows by day, pools of lamplight at night'],
  ['surfaces', 'Road detail', 'Local stone, sand, leaves and street details'],
  ['trees', 'Detailed trees', 'Layered pines, rainforest crowns and curved palm leaves'],
  ['blur', 'Speed blur', 'Screen edges blur at high speed and on nitro'],
  ['lines', 'Speed lines', 'Streaks near the edges at high speed'],
  ['debris', 'Airborne particles', 'Leaves, sand, snow and city lights'],
  ['sky', 'Clouds and sky life', 'Biome skies, clouds, stars and aircraft. Scenery lighting adds auroras and searchlights.'],
  ['weather', 'Weather', 'Light rain, snow, blowing sand or leaves, by biome. Only for looks'],
  ['spin', 'Wheel blur', 'Soften fast spinning spokes'],
  ['trails', 'Light trails', 'Short streaks behind rivals at night'],
  ['motion', 'Chase motion', 'Acceleration, braking, speed height and corner tilt'],
  ['boostFX', 'Nitro effects', 'Colour bursts, longer flames and extra camera pullback'],
  ['markers', 'Trackside detail', 'Roadside markers and overhead gates'],
  ['flare', 'Lens flare', 'When you drive towards the sun'],
  ['ao', 'Ambient occlusion', 'Soft shading where walls meet the ground'],
  ['skids', 'Skid marks', 'Rubber marks on the road when you slide or brake hard'],
  ['sparks', 'Sparks', 'When you scrape a barrier or bang wheels with a rival'],
  ['dust', 'Surface dust', 'Sand, grass and snow kicked up off the road'],
  ['shake', 'Camera jolts', 'The view jolts when you hit something'],
  ['lights', 'Night headlights', 'Dim headlight beams on the night track'],
  ['rtshadows', 'Real-time shadows', 'Proper car-shaped shadows near you (the slowest effect)']
];
// Presets: each level adds to the one before.
const GFX_PRESETS = {
  Low: ['grade', 'vignette', 'shadows', 'sky'],
  Medium: ['reflect', 'skids', 'sparks', 'dust', 'shake', 'ao', 'lights'],
  High: ['glass','lines','debris','spin','trails','motion','boostFX','markers','bloom', 'flare', 'blur', 'sceneryLight', 'surfaces', 'trees', 'weather'],
  Max: ['rtshadows']
};
function presetKeys(name) {
  const out = [];
  for (const [n, keys] of Object.entries(GFX_PRESETS)) { out.push(...keys); if (n === name) break; }
  return out;
}
function currentPreset() {
  for (const n of Object.keys(GFX_PRESETS)) {
    const on = presetKeys(n);
    if (GFX_OPTS.every(([k]) => gfx[k] === on.includes(k))) return n;
  }
  return 'Custom';
}
const gfx = {};
(() => {
  let saved = null;
  try { saved = JSON.parse(store.get('gfx') || 'null'); } catch (err) {}
  const high = presetKeys('High');
  // Keep existing Low and Medium profiles lightweight when adding High options.
  if (saved && !saved.bloom && !saved.flare && !saved.blur && !saved.rtshadows) {
    for (const key of ['sceneryLight','surfaces','trees','lines','debris','spin','trails','motion','boostFX','markers','weather','glass']) if (saved[key] === undefined) saved[key] = false;
  }
  for (const [k] of GFX_OPTS) gfx[k] = saved && saved[k] !== undefined ? !!saved[k] : high.includes(k);
})();
function gfxToneMapping() {
  const tm = THREE.NoToneMapping;     // grading is a CSS filter on the 3D view (ACES washed the sunsets out)
  renderer.toneMappingExposure = 1.25;
  if (renderer.toneMapping === tm) return false;
  renderer.toneMapping = tm;
  return true;
}
gfxToneMapping();
scene.fog = new THREE.Fog(0xffb38a, 140, 1150);
const camera = new THREE.PerspectiveCamera(70, 1, 0.5, 3000);

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

const hemi = new THREE.HemisphereLight(0xffd9c2, 0x4a3a5e, 0.95);
scene.add(hemi);
const sunLight = new THREE.DirectionalLight(0xffc58a, 0.9);
sunLight.position.set(-300, 180, 500);
scene.add(sunLight);
// Real-time shadows: the sun's shadow map covers a 56 m box that follows you
const SUN_DIR = sunLight.position.clone().normalize();
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.enabled = gfx.rtshadows;
sunLight.castShadow = gfx.rtshadows;
sunLight.shadow.mapSize.set(1024, 1024);
Object.assign(sunLight.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 10, far: 420 });
sunLight.shadow.camera.updateProjectionMatrix();
sunLight.shadow.bias = -0.0006;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight.target);
function followSunShadow(c) {
  if (!gfx.rtshadows || c.x == null) return;
  const y = c.y || 0;
  sunLight.position.set(c.x + SUN_DIR.x * 200, y + SUN_DIR.y * 200, c.z + SUN_DIR.z * 200);
  sunLight.target.position.set(c.x, y, c.z);
  sunLight.target.updateMatrixWorld();
}
const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff0b8, fog: false, toneMapped: false }));
scene.add(sun);

const lambert = (color, extra) => new THREE.MeshLambertMaterial(Object.assign({ color }, extra || {}));
const phongFlat = (color, extra) => new THREE.MeshPhongMaterial(Object.assign({ color, flatShading: true, shininess: 0 }, extra || {}));

// Join several positioned geometries into one, so a car or a cactus is one draw call.
function mergeGeos(parts) {
  const pos = [], nor = [];
  for (const [geo, x, y, z] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.translate(x || 0, y || 0, z || 0);
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return out;
}

