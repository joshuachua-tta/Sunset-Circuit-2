// ---------------------------------------------------------------- keeping races smooth (Joshua 12-29)
// Resolution of the 3D view, in percent (Settings > Graphics). Its own setting, never part of a preset. Menus and the
// race display are drawn by the page, so they stay sharp.
const VIEW_SCALES = [50, 65, 80, 100];
let viewScale = (v => VIEW_SCALES.includes(v) ? v : 100)(+store.get('viewScale'));
function applyViewScale() { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * viewScale / 100); }
function setViewScale(v) { viewScale = v; store.set('viewScale', v); applyViewScale(); }
if (viewScale < 100) applyViewScale();

// FPS counter (Settings > Graphics), and how smooth this race has been. Both count the frames really drawn, once a second.
let showFps = store.get('showFps') === '1';
function setShowFps(on) { showFps = on; store.set('showFps', on ? 1 : 0); $('fps').hidden = !on; }
$('fps').hidden = !showFps;
const SLOW_FPS = 45, SLOW_SECONDS = 8, SLOW_SHARE = 0.15;      // a slow race: this many slow seconds, and this much of the race
const smooth = { from: 0, last: 0, frames: 0, topHz: 60, seconds: 0, slow: 0 };
function resetPace() { smooth.from = 0; smooth.seconds = smooth.slow = 0; }
function notePace(now) {                                       // called for every drawn frame
  const racing = state === 'race' && !paused && raceTime > 2;
  if (!smooth.from || now - smooth.last > 1000) { smooth.from = now; smooth.frames = 0; smooth.racing = racing; }      // a gap that long is a hidden tab
  else smooth.frames++;
  smooth.last = now;
  if (!racing) smooth.racing = false;
  if (now - smooth.from < 1000) return;
  const fps = smooth.frames * 1000 / (now - smooth.from);
  if (showFps) hudText($('fps'), Math.round(fps) + ' FPS');
  if (smooth.racing) {
    smooth.topHz = Math.max(smooth.topHz, refreshHz());            // the screen's own speed: a slow second reads too low
    smooth.seconds++;
    if (fps < Math.min(SLOW_FPS, 0.75 * smooth.topHz / fpsDiv)) smooth.slow++;
  }
  smooth.from = now; smooth.frames = 0; smooth.racing = racing;
}

// After a slow race the results offer something lighter. It never changes anything by itself, and a yes counts from the
// next race or menu on, as some effects rebuild the track.
let lighterNext = null;
function lighterChoice() {
  const names = Object.keys(GFX_PRESETS), now = currentPreset(), extra = name => GFX_OPTS.some(([k]) => gfx[k] && !presetKeys(name).includes(k));
  const preset = now === 'Custom' ? ['Medium', 'Low'].find(extra) : names[names.indexOf(now) - 1];
  if (preset) return { preset, name: preset + ' graphics' };
  const scale = VIEW_SCALES[VIEW_SCALES.indexOf(viewScale) - 1];
  return scale ? { scale, name: scale + '% resolution' } : null;
}
function offerLighter(before) {                                // puts the offer above the results' Continue button
  if (smooth.slow < SLOW_SECONDS || smooth.slow < smooth.seconds * SLOW_SHARE) return;
  const pick = lighterChoice();
  if (!pick || !before) return;
  before.insertAdjacentHTML('beforebegin', '<p class="lineinfo lighter">That race ran slowly on this device. <button type="button" class="link">Use ' + pick.name + '</button></p>');
  const line = before.previousElementSibling;
  line.querySelector('button').onclick = () => { lighterNext = pick; line.textContent = pick.name + ' from the next race. You can change it back in Settings.'; before.focus(); };
}
function applyLighter() {
  const pick = lighterNext;
  lighterNext = null;
  if (pick?.preset) setGfxGroup(presetKeys(pick.preset)); else if (pick) setViewScale(pick.scale);
}

// Rivals far away are drawn with fewer parts: trim, tyres and rims become one mesh, standing still. Paint, glass, lamps
// and brake lights stay as they are. Parts are taken out with layers, so whatever shows or hides them keeps working.
const FAR_CAR = 100, FAR_EDGE = 5;                             // metres in the normal view, and how much further or nearer it takes to switch
const farMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), farGeos = {};
function farMesh(m) {
  m.nearOnly = [m.skin.detail, ...Object.keys(m.parts).map(k => m.skin[k]), ...m.tyres, ...m.rims].filter(Boolean);
  if (!farGeos[m.design]) {
    const pos = [], nor = [], col = [], inv = new THREE.Matrix4(), mat = new THREE.Matrix4(), turn = new THREE.Matrix3(), v = new THREE.Vector3();
    m.group.updateMatrixWorld(true);
    inv.copy(m.chassis.matrixWorld).invert();
    for (const o of m.nearOnly) {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, tint = o.material.color;
      mat.multiplyMatrices(inv, o.matrixWorld); turn.getNormalMatrix(mat);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(mat); pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(n, i).applyMatrix3(turn).normalize(); nor.push(v.x, v.y, v.z);
        col.push((c ? c.getX(i) : 1) * tint.r, (c ? c.getY(i) : 1) * tint.g, (c ? c.getZ(i) : 1) * tint.b);
      }
    }
    const geo = farGeos[m.design] = new THREE.BufferGeometry();
    for (const [name, list] of [['position', pos], ['normal', nor], ['color', col]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  }
  m.far = new THREE.Mesh(farGeos[m.design], farMat);
  m.far.visible = false;
  m.chassis.add(m.far);
}
function farCar(car, metres) {
  const m = car.model, on = !car.undoGhost && metres > FAR_CAR + (m.isFar ? -FAR_EDGE : FAR_EDGE);
  if (on === !!m.isFar) return;
  m.isFar = m.far.visible = on;
  for (const o of m.nearOnly) if (on) o.layers.disable(0); else o.layers.enable(0);
}
for (const car of allRivals) farMesh(car.model);
