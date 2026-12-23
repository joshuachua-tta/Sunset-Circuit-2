const FLARE_GHOSTS = [[0, 200, 'rgba(255,214,150,0.6)', 'rgba(255,170,90,0)'], [0.45, 36, 'rgba(255,190,110,0.5)', 'rgba(255,170,90,0)'],
  [0.8, 18, 'rgba(120,235,255,0.75)', 'rgba(120,230,255,0)'], [1.15, 58, 'rgba(190,130,255,0.32)', 'rgba(190,120,255,0)', 1],
  [1.6, 26, 'rgba(255,130,180,0.6)', 'rgba(255,120,170,0)'], [2.2, 90, 'rgba(120,210,255,0.28)', 'rgba(120,200,255,0)', 1]];
flareEl.innerHTML = FLARE_GHOSTS.map(([, r, a, b, ring]) => '<i style="width:' + r * 2 + 'px;height:' + r * 2 + 'px;margin:-' + r + 'px 0 0 -' + r + 'px;background:radial-gradient(circle, ' +
  (ring ? b + ' 55%, ' + a + ' 66%, ' + b + ' 72%' : a + ' 0%, ' + b + ' 70%') + ')"></i>').join('');
flareEl.insertAdjacentHTML('beforeend', '<i style="width:700px;height:10px;margin:-5px 0 0 -350px;border-radius:50%;background:radial-gradient(closest-side, rgba(255,230,190,0.75), rgba(255,200,140,0))"></i>');
FLARE_GHOSTS.push([0]);
const flareDots = [...flareEl.children];
const sunNdc = new THREE.Vector3();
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
  const needCopy = (!gfx.bloom && bloom > 0.01) || blurAmt > 0.01 || gfx.flare;
  // Read the full-size 3D frame only once per frame (Joshua 12-16 stutter fix: copying the
  // WebGL canvas is slow, and it was copied twice a frame when bloom and blur/flare were on).
  let small = canvas;
  if (gfx.bloom) { glowCtx.globalCompositeOperation = 'copy'; small = sampleBloom(canvas, glowCtx); }
  if (needCopy) fxCtx.drawImage(small, 0, 0, fxBlur.width, fxBlur.height);   // one small copy of the frame, right after it is drawn
  // bloom: the bright parts (the small copy multiplied by itself) screened over the frame
  if (bloom > 0.01 || gfx.bloom) {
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
    // reading a pixel back makes the CPU wait for the graphics card, so do it ~7 times a second
    // whatever the frame rate (was every 10th frame: 16 waits a second at 165 Hz; Joshua 12-16)
    flareWait -= dt;
    if (onScreen && flareWait <= 0) {
      flareWait = 0.15;
      const px = (sunNdc.x + 1) / 2 * fxBlur.width, py = (1 - sunNdc.y) / 2 * fxBlur.height;
      let seen = 0;
      if (px >= 0 && py >= 0 && px < fxBlur.width && py < fxBlur.height) {
        probeCtx.drawImage(fxBlur, Math.floor(px), Math.floor(py), 1, 1, 0, 0, 1, 1);
        const d = probeCtx.getImageData(0, 0, 1, 1).data, sc = sun.material.color;
        seen = Math.abs(d[0] - sc.r * 255) < 28 && Math.abs(d[1] - sc.g * 255) < 28 && Math.abs(d[2] - sc.b * 255) < 34 ? 1 : 0;
      }
      flareSeen = seen;
    } else if (!onScreen) flareSeen = 0;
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
  } else if (flareEl.style.opacity !== '0') flareEl.style.opacity = '0';
  // speed blur: the small copy zoomed out from the centre a few times, shown only at the screen edges
  if (blurAmt > 0.01) {
    const W = fxBlur.width, Hh = fxBlur.height;
    for (const [k, a] of [[1.05, 0.5], [1.1, 0.4], [1.18, 0.3]]) {
      fxCtx.globalAlpha = a;
      fxCtx.drawImage(fxBlur, W * (1 - k) * (.5 - travelBias()*.48), Hh * (1 - k) / 2, W * k, Hh * k);
    }
    fxCtx.globalAlpha = 1;
    fxBlur.style.opacity = blurAmt.toFixed(3);
  } else if (fxBlur.style.opacity !== '0') fxBlur.style.opacity = '0';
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
