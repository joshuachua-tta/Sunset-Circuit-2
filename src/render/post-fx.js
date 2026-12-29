const FLARE_GHOSTS = [[0, 200, 'rgba(255,214,150,0.6)', 'rgba(255,170,90,0)'], [0.45, 36, 'rgba(255,190,110,0.5)', 'rgba(255,170,90,0)'],
  [0.8, 18, 'rgba(120,235,255,0.75)', 'rgba(120,230,255,0)'], [1.15, 58, 'rgba(190,130,255,0.32)', 'rgba(190,120,255,0)', 1],
  [1.6, 26, 'rgba(255,130,180,0.6)', 'rgba(255,120,170,0)'], [2.2, 90, 'rgba(120,210,255,0.28)', 'rgba(120,200,255,0)', 1]];
flareEl.innerHTML = FLARE_GHOSTS.map(([, r, a, b, ring]) => '<i style="width:' + r * 2 + 'px;height:' + r * 2 + 'px;margin:-' + r + 'px 0 0 -' + r + 'px;background:radial-gradient(circle, ' +
  (ring ? b + ' 55%, ' + a + ' 66%, ' + b + ' 72%' : a + ' 0%, ' + b + ' 70%') + ')"></i>').join('');
flareEl.insertAdjacentHTML('beforeend', '<i style="width:700px;height:10px;margin:-5px 0 0 -350px;border-radius:50%;background:radial-gradient(closest-side, rgba(255,230,190,0.75), rgba(255,200,140,0))"></i>');
FLARE_GHOSTS.push([0]);
const flareDots = [...flareEl.children];
const sunNdc = new THREE.Vector3();
let flareWarm = 0;                      // seconds the flare has been drawn unseen, see updateBloom
let glowSoft = null, glowSoftCtx = null;
// Average small highlights before the steep bloom threshold. Reuse both
// reductions, skipping stages that would enlarge a small screen.
const bloomStages = [];
function sampleBloom(source, dest) {
  const { width, height } = dest.canvas;
  for (const factor of [4, 2]) {
    const w = width * factor, h = height * factor;
    if (source.width <= w && source.height <= h) continue;
    let ctx = bloomStages[factor];
    if (!ctx) {
      const buffer = document.createElement('canvas');
      buffer.width = w; buffer.height = h;
      ctx = bloomStages[factor] = buffer.getContext('2d');
    }
    ctx.drawImage(source, 0, 0, w, h);
    source = ctx.canvas;
  }
  dest.drawImage(source, 0, 0, width, height);
  return source;                       // the smallest reduced copy, reused for the blur/flare copy
}
// Is the sun in view, or behind something? The colour of the picture where the sun should be tells.
// Asking for it and waiting stalls the game until the graphics card has caught up, so with WebGL 2 the card copies
// that spot aside and the answer is picked up a frame or two later, without waiting (Joshua 12-29).
const isSun = (r, g, b, c) => Math.abs(r - c.r * 255) < 28 && Math.abs(g - c.g * 255) < 28 && Math.abs(b - c.b * 255) < 34 ? 1 : 0;
const sunAsk = { gl: renderer.capabilities.isWebGL2 ? renderer.getContext() : null, buffer: null, size: 0, sync: null, colour: new THREE.Color(), pixels: null };
// col and row: the pixel of the small copy (fxBlur) the sun is in. Reads the same piece of the full picture.
function askSun(col, row) {
  const { gl } = sunAsk, W = canvas.width, Hh = canvas.height;
  const x = Math.floor(col * W / fxBlur.width), y = Math.floor(row * Hh / fxBlur.height);
  const w = Math.max(1, Math.floor(W / fxBlur.width)), h = Math.max(1, Math.floor(Hh / fxBlur.height)), size = w * h * 4;
  if (!sunAsk.buffer) { sunAsk.buffer = gl.createBuffer(); sunAsk.size = 0; }
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, sunAsk.buffer);
  if (sunAsk.size !== size) { gl.bufferData(gl.PIXEL_PACK_BUFFER, size, gl.STREAM_READ); sunAsk.size = size; sunAsk.pixels = new Uint8Array(size); }
  gl.readPixels(x, Hh - y - h, w, h, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  sunAsk.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  sunAsk.colour.copy(sun.material.color);
}
// Picks up the answer once it is there. Call it before the frame is drawn: right after, even a finished answer has to
// wait until the graphics card has been handed the whole frame.
function sunAnswer() {
  const { gl, pixels: d } = sunAsk;
  if (!sunAsk.sync) return;
  const got = gl.clientWaitSync(sunAsk.sync, 0, 0);
  if (got === gl.TIMEOUT_EXPIRED) return;
  gl.deleteSync(sunAsk.sync); sunAsk.sync = null;
  if (got === gl.WAIT_FAILED) { sunAsk.buffer = null; return; }      // the graphics card was reset: start again
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, sunAsk.buffer);
  gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, d);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
  const n = d.length / 4;
  flareSeen = isSun(r / n, g / n, b / n, sunAsk.colour);
}
function updateBloom(dt) {
  if (!paused) {
    // nitro bloom follows the FOV kick: a flash on ignition, settling while the boost holds
    const want = player.nitroOn && state === 'race' ? (player.nKick || 0) : 0;
    bloom = want > bloom ? bloom + (want - bloom) * Math.min(1, dt * 12) : Math.max(want, bloom - dt * 0.8);
  }
  const racing = state === 'race' || state === 'countdown' || (state === 'finished' && !fin);
  const kmh = Math.abs(player.speed || 0) * 3.6;
  const wantBlur = gfx.blur && racing ? clamp((kmh - 130) / 120, 0, 1) * 0.85 + bloom * 0.15 : 0;
  blurAmt += (wantBlur - blurAmt) * Math.min(1, dt * 4);
  const needCopy = !chipOk && ((!gfx.bloom && bloom > 0.01) || blurAmt > 0.01 || gfx.flare);      // with WebGL 2, fx-chip.js does all this
  // Read the full-size 3D frame only once per frame (Joshua 12-16 stutter fix: copying the
  // WebGL canvas is slow, and it was copied twice a frame when bloom and blur/flare were on).
  let small = canvas;
  if (gfx.bloom && !chipOk) { glowCtx.globalCompositeOperation = 'copy'; small = sampleBloom(canvas, glowCtx); }
  if (needCopy) fxCtx.drawImage(small, 0, 0, fxBlur.width, fxBlur.height);   // one small copy of the frame, right after it is drawn
  // bloom: the bright parts (the small copy multiplied by itself) screened over the frame
  if (!chipOk && (bloom > 0.01 || gfx.bloom)) {
    if (!gfx.bloom) { glowCtx.globalCompositeOperation = 'copy'; glowCtx.drawImage(fxBlur, 0, 0); }
    if (gfx.bloom) {
      // nitro (Joshua 12-05): keep a softer glow (x^2: mid-bright parts too) to add on top, so the
      // flash shows; the normal bloom alone is only near-white pixels and barely changed
      const nb = bloom > 0.01;
      glowCtx.globalCompositeOperation = 'multiply';
      glowCtx.drawImage(glow, 0, 0);                                       // x^2
      if (nb) {
        if (!glowSoft || glowSoft.width !== glow.width || glowSoft.height !== glow.height) { glowSoft = document.createElement('canvas'); glowSoft.width = glow.width; glowSoft.height = glow.height; glowSoftCtx = glowSoft.getContext('2d'); }
        glowSoftCtx.globalCompositeOperation = 'copy'; glowSoftCtx.drawImage(glow, 0, 0);
      }
      for (let k = 0; k < 3; k++) glowCtx.drawImage(glow, 0, 0);          // x^16: only near-white survives
      if (nb) {
        glowCtx.globalCompositeOperation = 'lighter'; glowCtx.globalAlpha = Math.min(1, bloom * 0.7);
        glowCtx.drawImage(glowSoft, 0, 0); glowCtx.globalAlpha = 1;
      }
    }
    glowCtx.globalCompositeOperation = 'source-over';
    glow.style.opacity = (gfx.bloom ? 0.6 + bloom * 0.4 : bloom * 0.5).toFixed(3);
  } else if (glow.style.opacity !== '0') glow.style.opacity = '0';
  // lens flare: is the sun on screen and not hidden behind something?
  let flareA = 0;
  if (gfx.flare && sun.visible) {
    sunNdc.copy(sun.position).project(camera);
    const onScreen = sunNdc.z < 1 && Math.abs(sunNdc.x) < 1.1 && Math.abs(sunNdc.y) < 1.1;
    // look ~7 times a second whatever the frame rate (was every 10th frame: 16 a second at 165 Hz; Joshua 12-16)
    flareWait -= dt;
    if (!onScreen) flareSeen = 0;
    else if (flareWait <= 0 && !sunAsk.sync) {
      flareWait = 0.15;
      const px = Math.floor((sunNdc.x + 1) / 2 * fxBlur.width), py = Math.floor((1 - sunNdc.y) / 2 * fxBlur.height);
      if (px < 0 || py < 0 || px >= fxBlur.width || py >= fxBlur.height) flareSeen = 0;
      else if (sunAsk.gl) askSun(px, py);
      else {                                         // no WebGL 2: read the small copy and wait for it
        probeCtx.drawImage(fxBlur, px, py, 1, 1, 0, 0, 1, 1);
        const d = probeCtx.getImageData(0, 0, 1, 1).data;
        flareSeen = isSun(d[0], d[1], d[2], sun.material.color);
      }
    }
    flareA = flareSeen;
  }
  flareEl.dataset.a = (+(flareEl.dataset.a || 0) + (flareA - (flareEl.dataset.a || 0)) * Math.min(1, dt * 6)).toFixed(3);
  const fa = +flareEl.dataset.a;
  if (fa > 0.01) {
    const W = innerWidth, Hh = innerHeight, sx = (sunNdc.x + 1) / 2 * W, sy = (1 - sunNdc.y) / 2 * Hh, cx = W / 2, cy = Hh / 2;
    flareDots.forEach((el, k) => {
      const t = FLARE_GHOSTS[k][0];
      el.style.transform = 'translate(' + (sx + (cx - sx) * t).toFixed(1) + 'px,' + (sy + (cy - sy) * t).toFixed(1) + 'px)';
    });
    const central = 1 - Math.min(1, Math.hypot(sunNdc.x, sunNdc.y) * 0.55);
    flareEl.style.opacity = (fa * (0.45 + 0.55 * central)).toFixed(3);
  } else {
    // The first time the flare shows, the browser stops for about 0.1 s to prepare it. Get that over with before the
    // race: half a second of a flare too faint to see (Joshua 12-29).
    const warm = gfx.flare && flareWarm < 0.5 && !document.body.classList.contains('inmenu');
    if (warm) flareWarm += dt;
    const o = warm ? '0.01' : '0';
    if (flareEl.style.opacity !== o) flareEl.style.opacity = o;
  }
  // speed blur: the small copy zoomed out from the centre a few times, shown only at the screen edges
  if (!chipOk && blurAmt > 0.01) {
    const W = fxBlur.width, Hh = fxBlur.height;
    for (const [k, a] of [[1.05, 0.5], [1.1, 0.4], [1.18, 0.3]]) {
      fxCtx.globalAlpha = a;
      fxCtx.drawImage(fxBlur, W * (1 - k) * (.5 - travelBias()*.48), Hh * (1 - k) / 2, W * k, Hh * k);
    }
    fxCtx.globalAlpha = 1;
    fxBlur.style.opacity = blurAmt.toFixed(3);
  } else if (fxBlur.style.opacity !== '0') fxBlur.style.opacity = '0';
  if (chipOk) drawChipFx(dt);             // last: it paints over the frame the flare check reads
}
// Settings menu toggles
// Apply all preset changes before rebuilding the track once.
const worldOptions = ['markers', 'ao', 'surfaces', 'trees', 'sceneryLight'];
function setGfxGroup(keys) {
  let rebuild = false;
  for (const [key] of GFX_OPTS) {
    const on = keys.includes(key);
    if (gfx[key] === on) continue;
    setGfx(key, on, true);
    if (worldOptions.includes(key)) rebuild = true;
  }
  if (rebuild) { buildWorld(); fitMap(); }
}
function setGfx(key, on, batch = false) {
  gfx[key] = on;
  store.set('gfx', JSON.stringify(gfx));
  document.body.classList.toggle('fx-' + key, on);
  if (key === 'grade' && gfxToneMapping()) scene.traverse(o => { if (o.material) [].concat(o.material).forEach(mt => { mt.needsUpdate = true; }); });
  const models = cars.map(c => c.model).concat(player.model && !cars.includes(player) ? [player.model] : []);
  if (key === 'reflect') models.forEach(reflectModel);
  if (key === 'shadows' || key === 'rtshadows') models.forEach(m => { m.cast.visible = gfx.shadows && !gfx.rtshadows; m.contact.visible = gfx.shadows; });
  if (key === 'rtshadows') {
    renderer.shadowMap.enabled = on; sunLight.castShadow = on;
    scene.traverse(o => { if (o.material) [].concat(o.material).forEach(mt => { mt.needsUpdate = true; }); });
  }
  if (!batch && worldOptions.includes(key)) { buildWorld(); fitMap(); }
}
for (const [k] of GFX_OPTS) document.body.classList.toggle('fx-' + k, gfx[k]);

let last = performance.now();
