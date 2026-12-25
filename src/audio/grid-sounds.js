// ---------------------------------------------------------------- engines on the grid
// Joshua 12-23: in the opening shots every car on the grid idles, rivals blip the throttle at random, and you
// hear them from where the camera is: louder close by, panned to their side. Your own car is one of them. All
// of it stops when the countdown starts, and from there only your own engine plays (updateAudio in sound.js).
// Each car has a light voice: two of its make's own loops from engines.js, idle and revving.
const GRID_NEAR = 10, GRID_FAR = 90;           // metres: full volume within, silent beyond
let gridSound = null;                         // { bus, voices: Map(car -> voice) }
const gridRight = new THREE.Vector3();

function gridVoice(car, bus, now) {
  const ctx = audio.ctx, design = car.isPlayer ? carType.id : car.model.design;
  const [make, natural, semitones] = ENGINE_TUNES[design] || ENGINE_TUNES.minos, set = engineKit.sets[make];
  if (!set || !set.ready) { engineKit.prepare(ctx, make); return null; }
  const v = ENGINE_VOICES[make], tone = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
  tone.type = 'lowpass'; tone.Q.value = 0.6; gain.gain.value = 0;
  tone.connect(gain); gain.connect(pan); pan.connect(bus);
  const loop = ({ rpm, buffer }) => {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buffer; src.loop = true; g.gain.value = 0;
    src.connect(g); g.connect(tone); src.start(now, Math.random() * buffer.duration);
    return { src, rpm, gain: g.gain };
  };
  return { v, tone, gain: gain.gain, pan: pan.pan, idle: loop(set.loops[1]), rev: loop(set.loops[4]),
    pitch: natural * 2 ** (semitones / 12) * (0.985 + 0.03 * Math.random()), revs: 0, want: 0, wait: 0.2 + Math.random() * 2.6, hold: 0 };
}
function stopGridSounds(now) {
  if (!gridSound) return;
  const { bus, voices } = gridSound;
  bus.gain.setTargetAtTime(0, now, 0.05);
  for (const [car, s] of voices) { car.gridRev = 0; s.idle.src.stop(now + 0.4); s.rev.src.stop(now + 0.4); }
  setTimeout(() => bus.disconnect(), 600);
  gridSound = null;
}
// on = the opening shots are running; live = not paused or muted
function updateGridSounds(on, live, now, dt) {
  if (!on) { stopGridSounds(now); return; }
  if (!gridSound) {
    const bus = audio.ctx.createGain();
    bus.gain.value = 0; bus.connect(audio.motor);
    gridSound = { bus, voices: new Map() };
  }
  const { bus, voices } = gridSound;
  bus.gain.setTargetAtTime(live ? 1 : 0, now, 0.08);
  if (!live) return;
  gridRight.setFromMatrixColumn(camera.matrixWorld, 0);
  for (const car of cars) {
    let s = voices.get(car);
    if (!s) { s = gridVoice(car, bus, now); if (!s) continue; voices.set(car, s); }
    // throttle: yours is your own pedal, rivals blip theirs
    if (car.isPlayer) s.revs = audio.me.freeRev;
    else {
      if ((s.wait -= dt) <= 0) { s.want = 0.35 + 0.5 * Math.random(); s.hold = 0.12 + 0.25 * Math.random(); s.wait = 0.9 + Math.random() * 2.8; }
      if ((s.hold -= dt) <= 0) s.want = 0;
      s.revs = lerp(s.revs, s.want, 1 - Math.exp(-(s.want > s.revs ? 8 : 3.8) * dt));
    }
    car.gridRev = s.revs;
    const { v, revs } = s, rpm = lerp(v.idle, v.red, revs * 0.95) * s.pitch, mix = clamp(revs * 1.8, 0, 1) * Math.PI / 2;
    s.idle.src.playbackRate.setTargetAtTime(rpm / s.idle.rpm, now, 0.02);
    s.rev.src.playbackRate.setTargetAtTime(rpm / s.rev.rpm, now, 0.02);
    s.idle.gain.setTargetAtTime(Math.cos(mix), now, 0.02); s.rev.gain.setTargetAtTime(Math.sin(mix), now, 0.02);
    // where it is from the camera
    const dx = car.x - camera.position.x, dy = (car.y || 0) + 0.5 - camera.position.y, dz = car.z - camera.position.z, d = Math.hypot(dx, dy, dz);
    const near = (GRID_NEAR / Math.max(GRID_NEAR, d)) ** 1.3 * clamp((GRID_FAR - d) / 30, 0, 1);
    const swell = (v.electric ? smooth01(revs * 3) : 1) * (0.36 + 0.64 * revs);
    s.level = ENGINE_LEVEL * v.trim * swell * near;
    s.gain.setTargetAtTime(s.level, now, 0.04);
    s.tone.frequency.setTargetAtTime(lerp(v.low, v.open, clamp(0.12 + 0.75 * revs, 0, 1)) * clamp(1.15 - d / 90, 0.35, 1), now, 0.04);
    if (s.pan) s.pan.setTargetAtTime(clamp((dx * gridRight.x + dz * gridRight.z) / Math.max(4, d), -0.85, 0.85), now, 0.04);
  }
}

