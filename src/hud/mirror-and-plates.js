// While the race display fades in, the mirror is drawn see-through: the road picture behind it is
// copied first and laid back over it, a little less each frame.
let mirrorFade = null;
function mirrorUnder(x, y, w, h) {
  const r = renderer.getPixelRatio(), W = Math.floor(w * r), H = Math.floor(h * r);
  if (!mirrorFade || mirrorFade.w !== W || mirrorFade.h !== H) {
    if (mirrorFade) { mirrorFade.tex.dispose(); mirrorFade.mat.dispose(); mirrorFade.geo.dispose(); }
    const tex = new THREE.DataTexture(new Uint8Array(W * H * 3), W, H, THREE.RGBFormat), sc = new THREE.Scene();
    tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: tex }, a: { value: 1 } },
      vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D t; uniform float a; varying vec2 u; void main() { gl_FragColor = vec4(texture2D(t, u).rgb, a); }' });
    const geo = new THREE.PlaneGeometry(2, 2), quad = new THREE.Mesh(geo, mat); quad.frustumCulled = false; sc.add(quad);
    mirrorFade = { w: W, h: H, tex, mat, geo, sc, cam: new THREE.Camera() };
  }
  renderer.copyFramebufferToTexture(new THREE.Vector2(Math.floor(x * r), Math.floor(y * r)), mirrorFade.tex);
}
function renderMirror() {
  const box = $('mirror');
  const show = mirrorOn && (state === 'countdown' || state === 'race');   // no mirror on the cool-down lap (Joshua 12-11)
  box.style.display = show ? 'block' : 'none';
  $('notice').style.top = show ? 'calc(15% + 70px)' : '';
  const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
  const w = Math.round(Math.min(360 * uiS, cw * 0.3)), h = Math.round(w * 0.29), top = 13;   // bigger on big screens (uiS)
  $('slipTag').style.top = show ? ((10 + h + 6 + 6) / uiS) + 'px' : '';   // just below the mirror (the tag is zoomed by --ui)
  const alpha = hudAlpha();
  if (!show || alpha <= 0) return;
  box.style.width = (w + 6) + 'px'; box.style.height = (h + 6) + 'px';
  const p = player, fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  mirrorCam.aspect = w / h;
  mirrorCam.fov = 38;
  mirrorCam.updateProjectionMatrix();
  // mirrored world: every x becomes -x, so place the camera at the mirrored spot
  // from just behind the rear bumper, so your own car never blocks the view
  mirrorCam.position.set(-(p.x - fx * 2.6), p.y + 1.05, p.z - fz * 2.6);
  mirrorCam.lookAt(-(p.x - fx * 32), p.y + 0.8 - p.grade * 30, p.z - fz * 32);
  const mx = Math.round((cw - w) / 2), my = ch - top - h;
  if (alpha < 1) mirrorUnder(mx, my, w, h);
  scene.scale.x = -1;
  scene.updateMatrixWorld();
  renderer.setScissorTest(true);
  renderer.setViewport(Math.round((cw - w) / 2), ch - top - h, w, h);
  renderer.setScissor(Math.round((cw - w) / 2), ch - top - h, w, h);
  renderer.render(scene, mirrorCam);
  if (alpha < 1) {
    const clear = renderer.autoClear;
    mirrorFade.mat.uniforms.a.value = 1 - alpha; renderer.autoClear = false;
    renderer.render(mirrorFade.sc, mirrorFade.cam);
    renderer.autoClear = clear;
  } else if (mirrorFade) { mirrorFade.tex.dispose(); mirrorFade.mat.dispose(); mirrorFade.geo.dispose(); mirrorFade = null; }
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, cw, ch);
  scene.scale.x = 1;
  scene.updateMatrixWorld();
}

// Name plates: the three cars just ahead of you in the race order and the two
// just behind get a tag with position and name.
// Tags shrink with distance and fade in and out smoothly. Cars behind also get a small tag in the
// rear-view mirror. Only 8 plain HTML elements, moved each frame.
const plates = { main: [], mirror: [] };
function makePlate() {
  const el = document.createElement('div');
  el.className = 'plate';
  el.innerHTML = '<div class="in"><span class="ps"></span><span class="st"></span><span class="nm"></span></div>';
  $('plates').appendChild(el);
  return { el, ps: el.querySelector('.ps'), st: el.querySelector('.st'), nm: el.querySelector('.nm'), key: '' };
}
const plateV = new THREE.Vector3();
const PLATE_SIZE = 0.56;        // 30% smaller than the previous 0.8 on every device
function showPlate(pl, car, place, gap, sx, sy, scale, alpha) {
  const ahead = gap >= 0, txt = (ahead ? '+' : '\u2212') + Math.abs(gap).toFixed(1);
  const key = place + car.name + txt;
  if (pl.key !== key) {
    pl.key = key;
    pl.ps.textContent = place ? 'P' + place : 'RIVAL'; pl.nm.textContent = car.name;
    pl.st.style.background = hex(car.colour);
  }
  pl.el.style.display = 'block';
  pl.el.style.zIndex = Math.round(scale * 1000);           // nearer cars' tags on top
  pl.el.style.opacity = alpha.toFixed(2);
  pl.el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%) scale(' + (scale * PLATE_SIZE * (touch.on ? 0.8 * 0.6 : uiS)).toFixed(3) + ')';   // phones: 20% smaller (Joshua 12-04), then 40% smaller again (Joshua 12-11)
}
function updatePlates(dt) {
  if (!plates.main.length) for (let i = 0; i < 8; i++) { plates.main.push(makePlate()); plates.mirror.push(makePlate()); }
  const live = state === 'countdown' || state === 'race';     // hidden behind the results screens
  const order = live ? standings() : [], me = order.indexOf(player);
  const near = new Set();
  // phones (Joshua 12-11, plates were distracting): only the 2 cars ahead + 2 behind
  for (const k of touch.on ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2]) { const c = order[me + k]; if (c) near.add(c); }
  const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
  const mw = Math.round(Math.min(360, cw * 0.3)), mh = Math.round(mw * 0.29), mx = Math.round((cw - mw) / 2), my = 13;
  const mirrorShown = mirrorOn && live && !cineOn;
  plates.main.forEach(pl => { pl.el.style.display = 'none'; });
  plates.mirror.forEach(pl => { pl.el.style.display = 'none'; });
  let used = 0, usedM = 0;
  // Ghosts are visual rivals only. Never put one into standings or collisions.
  if (live && ghost && ghost.model.group.visible) {
    const pos = ghost.model.group.position;
    plateV.copy(pos); plateV.y += 1.9;
    const distance = plateV.distanceTo(camera.position);
    plateV.project(camera);
    if (distance < 150 && plateV.z < 1 && Math.abs(plateV.x) <= 1 && Math.abs(plateV.y) <= 1) {
      const closeness = smooth01((120 - distance) / 110);
      showPlate(plates.main[used++], ghost, 0, 0, (plateV.x + 1) * cw / 2, (1 - plateV.y) * ch / 2,
        0.45 + 0.85 * closeness, smooth01((150 - distance) / 60) * smooth01((distance - 4) / 6));
    }
  }
  for (const car of cars) {
    if (car.isPlayer) continue;
    const place = order.indexOf(car) + 1;
    // Each tag fades in and out smoothly (never pops): it eases toward full
    // when the car is one of the 4 around you and close enough, else toward 0.
    const dist = Math.hypot(car.x - camera.position.x, car.z - camera.position.z);
    // Joshua 12-04: a car that just dropped out of the 3-ahead / 2-behind group
    // keeps its plate for 1.5 s, so cars swapping places don't make tags blink
    if (near.has(car)) car.nearHold = 1.5; else car.nearHold = Math.max(0, (car.nearHold || 0) - dt);
    const want = live && car.nearHold > 0 ? clamp((150 - dist) / 60, 0, 1) : 0;
    car.plateA = live ? car.plateA || 0 : 0;
    car.plateA += clamp(want - car.plateA, -2.5 * dt, 1.2 * dt);
    if (car.plateA < 0.01) { car.gapShown = null; car.viewA = car.mirA = 0; continue; }
    // time gap: distance along the track over the chasing car's speed, smoothed
    const metres = (car.prog - player.prog) * SEG;
    const chaser = metres >= 0 ? Math.abs(player.speed || 0) : Math.abs(car.speed || 0);
    const done = car.finish != null && player.finish != null;
    const raw = done ? player.finish - car.finish : metres / Math.max(chaser, 12);
    car.gapShown = car.gapShown == null ? raw : lerp(car.gapShown, raw, Math.min(1, 4 * dt));
    const gap = done ? raw : car.gapShown;
    // main view
    plateV.set(car.x, (car.y || 0) + 1.9, car.z);
    plateV.project(camera);
    // A tag that was off screen (round a bend, or beside/behind you) starts
    // transparent again when the car comes back into view, then fades up.
    const onView = plateV.z < 1 && Math.abs(plateV.x) < 1.4 && Math.abs(plateV.y) < 1.3;
    car.viewA = onView ? Math.min(1, (car.viewA || 0) + 1.2 * dt) : 0;
    if (used < plates.main.length && onView && car.viewA > 0) {   // 3 ahead + 2 behind (Joshua 12-04)
      // Joshua 12-04: closer rivals get bigger, more solid plates. near = 0 at
      // 120 m away, 1 when the car is right in front (10 m): size 0.45x -> 1.3x,
      // opacity 30% -> 100% (times the usual fade in/out)
      const near01 = smooth01(clamp((120 - dist) / 110, 0, 1));
      showPlate(plates.main[used++], car, place, gap, (plateV.x + 1) / 2 * cw, (1 - plateV.y) / 2 * ch, 0.45 + 0.85 * near01, car.plateA * car.viewA * (0.3 + 0.7 * near01));
    }
    // rear-view mirror (the mirror render flips the world left to right)
    if (false && mirrorShown && metres < 0 && usedM < plates.mirror.length) {   // no plates in the mirror (Joshua 12-04)
      plateV.set(-car.x, (car.y || 0) + 1.7, car.z);
      const md = plateV.distanceTo(mirrorCam.position);
      plateV.project(mirrorCam);
      const inMirror = plateV.z < 1 && Math.abs(plateV.x) < 0.9 && plateV.y < 0.95 && plateV.y > -1;
      car.mirA = inMirror ? Math.min(1, (car.mirA || 0) + 1.2 * dt) : 0;
      const ma = car.plateA * car.mirA * clamp((90 - md) / 30, 0, 1);
      if (inMirror && ma > 0.01)
        showPlate(plates.mirror[usedM++], car, place, gap, mx + (plateV.x + 1) / 2 * mw, my + (1 - plateV.y) / 2 * mh, clamp(12 / md, 0.4, 0.6), ma);
    }
  }
}

// Nitro bloom: builds up the longer you boost, then slowly fades after.
const glow = $('glow'), glowCtx = glow.getContext('2d');
let bloom = 0;
const fxBlur = $('fxblur'), fxCtx = fxBlur.getContext('2d');
const flareEl = $('flare'), probe = document.createElement('canvas');
probe.width = probe.height = 1;
const probeCtx = probe.getContext('2d', { willReadFrequently: true });
let blurAmt = 0, flareSeen = 0, flareWait = 0;
