// ---------------------------------------------------------------- engine and gear shift sounds
// Picked by Joshua on the sound test page (sound-test/index.html), 12-23. No recordings: short engine
// loops are worked out in code once, then crossfaded and sped up with the revs. Each loop comes twice,
// under power and off the throttle.
// Level against the music as picked: 90% on the test page, with the music at its default volume.
const ENGINE_LEVEL = 0.265;
// [make's voice, natural pitch, Joshua's change in semitones]. Keys follow the car designs. Tempo
// Lambda uses the historical id "volta".
const ENGINE_TUNES = {
  minos: ['shinobi', 0.995, -6], kuruma: ['shinobi', 0.865, -3], drifter: ['shinobi', 1.108, 0], raijin: ['shinobi', 1.048, 3],
  mallardo: ['tempo', 0.957, -6], zeno: ['tempo', 0.906, -3], donza: ['tempo', 1.094, -1], volta: ['tempo', 1.054, 1],
  oasis: ['sand', 1.328, -6], dune: ['sand', 1.034, -4], rally: ['sand', 0.753, -2], scorpion: ['sand', 0.966, 0],
  buck: ['patriot', 0.885, -5], gt: ['patriot', 0.993, -3], eagle: ['patriot', 1.194, -1], rocket: ['patriot', 0.953, 2],
  dyna: ['volta', 0.845, -5], watta: ['volta', 0.958, -2], ampera: ['volta', 1.076, 1], omega: ['volta', 1.148, 4]
};
// One voice per make.
//   idle, red: rpm;  fire, skew: strength of each cylinder and how far off the beat it fires
//   tau: seconds one exhaust pulse lasts;  noise, rough: air and unevenness;  forms: pipe resonances [Hz, Q, gain]
//   tone: clean note mixed in;  drive: distortion;  low, open: tone filter at idle and flat out (Hz)
//   dip: how much the revs flick after a shift;  trim: evens out the loudness between makes
const ENGINE_VOICES = {
  // Street Rasp, Quick Snap
  shinobi: { idle: 1250, red: 8600, fire: [1, .86, .95, .82], skew: [0, .02, 0, -.02], shift: 'snap',
    tau: .0007, noise: .5, rough: .2, forms: [[310, 3, .8], [1750, 3, 1.2], [3400, 2.5, .9]], drive: 3.4,
    low: 1300, open: 9500, dip: .03, turbo: true, crackle: .8, trim: .728 },
  // Big Thunder, Metal Clunk
  tempo: { idle: 1150, red: 8800, fire: [1, .62, .9, .66, .96, .6, .92, .64, 1, .58, .9, .66], skew: [0, .05, 0, .05, 0, .05, 0, .05, 0, .05, 0, .05], shift: 'clunk',
    tau: .0026, noise: .3, rough: .26, forms: [[95, 2.2, 1.6], [215, 2.5, 1.3], [620, 2, .6]], drive: 2.8,
    low: 520, open: 3200, dip: .04, crackle: 1.2, deep: true, trim: .651 },
  // Arcade Punch, Exhaust Pop
  sand: { idle: 950, red: 6900, fire: [1, .5, .88, .44], skew: [0, .2, 0, .2], shift: 'pop',
    tau: .0011, noise: .12, rough: .06, forms: [[420, 2, 1], [1150, 2.4, 1.3], [2500, 2, 1.2]], tone: .6, drive: 1.7,
    low: 900, open: 7500, dip: .05, trim: .742 },
  // Stock Car Roar, Turbo Blow-off
  patriot: { idle: 950, red: 8000, fire: [1, .5, .72, .95, .45, .8, .55, .9], skew: [0, .12, -.08, 0, .1, 0, -.1, .05], shift: 'blow',
    tau: .0009, noise: .38, rough: .17, forms: [[260, 2.4, 1], [640, 2.6, 1.35], [1350, 2.6, 1.6], [2700, 2.2, 1.1]], tone: .18, drive: 3,
    low: 900, open: 6800, dip: .045, whine: true, crackle: .7, trim: .729 },
  // Big Thunder as an electric motor: no gears, no exhaust. hum: [multiple of the shaft speed, strength]
  volta: { idle: 700, red: 9000, electric: true, hum: [[1, 1], [2, .9], [3, .5], [6, .3], [9, .12]],
    noise: .3, drive: 2.8, low: 520, open: 3200, dip: 0, trim: .792 }
};
const engineKit = (() => {
  const SR = 44100, POINTS = [0, .2, .42, .68, 1];      // rev points that get their own pair of loops
  const FLOOR = [0, .36, .47, .56, .63];                // revs left after each upshift
  // The same "random" numbers every time, so an engine never changes between visits.
  const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // One seamless loop at one rev count: exhaust pulses laid round a circle, then run through the pipe.
  function renderLoop(v, rpm, on) {
    const cyc = 120 / rpm, M = Math.max(2, Math.round(.75 / cyc)), N = Math.round(M * cyc * SR);
    const x = new Float32Array(N), r = random(Math.round(rpm) * 7 + (on ? 1 : 2));
    if (v.electric) {
      for (const [o, a] of v.hum) {
        const w = 2 * Math.PI * M * 2 * o / N, slow = 2 * Math.PI * M * 2 / N, ph = r() * 6;
        for (let i = 0; i < N; i++) x[i] += a * (1 + .25 * Math.sin(slow * i)) * Math.sin(w * i + ph);
      }
      let lp = 0;
      for (let p = 0; p < 2; p++) for (let i = 0; i < N; i++) { lp += .08 * ((r() * 2 - 1) - lp); if (p) x[i] += v.noise * 1.2 * lp; }
    } else {
      const n = v.fire.length, tau = Math.min(v.tau, cyc / n * .4), len = Math.min(N, Math.ceil(Math.max(9 * tau, .004) * SR));
      for (let m = 0; m < M; m++) for (let k = 0; k < n; k++) {
        const at = ((m + (k + v.skew[k]) / n) / M * N + N) % N, a = v.fire[k] * (1 + v.rough * (on ? 1 : 2.2) * (r() - .5)), i0 = Math.ceil(at);
        for (let j = 0; j < len; j++) {
          const t = (j + i0 - at) / SR;
          x[(i0 + j) % N] += a * ((1 - Math.exp(-t / .00012)) * (Math.exp(-t / tau) - .42 * Math.exp(-t / (2.4 * tau))) +
            v.noise * (r() * 2 - 1) * Math.exp(-t / (1.8 * tau)) * (on ? 1 : .6));
        }
      }
      if (v.tone) [.5, .42, .3, .2, .14, .1, .07].forEach((g, h) => {
        const c = M * n * (h + 1) / (n > 6 ? 2 : 1), w = 2 * Math.PI * c / N;
        if (c / N < .4) for (let i = 0; i < N; i++) x[i] += v.tone * g * Math.sin(w * i);
      });
      const y = x.map(s => s * .55);
      for (const [hz, q, g] of v.forms) {               // two laps round the loop, so the filters settle and the seam is clean
        const w = 2 * Math.PI * hz / SR, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
        let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
        for (let p = 0; p < 2; p++) for (let i = 0; i < N; i++) {
          const o = b0 * (x[i] - x2) - a1 * y1 - a2 * y2;
          x2 = x1; x1 = x[i]; y2 = y1; y1 = o;
          if (p) y[i] += 2 * g * o;
        }
      }
      x.set(y);
    }
    const level = () => {                               // centre the wave, then measure it
      let m = 0, e = 0;
      for (const s of x) m += s;
      m /= N;
      for (let i = 0; i < N; i++) { x[i] -= m; e += x[i] * x[i]; }
      return Math.sqrt(e / N) || 1;
    };
    let k = .3 * v.drive * (on ? 1 : .55) / level();
    for (let i = 0; i < N; i++) x[i] = Math.tanh(x[i] * k);
    if (!on) { let lp = 0; for (let p = 0; p < 2; p++) for (let i = 0; i < N; i++) { lp += .16 * (x[i] - lp); if (p) x[i] = lp; } }
    k = .2 / level();
    for (let i = 0; i < N; i++) x[i] *= k;
    return x;
  }

  // Loops are made one at a time between frames, the player's make first, starting in the menus.
  const sets = {};
  let jobs = [], working = false;
  function prepare(ctx, make, first) {
    if (sets[make]) { if (first && !sets[make].ready) jobs = [...jobs.filter(j => j.make === make), ...jobs.filter(j => j.make !== make)]; return; }
    const v = ENGINE_VOICES[make], set = sets[make] = { ready: false, loops: [] }, todo = [];
    for (const p of POINTS) for (const on of [true, false]) todo.push({ make, run() {
      const rpm = v.idle + p * (v.red - v.idle), data = renderLoop(v, rpm, on), buffer = ctx.createBuffer(1, data.length, SR);
      buffer.copyToChannel(data, 0);
      set.loops.push({ rpm, on, buffer });
      set.ready = set.loops.length === POINTS.length * 2;
    } });
    jobs = first ? [...todo, ...jobs] : [...jobs, ...todo];
    if (!working) { working = true; setTimeout(work, 0); }
  }
  function work() {
    const job = jobs.shift();
    if (job) job.run();
    if (jobs.length) setTimeout(work, 12); else working = false;
  }

  // Short one-off sounds: a burst of filtered noise and a falling (or rising) note
  function shape(p, t, attack, peak, fall) {
    p.setValueAtTime(.0001, t); p.exponentialRampToValueAtTime(peak, t + attack); p.exponentialRampToValueAtTime(.0001, t + attack + fall);
  }
  function burst(e, t, type, f0, f1, q, peak, fall, attack = .003) {
    const { ctx, hiss } = e, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = hiss; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + fall);
    shape(g.gain, t, attack, peak, fall);
    src.connect(f); f.connect(g); g.connect(e.out); src.start(t, (t * 7.3) % 1.4); src.stop(t + attack + fall + .02);
  }
  function ping(e, t, type, f0, f1, peak, fall) {
    const { ctx } = e, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + fall);
    shape(g.gain, t, .002, peak, fall);
    o.connect(g); g.connect(e.out); o.start(t); o.stop(t + fall + .03);
  }
  // l is the engine level, so shifts keep the balance they had on the test page
  const SHIFTS = {
    snap(e, t, l) { l *= 1.45; burst(e, t, 'bandpass', 3200, 1800, 1.5, .42 * l, .03, .001); ping(e, t + .012, 'triangle', 210, 70, .5 * l, .08); },
    pop(e, t, l) {
      for (const [d, k] of [[.02, .6], [.095, .3], [.16, .18]]) { burst(e, t + d, 'lowpass', 5200, 500, .8, k * l, .06, .001); ping(e, t + d, 'triangle', 190, 52, k * l, .1); }
    },
    blow(e, t, l) {
      l *= 1.9; burst(e, t + .01, 'bandpass', 5200, 1700, 1.1, .5 * l, .26, .012);
      for (let i = 0; i < 5; i++) burst(e, t + .16 + i * .042, 'bandpass', 2300 - i * 160, 1500, 2, .3 * (1 - i * .16) * l, .03, .004);
    },
    clunk(e, t, l) {
      l *= .6; ping(e, t, 'sine', 118, 48, .75 * l, .14);
      for (const [f, a] of [[640, .16], [1130, .12], [1870, .08], [2960, .05]]) ping(e, t, 'sine', f, f * .985, a * l, .13);
      burst(e, t, 'bandpass', 1500, 900, .9, .35 * l, .04, .001);
    }
  };
  // Pops from the exhaust after lifting off at high revs
  function crackle(e, v, t, l) {
    for (let i = 3 + Math.floor(Math.random() * 3), at = t + .06; i >= 0; i--, at += .05 + Math.random() * .12) {
      const a = l * v.crackle * .2 * (.4 + .6 * Math.random());
      burst(e, at, 'lowpass', v.deep ? 1500 : 4800, 400, .8, a, v.deep ? .09 : .045, .001);
      ping(e, at, 'triangle', v.deep ? 120 : 210, 48, a * (v.deep ? 1.3 : .6), .08);
    }
  }

  // Fade the running voice out and start another make's
  function change(e, make, now) {
    const { ctx, out } = e, old = e.voice, v = ENGINE_VOICES[make];
    if (old) { old.gain.gain.setTargetAtTime(0, now, .03); old.sources.forEach(s => s.stop(now + .3)); }
    const tone = ctx.createBiquadFilter(), gain = ctx.createGain();
    tone.type = 'lowpass'; tone.Q.value = .6; gain.gain.value = 0;
    tone.connect(gain); gain.connect(out);
    const sources = [];
    const loops = sets[make].loops.map(({ rpm, on, buffer }) => {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buffer; src.loop = true; g.gain.value = 0;
      src.connect(g); g.connect(tone); src.start(); sources.push(src);
      return { rate: src.playbackRate, gain: g.gain, rpm, on, heard: false };
    });
    const note = type => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; g.gain.value = 0; o.connect(g); g.connect(gain); o.start(); sources.push(o);
      return { hz: o.frequency, gain: g.gain };
    };
    e.voice = { make, tone, gain, sources, loops, turbo: v.turbo && note('sine'), whine: v.whine && note('triangle') };
    e.load = 0; e.boost = 0; e.since = 9;
  }
  return { sets, prepare, change, crackle, burst, ping, SHIFTS, POINTS, FLOOR };
})();

function makeEngine(ctx, out, level, hiss) {
  return { ctx, out, level, hiss, voice: null, freeRev: 0, gear: 0, cut: 0, load: 0, boost: 0, since: 9, acc: 0, lastGas: 0, lastSpeed: 0 };
}
// Called every frame. speed is on the Medium scale (m/s), volume 0 to 1, bend a pitch multiplier.
function driveEngine(e, speed, throttle, volume, now, dt, design, freeRev = 0, bend = 1) {
  const [make, natural, semitones] = ENGINE_TUNES[design] || ENGINE_TUNES.minos, v = ENGINE_VOICES[make], mine = e === audio.me;
  const gear = mine ? (player.gear || 0) : gearOf(speed), up = gear > e.gear && speed > 3 && !v.electric;
  e.gear = gear;
  if (up) { e.cut = mine ? SHIFT_TIME : 0.12; e.since = 0; e.boost *= .35; }
  if (dt > 0) e.acc = lerp(e.acc, clamp((speed - e.lastSpeed) / dt, -40, 40), 1 - Math.exp(-dt * 30));
  e.lastSpeed = speed;
  const lifted = e.lastGas > .5 && throttle < .5 && freeRev < .1;
  e.lastGas = throttle;
  if (!volume) { e.voice?.gain.gain.setTargetAtTime(0, now, .06); return; }
  if (e.voice?.make !== make) {
    engineKit.prepare(e.ctx, make, true);
    if (!engineKit.sets[make].ready) { e.voice?.gain.gain.setTargetAtTime(0, now, .06); return; }
    engineKit.change(e, make, now);
  }
  const { tone, gain, loops, turbo, whine } = e.voice, { POINTS, FLOOR } = engineKit, cut = e.cut > 0 && !v.electric;
  const lo = GEARS[gear], hi = gear === FLOOR.length - 1 ? 68 : GEARS[gear + 1];
  // Volta follows road speed without gear steps. Only combustion engines hit a limiter.
  let road = v.electric ? clamp(speed / 66, 0, 1.08) : lerp(FLOOR[gear], 1, clamp((speed - lo) / (hi - lo), -.14, 1.06));
  if (!v.electric && gear === 0) road = Math.max(road, .3 * throttle * smooth01(speed / 1.5));      // the clutch bites on launch
  const limit = v.electric ? 0 : smooth01((freeRev - .86) / .12) * (Math.sin(now * 75) > 0 ? 1 : 0);
  let revs = Math.max(road, freeRev * (v.electric ? .5 : .98 - .09 * limit));
  e.since += dt; revs += v.dip * Math.exp(-e.since / .13) * Math.sin(e.since * 48);                 // the revs flick as the gear catches
  e.load = lerp(e.load, Math.max(throttle * clamp(.55 + e.acc / 18, 0, 1), freeRev * (1 - .6 * limit)), 1 - Math.exp(-dt * 16));
  const load = e.load, pitch = 2 ** (semitones / 12) * bend, rpm = lerp(v.idle, v.red, Math.max(0, revs)) * natural * pitch, look = clamp(revs, 0, 1);
  let k = 0;
  while (k < POINTS.length - 2 && look > POINTS[k + 1]) k++;
  const mix = clamp((look - POINTS[k]) / (POINTS[k + 1] - POINTS[k]), 0, 1) * Math.PI / 2;
  loops.forEach((l, i) => {
    const p = i >> 1, w = p === k ? Math.cos(mix) : p === k + 1 ? Math.sin(mix) : 0;
    l.rate.setTargetAtTime(rpm / l.rpm, now, cut ? .028 : .02);
    if (w || l.heard) l.gain.setTargetAtTime(w * Math.sqrt(l.on ? load : 1 - load), now, .02);
    l.heard = w > 0;
  });
  tone.frequency.setTargetAtTime(lerp(v.low, v.open, clamp(.12 + .4 * revs + .48 * load * (.35 + .65 * revs), 0, 1)), now, .03);
  const moving = v.electric ? Math.max(smooth01(speed / 6), freeRev) : 1, swell = moving * (cut ? .3 : .36 + .44 * load + .2 * revs);
  gain.gain.setTargetAtTime(volume * e.level * v.trim * swell, now, cut ? .01 : .035);
  // These two run through the engine's own gain, so divide its swell back out.
  const flat = 1 / Math.max(.3, swell);
  if (whine) { whine.hz.setTargetAtTime((240 + 21 * speed) * pitch, now, .03); whine.gain.setTargetAtTime(.03 * flat * smooth01(speed / 45) * (.5 + .5 * load), now, .06); }
  if (turbo) {
    e.boost = lerp(e.boost, throttle * revs, 1 - Math.exp(-dt * (throttle ? 2.2 : 8)));
    turbo.hz.setTargetAtTime(2600 + 5200 * e.boost, now, .05); turbo.gain.setTargetAtTime(.022 * flat * e.boost * e.boost, now, .05);
  }
  if (!mine) return;
  if (up && state === 'race') engineKit.SHIFTS[v.shift](e, now, e.level * volume);
  if (lifted && v.crackle && revs > .5 && state !== 'countdown') engineKit.crackle(e, v, now, e.level * v.trim * volume);
}
