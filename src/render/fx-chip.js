// ---------------------------------------------------------------- bloom, speed blur and colour grading on the graphics chip (Joshua 12-29)
// The same picture as the page layers #glow and #fxblur over a filtered #view, in one pass: the finished frame is copied
// to a texture, shrunk, and drawn back with everything added. Nothing leaves the graphics card.
let chipOk = renderer.capabilities.isWebGL2, chipWarm = 0;      // without WebGL 2 the page layers do it
const chipFx = (() => {
  if (!chipOk) return null;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new THREE.Scene(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const tri = new THREE.Mesh(geo); tri.frustumCulled = false; stage.add(tri);
  const target = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const pass = (uniforms, body) => {
    const u = {}; for (const k in uniforms) u[k] = { value: uniforms[k] };
    return new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 uv0; void main() { uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'varying vec2 uv0; uniform sampler2D map;\n' + body });
  };
  const shrink = pass({ map: null, step: new THREE.Vector2() }, `uniform vec2 step;
    void main() { gl_FragColor = vec4((texture2D(map, uv0 + step).rgb + texture2D(map, uv0 - step).rgb +
      texture2D(map, uv0 + vec2(step.x, -step.y)).rgb + texture2D(map, uv0 + vec2(-step.x, step.y)).rgb) * .25, 1.); }`);
  // only near-white survives x^16; nitro adds a softer x^2
  const bright = pass({ map: null, soft: 0, plain: 0 }, `uniform float soft, plain;
    void main() { vec3 c = texture2D(map, uv0).rgb, d = c * c, e = d * d; e *= e; e *= e;
      gl_FragColor = vec4(mix(min(e + d * soft, 1.), c, plain), 1.); }`);
  const soften = pass({ map: null, step: new THREE.Vector2() }, `uniform vec2 step;
    void main() { vec3 c = vec3(0.); float all = 0.;
      for (int i = -4; i <= 4; i++) { float x = float(i) * .625, w = exp(-x * x * .5); c += texture2D(map, uv0 + step * x).rgb * w; all += w; }
      gl_FragColor = vec4(c / all, 1.); }`);
  const zoom = pass({ map: null, k: 1, a: 0, from: new THREE.Vector2() }, `uniform float k, a; uniform vec2 from;
    void main() { gl_FragColor = vec4(mix(texture2D(map, uv0).rgb, texture2D(map, (uv0 - from) / k).rgb, a), 1.); }`);
  const last = pass({ map: null, glowMap: null, blurMap: null, glowA: 0, blurA: 0, grade: 0 }, `uniform sampler2D glowMap, blurMap; uniform float glowA, blurA, grade;
    vec3 sat(vec3 c, float s) { return clamp(mix(vec3(dot(c, vec3(.213, .715, .072))), c, s), 0., 1.); }
    vec3 con(vec3 c, float s) { return clamp((c - .5) * s + .5, 0., 1.); }
    void main() {
      vec3 c = texture2D(map, uv0).rgb;
      if (grade > .5) c = con(sat(c, 1.2), 1.1) * .97;
      vec3 g = sat(con(min(texture2D(glowMap, uv0).rgb * 1.15, 1.), 1.9), 1.3) * glowA;
      c = c + g - c * g;
      float edge = clamp((length((uv0 - vec2(.5, .46)) / vec2(.62, .58)) - .45) / .55, 0., 1.);
      gl_FragColor = vec4(mix(c, texture2D(blurMap, uv0).rgb, edge * blurA), 1.);
    }`);
  const W = 192, Hh = 108, wide = [target(W * 4, Hh * 4), target(W * 2, Hh * 2)], small = target(W, Hh);
  const glowT = [target(W, Hh), target(W * 2, Hh * 2), target(W * 2, Hh * 2)], blurT = [target(W, Hh), target(W, Hh)];
  let full = null;
  const draw = (mat, map, to) => { mat.uniforms.map.value = map; tri.material = mat; renderer.setRenderTarget(to); renderer.render(stage, cam); };
  function copyFrame() {                                        // the finished frame, straight from the screen's own buffer
    const w = canvas.width, h = canvas.height, gl = renderer.getContext();
    if (!full || full.image.width !== w || full.image.height !== h) {
      full?.dispose();
      full = new THREE.DataTexture(null, w, h, THREE.RGBFormat);
      full.minFilter = full.magFilter = THREE.LinearFilter; full.generateMipmaps = false; full.unpackAlignment = 1; full.needsUpdate = true;
      renderer.initTexture(full);
    }
    renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(full).__webglTexture);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
    renderer.state.unbindTexture();
  }
  return () => {
    const auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear;
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    copyFrame();
    let from = full;
    for (const t of [...wide, small]) {
      if (t !== small && from.image.width <= t.width && from.image.height <= t.height) continue;      // never enlarge a small view
      const ratio = Math.max(1, from.image.width / t.width) / 4;
      shrink.uniforms.step.value.set(ratio > .5 ? ratio / from.image.width : 0, ratio > .5 ? ratio / from.image.height : 0);
      draw(shrink, from, t); from = t.texture; from.image = { width: t.width, height: t.height };
    }
    const glowing = gfx.bloom || bloom > 0.01, u = last.uniforms;
    if (glowing) {
      bright.uniforms.plain.value = gfx.bloom ? 0 : 1; bright.uniforms.soft.value = bloom > 0.01 ? Math.min(1, bloom * 0.7) : 0;
      draw(bright, small.texture, glowT[0]);
      soften.uniforms.step.value.set(6 / viewW, 0); draw(soften, glowT[0].texture, glowT[1]);           // 6 page pixels, as the layer had
      soften.uniforms.step.value.set(0, 6 / viewH); draw(soften, glowT[1].texture, glowT[2]);
    }
    let blurred = small;
    if (blurAmt > 0.01) for (const [k, a] of [[1.05, 0.5], [1.1, 0.4], [1.18, 0.3]]) {
      const to = blurred === blurT[0] ? blurT[1] : blurT[0], z = zoom.uniforms;
      z.k.value = k; z.a.value = a; z.from.value.set((1 - k) * (.5 - travelBias() * .48), (1 - k) / 2);
      draw(zoom, blurred.texture, to); blurred = to;
    }
    u.glowMap.value = glowT[2].texture; u.blurMap.value = blurred.texture;
    u.glowA.value = glowing ? (gfx.bloom ? 0.6 + bloom * 0.4 : bloom * 0.5) : 0; u.blurA.value = blurAmt > 0.01 ? blurAmt : 0; u.grade.value = gfx.grade ? 1 : 0;
    draw(last, full, null);
    renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear;
  };
})();
let chipGraded = false;                                          // the pass grades the picture itself, so the page's filter goes
function chipGrade(on) { if (chipGraded !== on) { chipGraded = on; canvas.classList.toggle('fxdone', on); } }
function drawChipFx(dt) {
  const warm = chipWarm < 0.3;                                   // prepares its programs in the opening shots
  if (warm) chipWarm += dt;
  const on = warm || gfx.bloom || bloom > 0.01 || blurAmt > 0.01;
  chipGrade(on);
  if (on) chipFx();
}
