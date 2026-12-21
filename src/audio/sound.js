// ---------------------------------------------------------------- sound
// A low exhaust pulse and a softer upper note. Each ratio starts higher up
// the rev range so the pitch drops less as the gears get closer together.
const ENGINE_LEVEL = 0.024;
// [gain relative to Tone, low Hz, high Hz, pitch curve exponent, electric]
// Keys follow the car designs. Tempo Lambda uses the historical id "volta".
const ENGINE_TONES = {
  minos: [0.75, 86, 259, 1.12], kuruma: [0.85, 67, 212, 1.05],
  drifter: [0.80, 98, 302, 0.87], raijin: [0.90, 82, 279, 1.19],
  mallardo: [0.80, 73, 238, 1.08], zeno: [0.85, 64, 220, 0.94],
  donza: [0.95, 83, 288, 1.23], volta: [0.90, 90, 273, 1.04],
  oasis: [0.70, 114, 326, 0.82], dune: [0.80, 69, 228, 0.91],
  rally: [0.85, 49, 145, 0.89], scorpion: [0.90, 65, 207, 0.84],
  buck: [0.90, 47, 163, 1.16], gt: [0.85, 55, 192, 1.03],
  eagle: [0.90, 71, 250, 1.15], rocket: [1.00, 51, 181, 0.92],
  dyna: [0.12, 87, 204, 0.84, true], watta: [0.15, 106, 244, 0.95, true],
  ampera: [0.25, 97, 288, 1.07, true], omega: [0.30, 80, 316, 1.18, true]
};
const REV_FLOOR = [0, 0.39, 0.54, 0.65, 0.73];
function engineRevs(speed, gear) {
  const lo = GEARS[gear], hi = gear === REV_FLOOR.length - 1 ? 74 : GEARS[gear + 1];
  return lerp(REV_FLOOR[gear], 1, clamp((speed - lo) / (hi - lo), -0.14, 1.08));
}

let audio = null, muted = false;
function makeEngine(ctx, out, level) {
  const osc = ctx.createOscillator(), sub = ctx.createOscillator();
  const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  // Limit the upper harmonics to avoid the continuous buzz of a sawtooth.
  const harmonics = new Float32Array([0, 1, 0.54, 0.32, 0.12, 0.17, 0.06, 0.04]);
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), harmonics));
  sub.type = 'triangle';
  filter.type = 'lowpass'; filter.frequency.value = 900; filter.Q.value = 0.7;
  const subGain = ctx.createGain(); subGain.gain.value = 0.45;
  gain.gain.value = 0;
  osc.connect(filter); sub.connect(subGain); subGain.connect(filter); filter.connect(gain); gain.connect(out);
  osc.start(); sub.start();
  return { osc, sub, subGain, filter, gain, level, freeRev: 0, gear: 0, cut: 0, pull: 0, lastSpeed: 0 };
}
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
    const me = makeEngine(ctx, sfx, ENGINE_LEVEL);
    // one soft voice for the whole pack of rivals, panned towards the nearest one
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    pan.connect(sfx);
    const pack = Object.assign(makeEngine(ctx, pan, ENGINE_LEVEL * 0.32), { pan });
    // a short burst of noise for the gear change clunk
    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    // nitro: a looping rush of air through a band filter that rises with speed
    const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const hd = hiss.getChannelData(0);
    for (let i = 0; i < hd.length; i++) hd[i] = Math.random() * 2 - 1;
    const nSrc = ctx.createBufferSource(), nBand = ctx.createBiquadFilter(), nGain = ctx.createGain();
    nSrc.buffer = hiss; nSrc.loop = true;
    nBand.type = 'bandpass'; nBand.frequency.value = 1400; nBand.Q.value = 0.9;
    nGain.gain.value = 0;
    nSrc.connect(nBand); nBand.connect(nGain); nGain.connect(sfx); nSrc.start();
    const nitro = { band: nBand, gain: nGain, on: false, hiss };
    // tyre screech (12-01): Joshua's own royalty-free recordings, embedded so the game stays one
    // offline file. SCREECH_LOOP is a steady squeal turned into a seamless loop (crossfaded below);
    // SCREECH_CHIRP is a one-shot screech played as a slide kicks off.
    const sGain = ctx.createGain(); sGain.gain.value = 0; sGain.connect(sfx);
    // three squeal variations (Joshua 12-01: drifts shouldn't all sound the same), all running
    // silently; each new proper slide picks one at random (never the same twice in a row)
    //   0: the steady squeal;  1: the sharper, raspier squeal from the second recording, a touch lower;
    //   2: the steady squeal played backwards, a touch higher and warmer
    const screech = { gain: sGain, vars: [], cur: 0, chirp: null, armed: true };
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
      const k = 0.34 / Math.max(1e-4, Math.sqrt(e / n));            // every variation as loud as the first
      for (let i = 0; i < n; i++) o[i] *= k;
      return loop;
    };
    const addVar = (loop, rate, lowpass) => {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = loop; src.loop = true; g.gain.value = screech.vars.length ? 0 : 1;
      let node = src;
      if (lowpass) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass; f.Q.value = 0.7; src.connect(f); node = f; }
      node.connect(g); g.connect(sGain); src.start();
      screech.vars.push({ src, g, rate });
    };
    Promise.all([ctx.decodeAudioData(b64buf(SCREECH_LOOP)), ctx.decodeAudioData(b64buf(SCREECH_CHIRP))]).then(([steady, sharp]) => {
      screech.chirp = sharp;
      addVar(makeLoop(steady, 0, steady.duration, false), 1, 0);
      addVar(makeLoop(sharp, 0.06, 0.9, false), 0.94, 0);
      addVar(makeLoop(steady, 0, steady.duration, true), 1.07, 3200);
    }).catch(() => {});
    // rivals' tyres on the road: soft low rumble, only when one is close (shares the pack's panner)
    const rSrc = ctx.createBufferSource(), rLow = ctx.createBiquadFilter(), rGain = ctx.createGain();
    rSrc.buffer = hiss; rSrc.loop = true; rSrc.playbackRate.value = 0.71;
    rLow.type = 'lowpass'; rLow.frequency.value = 520; rLow.Q.value = 0.7;
    rGain.gain.value = 0;
    rSrc.connect(rLow); rLow.connect(rGain); rGain.connect(pan); rSrc.start();
    const road = { gain: rGain, low: rLow };
    // tunnel echo: a short slap-back of the car sounds, faded in inside tunnels (updateTunnel)
    const echo = ctx.createGain(), eDelay = ctx.createDelay(1), eFb = ctx.createGain(), eLow = ctx.createBiquadFilter();
    echo.gain.value = 0; eDelay.delayTime.value = 0.11; eFb.gain.value = 0.38; eLow.type = 'lowpass'; eLow.frequency.value = 2400;
    sfx.connect(echo); echo.connect(eDelay); eDelay.connect(eLow); eLow.connect(eFb); eFb.connect(eDelay); eLow.connect(master);
    audio = { ctx, master, clearOut, softOut, sfx, me, pack, noise, nitro, screech, road, echo, speedSound: speedSound(ctx,sfx,hiss) };
    // Decode once. The first click can arrive before its sample is ready.
    const decodeButton = data => ctx.decodeAudioData(b64buf(data)).catch(() => null);
    audio.hover = decodeButton('@asset(sounds/menu-hover.mp3)');
    audio.press = decodeButton('@asset(sounds/menu-press.mp3)');
    if (paused) pauseMix($('tmenu').dataset.page !== 'settings');
    startMusicBus();
    if (TRACK) { music.song = null; playSongFor(TRACK); }
    setInterval(musicTick, 25);
  } catch (err) { audio = null; }
}
function buttonSound(kind) {
  if (muted || !sfxVolume) return;
  if (!audio) startAudio();
  if (!audio) return;
  const bus = audio, ctx = bus.ctx;
  if (ctx.state === 'suspended') {
    if (kind === 'hover') return; // never queue pre-interaction hovers
    ctx.resume().catch(() => {});
  }
  bus[kind].then(buffer => {
    if (!buffer || muted || !sfxVolume || audio !== bus) return;
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = buffer;
    gain.gain.value = kind === 'hover' ? 0.22 : 0.35;
    source.connect(gain); gain.connect(bus.sfx); source.start();
  });
}
// Delegate across menu rebuilds. Capture clicks before navigation removes the button.
document.addEventListener('pointerover', e => {
  if (e.pointerType === 'touch' || menuWiping) return;
  const b = e.target.closest('button:enabled');
  if (!b || b.contains(e.relatedTarget)) return;
  if ((menuStep === 'title' && $('panel').contains(b)) ||
      b.matches('[data-folder], [data-course], [data-cycle], #go.mbtn')) buttonSound('hover');
});
document.addEventListener('click', e => {
  if (e.target.closest('button:enabled')) buttonSound('press');
}, true);
// Start lights: a short low beep for 3, 2, 1 and a longer high one for GO
let lastBeep = 0;
function beep(freq, length) {
  if (!audio || muted) return;
  const ctx = audio.ctx, t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = 'square'; osc.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.07, t + 0.01);
  g.gain.setValueAtTime(0.07, t + length - 0.05);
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
// a short metallic thud when you hit another car (at most twice a second)
let lastCrunch = -1;
function crunch(strength) {
  if (!audio || !audio.sfx) return;
  const ctx = audio.ctx, t = ctx.currentTime;
  if (t - lastCrunch < 0.5) return;
  lastCrunch = t;
  const level = clamp(0.05 + strength * 0.012, 0.05, 0.16);
  const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = audio.noise;
  lp.type = 'lowpass'; lp.frequency.value = 1200;
  g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  src.connect(lp); lp.connect(g); g.connect(audio.sfx); src.start(t);
  const osc = ctx.createOscillator(), og = ctx.createGain();
  osc.frequency.setValueAtTime(130, t); osc.frequency.exponentialRampToValueAtTime(55, t + 0.15);
  og.gain.setValueAtTime(level * 1.4, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
  osc.connect(og); og.connect(audio.sfx); osc.start(t); osc.stop(t + 0.22);
}
let sfxVolume = 1;
{ const v = parseFloat(store.get('sfx')); if (v >= 0 && v <= 1) sfxVolume = v; }
function setSfxVolume(v) {
  sfxVolume = v;
  store.set('sfx', v);
  if (audio && audio.sfx) audio.sfx.gain.setTargetAtTime(muted ? 0 : v, audio.ctx.currentTime, 0.05);
}
function shiftClunk(level) {
  const ctx = audio.ctx, src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = audio.noise;
  band.type = 'bandpass'; band.frequency.value = 900; band.Q.value = 1.2;
  g.gain.value = level;
  src.connect(band); band.connect(g); g.connect(audio.sfx);
  src.start();
  const t = ctx.currentTime, thud = ctx.createOscillator(), low = ctx.createGain();
  thud.frequency.setValueAtTime(135,t);
  thud.frequency.exponentialRampToValueAtTime(64,t+.085);
  low.gain.setValueAtTime(level,t);
  low.gain.exponentialRampToValueAtTime(.0001,t+.095);
  thud.connect(low); low.connect(audio.sfx); thud.start(t); thud.stop(t+.1);
}
// Smooth the acceleration signal so small changes in speed do not chatter.
function driveEngine(e, speed, throttle, volume, now, dt, design, freeRev = 0) {
  const [gain, low, high, curve, electric] = ENGINE_TONES[design] || ENGINE_TONES.minos;
  // Volta follows road speed without audible gear steps. Leave driving physics alone.
  volume *= gain * (electric ? Math.max(smooth01(speed / 6), freeRev) : 1);
  const gear = e === audio.me ? (player.gear || 0) : gearOf(speed);
  if (gear !== e.gear) {
    if (!electric && gear > e.gear && speed > 3) { e.cut = e === audio.me ? SHIFT_TIME : 0.12; if (e === audio.me && state === 'race') shiftClunk(0.06); }
    e.gear = gear;
  }
  if (electric) e.cut = 0;
  // Free revs use the selected car's own voice. Only combustion engines hit a limiter.
  const limiter = electric ? 0 : smooth01((freeRev-.84)/.15)*(.5+.5*Math.sin(now*39));
  const roadRevs = electric ? clamp(speed / 74, 0, 1.08) : engineRevs(speed, gear);
  const revs = Math.max(roadRevs, freeRev*(electric ? .65 : .97-.085*limiter));
  const accel = dt > 0 && volume > 0 ? clamp((speed - e.lastSpeed) / (dt * 9), 0, 1) : 0;
  e.lastSpeed = speed;
  e.pull = lerp(e.pull, accel, 1 - Math.exp(-dt * 9));
  // Open up the upper note under load, then settle into a quiet low hum at cruise.
  const load = Math.max(throttle * (.32 + .68 * e.pull), freeRev * (1 - .32*limiter));
  const freq = lerp(low, high, Math.pow(Math.max(0, revs), curve)) + (electric ? 2 : 9) * load;
  e.osc.frequency.setTargetAtTime(freq, now, e.cut > 0 ? 0.035 : 0.025);
  e.sub.frequency.setTargetAtTime(freq * 0.5, now, 0.045);
  e.subGain.gain.setTargetAtTime(0.65 - 0.3 * revs, now, 0.06);
  e.filter.frequency.setTargetAtTime(245 + 210 * revs + load * (330 + 520 * revs), now, 0.055);
  const level = volume * (e.cut > 0 ? 0.24 : 0.36 + 0.55 * load + 0.09 * revs);
  e.gain.gain.setTargetAtTime(level, now, e.cut > 0 ? 0.015 : 0.06);
}
// the kick when nitro fires: a sharp "pssht" sweeping down plus a low thump
function nitroBurst() {
  const ctx = audio.ctx, t = ctx.currentTime;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = audio.nitro.hiss;
  f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(1300, t + 0.35);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
  src.connect(f); f.connect(g); g.connect(audio.sfx); src.start(t); src.stop(t + 0.45);
  const osc = ctx.createOscillator(), og = ctx.createGain();
  osc.frequency.setValueAtTime(90, t); osc.frequency.exponentialRampToValueAtTime(45, t + 0.25);
  og.gain.setValueAtTime(0.15, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
  osc.connect(og); og.connect(audio.sfx); osc.start(t); osc.stop(t + 0.32);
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
    pop.connect(gain); gain.connect(audio.sfx);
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
  air.connect(filter); filter.connect(tail); tail.connect(audio.sfx);
  air.start(t); air.stop(t + .6);
}
let audioLast = 0;
// Wind, tyre texture and brief passes share the existing SFX bus and mute.
function speedSound(ctx, bus, hiss) {
  function loop(type,offset) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    src.buffer = hiss; src.loop = true; filter.type = type; filter.Q.value = .76;
    gain.gain.value = 0;
    src.connect(filter); filter.connect(gain); gain.connect(bus); src.start(0,offset);
    return { src, filter, gain:gain.gain };
  }
  const wind = loop('lowpass',.2), tyres = loop('bandpass',1.1);
  const relative = new WeakMap();
  let previous = null, cooldown = 0, lastPass = 0;
  function pass(now,pan,volume) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = hiss; f.type = 'bandpass'; f.Q.value = .72;
    f.frequency.setValueAtTime(1950,now); f.frequency.exponentialRampToValueAtTime(240,now+.32);
    g.gain.setValueAtTime(.001,now); g.gain.exponentialRampToValueAtTime(volume,now+.045);
    g.gain.exponentialRampToValueAtTime(.001,now+.35);
    src.connect(f); f.connect(g);
    if (ctx.createStereoPanner && pan) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan; g.connect(stereo); stereo.connect(bus);
    } else g.connect(bus);
    src.start(now); src.stop(now+.36);
  }
  return (now,live) => {
    const p = player, i = p.idx, speed = Math.abs(p.speed);
    const k = live && state === 'race' ? clamp(speed/70,0,1.2) : 0;
    if (!k) {
      wind.gain.setTargetAtTime(0,now,.07); tyres.gain.setTargetAtTime(0,now,.07);
      previous=null; return;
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
    const dx=Math.sin(p.heading), dz=Math.cos(p.heading);
    for (const c of cars) {
      if (c===p) continue;
      const x=c.x-p.x, z=c.z-p.z, along=x*dx+z*dz, side=x*dz-z*dx;
      const before=relative.get(c);
      if (previous!==null && before!=null && before*along<=0 && Math.abs(before-along)>.01 &&
          Math.abs(side)<9 && Math.abs(c.y-p.y)<3 && speed>12 && now>lastPass+.15) {
        pass(now,clamp(-side/4,-.95,.95),.22-.015*Math.abs(side)); lastPass=now;
      }
      relative.set(c,along);
    }
    if (previous!==null && previous!==i && speed>15 && now>cooldown) {
      const advance = loopDelta(i-previous);
      const crossed = k => loopDelta(k-previous)>0 && loopDelta(k-previous)<=advance;
      if (advance>0 && advance<10 && (crossed(0) || rushGates.some(crossed) ||
          (TRACK.data.overs||[]).some(o=>crossed(o.lo)) || (TRACK.data.crosses||[]).some(o=>crossed(o.lo)) ||
          (!TUN[previous] && TUN[i]))) {
        pass(now,0,.18*k); cooldown=now+.35;
      }
    }
    previous=i;
  };
}

function updateAudio() {
  if (!audio || !audio.me) return;
  const now = audio.ctx.currentTime, dt = Math.min(0.1, now - audioLast || 0);
  audioLast = now;
  const live = (state === 'race' || state === 'countdown' || state === 'finished') && !paused && !muted;
  audio.speedSound(now,live);
  const me = audio.me;
  me.cut = Math.max(0, me.cut - dt);
  const grid = state === 'countdown' && !rolling();
  const throttle = state === 'race' || grid ? Math.max((keys.KeyW || keys.ArrowUp) ? 1 : 0, pad.gas, touch.gas) : 0;
  // Let the revs fall into first gear on GO without changing launch physics.
  const target = grid ? throttle : 0;
  const rate = grid ? (target > me.freeRev ? 5 : 3.8) : 9;
  me.freeRev = live ? lerp(me.freeRev || 0,target,1-Math.exp(-rate*dt)) : 0;
  driveEngine(me, Math.abs(player.speed || 0) / speedScale(), throttle, live ? me.level : 0, now, dt, carType.id, me.freeRev);

  // nitro: burst when it kicks in, then a steady rush while it is held
  const nitroOn = live && !!player.nitroOn;
  if (nitroOn && !audio.nitro.on) nitroBurst();
  audio.nitro.on = nitroOn;
  audio.nitro.gain.gain.setTargetAtTime(nitroOn ? 0.092 : 0, now, nitroOn ? 0.05 : 0.12);
  audio.nitro.band.frequency.setTargetAtTime(900 + Math.abs(player.speed || 0) * 25, now, 0.1);

  // tyre screech: the recorded squeal fades in with how fast the car is moving sideways on
  // tarmac and plays a little faster (higher) in deeper, quicker slides; a fresh handbrake
  // pull at speed also fires the one-shot screech
  {
    const h = player.heading, side = Math.abs((player.vx || 0) * Math.cos(h) - (player.vz || 0) * Math.sin(h));
    const onRoad = dirtAt(player.idx || 0) || onPlanks(player.idx || 0) || Math.abs(player.d || 0) <= RW[player.idx || 0] + KERB, spd = Math.abs(player.speed || 0);
    const ok = live && state !== 'countdown' && onRoad && spd > 8;
    const sq = ok ? clamp((side - 3.5) / 9, 0, 1) : 0;
    const sc = audio.screech;
    sc.gain.gain.setTargetAtTime(0.06 * sq, now, sq > 0 ? 0.06 : 0.12);
    // a new proper slide (after the tyres were quiet for a moment) picks another variation
    sc.quiet = sq < 0.03 ? (sc.quiet || 0) + dt : 0;
    if (sc.vars.length > 1 && sq > 0.3 && sc.armed) {
      let k = Math.floor(Math.random() * (sc.vars.length - 1)); if (k >= sc.cur) k++;
      sc.cur = k; sc.armed = false;
      sc.vars.forEach((v, i) => v.g.gain.setTargetAtTime(i === k ? 1 : 0, now, 0.02));
    }
    if (sc.quiet > 0.4) sc.armed = true;
    const base = 0.9 + 0.15 * sq + 0.004 * Math.min(40, spd);
    sc.vars.forEach(v => v.src.playbackRate.setTargetAtTime(base * v.rate, now, 0.1));
    const pull = !!player.handWas;
    if (pull && !sc.wasPull && ok && spd > 15 && sc.chirp) {
      const one = audio.ctx.createBufferSource(), g = audio.ctx.createGain();
      one.buffer = sc.chirp; one.playbackRate.value = (0.95 + 0.004 * Math.min(40, spd)) * (0.92 + Math.random() * 0.16);   // a little different every time
      g.gain.value = 0.05 * clamp(spd / 40, 0.4, 1);
      one.connect(g); g.connect(audio.sfx); one.start();
    }
    sc.wasPull = pull;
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
  if (!nearest || !live) { pack.gain.gain.setTargetAtTime(0, now, 0.15); audio.road.gain.gain.setTargetAtTime(0, now, 0.15); return; }
  const close = clamp(1 - nd / 35, 0, 1), near2 = close * close;
  driveEngine(pack, Math.max(nearest.speed / speedScale(), 0), state === 'race' ? 1 : 0, pack.level * 2.6 * near2, now, dt, nearest.model.design);
  audio.road.gain.gain.setTargetAtTime(0.1 * near2 * clamp(Math.abs(nearest.speed || 0) / 40, 0.2, 1), now, 0.1);
  audio.road.low.frequency.setTargetAtTime(900 + 14 * Math.abs(nearest.speed || 0), now, 0.2);
  pack.osc.detune.value = 700; pack.sub.detune.value = 700;                   // a fifth higher than yours (Joshua 11-30), so rivals stand out
  if (pack.pan.pan) {
    // left/right relative to the way the camera is facing, only when someone is near
    const ang = Math.atan2(nearest.x - camera.position.x, nearest.z - camera.position.z) - camHeading;
    pack.pan.pan.setTargetAtTime(clamp(-Math.sin(ang), -0.8, 0.8) * close, now, 0.1);
  }
}

