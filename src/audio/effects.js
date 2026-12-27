// ---------------------------------------------------------------- nitro, crashes, transition screens and menu taps
// Picked by Joshua on the sound test page (sound-test/index.html), 12-24: Jet Burner at 100%, Heavy Thump at
// 105%, Fast Pass at 100%. The nitro warning beeps and run-out sound stay as they were (sound.js).
// Levels sit against ENGINE_LEVEL in engines.js.
const NITRO_LEVEL = 0.151, CRASH_LEVEL = 0.209, WIPE_LEVEL = 0.77;
// A steady sound built from layers of filtered noise.
// layers: [filter, Hz, extra Hz per m/s, Q, strength];  hum: [Hz, how far it climbs, strength];  flutter: [depth, Hz]
const NITRO_RUSH = { layers: [['lowpass', 380, 7, .8, .8], ['bandpass', 1500, 18, .7, .28]], hum: [58, .15, .25], flutter: [.14, 9], level: NITRO_LEVEL * 1.2 };
const WALL_SCRAPE = { layers: [['bandpass', 260, 4, .8, .9], ['lowpass', 120, 1, .7, .8]], flutter: [.25, 8], level: CRASH_LEVEL * 1.9 };
function makeRush(ctx, out, hiss, spec) {
  const gain = ctx.createGain(), hum = spec.hum && ctx.createOscillator();
  gain.gain.value = 0; gain.connect(out);
  const layers = spec.layers.map(([type, hz, climb, q, strength], i) => {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = hiss; src.loop = true; f.type = type; f.Q.value = q; f.frequency.value = hz; g.gain.value = strength;
    src.connect(f); f.connect(g); g.connect(gain); src.start(0, i * .37);
    return { hz: f.frequency, base: hz, climb };
  });
  if (hum) { const g = ctx.createGain(); hum.frequency.value = spec.hum[0]; g.gain.value = spec.hum[2]; hum.connect(g); g.connect(gain); hum.start(); }
  return { spec, gain: gain.gain, layers, hum, held: 0 };
}
// Called every frame. amount is 0 (off) to 1.
function updateRush(r, amount, speed, now, dt) {
  const { spec, hum } = r, [depth, hz] = spec.flutter;
  r.held = amount ? r.held + dt : 0;
  r.gain.setTargetAtTime(amount * spec.level * (1 + depth * Math.sin(2 * Math.PI * hz * now)), now, amount ? .03 : .1);
  for (const l of r.layers) l.hz.setTargetAtTime(l.base + l.climb * speed, now, .1);
  if (hum && amount) hum.frequency.setTargetAtTime(spec.hum[0] * (1 + spec.hum[1] * (1 - Math.exp(-r.held / 1.6))), now, .05);
}
const fxKit = (out = audio.sfx) => ({ ctx: audio.ctx, hiss: audio.nitro.hiss, out });
// nitro fires: a deep boom, then the roar opens up
function nitroBurst() {
  const e = fxKit(audio.car), t = e.ctx.currentTime, l = NITRO_LEVEL;
  engineKit.ping(e, t, 'sine', 120, 34, 1.5 * l, .5);
  engineKit.burst(e, t, 'lowpass', 2600, 260, .7, 1.1 * l, .6, .012);
  engineKit.burst(e, t, 'bandpass', 900, 2400, .8, .5 * l, .35, .05);
}
// Hitting a rival or a barrier, at most twice a second each. speed is how fast the two came together (m/s).
const lastHit = { car: -1, wall: -1 };
function thump(kind, speed) {
  if (!audio || muted) return;
  const e = fxKit(audio.car), t = e.ctx.currentTime, wall = kind === 'wall';
  if (t - lastHit[kind] < 0.5) return;
  lastHit[kind] = t;
  const k = clamp(speed / 9.2, 0, 1), l = CRASH_LEVEL * (.35 + .65 * k) * clamp(speed / 1.5, .25, 1);      // a light touch stays quiet
  engineKit.ping(e, t, 'sine', wall ? 95 : 125, wall ? 32 : 40, 1.5 * l, .2 + .2 * k);
  engineKit.ping(e, t, 'triangle', 210, 60, .6 * l, .09);
  engineKit.burst(e, t, 'lowpass', wall ? 1100 : 1700, 180, .7, 1.1 * l, .13 + .14 * k, .001);
}
const crunch = speed => thump('car', speed);
// Run after every physics step (loop.js), as a hit can be over before the frame ends. It only listens: the
// barrier itself is in physics/player.js, which the medal times are checked against.
const wallEar = { vx: 0, vz: 0, touch: false, hold: 0 };
function listenWalls() {
  const p = player, i = p.idx || 0;
  if (p.inWall && state !== 'countdown') {
    const into = (wallEar.vx * NX[i] + wallEar.vz * NZ[i]) * Math.sign((p.x - PX[i]) * NX[i] + (p.z - PZ[i]) * NZ[i]);
    if (into > 1.5) thump('wall', into);
    wallEar.touch = true;
  }
  wallEar.vx = p.vx || 0; wallEar.vz = p.vz || 0;
}
function updateScrape(live, now, dt) {
  const speed = Math.hypot(player.vx || 0, player.vz || 0);
  wallEar.hold = wallEar.touch ? .1 : Math.max(0, wallEar.hold - dt);
  wallEar.touch = false;
  updateRush(audio.scrape, live && wallEar.hold > 0 && speed > 9 ? clamp(speed / 30, .3, 1) : 0, speed, now, dt);
}
// Transition screens: air rushing past with the bars, left to right going in and right to left coming out.
// opening is the second half, when the bars leave again.
function wipeSound(back, opening) {
  if (!audio || muted) return;
  const e = fxKit(), t = e.ctx.currentTime, side = back ? -1 : 1;
  if (e.ctx.createStereoPanner) {
    const p = e.ctx.createStereoPanner();
    p.pan.setValueAtTime((opening ? .1 : -.9) * side, t); p.pan.linearRampToValueAtTime((opening ? .9 : .35) * side, t + (opening ? .4 : .62));
    p.connect(e.out); e.out = p;
  }
  if (opening) engineKit.burst(e, t + .12, 'bandpass', back ? 900 : 2200, 260, .9, .6 * WIPE_LEVEL, .3, .1);
  else engineKit.burst(e, t, 'bandpass', back ? 1500 : 420, back ? 420 : 2600, .9, .9 * WIPE_LEVEL, .42, .2);
}
// Menus and garage: Soft Taps, picked by Joshua on the same page (12-24). kind: pick, up, down, buy or no (not allowed).
// notes: [seconds, Hz, end Hz, level, length]
const MENU_TAPS = {
  pick: [[0, 740, 740, .5, .12]],
  up: [[0, 587, 587, .4, .08], [.05, 880, 880, .45, .13]],
  down: [[0, 587, 587, .4, .08], [.05, 440, 440, .5, .13]],
  buy: [[0, 587, 587, .4, .5], [.07, 740, 740, .4, .5], [.14, 1175, 1175, .4, .5]],
  no: [[0, 247, 233, .7, .1], [.11, 208, 196, .7, .16]]
};
const TAP_LEVEL = 0.265;
function menuTap(kind) {
  if (!audio || muted) return;
  const e = fxKit(), t = e.ctx.currentTime;
  for (const [at, from, to, level, length] of MENU_TAPS[kind]) {
    engineKit.ping(e, t + at, 'sine', from, to, level * TAP_LEVEL, length);
    if (kind === 'buy') for (const [times, soft, short] of [[2.76, .35, .6], [5.4, .14, .35]]) engineKit.ping(e, t + at, 'sine', from * times, from * times, level * soft * TAP_LEVEL, length * short);   // a small bell
  }
  if (kind === 'pick') engineKit.ping(e, t, 'triangle', 1480, 1480, .1 * TAP_LEVEL, .06);
}

// Mono signed 16-bit little-endian at 22050 Hz. Crossfaded before the engine rev.
function makeKerb(ctx, out, b64buf) {
  const src = ctx.createBufferSource(), gain = ctx.createGain();
  const pcm = new DataView(b64buf('@asset(sounds/kerb.pcm)'));
  src.buffer = ctx.createBuffer(1, pcm.byteLength / 2, 22050);
  const samples = src.buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = pcm.getInt16(i * 2, true) / 32768;
  src.loop = true;
  gain.gain.value = 0;
  src.connect(gain); gain.connect(out); src.start();
  return (live, now) => {
    const i = player.idx, d = Math.abs(player.d), speed = Math.abs(player.speed || 0);
    const contact = live && !RALLY && d > RW[i] && d <= RW[i] + KERB && !onPlanks(i) && !dirtAt(i);
    const amount = contact ? clamp((speed - 2) / 32, 0, 1) : 0;
    gain.gain.setTargetAtTime(.19 * amount, now, amount ? .012 : .035);
    if (amount) src.playbackRate.setTargetAtTime(clamp(.55 + speed / 90, .75, 1.38), now, .025);
  };
}
