// ---------------------------------------------------------------- weather
// Light weather per biome (Joshua 12-23): only for looks, it never touches grip, speed or the AI.
// One mesh of small quads in a box that travels with the camera. The graphics card moves them, so a
// frame costs one draw call and a few numbers. Switch: gfx.weather (High and Max presets).
//   vel    wind and fall, m/s            box    width, height, depth in metres
//   size   width of a drop or flake, m   blur   seconds of movement drawn as a streak
//   sway   side to side drift, m         low    hugs the road instead of filling the sky
const WEATHER = {
  city:      { n: 1200, vel: [1.8, -17, 0.9],  box: [34, 18, 34], size: 0.022, blur: 0.036, alpha: 0.8, tint: [0xcfe2ff, 0xb9c8ff] },
  jungle:    { n: 1200, vel: [1.2, -16, 0.7],  box: [34, 18, 34], size: 0.022, blur: 0.036, alpha: 0.75, tint: [0xf2fbff, 0xdcecea] },
  beach:     { n: 750, vel: [2.6, -15, 1.0],   box: [34, 18, 34], size: 0.022, blur: 0.032, alpha: 0.8, tint: [0xffffff, 0xeafaff] },
  snowpines: { n: 620, vel: [1.5, -1.7, 0.6],  box: [32, 16, 32], size: 0.075, blur: 0.012, alpha: 0.85, sway: 0.5, tint: [0xffffff, 0xf2f7ff] },
  cactus:    { n: 1100, vel: [11, -0.15, 4.5],  box: [38, 5, 38],  size: 0.06,  blur: 0.05,  alpha: 0.8, sway: 0.25, low: true, wisps: 0.05, tint: [0xffe2ae, 0xe9b67c] },
  pines:     { n: 210, vel: [2.4, -1.0, 1.3],  box: [32, 13, 32], size: 0.2,   blur: 0,     alpha: 0.9, sway: 0.9, flip: true, tint: [0xffb04a, 0xc8562c] }
};
const WEATHER_CARRY = 0.55;    // the air follows the car this much, so nothing races at the screen at top speed

// What is under cover: the finished track seen from straight above, saved once per build as a height
// picture. Anything below the highest surface (tunnels, sheds, roofed bridges, under a flyover) stays dry.
const cover = { of: null, mat: new THREE.Matrix4(),
  map: new THREE.WebGLRenderTarget(1024, 1024, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }),
  paint: new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }) };
function buildCover() {
  cover.of = world;
  const edge = 60, x0 = Math.min(...PX) - edge, x1 = Math.max(...PX) + edge, z0 = Math.min(...PZ) - edge, z1 = Math.max(...PZ) + edge;
  const top = Math.max(...H) + 160, low = Math.min(...H) - 40;
  const eye = new THREE.OrthographicCamera((x0 - x1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, (z0 - z1) / 2, 0, top - low);
  eye.position.set((x0 + x1) / 2, top, (z0 + z1) / 2);
  eye.up.set(0, 0, -1);
  eye.lookAt(eye.position.x, low, eye.position.z);
  eye.updateMatrixWorld(true);
  // see-through things (lamp glows, water, shading) and points give no shelter
  const hidden = [];
  world.traverse(o => {
    const m = o.material && [].concat(o.material)[0];
    if (m && o.visible && (!o.isMesh || (m.transparent && !m.alphaTest))) { o.visible = false; hidden.push(o); }
  });
  const studio = new THREE.Scene(), old = renderer.getClearColor(new THREE.Color()).clone(), oldA = renderer.getClearAlpha();
  studio.overrideMaterial = cover.paint;
  studio.add(world);
  try {
    renderer.setRenderTarget(cover.map);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear();
    renderer.render(studio, eye);
  } finally {
    renderer.setRenderTarget(null);
    renderer.setClearColor(old, oldA);
    scene.add(world);
    for (const o of hidden) o.visible = true;
  }
  cover.mat.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
}

const weather = (() => {
  const most = Math.max(...Object.values(WEATHER).map(w => w.n)), rand = seededRng(2312);
  const seeds = new Float32Array(most * 16), corners = new Float32Array(most * 12), index = [];
  for (let i = 0; i < most; i++) {
    const s = [rand(), rand(), rand(), rand()];
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], k) => { seeds.set(s, (i * 4 + k) * 4); corners.set([x, y, 0], (i * 4 + k) * 3); });
    const a = i * 4;
    index.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(corners, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  geo.setIndex(index);
  const v3 = () => ({ value: new THREE.Vector3() }), num = () => ({ value: 0 });
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { box: v3(), middle: v3(), offset: v3(), streak: v3(), size: num(), sway: num(), time: num(), alpha: num(), low: num(), wisps: num(), flip: num(),
      pixel: num(), tintA: { value: new THREE.Color() }, tintB: { value: new THREE.Color() }, coverMap: { value: cover.map.texture }, coverMat: { value: cover.mat } },
    vertexShader: `
      #include <packing>
      attribute vec4 seed;
      uniform vec3 box, middle, offset, streak, tintA, tintB;
      uniform float size, sway, time, alpha, low, wisps, flip, pixel;
      uniform sampler2D coverMap;
      uniform mat4 coverMat;
      varying vec2 vAt;
      varying vec4 vPaint;
      void main() {
        vec3 local = mod(seed.xyz * box + offset, box) - 0.5 * box;
        vec3 at = middle + local;
        at += sway * vec3(sin(time * 1.3 + seed.w * 40.0), 0.3 * sin(time * 1.9 + seed.x * 40.0), cos(time * 1.1 + seed.z * 40.0));
        vec3 eye = cameraPosition - at;
        float dist = length(eye);
        // fade at the edge of the box and right in front of the lens
        float a = alpha * smoothstep(0.5, 0.34, max(abs(local.x) / box.x, abs(local.z) / box.z)) * smoothstep(2.0, 6.0, dist);
        a *= low > 0.5 ? smoothstep(0.5, -0.4, local.y / box.y) : smoothstep(0.5, 0.4, abs(local.y) / box.y);
        // dry under cover
        vec3 c = (coverMat * vec4(at, 1.0)).xyz;
        if (c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0 && c.z > unpackRGBAToDepth(texture2D(coverMap, c.xy)) + 0.0004) a = 0.0;
        // thinner over the middle of the picture, where the road and the rivals are
        vec4 clip = projectionMatrix * viewMatrix * vec4(at, 1.0);
        a *= mix(0.4, 1.0, smoothstep(0.12, 0.7, length(clip.xy / max(clip.w, 0.01) * vec2(1.0, 0.85))));
        float wisp = step(1.0 - wisps, seed.w);
        float wide = size * (0.7 + 0.6 * seed.w);
        float thin = max(1.0, dist * pixel / wide);      // never under a pixel wide: fade instead, so nothing flickers
        wide *= thin; a /= thin;
        vec3 run = streak;
        if (wisp > 0.5) { wide = 0.45; run *= 7.0; a *= 0.13; }
        float len = length(run);
        vec3 camUp = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 along = len > wide ? run / len : camUp;
        vec3 across = cross(along, eye / max(dist, 0.01));
        across /= max(length(across), 0.05);
        float turn = flip > 0.5 ? 0.25 + 0.75 * abs(sin(time * (1.5 + 2.0 * seed.x) + seed.y * 30.0)) : 1.0;
        at += across * position.x * wide * 0.5 * turn + along * position.y * 0.5 * max(len, wide);
        vAt = position.xy;
        vPaint = vec4(mix(tintA, tintB, fract(seed.w * 7.0)), a);
        gl_Position = a < 0.004 || clip.w < 0.1 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vAt;
      varying vec4 vPaint;
      void main() { gl_FragColor = vec4(vPaint.rgb, vPaint.a * smoothstep(1.0, 0.35, length(vAt))); }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5;
  mesh.layers.set(1); camera.layers.enable(1);       // the main view only: the mirror stays clear
  scene.add(mesh);
  return { mesh, u: mat.uniforms, kind: null, moved: new THREE.Vector3(), eye: new THREE.Vector3(), flow: new THREE.Vector3(), dim: new THREE.Color() };
})();

function updateWeather(dt) {
  const w = WEATHER[TRACK.theme.scenery], { mesh, u, moved, eye, flow } = weather;
  mesh.visible = !!(w && gfx.weather && world && !quietMenus.matches);
  if (!mesh.visible) return;
  if (cover.of !== world) { buildCover(); weather.kind = null; }
  if (weather.kind !== w) {
    weather.kind = w;
    mesh.geometry.setDrawRange(0, w.n * 6);
    u.box.value.fromArray(w.box);
    for (const k of ['size', 'sway', 'alpha', 'wisps']) u[k].value = w[k] || 0;
    u.low.value = w.low ? 1 : 0; u.flip.value = w.flip ? 1 : 0;
    // unlit specks would shine at night, so take them down towards the night air
    const night = NIGHT ? (TRACK.theme.scenery === 'city' ? 0.2 : 0.45) : 0;
    u.tintA.value.setHex(w.tint[0]).lerp(weather.dim.setHex(TRACK.theme.fog[0]), night);
    u.tintB.value.setHex(w.tint[1]).lerp(weather.dim, night);
    eye.copy(camera.position); flow.set(0, 0, 0);
  }
  const step = paused ? 0 : dt;
  eye.subVectors(camera.position, eye);              // how far the camera went since the last frame
  if (eye.length() > 12) eye.set(0, 0, 0);           // a cut, not a drive
  if (step) flow.lerp(eye.divideScalar(step), 1 - Math.exp(-8 * step));
  eye.copy(camera.position);
  moved.x += (w.vel[0] + flow.x * WEATHER_CARRY) * step;
  moved.y += (w.vel[1] + flow.y * WEATHER_CARRY) * step;
  moved.z += (w.vel[2] + flow.z * WEATHER_CARRY) * step;
  const m = u.middle.value.set(eye.x, w.low ? (player.y || 0) + w.box[1] * 0.4 : eye.y + w.box[1] * 0.1, eye.z);
  ['x', 'y', 'z'].forEach((k, i) => {
    const b = w.box[i], part = moved[k] = moved[k] % 9973;
    u.offset.value[k] = (((part - m[k]) % b) + b) % b;
    u.streak.value[k] = (w.vel[i] - flow[k] * (1 - WEATHER_CARRY)) * w.blur;
  });
  u.time.value = clock;
  u.pixel.value = 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(1, renderer.domElement.height);
}
