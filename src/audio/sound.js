// ---------------------------------------------------------------- sound
let audio = null, muted = false;
// Engines and gear shifts, yours, the rivals' and the ones on the grid: 20% down (Joshua 12-26, they were too loud).
// Tyres, nitro, crashes and wind keep their picked levels.
const MOTOR_LEVEL = 0.8;
// Joshua's royalty-free tyre recordings (mp3, base64), 12-01
const SCREECH_LOOP = '@asset(sounds/screech-loop.mp3)';
const SCREECH_CHIRP = '@asset(sounds/screech-chirp.mp3)';
// Crossfade the whole mix without touching the saved music and effects levels.
function pauseMix(muffled) {
  if (!audio) return;
  const { ctx, clearOut, softOut } = audio;
  clearOut.gain.setTargetAtTime(muffled ? 0 : 1, ctx.currentTime, 0.025);
  softOut.gain.setTargetAtTime(muffled ? 0.5 : 0, ctx.currentTime, 0.025);
}
function startAudio() {
  if (audio) {
    if (audio.ctx.state === "suspended") audio.ctx.resume().catch(() => {});
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.9;
    const clearOut = ctx.createGain(), softOut = ctx.createGain();
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 950;
    low.Q.value = -3;
    softOut.gain.value = 0;
    master.connect(clearOut); clearOut.connect(ctx.destination);
    master.connect(low); low.connect(softOut); softOut.connect(ctx.destination);
    // car sounds go through their own volume control, separate from the music
    const sfx = ctx.createGain();
    sfx.gain.value = muted ? 0 : sfxVolume;
    sfx.connect(master);
    const car = ctx.createGain(), motor = ctx.createGain();     // car: all car sounds, which tunnels echo
    motor.gain.value = MOTOR_LEVEL;
    motor.connect(car); car.connect(sfx);
    // one soft voice for the whole pack of rivals, panned towards the nearest one
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    pan.connect(car);
    // two seconds of plain noise, shared by every airy sound
    const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const hd = hiss.getChannelData(0);
    for (let i = 0; i < hd.length; i++) hd[i] = Math.random() * 2 - 1;
    const me = makeEngine(ctx, motor, ENGINE_LEVEL, hiss), pack = Object.assign(makeEngine(ctx, pan, ENGINE_LEVEL * 0.32 * MOTOR_LEVEL, hiss), { pan });
    engineKit.prepare(ctx, ENGINE_TUNES[carType.id][0]);
    for (const make in ENGINE_VOICES) engineKit.prepare(ctx, make);
    const nitro = { rush: makeRush(ctx, car, hiss, NITRO_RUSH), on: false, hiss }, scrape = makeRush(ctx, car, hiss, WALL_SCRAPE);
    // tyres: Joshua's own royalty-free recordings, embedded so the game stays one offline file. SCREECH_LOOP
    // is a steady squeal, SCREECH_CHIRP a sharper one-shot. audio/drift.js mixes each make's drift from them.
    const drift = makeDrift(ctx, car, hiss);
    const b64buf = b => { const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
    // a seamless loop from part of a recording: crossfade its last 0.2 s into its start, level-matched
    const makeLoop = (buf, from, to, reverse) => {
      const x0 = buf.getChannelData(0).subarray(Math.floor(from * buf.sampleRate), Math.floor(to * buf.sampleRate));
      const x = reverse ? Float32Array.from(x0).reverse() : x0;
      const F = Math.floor(buf.sampleRate * 0.2), n = x.length - F;
      const loop = ctx.createBuffer(1, n, buf.sampleRate), o = loop.getChannelData(0);
      for (let i = 0; i < n; i++) o[i] = x[i];
      for (let i = 0; i < F; i++) { const t = i / F; o[i] = x[i] * Math.sqrt(t) + x[n + i] * Math.sqrt(1 - t); }
      let e = 0; for (let i = 0; i < n; i++) e += o[i] * o[i];
      const k = 0.34 / Math.max(1e-4, Math.sqrt(e / n));            // every loop equally loud
      for (let i = 0; i < n; i++) o[i] *= k;
      return loop;
    };
    Promise.all([ctx.decodeAudioData(b64buf(SCREECH_LOOP)), ctx.decodeAudioData(b64buf(SCREECH_CHIRP))]).then(([steady, sharp]) => {
      drift.tapes = { steady: makeLoop(steady, 0, steady.duration, false), back: makeLoop(steady, 0, steady.duration, true), sharp: makeLoop(sharp, 0.06, 0.9, false), chirp: sharp };
    }).catch(() => {});
    // rivals' tyres on the road: soft low rumble, only when one is close (shares the pack's panner)
    const rSrc = ctx.createBufferSource(), rLow = ctx.createBiquadFilter(), rGain = ctx.createGain();
    rSrc.buffer = hiss; rSrc.loop = true; rSrc.playbackRate.value = 0.71;
    rLow.type = 'lowpass'; rLow.frequency.value = 520; rLow.Q.value = 0.7;
    rGain.gain.value = 0;
    rSrc.connect(rLow); rLow.connect(rGain); rGain.connect(pan); rSrc.start();
    const road = { gain: rGain, low: rLow };
    // biome sounds, waterfalls and the tunnels' echoes (ambience.js)
    const amb = startAmbience(ctx, car, sfx, master, b64buf);
    audio = { ctx, master, clearOut, softOut, sfx, car, motor, amb, me, pack, nitro, scrape, drift, road, kerb: makeKerb(ctx, car, b64buf), speedSound: speedSound(ctx,car,hiss) };
    // Decode once. The first click can arrive before its sample is ready.
    const decodeButton = data => ctx.decodeAudioData(b64buf(data)).catch(() => null);
    audio.press = decodeButton('@asset(sounds/menu-press.mp3)');
    if (paused) pauseMix($('tmenu').dataset.page !== 'settings');
    startMusicBus();
    if (TRACK) { music.song = null; playSongFor(TRACK); }
    setInterval(musicTick, 25);
  } catch (err) { audio = null; }
}
function buttonSound() {
  if (muted || !sfxVolume) return;
  if (!audio) startAudio();
  if (!audio) return;
  const bus = audio, ctx = bus.ctx;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  bus.press.then(buffer => {
    if (!buffer || muted || !sfxVolume || audio !== bus) return;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = 0.35;
    source.connect(gain); gain.connect(bus.sfx); source.start();
  });
}
// Delegate across menu rebuilds. Capture clicks before navigation removes the button.
document.addEventListener('click', e => {
  const b = e.target.closest('button:enabled');
  if (b && !b.matches('.rwLook, .rwWear:not([data-wear^="t:"])')) buttonSound();      // reward buttons are silent, but not new titles (Joshua 12-26)
}, true);
// Plain beeps. START_BEEP: 3, 2, 1 and GO keep them, at 90% (Joshua 12-24).
const START_BEEP = 0.063;
let lastBeep = 0;
function beep(freq, length, level = 0.07) {
  if (!audio || muted) return;
  const ctx = audio.ctx, t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'square'; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(level, t + 0.01);
  g.gain.setValueAtTime(level, t + length - 0.05);
  g.gain.linearRampToValueAtTime(0, t + length);
  osc.connect(g); g.connect(audio.sfx);
  osc.start(t); osc.stop(t + length + 0.02);
}
// XP counting: a soft rising tick; level up: a bright four-note chime
function xpTick(frac) {
  if (!audio || muted) return;
  const ctx = audio.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = 1500 + 900 * frac;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g); g.connect(audio.sfx); o.start(t); o.stop(t + 0.08);
}
function levelChime() {
  if (!audio || muted) return;
  const ctx = audio.ctx, t0 = ctx.currentTime;
  [784, 988, 1175, 1568].forEach((f, i) => {
    const t = t0 + i * 0.08;
    [[f, 'sine', 0.09], [f * 2, 'triangle', 0.025]].forEach(([fr, type, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = fr;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g); g.connect(audio.sfx); o.start(t); o.stop(t + 1.15);
    });
  });
}
let sfxVolume = 1;
{ const v = parseFloat(store.get('sfx')); if (v >= 0 && v <= 1) sfxVolume = v; }
function setSfxVolume(v) {
  sfxVolume = v;
  store.set('sfx', v);
  if (audio && audio.sfx) audio.sfx.gain.setTargetAtTime(muted ? 0 : v, audio.ctx.currentTime, 0.05);
}
// Empty tank: a low exhaust crack, two weaker misfires and escaping pressure.
function nitroBlowout() {
  if (!audio || muted) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  for (const [delay, pitch, level] of [[0, 185, .22], [.082, 142, .11], [.196, 108, .06]]) {
    const at = t + delay, pop = ctx.createOscillator(), gain = ctx.createGain();
    pop.type = 'triangle';
    pop.frequency.setValueAtTime(pitch, at);
    pop.frequency.exponentialRampToValueAtTime(42, at + .12);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + .003);
    gain.gain.exponentialRampToValueAtTime(.0001, at + .18);
    pop.connect(gain); gain.connect(audio.car);
    pop.start(at); pop.stop(at + .19);
  }
  const air = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), tail = ctx.createGain();
  air.buffer = audio.nitro.hiss;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(5200, t);
  filter.frequency.exponentialRampToValueAtTime(850, t + .07);
  filter.frequency.exponentialRampToValueAtTime(210, t + .55);
  tail.gain.setValueAtTime(0, t);
  tail.gain.linearRampToValueAtTime(.36, t + .002);
  tail.gain.exponentialRampToValueAtTime(.12, t + .08);
  tail.gain.exponentialRampToValueAtTime(.0001, t + .58);
  air.connect(filter); filter.connect(tail); tail.connect(audio.car);
  air.start(t); air.stop(t + .6);
}
let audioLast = 0;
// Wind and tyre texture share the car sounds' bus and mute.
function speedSound(ctx, bus, hiss) {
  function loop(type,offset) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss; src.loop = true; filter.type = type; filter.Q.value = .76;
    gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(bus); src.start(0,offset);
    return { src, filter, gain:gain.gain };
  }
  const wind = loop('lowpass',.2), tyres = loop('bandpass',1.1);
  return (now,live) => {
    const p = player, i = p.idx, speed = Math.abs(p.speed);
    const k = live && state === 'race' ? clamp(speed/70,0,1.2) : 0;
    if (!k) {
      wind.gain.setTargetAtTime(0,now,.07); tyres.gain.setTargetAtTime(0,now,.07);
      return;
    }
    const wall = smooth01(1-(wallAt(i)-Math.abs(p.d)-1)/3);
    wind.filter.frequency.setTargetAtTime(250+1150*k+650*wall,now,.09);
    wind.gain.setTargetAtTime(k*k*(.135+.12*wall),now,.1);
    const planks = woodX(i) || (PLANKS && BR[i]===9);
    const loose = dirtAt(i) || (!onPlanks(i) && Math.abs(p.d)>RW[i]+KERB);
    const sand = loose && (TRACK.theme.scenery==='beach'||TRACK.theme.scenery==='cactus');
    const hz = planks?155:sand?420:loose?810:230;
    const joints = planks ? .13*Math.max(0,Math.cos((p.prog*SEG)*Math.PI))**4 : 0;
    tyres.src.playbackRate.setTargetAtTime(.42+k,now,.06);
    tyres.filter.frequency.setTargetAtTime(hz*(.55+k),now,.07);
    tyres.gain.setTargetAtTime(k*(planks ? .17+joints : sand ? .092 : loose ? .125 : .075),now,.025);
  };
}

function updateAudio() {
  if (!audio || !audio.me) return;
  const now = audio.ctx.currentTime, dt = Math.min(0.1, now - audioLast || 0);
  audioLast = now;
  const live = (state === 'race' || state === 'countdown' || state === 'finished') && !paused && !muted && !rewardOn && !pod;   // silent on the reward stage and the podium
  const opening = state === 'countdown' && cineOn && intro > 0;     // the shots before the 3: grid-sounds.js plays every car
  audio.speedSound(now,live);
  updateAmbience(live, now);
  const me = audio.me;
  me.cut = Math.max(0, me.cut - dt);
  const grid = state === 'countdown' && !rolling();
  const throttle = state === 'race' || grid ? Math.max((keys.KeyW || keys.ArrowUp) ? 1 : 0, pad.gas, touch.gas) : 0;
  // Let the revs fall into first gear on GO without changing launch physics.
  const target = grid ? throttle : 0;
  const rate = grid ? (target > me.freeRev ? 5 : 3.8) : 9;
  me.freeRev = live ? lerp(me.freeRev || 0,target,1-Math.exp(-rate*dt)) : 0;
  driveEngine(me, Math.abs(player.speed || 0) / speedScale(), throttle, live && !opening ? 1 : 0, now, dt, carType.id, me.freeRev);
  updateGridSounds(opening, live, now, dt);

  // nitro: burst when it kicks in, then a steady rush while it is held
  const nitroOn = live && !!player.nitroOn;
  if (nitroOn && !audio.nitro.on) nitroBurst();
  audio.nitro.on = nitroOn;
  updateRush(audio.nitro.rush, nitroOn ? 1 : 0, Math.abs(player.speed || 0), now, dt);
  updateScrape(live, now, dt);
  audio.kerb(live, now);

  // drift: the squeal follows how fast the car is moving sideways
  {
    const h = player.heading, side = Math.abs((player.vx || 0) * Math.cos(h) - (player.vz || 0) * Math.sin(h));
    const onDirt = dirtAt(player.idx || 0);
    const onRoad = onDirt || onPlanks(player.idx || 0) || Math.abs(player.d || 0) <= RW[player.idx || 0] + KERB, spd = Math.abs(player.speed || 0);
    const ok = live && state !== 'countdown' && onRoad && spd > 8;
    const sq = ok ? clamp((side - 3.5) / 9, 0, 1) : 0;
    updateDrift(audio.drift, sq, spd, ok, now, dt, carType.id, onDirt);
  }

  // Rivals (Joshua 11-30): silent when far away; a very soft engine note plus a low tyre rumble
  // fade in as the nearest rival gets within about 35 m, panned to its side.
  const pack = audio.pack;
  pack.cut = Math.max(0, pack.cut - dt);
  let nearest = null, nd = 1e9;
  for (const c of cars) {
    if (c.isPlayer) continue;
    const d = Math.hypot(c.x - player.x, c.z - player.z);
    if (d < nd) { nd = d; nearest = c; }
  }
  if (!nearest || !live || state === 'countdown') { pack.voice?.gain.gain.setTargetAtTime(0, now, 0.15); audio.road.gain.gain.setTargetAtTime(0, now, 0.15); return; }
  const close = clamp(1 - nd / 35, 0, 1), near2 = close * close;
  // A fifth higher than yours (Joshua 11-30), so rivals stand out. Another make's engine takes over at most four times a second.
  if (nearest.model.design !== pack.design && now > (pack.hold || 0)) { pack.design = nearest.model.design; pack.hold = now + 0.25; }
  driveEngine(pack, Math.max(nearest.speed / speedScale(), 0), state === 'race' ? 1 : 0, 2.6 * near2, now, dt, pack.design, 0, 1.5);
  audio.road.gain.gain.setTargetAtTime(0.1 * near2 * clamp(Math.abs(nearest.speed || 0) / 40, 0.2, 1), now, 0.1);
  audio.road.low.frequency.setTargetAtTime(900 + 14 * Math.abs(nearest.speed || 0), now, 0.2);
  if (pack.pan.pan) {
    // left/right relative to the way the camera is facing, only when someone is near
    const ang = Math.atan2(nearest.x - camera.position.x, nearest.z - camera.position.z) - camHeading;
    pack.pan.pan.setTargetAtTime(clamp(-Math.sin(ang), -0.8, 0.8) * close, now, 0.1);
  }
}

