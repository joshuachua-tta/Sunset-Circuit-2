// ---------------------------------------------------------------- HUD
const mapCtx = $('map').getContext('2d');
let mapScale = 1, mapX = 0, mapZ = 0;
let camFovBase = 0;
function fitMap() {
  const minX = Math.min(...PX), maxX = Math.max(...PX), minZ = Math.min(...PZ), maxZ = Math.max(...PZ);
  mapScale = 250 / Math.max(maxX - minX, maxZ - minZ);
  mapX = (minX + maxX) / 2; mapZ = (minZ + maxZ) / 2;
}
const mapPt = (x, z) => [150 - (x - mapX) * mapScale, 150 - (z - mapZ) * mapScale];   // north-up, track's +z at top
const hex = c => '#' + ('00000' + c.toString(16)).slice(-6);
// The outline of a rally or hybrid track. Draw upper decks last.
function drawMixedRoad(g, def, point, width, visible) {
  const T = def.data;
  g.save();
  g.lineCap = 'butt';
  for (const upper of [false, true]) for (const dirt of [false, true]) {
    g.beginPath();
    let pen = false;
    for (let i = 0; i < T.n; i++) {
      if (!!T.TOP?.[i] !== upper || mapDirt(def, i) !== dirt || (visible && !visible(i))) { pen = false; continue; }
      if (!pen) g.moveTo(...point(i));
      g.lineTo(...point((i + 1) % T.n));
      pen = true;
    }
    if (upper) { g.lineWidth = width + 4; g.strokeStyle = '#1a0e2c'; g.stroke(); }
    g.lineWidth = width; g.strokeStyle = dirt ? MAP_DIRT : MAP_ROAD; g.stroke();
  }
  g.restore();
}
// The race map turns with you: you sit near the bottom middle pointing up, and
// Tilt the road away from the driver, keeping markers legible at distance.
const MAP_CX = 150, MAP_CY = 224;
function drawMap() {
  const g = mapCtx, s = 1.2;
  const h = camHeading, sh = Math.sin(h), ch = Math.cos(h), px = player.x, pz = player.z;
  // world -> map: forward is up, your right is right
  const pt = (x, z) => {
    const dx = x - px, dz = z - pz, forward = dx * sh + dz * ch;
    const scale = s / Math.max(0.75, 1 + forward / 820);
    return [MAP_CX + (-dx * ch + dz * sh) * scale, MAP_CY - forward * scale * 0.88];
  };
  g.clearRect(0, 0, 300, 300);
  g.save();
  g.beginPath(); g.arc(150, 150, 148, 0, Math.PI * 2); g.clip();
  g.fillStyle = 'rgba(26,14,44,0.55)'; g.fillRect(0, 0, 300, 300);
  g.lineJoin = 'round'; g.lineCap = 'round';
  // only the part of the track near you, so it stays cheap
  const reach = 340 ** 2;
  const road = (width, colour) => {
    g.strokeStyle = colour; g.lineWidth = width; g.beginPath();
    let pen = false;
    for (let i = 0; i <= SAMPLES; i += 2) {
      const k = wrap(i), near = (PX[k] - px) ** 2 + (PZ[k] - pz) ** 2 < reach;
      if (!near) { pen = false; continue; }
      const [x, y] = pt(PX[k], PZ[k]);
      pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true;
    }
    g.stroke();
  };
  road(Math.max(8, ROAD_HALF * 2 * s + 6), 'rgba(26,14,44,0.9)');
  const mixed = TRACK.hybrid || TRACK.rally;
  if (mixed) {
    drawMixedRoad(g, TRACK, k => pt(PX[k], PZ[k]), Math.max(5, ROAD_HALF * 2 * s),
      k => (PX[k] - px) ** 2 + (PZ[k] - pz) ** 2 < reach);
  } else road(Math.max(5, ROAD_HALF * 2 * s), 'rgba(255,246,233,0.85)');
  if (!mixed && (TRACK.data.cross || TRACK.data.TOP)) {
    // the bridge goes over the road below: redraw the span on top, with its own dark edge
    const span = (width, colour) => {
      g.strokeStyle = colour; g.lineWidth = width; g.lineCap = 'butt'; g.beginPath();
      let pen = false;
      for (let i = 0; i <= SAMPLES; i++) {
        const k = wrap(i);
        if (!(TRACK.data.TOP ? TRACK.data.TOP[k] : BR[k])) { pen = false; continue; }
        const [x, y] = pt(PX[k], PZ[k]);
        pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true;
      }
      g.stroke(); g.lineCap = 'round';
    };
    span(Math.max(8, ROAD_HALF * 2 * s + 6), 'rgba(26,14,44,0.95)');
    span(Math.max(5, ROAD_HALF * 2 * s), 'rgba(255,246,233,0.95)');
  }
  // checkpoints: short cyan bars
  for (const k of CP_AT) { const w = ROAD_HALF + 1, [ax, ay] = pt(PX[k] + NX[k] * w, PZ[k] + NZ[k] * w), [bx, by] = pt(PX[k] - NX[k] * w, PZ[k] - NZ[k] * w);
    g.strokeStyle = '#4de1ff'; g.lineWidth = 3; g.lineCap = 'butt'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  // start / finish line across the road
  { const k = 0, w = ROAD_HALF + 2, [ax, ay] = pt(PX[k] + NX[k] * w, PZ[k] + NZ[k] * w), [bx, by] = pt(PX[k] - NX[k] * w, PZ[k] - NZ[k] * w);
    g.strokeStyle = '#1a0e2c'; g.lineWidth = 4; g.lineCap = 'butt'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  for (const car of cars) {
    if (car.isPlayer || !car.model.group.visible) continue;
    const [x, y] = pt(car.x, car.z);
    if ((x - 150) ** 2 + (y - 150) ** 2 > 150 * 150) continue;
    g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2);
    g.fillStyle = car.spec?.testLevel ? (car.spec.testLevel === 'Hard' ? '#54e0e8' : '#ff68af') : hex(car.colour); g.fill();
    g.lineWidth = 2; g.strokeStyle = '#1a0e2c'; g.stroke();
  }
  // you: an arrow pointing the way you face (your car can turn a little from the map's up)
  g.translate(MAP_CX, MAP_CY); g.rotate(-(player.heading - h));
  g.beginPath(); g.moveTo(0, -14); g.lineTo(10, 10); g.lineTo(0, 5); g.lineTo(-10, 10); g.closePath();
  g.fillStyle = hex(player.colour); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#1a0e2c'; g.stroke();
  g.restore();
}

// Text on the race display: written only when it changes, never as HTML.
const hudEl = {};
for (const id of ['pos', 'fieldSize', 'lap', 't_race', 't_lap', 't_best', 'notice', 'slipTag', 'kmh', 'gearNo', 'gauge', 'rpmArc', 'boostFill', 'speedo']) hudEl[id] = $(id);
function hudText(el, text) { text = String(text); if (el.hudWas !== text) { el.hudWas = text; el.textContent = text; } }
function hudVar(el, name, v) { v = v.toFixed(3); if (el.hudWas !== v) { el.hudWas = v; el.style.setProperty(name, v); } }

// The speedometer you picked in the Garage (custom.speedo, hud/speedos.js). Motorsport is drawn by the page itself:
// its arc and bar move every frame, its numbers 20 times a second. The canvas styles are painted 30 times a second.
const speedoPic = $('speedoPic').getContext('2d');
let speedoTick = 0, speedoDist = 0, speedoSized = false;       // resize() clears speedoSized
function sizeSpeedo() {                                // as sharp as the screen
  const shown = speedoPic.canvas.clientWidth;          // real pixels: the race display is not zoomed
  if (!shown) return;                                  // hidden for now: measure it once it shows
  speedoSized = true;
  const w = Math.round(clamp(shown * Math.min(3, window.devicePixelRatio || 1), 175, 1140));
  if (w === speedoPic.canvas.width) return;
  speedoPic.canvas.width = w; speedoPic.canvas.height = Math.round(SPEEDO_H * w / SPEEDO_W);
  speedoBacks.clear();
}
function updateSpeedo(dt) {
  if (state === 'menu' || state === 'loading' || paused) return;
  const v = Math.abs(player.speed || 0), gear = player.gear || 0;
  const revsNow = () => speedoRevs(v / speedScale(), gear, ENGINE_VOICES[(ENGINE_TUNES[carType.id] || ENGINE_TUNES.minos)[0]].electric);
  const live = custom.speedo === 'classic', nitro = mode === 'test' ? 0 : player.nitro;     // Track Test has no nitro
  if (hudEl.speedo.classList.contains('gauge') !== live) { hudEl.speedo.classList.toggle('gauge', live); speedoSized = false; }
  speedoDist += v * dt; speedoTick -= dt;
  if (live) {
    const revs = revsNow(), cls = hudEl.gauge.classList;
    hudVar(hudEl.rpmArc, '--rpm', revs);
    hudVar(hudEl.boostFill, '--boost', clamp(nitro, 0, 1));
    cls.toggle('charged', gfx.boostFX && nitro >= 1 && !player.nitroOn);
    cls.toggle('sweep', gfx.boostFX && !!player.nitroOn && !quietMenus.matches);
    cls.toggle('hotrev', revs > 0.93); cls.toggle('low', nitro < NITRO_MIN && !player.nitroOn); cls.toggle('boosting', !!player.nitroOn);
    if (speedoTick > 0) return;
    speedoTick = 1 / 20;
    hudText(hudEl.kmh, Math.round(v * 3.6)); hudText(hudEl.gearNo, gear + 1);
    return;
  }
  if (speedoTick > 0) return;
  speedoTick = 1 / 30;
  if (!speedoSized) sizeSpeedo();
  drawSpeedo(speedoPic, custom.speedo, { kmh: v * 3.6, gear: gear + 1, revs: revsNow(),
    nitro, low: nitro < NITRO_MIN && !player.nitroOn, boost: !!player.nitroOn, t: clock, dist: speedoDist }, speedoPic.canvas.width);
}

let hudTick = 0, toast = '', toastTime = 0;
let nextMapFrame = 0;
function updateHud(dt, now) {
  if (flashTime > 0) { flashTime -= dt; if (flashTime <= 0) $('flash').textContent = ''; }
  if (toastTime > 0) toastTime -= dt;
  // Use the render timestamp so physics substeps and the 20 Hz text HUD cannot affect map cadence.
  if (state !== 'menu' && state !== 'loading' && !paused && now >= nextMapFrame) {
    drawMap();
    const period = 1000 / 60;
    nextMapFrame = now - nextMapFrame >= period ? now + period : nextMapFrame + period;
  }
  updateSpeedo(dt);
  hudTick -= dt;
  if (hudTick > 0) return;
  hudTick = 0.05;
  hudEl.slipTag.style.opacity = player.inTow && state === 'race' ? 1 : (player.tow || 0) * 0.5;
  hudText(hudEl.pos, standings().indexOf(player) + 1);
  hudText(hudEl.fieldSize, '/' + cars.length);
  hudText(hudEl.lap, clamp(player.lapsDone + 1, 1, LAPS));
  hudText(hudEl.t_race, fmt(player.finish != null ? player.finish : raceTime));
  hudText(hudEl.t_lap, fmt(player.finish != null || (rolling() && !player.timing) ? null : raceTime - player.lapStart));
  if (mode === 'test' && player.rec) {
    $('testTimes').textContent = cars.filter(c => !c.isPlayer).map(c => c.name + ' ' + fmt(c.lastTestLap)).join(' · ');
    $('laps').textContent = player.rec.clean ? ' · Clean' : ' · Invalid';
    hudText(hudEl.t_best, fmt(learned?.m === 'test' ? learned.t : null));
  } else hudText(hudEl.t_best, fmt(bestLap));
  let notice = toastTime > 0 ? toast : '';
  if (paused) notice = '';
  else if (state === 'race') {
    const i = player.idx, facing = Math.sin(player.heading) * TX[i] + Math.cos(player.heading) * TZ[i];
    if (facing < -0.3 && player.speed > 4) notice = 'Wrong way';
    const left = idleSecondsLeft();
    if (left <= IDLE_WARNING) notice = 'Make progress or DNF in ' + left + 's';
  }
  hudText(hudEl.notice, notice);
}

