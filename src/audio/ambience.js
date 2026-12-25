// ---------------------------------------------------------------- ambient sound by biome, and sounds that belong to a place
// Picked by Joshua on a listening page, 12-26: every strength below is that page's level times his slider.
// Real recordings, all CC0 (assets/sounds/credits.txt). Heard in races only, never in the menus.
//   beds   [recording, strength]: long loops that run all the time
//   calls  [recording, strength, shortest gap, longest gap in seconds, how far away 0 to 1]
// Reverse tracks swap day and night by themselves, as NIGHT does.
const AMB_FILES = {
  birds: '@asset(sounds/amb-birds.mp3)',
  leaves: '@asset(sounds/amb-leaves.mp3)',
  crickets: '@asset(sounds/amb-crickets.mp3)',
  cicadas: '@asset(sounds/amb-cicadas.mp3)',
  sandwind: '@asset(sounds/amb-sandwind.mp3)',
  wind: '@asset(sounds/amb-wind.mp3)',
  waves: '@asset(sounds/amb-waves.mp3)',
  palms: '@asset(sounds/amb-palms.mp3)',
  lakeside: '@asset(sounds/amb-lakeside.mp3)',
  jungle: '@asset(sounds/amb-jungle.mp3)',
  frogs: '@asset(sounds/amb-frogs.mp3)',
  leafrain: '@asset(sounds/amb-leafrain.mp3)',
  rain: '@asset(sounds/amb-rain.mp3)',
  traffic: '@asset(sounds/amb-traffic.mp3)',
  waterfall: '@asset(sounds/amb-waterfall.mp3)',
  river: '@asset(sounds/amb-river.mp3)',
  lava: '@asset(sounds/amb-lava.mp3)',
  owl: '@asset(sounds/amb-owl.mp3)',
  hawk: '@asset(sounds/amb-hawk.mp3)',
  howl: '@asset(sounds/amb-howl.mp3)',
  gull: '@asset(sounds/amb-gull.mp3)',
  tern: '@asset(sounds/amb-tern.mp3)',
  songbird: '@asset(sounds/amb-songbird.mp3)',
  squawk: '@asset(sounds/amb-squawk.mp3)',
  macaw: '@asset(sounds/amb-macaw.mp3)',
  foghorn: '@asset(sounds/amb-foghorn.mp3)',
  bell: '@asset(sounds/amb-bell.mp3)'
};
const AMB_LEVEL = 0.3;            // everything here together: 40% below the listening page (Joshua 12-26, after driving with it)
const AMBIENCE = {
  pines: {
    day:   { beds: [['birds', .12], ['leaves', .1]], calls: [['songbird', .1125, 5, 11, .45]] },
    night: { beds: [['crickets', .09], ['leaves', .105]], calls: [['owl', .245, 9, 18, .5]] } },
  cactus: {
    day:   { beds: [['cicadas', .06], ['sandwind', .06]], calls: [['hawk', .15, 9, 19, .55]] },
    night: { beds: [['crickets', .045], ['sandwind', .06]], calls: [['howl', .175, 11, 24, .75]] } },
  city: {
    day:   { beds: [['traffic', .12], ['rain', .06]], calls: [['gull', .075, 9, 20, .8]] },
    night: { beds: [['rain', .0825], ['traffic', .12]], calls: [['foghorn', .2, 16, 32, .85]] } },
  snowpines: {
    day:   { beds: [['wind', .1]], calls: [['hawk', .125, 10, 20, .7], ['bell', .12, 14, 28, .85]] },
    night: { beds: [['wind', .11]], calls: [['owl', .125, 12, 22, .75], ['howl', .1, 20, 38, .9]] } },
  beach: {
    day:   { beds: [['waves', .12], ['palms', .06]], calls: [['gull', .15, 4, 10, .4], ['tern', .075, 9, 20, .6]] },
    night: { beds: [['waves', .105], ['lakeside', .06]], calls: [['foghorn', .06, 22, 40, .95]] } },
  jungle: {
    day:   { beds: [['jungle', .09], ['leafrain', .06]], calls: [['macaw', .12, 7, 15, .5], ['squawk', .1, 5, 12, .45]] },
    night: { beds: [['frogs', .09], ['leafrain', .09]], calls: [['squawk', .0625, 14, 28, .85]] } }
};
// where each call sits inside its recording: [start, length] in seconds
const CALL_CUTS = {
  owl: [[0, 6.7], [6.95, 6.4]], hawk: [[0, 2.3], [2.55, 3]], howl: [[0, 3.85]],
  gull: [[0, 1.05], [1.3, 1.4], [2.95, .93], [4.13, 1.13], [5.51, 1.03], [6.79, .58]],
  tern: [[0, 1.85], [2.1, 2.35], [4.7, 1.95]], songbird: [[0, 1.35], [1.6, 1.2], [3.05, 1.55], [4.85, 1.15]],
  squawk: [[0, 1.25], [1.5, 1.1], [2.85, 1.45], [4.55, 1.1]], macaw: [[0, .5], [.75, .65], [1.65, .75]],
  foghorn: [[0, 6.15]], bell: [[0, 6]]
};
// Car sounds inside a tunnel. tail: seconds;  bright: Hz;  slap: [delay, feedback];  wet: strength;  body: [Hz, dB]
// Strengths are half of the listening page's (Joshua 12-26: extremely loud in a race).
const TUNNELS = {
  rock:   { tail: 1.7, bright: 2600, slap: [.13, .42], wet: .55, body: [280, 4] },
  ice:    { tail: 2.9, bright: 7800, slap: [.09, .5], wet: .5, body: [2800, 5] },
  mine:   { tail: .8, bright: 2100, slap: [.047, .55], wet: .575, body: [520, 7] },
  temple: { tail: 3.8, bright: 1900, slap: [.21, .4], wet: .625, body: [170, 5] }
};

function makeAmbience(ctx, out, load) {
  const bus = ctx.createGain(), duck = ctx.createGain(), loops = {};
  bus.gain.value = AMB_LEVEL; duck.connect(bus); bus.connect(out);
  // open-air echo: far calls come back softly once or twice
  const air = ctx.createGain(), back = ctx.createDelay(1), again = ctx.createGain(), dull = ctx.createBiquadFilter();
  back.delayTime.value = .31; again.gain.value = .32; dull.type = 'lowpass'; dull.frequency.value = 1500;
  air.connect(back); back.connect(dull); dull.connect(again); again.connect(back); dull.connect(duck);
  let group = null, turn = 0;

  // MP3s carry silence at both ends, so join the last second onto the first with an even crossfade
  async function loopOf(name) {
    if (loops[name]) return loops[name];
    const buf = await load(name), x = buf.getChannelData(0), sr = buf.sampleRate, skip = Math.floor(sr * .1);
    const F = sr, n = x.length - 2 * skip - F, o = ctx.createBuffer(1, n, sr), y = o.getChannelData(0);
    for (let i = 0; i < n; i++) {
      y[i] = x[skip + i];
      if (i < F) { const a = i / F * Math.PI / 2; y[i] = x[skip + i] * Math.sin(a) + x[skip + n + i] * Math.cos(a); }
    }
    return loops[name] = o;
  }
  // One recording played twice, half a loop apart, left and right: wide, and no bigger to download
  function bed(buffer, dest) {
    const g = ctx.createGain(), srcs = [-.75, .75].map((side, i) => {
      const s = ctx.createBufferSource(), p = ctx.createStereoPanner();
      s.buffer = buffer; s.loop = true; p.pan.value = side; s.connect(p); p.connect(g); s.start(0, i * buffer.duration / 2);
      return s;
    });
    if (dest) g.connect(dest);
    return { gain: g.gain, node: g, stop: t => srcs.forEach(s => s.stop(t)) };
  }
  async function call(name, { gain = 1, far = .5, pan = (Math.random() * 1.6 - .8), sweep = 0, dest = duck, live = () => true } = {}) {
    const buffer = await load(name);
    if (!live()) return;
    const cuts = CALL_CUTS[name], [at, len] = cuts[Math.floor(Math.random() * cuts.length)], t = ctx.currentTime + .02;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(), send = ctx.createGain();
    s.buffer = buffer; s.playbackRate.value = .95 + Math.random() * .1;
    f.type = 'lowpass'; f.frequency.value = 9000 * (1 - far) + 1400 * far;
    g.gain.value = gain * (1 - .55 * far); send.gain.value = .6 * far;
    p.pan.setValueAtTime(pan, t); if (sweep) p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, pan + sweep)), t + len);
    s.connect(f); f.connect(g); g.connect(p); p.connect(dest); p.connect(send); send.connect(air);
    s.start(t, at, len);
  }
  // Fade to another mix. mix: { beds, calls } from AMBIENCE, or null for silence
  async function play(mix, fade = 1.2) {
    const mine = ++turn, old = group;
    group = null;
    if (old) { const t = ctx.currentTime; old.g.gain.setTargetAtTime(0, t, fade / 3); old.beds.forEach(b => b.stop(t + fade * 2)); }
    if (!mix) return;
    const bufs = await Promise.all(mix.beds.map(b => loopOf(b[0])));
    if (mine !== turn) return;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(duck); g.gain.setTargetAtTime(1, ctx.currentTime, fade / 3);
    const beds = bufs.map((b, i) => Object.assign(bed(b, g), { name: mix.beds[i][0] }));
    beds.forEach((b, i) => { b.gain.value = mix.beds[i][1]; });
    group = { g, beds, calls: mix.calls.map((c, i) => ({ name: c[0], v: c[1], c, next: ctx.currentTime + 1.2 + i * 2.5 })) };
  }
  function forget() { for (const n in loops) delete loops[n]; }
  // Call a few times a second
  function update() {
    const g = group, now = ctx.currentTime;
    if (!g) return;
    for (const c of g.calls) if (now > c.next) {
      const [name, , lo, hi, far] = c.c;
      c.next = now + lo + Math.random() * (hi - lo);
      if (c.v > .01) call(name, { gain: c.v, far, dest: g.g, live: () => group === g }).catch(() => {});
    }
  }
  return { bus, duck, play, forget, update, call, bed, loopOf };
}

// The echo for one kind of tunnel, its long tail made once. Feed it the car sounds; set(0..1) as the car goes in and out.
const tunnelTails = {};
function tunnelTail(ctx, spec) {
  if (tunnelTails[spec.tail]) return tunnelTails[spec.tail];
  const sr = ctx.sampleRate, n = Math.floor(sr * spec.tail), ir = ctx.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c); let lp = 0;
    for (let i = 0; i < n; i++) {                       // the tail gets duller as it dies away, as in a real tunnel
      const t = i / n, hz = spec.bright * (1 - .75 * t), k = 1 - Math.exp(-2 * Math.PI * hz / sr);
      lp += k * ((Math.random() * 2 - 1) - lp);
      d[i] = lp * Math.exp(-6.9 * t) * Math.min(1, i / (sr * .012));
    }
  }
  return tunnelTails[spec.tail] = ir;
}
function makeTunnel(ctx, input, out, spec) {
  const inn = ctx.createGain(), end = ctx.createGain(), body = ctx.createBiquadFilter(), low = ctx.createBiquadFilter();
  const delay = ctx.createDelay(1), fb = ctx.createGain(), slap = ctx.createGain(), nodes = [inn, end];
  inn.gain.value = 0; end.gain.value = spec.wet; low.type = 'lowpass'; low.frequency.value = spec.bright;
  delay.delayTime.value = spec.slap[0]; fb.gain.value = spec.slap[1]; slap.gain.value = spec.tail ? .55 : 1;
  body.type = 'peaking'; body.frequency.value = spec.body ? spec.body[0] : 500; body.gain.value = spec.body ? spec.body[1] : 0; body.Q.value = 1.1;
  input.connect(inn); inn.connect(delay); delay.connect(low); low.connect(fb); fb.connect(delay); low.connect(slap); slap.connect(body);
  if (spec.tail) {
    const conv = ctx.createConvolver();
    conv.buffer = tunnelTail(ctx, spec); inn.connect(conv); conv.connect(body); nodes.push(conv);
  }
  body.connect(end); end.connect(out);
  return { set(k) { inn.gain.setTargetAtTime(k, ctx.currentTime, .1); },
    drop() { setTimeout(() => { try { input.disconnect(inn); } catch (e) {} end.disconnect(); }, 4500); } };
}

// ---- in the game
// Places that make a sound. The scenery calls soundSpot as it builds, so a new waterfall only needs one line.
//   points: [x, y, z] each, the nearest one is heard;  level: strength right beside it;  size: metres until it has halved
let soundSpots = [];
function soundSpot(kind, points, level = 0, size = 22) { soundSpots.push({ kind, points, level, size, voice: null, near: false }); }
let ambVolume = 1;
{ const v = parseFloat(store.get('amb')); if (v >= 0 && v <= 1) ambVolume = v; }
function setAmbVolume(v) { ambVolume = v; store.set('amb', v); }        // Settings > Sound > Ambience
const TUNNEL_KIND = { ice: 'ice', mine: 'mine', pyramid: 'temple', vault: 'temple' };
const tunnelKind = () => {
  const style = (TRACK.data.tuns || [])[0]?.style;
  return TUNNEL_KIND[style] || (TRACK.theme.scenery === 'jungle' ? 'temple' : 'rock');
};
// car: the car sounds, which the tunnels echo;  sfx: where the echo goes;  master: ambience has its own volume
function startAmbience(ctx, car, sfx, master, bytes) {
  const gate = ctx.createGain(); gate.gain.value = 0; gate.connect(master);
  const files = {}, load = name => files[name] ??= ctx.decodeAudioData(bytes(AMB_FILES[name]));
  const a = { ctx, car, sfx, gate, files, load, kit: makeAmbience(ctx, gate, load), mix: null, open: 0, echo: null, spots: null, quiet: 0 };
  return a;
}
function spotVoice(a, spot) {
  const { ctx, kit } = a, v = spot.voice = { gain: null };
  kit.loopOf(spot.kind).then(buffer => {
    if (spot.voice !== v) return;
    const b = kit.bed(buffer), f = ctx.createBiquadFilter(), p = ctx.createStereoPanner();
    b.gain.value = 0; f.type = 'lowpass'; b.node.connect(f); f.connect(p); p.connect(kit.bus);
    Object.assign(v, { gain: b.gain, tone: f.frequency, pan: p.pan, stop: b.stop, end: p });
  }).catch(() => { spot.voice = null; });
}
function dropSpot(a, spot) {
  const v = spot.voice; spot.voice = null;
  if (!v || !v.gain) return;
  const t = a.ctx.currentTime;
  v.gain.setTargetAtTime(0, t, .15); v.stop(t + 1); setTimeout(() => v.end.disconnect(), 1300);
}
// where a place is from the camera: -1 left to 1 right
const spotSide = (x, z) => clamp(-Math.sin(Math.atan2(x - camera.position.x, z - camera.position.z) - camHeading), -1, 1);
// A flock takes off as you come up to it: ten calls over five seconds, loudest in the middle, moving outwards
function flockCalls(a, kinds, side) {
  const from = turn => [.6, 1.3, 1.7, 2.3, 2.7, 3, 3.5, 3.9, 4.5, 5.4].map((at, i) => ({ at: turn + at, c: 1 - Math.abs(at - 3) / 4, i }));
  a.flock = { list: from(a.ctx.currentTime), kinds, side: side < 0 ? -1 : 1 };
}
function updateSpots(a, now) {
  for (const s of soundSpots) {
    let d = 1e9, at = s.points[0];
    for (const p of s.points) { const q = Math.hypot(p[0] - player.x, p[1] - (player.y || 0), p[2] - player.z); if (q < d) { d = q; at = p; } }
    if (s.kind === 'foghorn' || s.kind === 'gulls' || s.kind === 'macaws') {          // one-off, once each time you come by
      const reach = s.size;
      if (d < reach && !s.near) {
        s.near = true;
        const side = spotSide(at[0], at[2]);
        if (s.kind === 'foghorn') a.kit.call('foghorn', { gain: s.level, far: .35, pan: .7 * side, sweep: .3 * side }).catch(() => {});
        else flockCalls(a, s.kind === 'gulls' ? ['gull', 'gull', 'tern'] : ['macaw', 'squawk', 'macaw'], side);
      } else if (d > reach * 1.6) s.near = false;
      continue;
    }
    if (d > s.size * 12) { if (s.voice) dropSpot(a, s); continue; }
    if (!s.voice) spotVoice(a, s);
    const v = s.voice;
    if (!v || !v.gain) continue;
    const k = 1 / (1 + (d / s.size) ** 1.7);
    v.gain.setTargetAtTime(s.level * k, now, .06);
    v.tone.setTargetAtTime(s.kind === 'waterfall' ? 700 + 11000 * k : 500 + 5000 * k, now, .06);
    v.pan.setTargetAtTime(.8 * spotSide(at[0], at[2]) * smooth01(d / 14), now, .06);
  }
  const f = a.flock;
  while (f && f.list.length && now > f.list[0].at) {
    const { c, i } = f.list.shift();
    a.kit.call(f.kinds[i % 3], { gain: .6 + c * .8, far: .65 - .6 * c, pan: f.side * (-.1 + i * .1), sweep: .2 * f.side }).catch(() => {});
  }
}
// Called every frame. live = a race is on, not paused or muted
function updateAmbience(live, now) {
  const a = audio.amb;
  if (!a) return;
  const open = live && state !== 'finished' ? ambVolume : 0;             // fades out as you cross the finish line (Joshua 12-26)
  if (open !== a.open) { a.open = open; a.gate.gain.setTargetAtTime(open, now, open ? .4 : .12); }
  if (live && a.spots !== soundSpots) {                                          // another track was built
    for (const s of a.spots || []) dropSpot(a, s);
    a.spots = soundSpots; a.flock = null;
    if (live && TUN.some(v => v)) tunnelTail(a.ctx, TUNNELS[tunnelKind()]);                // worked out during the opening shots, not on the way in
  }
  // tunnels: a different echo for each kind, built the first time one is driven through
  const inside = live && tunnelK > .02 ? tunnelK : 0;
  if (inside && a.echo?.kind !== tunnelKind()) {
    if (a.echo) a.echo.fx.drop();
    a.echo = { kind: tunnelKind(), fx: makeTunnel(a.ctx, a.car, a.sfx, TUNNELS[tunnelKind()]), last: 0 };
  }
  if (a.echo && (Math.abs(inside - a.echo.last) > .02 || (!inside && a.echo.last))) {
    a.echo.last = inside; a.echo.fx.set(inside);
    a.kit.duck.gain.setTargetAtTime(1 - .85 * inside, now, .1);          // the open air stays outside
    a.outAt = now;
  }
  if (a.echo && !a.echo.last && now > a.outAt + 1) { a.echo.fx.drop(); a.echo = null; }      // nothing left running between tunnels
  // silent for a while: stop every loop, so the menus cost nothing
  if (open) a.quiet = now;
  else if (now > a.quiet + 3) {
    if (a.mix) { a.kit.play(null, .1); a.mix = null; for (const s of soundSpots) dropSpot(a, s); }
    return;
  }
  if (!open) return;
  const biome = AMBIENCE[TRACK.theme.scenery] ? TRACK.theme.scenery : 'pines', mix = AMBIENCE[biome][NIGHT ? 'night' : 'day'];
  if (a.mix !== mix) {
    if (a.biome !== biome) { a.kit.forget(); for (const n in a.files) delete a.files[n]; a.biome = biome; }     // one biome in memory at a time
    a.mix = mix; a.kit.play(mix).catch(() => {});
  }
  a.kit.update();
  updateSpots(a, now);
}
