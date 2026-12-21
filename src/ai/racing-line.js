// ---------------------------------------------------------------- racing line
// Built-in line: like pulling a string tight round the track. Each point is
// nudged towards the midpoint of its neighbours, which straightens the path
// into the classic wide-in, clip-the-apex, wide-out shape.
function autoLine() {
  const d = new Float64Array(SAMPLES);
  for (const k of [24, 12, 6]) {
    for (let it = 0; it < 120; it++) {
      for (let i = 0; i < SAMPLES; i++) {
        const a = wrap(i - k), b = wrap(i + k);
        const mx = (PX[a] + NX[a] * d[a] + PX[b] + NX[b] * d[b]) / 2;
        const mz = (PZ[a] + NZ[a] * d[a] + PZ[b] + NZ[b] * d[b]) / 2;
        const target = (mx - PX[i]) * NX[i] + (mz - PZ[i]) * NZ[i];
        d[i] = clamp(d[i] + (target - d[i]) * 0.6, -(RW[i] - 2.2), RW[i] - 2.2);
      }
    }
  }
  return Array.from(d);
}

// How fast a rival can take each point of a line: from its curvature and grip,
// never above the rivals' top speed, then worked backwards so they brake in time.
// `taught` holds speeds you carried there yourself: rivals learn they can go that fast too.
function speedPlan(line, taught) {
  const LX = [], LZ = [];
  for (let i = 0; i < SAMPLES; i++) { LX.push(PX[i] + NX[i] * line[i]); LZ.push(PZ[i] + NZ[i] * line[i]); }
  const grip = AI_GRIP * DIFFICULTY[difficulty] * aiBoost();
  const plan = [], curve = [];
  for (let i = 0; i < SAMPLES; i++) {
    const a = wrap(i - 3), b = wrap(i + 3);
    const ax = LX[i] - LX[a], az = LZ[i] - LZ[a], bx = LX[b] - LX[i], bz = LZ[b] - LZ[i];
    const turn = Math.abs(Math.atan2(ax * bz - az * bx, ax * bx + az * bz));
    const curvature = turn / Math.max(1, (Math.hypot(ax, az) + Math.hypot(bx, bz)) / 2);
    const bankK = 1 + BANK_GRIP / 2 * Math.abs(BANK[i]);      // banked bends hold more speed (rally)
    let v = Math.sqrt(grip * gripAt(i) * bankK / Math.max(curvature, 1e-5));
    if (taught && taught[i] > v) v = lerp(v, taught[i], 0.85);
    // Planning ceiling only. The driver still has to steer with its own tyres.
    v = Math.min(v, Math.sqrt(AI_STEER * aiBoost() * 0.88 * bankK / Math.max(curvature, 1e-5)));
    curve.push(curvature);
    plan.push(Math.min(AI_VMAX * speedScale(), v));
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = SAMPLES - 1; i >= 0; i--) {
      const j = wrap(i + 1), step = Math.hypot(LX[j] - LX[i], LZ[j] - LZ[i]);
      plan[i] = Math.min(plan[i], Math.sqrt(plan[j] * plan[j] + 2 * 32 * gripAt(i) * aiBoost() * step));
    }
  }
  CURVE = curve;
  return plan;
}

function smoothLoop(arr, passes) {
  let a = arr.slice();
  for (let p = 0; p < passes; p++) a = a.map((_, i) => (a[wrap(i - 2)] + a[wrap(i - 1)] + a[i] + a[wrap(i + 1)] + a[wrap(i + 2)]) / 5);
  return a;
}

// Use your best clean lap if you have recorded one on this track, otherwise the built-in line.
function buildRacingLine() {
  learned = null;
  if (sunsetDuel && !sunsetDuel.apex) {
    // Keep a passing lane at the inside of Sunset's sweepers. The steering
    // lookahead and tyre slip cut further in than the target path.
    if (!sunsetDuel.line) {
      sunsetDuel.line = smoothLoop(autoLine(), 32).map((d, i) => clamp(d * 1.06, 5.8 - RW[i], RW[i] - 5.8));
    }
    LINE = sunsetDuel.line;
    LIMIT = speedPlan(LINE, null);
    LIMIT.fill(AI_VMAX * speedScale());
    return;
  }
  try { learned = JSON.parse(store.get('line-' + TRACK.id)); } catch (err) {}
  if (!learned || !learned.d || learned.d.length !== SAMPLES) learned = null;
  // Prefer local Track Test samples. Legacy laps lack normalised speeds.
  const hard = mode === 'race' && (difficulty === 'Hard' || TRACK.base.biome === 'Jungle') && HARD_LINES[TRACK.id];
  // Race with the updated technical lines unless the driver has a faster
  // local recording. Track Test keeps the original browser saves intact.
  const updated = hard && (FOREST_CORNERS[TRACK.id] || TRACK.base.id === 'ridge');
  if (hard && hard.d.length === SAMPLES && (!learned?.s || (updated && hard.t < learned.t))) learned = hard;
  // This duel has a fixed benchmark even when the browser holds a different lap.
  if (sunsetDuel?.apex && TRACK.id === 'veil' && hard && hard.d.length === SAMPLES) learned = hard;
  const baked = BAKED_LINES[TRACK.id];
  if (!learned && baked && baked.offset.length === SAMPLES) learned = { t: baked.lapTime, d: baked.offset, v: baked.speed };
  if (learned) {
    // Old recordings retain their original lap clock and input events. Rotate
    // only the driving samples when reading them, in the direction of travel.
    const grid = TRACK.hybrid?.gridSample;
    if (grid && learned.gridSample !== grid) {
      const shift = wrap((grid - (learned.gridSample || 0)) * (TRACK.reversed ? -1 : 1));
      const rotate = a => a.map((_, i) => a[(i + shift) % SAMPLES]);
      learned = { ...learned, d: rotate(learned.d), v: rotate(learned.v) };
    }
    // squeeze the line gently towards the middle near the edges (no sudden kinks);
    // keep the rivals' line 1.7 m inside the road edge (0.5 m more than at first)
    const soft = (d, i) => { const maxD = RW[i] - 1.7; return Math.sign(d) * Math.min(maxD, Math.abs(d) <= maxD - 1 ? Math.abs(d) : maxD - 1 + Math.tanh(Math.abs(d) - maxD + 1)); };
    LINE = smoothLoop(smoothLoop(learned.d, 3).map(soft), 3);
    LIMIT = speedPlan(LINE, smoothLoop(learned.s ? learned.v.map(x => x * speedScale()) : learned.v, 2));   // s: speeds saved at 1x scale
  } else {
    if (!TRACK.autoLine) TRACK.autoLine = autoLine();
    LINE = TRACK.autoLine;
    LIMIT = speedPlan(LINE, null);
  }
}

// Legacy multi-lap saves already put the fastest clean lap first.
function saveTestLap(def, lap) {
  const key = 'line-' + def.id, data = JSON.stringify(lap);
  store.set(key, data);
  return store.get(key) === data;
}

function startRecording() {
  player.rec = { d: new Array(SAMPLES).fill(null), v: new Array(SAMPLES).fill(null), clean: true };
  if (mode === 'test') Object.assign(player.rec, { drift: false, controls: new Array(SAMPLES), events: [] });
}

// Two printable code units per sample keep the control trace compact.
// Steering is signed. All three inputs are percentages. Transitions retain sub-sample taps.
function testInputCode(steer, gas, brake) {
  return String.fromCharCode(256 + (100 + Math.round(steer * 100)) * 101 + Math.round(gas * 100),
    256 + Math.round(brake * 100));
}
function sampleTestInput(rec, i, steer, gas, brake, hand, slide) {
  rec.controls[i] = testInputCode(steer, gas, brake);
  if (hand) rec.drift = true;
  const prev = rec.events[rec.events.length - 1];
  if (!prev || prev.hand !== !!hand || prev.slide !== !!slide) {
    rec.events.push({ ms: Math.round((raceTime - player.lapStart) * 1000), sample: i, hand: !!hand, slide: !!slide });
  }
}
function exportTestInputs(lap) {
  if (!lap.controls) return null;
  const steering = [], throttle = [], brake = [];
  for (let i = 0; i < lap.controls.length; i += 2) {
    const x = lap.controls.charCodeAt(i) - 256;
    steering.push(Math.floor(x / 101) - 100);
    throttle.push(x % 101);
    brake.push(lap.controls.charCodeAt(i + 1) - 256);
  }
  return { steering, throttle, brake, events: lap.events };
}
function importTestInputs(inputs, n) {
  if (!inputs) return {};
  const valid = (a, min) => Array.isArray(a) && a.length === n &&
    a.every(x => Number.isInteger(x) && x >= min && x <= 100);
  if (!valid(inputs.steering, -100) || !valid(inputs.throttle, 0) || !valid(inputs.brake, 0) ||
      !Array.isArray(inputs.events) || !inputs.events.every(e => e && Number.isInteger(e.ms) && e.ms >= 0 &&
        Number.isInteger(e.sample) && e.sample >= 0 && e.sample < n && typeof e.hand === 'boolean' && typeof e.slide === 'boolean')) return {};
  return { controls: inputs.steering.map((x, i) => testInputCode(x / 100, inputs.throttle[i] / 100, inputs.brake[i] / 100)).join(''),
    events: inputs.events };
}
function recordLap(lapTime) {
  const rec = player.rec;
  startRecording();
  if (!rec.clean) return false;
  if (learned?.m === 'test' && lapTime >= learned.t) return false;
  const seen = [];
  rec.d.forEach((d, i) => { if (d != null) seen.push(i); });
  if (seen.length < SAMPLES * 0.85) return false;
  // fill any skipped samples by joining the neighbours
  for (let k = 0; k < seen.length; k++) {
    const i0 = seen[k], i1 = seen[(k + 1) % seen.length], gap = wrap(i1 - i0);
    for (let g = 1; g < gap; g++) {
      const i = wrap(i0 + g);
      rec.controls[i] = rec.controls[i0];
      rec.d[i] = lerp(rec.d[i0], rec.d[i1], g / gap);
      rec.v[i] = lerp(rec.v[i0], rec.v[i1], g / gap);
    }
  }
  const k = speedScale();      // store speeds at 1x so the line works on every difficulty
  const saved = { gridSample: TRACK.hybrid?.gridSample, t: lapTime, m: 'test', s: 1, drift: rec.drift, events: rec.events,
    controls: rec.controls.join(''), d: rec.d.map(x => Math.round(x * 10) / 10), v: rec.v.map(x => Math.round(x / k * 10) / 10) };
  if (!saveTestLap(TRACK, saved)) {
    toast = 'Could not save Track Test lap. Check browser storage.'; toastTime = 4;
    return false;
  }
  buildRacingLine();
  for (const car of cars) if (!car.isPlayer && car.spec) car.plan = rivalPlan(car.spec);
  return true;
}

function trackPoint(prog, offset) {
  const i = Math.floor(prog), f = prog - i, a = wrap(i), b = wrap(i + 1);
  const tx = lerp(TX[a], TX[b], f), tz = lerp(TZ[a], TZ[b], f);
  return {
    x: lerp(PX[a], PX[b], f) + lerp(NX[a], NX[b], f) * offset,
    z: lerp(PZ[a], PZ[b], f) + lerp(NZ[a], NZ[b], f) * offset,
    y: lerp(H[a] + roadRise(a, offset), H[b] + roadRise(b, offset), f),
    grade: (H[b] - H[a]) / SEG,
    heading: Math.atan2(tx, tz)
  };
}

