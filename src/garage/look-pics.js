// ---------------------------------------------------------------- garage look pictures
// Joshua 12-23: players skipped looks because a name doesn't say what it looks like, so every option in the
// Garage carries a picture of itself: your own car in your own colours (rims and number decals close up),
// locked looks too. Moving looks move in their picture.
// Kept light: pictures are small stills taken with the game's own renderer, a few milliseconds a frame, the
// ones on screen first. All underglows share one set of stills and all nitro colours another; their light is
// tinted in 2D. Only pictures on screen move, 12 times a second. Everything is dropped on leaving the Garage.
const LOOK_W = 320, LOOK_H = 200, LOOK_FPS = 12, LOOK_BUDGET = 5;      // picture size, moving pictures a second, ms per frame
const lookStage = new THREE.Scene(), lookCam = new THREE.PerspectiveCamera(29, LOOK_W / LOOK_H, 0.05, 40);
showroom.children.filter(o => o.isLight).forEach(l => lookStage.add(l.clone()));
const lookSky = (top, bottom) => canvasTexture(8, LOOK_H, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top); gr.addColorStop(1, bottom);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
const LOOK_DAY = lookSky('#8596b8', '#d3dbe7'), LOOK_NIGHT = lookSky('#262b4d', '#0d0f20');
// where the camera stands for each kind: yaw (0 = in front), pitch, distance, and the point it looks at
const LOOK_VIEWS = {
  finish: [0.8, 0.3, 3.9, 0.1, 0.66, 0.75], vinyl: [1.36, 0.16, 5, 0, 0.62, 0], stripes: [0.55, 0.72, 5.6, 0, 0.6, 0],
  part: [0.95, 0.24, 5.6, 0, 0.62, 0], glow: [0.62, 0.34, 4.3, 0.1, 0.32, 1.25], rim: [1.2, 0.06, 1.5, 0, 0, 0],
  spoiler: [2.5, 0.3, 3.5, 0, 0, 0]       // (aimed at the car's own tail, see takeLook)
};
// finishes that change as the car turns: their picture swings the car a little
const LOOK_TURNS = ['chameleon', 'holo', 'opal', 'flake', 'gilded'], LOOK_TURN_STEPS = 8;
const lookPics = new Map();             // 'kind:id' -> { el, g, kind, id, sig, near, frames }
let lookShown = [], lookSig = '', lookHold = 0, lookTick = 0, lookModel = null, lookWheel = null, lookEye = null;
let lookTrash = [], lookLights = {};    // materials to free later; the shared underglow and nitro stills
function lookCanvas() { const c = document.createElement('canvas'); c.width = LOOK_W; c.height = LOOK_H; return c; }
const lookTint = lookCanvas().getContext('2d'), lookDecal = document.createElement('canvas').getContext('2d');
lookDecal.canvas.width = lookDecal.canvas.height = 128;

// what a kind's pictures depend on besides the look itself; when it changes they are taken again
const lookSigOf = kind => kind === 'speedo' ? custom.speedo + garagePeek : [carType.id, custom.body].concat(kind === 'decal' ? custom.num : [custom.trim, custom.chrome, custom.rims, custom.glass],
  kind === 'vinyl' ? [custom.vinylc, custom.vhue] : kind === 'stripes' ? custom.stripe : []).join();

// put the pictures into a freshly drawn Garage page
const lookSlot = key => '<i class="lookpic" data-look="' + key + '" aria-hidden="true"></i>';
function mountLookPics() {
  if (lookEye) lookEye.disconnect();
  lookShown = []; lookSig = '';
  const slots = $('panel').querySelectorAll('[data-look]');
  if (!slots.length) return;
  lookEye = new IntersectionObserver(list => { for (const o of list) o.target.look.near = o.isIntersecting; }, { root: $('panel').querySelector('.gbody'), rootMargin: '40px' });
  for (const slot of slots) {
    const key = slot.dataset.look, i = key.indexOf(':');
    let p = lookPics.get(key);
    if (!p) {
      const el = lookCanvas();
      if (key.startsWith('speedo:')) { el.width = key === 'speedo:now' ? SPEEDO_W * 2 : SPEEDO_W; el.height = SPEEDO_H * el.width / SPEEDO_W; }
      p = { el, g: el.getContext('2d'), kind: key.slice(0, i), id: key.slice(i + 1), sig: null, near: true, frames: null };
      el.look = p; lookPics.set(key, p);
    }
    slot.appendChild(p.el); lookShown.push(p); lookEye.observe(p.el);
  }
}
function freeLookPics() {
  if (lookEye) { lookEye.disconnect(); lookEye = null; }
  lookPics.clear(); lookShown = []; lookLights = {};
  freeLookModel();
}
function freeLookModel() {
  if (!lookModel) return;
  const m = lookModel;
  lookStage.remove(m.group);
  applyStripes(m, 'none'); applyAntenna(m, 'none');
  [m.paint, m.glass, m.flame, m.flameCore, m.brakeMat, m.glowMat, m.ugPool, m.ugStrip, m.beam.material, ...Object.values(m.parts), ...lookTrash].forEach(x => x.dispose());
  lookTrash = []; lookModel = null;
}
// the stand-in car: your car's body, never on the track
function lookCar(looks) {
  if (!lookModel || lookModel.design !== carType.id) {
    freeLookModel();
    lookModel = makeCarModel(custom.body, carType.id);
    lookStage.add(lookModel.group);     // (takes it off the track scene)
  }
  const { body, trim, chrome, rims, glass } = custom;
  applyCustom(lookModel, Object.assign({ body, trim, chrome, rims, glass }, looks));
  return lookModel;
}
// one still, drawn in a corner of the main canvas (the showroom is drawn over it in the same frame)
const lookPort = new THREE.Vector4();
function lookShot(view, sky, turn = 0) {
  const [yaw0, pitch, dist, x, y, z] = view, yaw = yaw0 + turn, r = dist * Math.cos(pitch), pr = renderer.getPixelRatio();
  lookCam.position.set(x + Math.sin(yaw) * r, y + dist * Math.sin(pitch), z + Math.cos(yaw) * r);
  lookCam.lookAt(x, y, z);
  lookStage.background = sky;
  renderer.getViewport(lookPort);
  const w = (LOOK_W + 0.01) / pr, h = (LOOK_H + 0.01) / pr;            // whole pixels whatever the pixel ratio
  renderer.setScissorTest(true); renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
  renderer.render(lookStage, lookCam);
  renderer.setScissorTest(false); renderer.setViewport(lookPort);
  const c = lookCanvas();
  c.getContext('2d').drawImage(canvas, 0, canvas.height - LOOK_H, LOOK_W, LOOK_H, 0, 0, LOOK_W, LOOK_H);
  return c;
}
// Glowing parts: a still with the lights black, plus one per light at half white. The difference is that
// light alone, which can then take any colour. (Half strength, added twice, so bright spots don't clip.)
function lookLayers(view, lights) {
  const only = on => { for (const mat of lights) mat.color.setHex(mat === on ? 0x808080 : 0); return lookShot(view, LOOK_NIGHT); };
  const base = only(null);
  return { base, masks: lights.map(mat => {
    const c = only(mat), g = c.getContext('2d');
    g.globalCompositeOperation = 'difference'; g.drawImage(base, 0, 0);
    return c;
  }) };
}
function lookLit(p, set, colours, times = 2) {
  p.g.drawImage(set.base, 0, 0);
  set.masks.forEach((mask, i) => {
    const c = colours[i];
    lookTint.globalCompositeOperation = 'copy'; lookTint.drawImage(mask, 0, 0);
    lookTint.globalCompositeOperation = 'multiply';
    lookTint.fillStyle = 'rgb(' + [c.r, c.g, c.b].map(v => Math.round(255 * clamp(v, 0, 1))) + ')'; lookTint.fillRect(0, 0, LOOK_W, LOOK_H);
    p.g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < times; k++) p.g.drawImage(lookTint.canvas, 0, 0);
    p.g.globalCompositeOperation = 'source-over';
  });
}
function glowLights(sig) {
  if (!lookLights.glow || lookLights.glow.sig !== sig) {
    const m = lookCar({});
    m.ug.visible = true; m.ugPool.opacity = 0.95;
    lookLights.glow = Object.assign(lookLayers(LOOK_VIEWS.glow, [m.ugPool, m.ugStrip]), { sig });
    m.ug.visible = false;
  }
  return lookLights.glow;
}
function nitroLights(sig) {
  if (!lookLights.nitro || lookLights.nitro.sig !== sig) {
    const m = lookCar({}), at = (designGeo[m.design].exhaust || []).slice().sort((a, b) => b[0] - a[0])[0] || [0, 0.35, -2];
    const view = [2.15, 0.14, 1.05, at[0], at[1] + 0.03, at[2] - 0.12];
    const flames = on => m.flames.forEach(f => { f.visible = on; });
    flames(true);
    lookLights.nitro = { sig, flicker: [[1, 1.1], [1.18, 1.35], [0.9, 0.9], [1.1, 1.2]].map(([k, len]) => {
      m.flames.forEach(f => f.scale.set(k, k, len));
      return lookLayers(view, [m.flame, m.flameCore]);
    }) };
    flames(false);
  }
  return lookLights.nitro;
}
const LOOK_CLAY = 0x4a5168;             // Body page: the rest of the car in plain clay, so the part stands out
function takeLook(p, sig) {
  const { kind, id, g } = p;
  p.sig = sig; p.frames = null;
  if (kind === 'speedo') { playLook(p, quietMenus.matches ? 4 : clock); return; }
  if (kind === 'decal' || kind === 'glow' || kind === 'nitro') {
    if (kind === 'glow') glowLights(sig); else if (kind === 'nitro') nitroLights(sig);
    playLook(p, 0);
    return;
  }
  if (kind === 'rim') {
    const m = lookCar({}), wg = wheelFor(m.design, id);
    if (!lookWheel) { lookWheel = new THREE.Group(); lookWheel.add(new THREE.Mesh(wg.tyre, tyreMat), new THREE.Mesh(wg.rim, m.parts.rims)); lookStage.add(lookWheel); }
    const [tyre, rim] = lookWheel.children;
    tyre.geometry = wg.tyre; rim.geometry = wg.rim; rim.material = m.parts.rims;
    m.group.visible = false; lookWheel.visible = true;
    const view = LOOK_VIEWS.rim.slice(); view[2] *= designGeo[m.design].wheel.r / 0.33;
    g.drawImage(lookShot(view, LOOK_DAY), 0, 0);
    m.group.visible = true; lookWheel.visible = false;
    return;
  }
  let m;
  if (kind === 'part') {
    const c = LOOK_CLAY, looks = { body: c, trim: c, chrome: c, stripe: c, rims: c, glass: c, finish: 'matte' };
    looks[id] = custom[id];
    if (id === 'body') Object.assign(looks, { finish: 'gloss' });
    m = lookCar(looks);
  } else m = lookCar(kind === 'finish' ? { finish: id } : kind === 'stripes' ? { stripes: id, stripe: custom.stripe } : kind === 'antenna' ? { antenna: id } : kind === 'spoiler' ? { spoiler: id } : {});
  let tex = null;
  if (kind === 'vinyl' && VINYLS[id]) {                               // half-size art, freed straight away
    tex = canvasTexture(VW / 2, VH / 2, t => { t.scale(0.5, 0.5); paintVinyl(t, id); });
    applyVinyl(m, id, custom.vinylc == null ? 0xf2efe6 : custom.vinylc, custom.vhue, tex);
    lookTrash.push(m.vinylMesh.material);
  }
  if (kind === 'finish' && LOOK_TURNS.includes(id) && !quietMenus.matches)
    p.frames = Array.from({ length: LOOK_TURN_STEPS }, (_, i) => lookShot(LOOK_VIEWS.finish, LOOK_DAY, 0.6 * (i / (LOOK_TURN_STEPS - 1) - 0.5)));
  let view = kind === 'antenna' ? antennaView(m.design) : LOOK_VIEWS[kind];
  if (kind === 'spoiler') { const at = spoilerSpot(m.design); view = view.slice(); view[4] = at.top + 0.05; view[5] = at.zr + 0.35; }
  g.drawImage(p.frames ? p.frames[LOOK_TURN_STEPS >> 1] : lookShot(view, LOOK_DAY), 0, 0);
  if (tex) { applyVinyl(m, 'none'); tex.dispose(); }
}
const lookMoves = p => p.kind === 'nitro' || p.kind === 'speedo' || p.kind === 'glow' && UNDERGLOW[p.id].anim || p.kind === 'decal' && DECAL_ANIM.includes(p.id) || p.frames;
const _lookGlow = { ugPool: { color: new THREE.Color(), opacity: 1 }, ugStrip: { color: new THREE.Color() } };
// draw a moving look at time t (and the still ones of the kinds that are painted in 2D)
function playLook(p, t) {
  const { kind, id, g } = p;
  if (p.frames) {
    const n = LOOK_TURN_STEPS - 1, k = Math.floor(t * 7) % (2 * n);
    g.drawImage(p.frames[k > n ? 2 * n - k : k], 0, 0);
  } else if (kind === 'speedo') {                                     // 'now' = the big one at the top: the style worn or previewed
    const peek = peekParts(), show = id !== 'now' ? id : peek && peek[0] === 'speedo' ? peek[1] : custom.speedo;
    drawSpeedo(g, show, speedoDemo(t), p.el.width);
  } else if (kind === 'nitro') {
    const set = lookLights.nitro.flicker, n = NITRO_COLOURS[id];
    _ga.setHex(n.outer); _gb.setHex(n.core);
    if (id === 'rainbow') _ga.setHSL((t * 0.8) % 1, 1, 0.55);         // same speed as the real flame
    lookLit(p, set[Math.floor(t * LOOK_FPS + id.length) % set.length], [_ga, _gb]);
  } else if (kind === 'glow') {
    const u = UNDERGLOW[id], m = _lookGlow;
    if (!u.c) { g.drawImage(lookLights.glow.base, 0, 0); return; }
    m.ugPool.color.setHex(u.c); m.ugStrip.color.setHex(u.c); m.ugPool.opacity = 1; m.glowAnim = u.anim;
    if (u.anim) animGlow(m, t, 1);
    lookLit(p, lookLights.glow, [m.ugPool.color.multiplyScalar(m.ugPool.opacity), m.ugStrip.color], 3);      // half as bright again, so the colour reads at this size
  } else if (kind === 'decal') {                                      // the number itself, on your paint
    g.fillStyle = hexCss(custom.body); g.fillRect(0, 0, LOOK_W, LOOK_H);
    const gr = g.createLinearGradient(0, 0, 0, LOOK_H);
    gr.addColorStop(0, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
    g.fillStyle = gr; g.fillRect(0, 0, LOOK_W, LOOK_H);
    if (id === 'none') return;
    let art = lookDecal.canvas;
    if (DECAL_ANIM.includes(id)) drawDecal3(lookDecal, id, String(custom.num), t); else art = numberTexture(id, custom.num).image;
    g.drawImage(art, (LOOK_W - 176) / 2, (LOOK_H - 176) / 2, 176, 176);
  }
}
// called every menu frame, before the showroom is drawn
function drawLookPics() {
  if (menuStep !== 'garage') { if (lookPics.size) freeLookPics(); return; }
  if (!lookShown.length) return;
  const sigs = {};
  for (const p of lookShown) if (!sigs[p.kind]) sigs[p.kind] = lookSigOf(p.kind);
  const all = Object.values(sigs).join('|');
  if (all !== lookSig) { if (lookSig) lookHold = clock + 0.2; lookSig = all; }     // a colour bar is moving: wait until it rests
  if (!quietMenus.matches && Math.abs(clock - lookTick) >= 1 / LOOK_FPS) {
    lookTick = clock;
    for (const p of lookShown) if (p.near && p.sig === sigs[p.kind] && lookMoves(p)) playLook(p, clock);
  }
  if (clock < lookHold) return;
  const from = performance.now();
  for (const near of [true, false]) for (const p of lookShown) {
    if (p.near !== near || p.sig === sigs[p.kind]) continue;
    takeLook(p, sigs[p.kind]);
    if (performance.now() - from > LOOK_BUDGET) return;
  }
}

