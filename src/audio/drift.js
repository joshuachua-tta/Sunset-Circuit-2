// ---------------------------------------------------------------- drift sounds
// Picked by Joshua on the sound test page (sound-test/index.html), 12-24: one per make, all made from
// Joshua's two tyre recordings. 140% on that page, against the engine level in audio/engines.js.
const DIRT_DRIFT_PITCH = 2 ** (-4 / 12);   // four semitones below asphalt
const DRIFT_LEVEL = 0.084;
// layers: [recording, speed, extra speed at full slide, strength, pan, wobble depth, wobble Hz]
// eq: [filter, Hz, dB];  attack: seconds to fade in;  chirp, out: one-shot as a slide starts and ends
// scrub: rubber noise under the squeal;  trim: evens out the loudness between makes
const DRIFT_VOICES = {
  // Mountain Pass
  shinobi: { layers: [['steady', 1.3, .22, 1, 0, .012, 5.2], ['back', 1.62, .28, .45, 0, .016, 4.3]], eq: ['peaking', 2600, 6], attack: .09, chirp: .5, chirpRate: 1.25, trim: .749 },
  // Sharp Bite
  tempo: { layers: [['sharp', 1, .2, 1, 0, .008, 7]], eq: ['peaking', 3200, 4], attack: .02, chirp: 1.5, chirpRate: 1.1, out: .8, trim: .735 },
  // Smoky Slide
  sand: { layers: [['back', .74, .08, 1, 0, .01, 1.1], ['sharp', .66, .06, .5, 0, .01, .7]], eq: ['lowpass', 2300, 0], attack: .1, chirp: .4, chirpRate: .8, scrub: .5, trim: .963 },
  // Twin Tyres
  volta: { layers: [['steady', 1.02, .12, .8, -.6, .02, .9], ['sharp', 1.1, .12, .8, .6, .024, 1.3]], eq: ['peaking', 1800, 3], attack: .05, chirp: .7, chirpRate: 1.05, trim: 1.066 }
};
DRIFT_VOICES.patriot = DRIFT_VOICES.sand;
// tapes: { steady, back, sharp } seamless loops and the one-shot chirp, empty until the recordings are decoded
function makeDrift(ctx, out, hiss) {
  return { ctx, out, hiss, tapes: null, voice: null, on: false, quiet: 9, vary: 1 };
}
function driftVoice(d, mix) {
  const { ctx } = d, eq = ctx.createBiquadFilter(), main = ctx.createGain(), sources = [];
  let scrubHz;
  [eq.type, eq.frequency.value, eq.gain.value] = mix.eq; eq.Q.value = .8;
  main.gain.value = 0; eq.connect(main); main.connect(d.out);
  const layers = mix.layers.map(([tape, rate, bend, strength, pan, wobble, hz], i) => {
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = d.tapes[tape]; src.loop = true; g.gain.value = strength; src.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(eq); } else g.connect(eq);
    src.start(0, .13 * i); sources.push(src);
    return { speed: src.playbackRate, rate, bend, wobble, hz };
  });
  if (mix.scrub) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    scrubHz = f.frequency;
    src.buffer = d.hiss; src.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .7; g.gain.value = mix.scrub;
    src.connect(f); f.connect(g); g.connect(main); src.start(); sources.push(src);
  }
  return { mix, gain: main.gain, layers, sources, scrubHz };
}
// Called every frame. slide is 0 to 1, how fast the car moves sideways. ok is false when no tyre may be heard.
function updateDrift(d, slide, speed, ok, now, dt, design, onDirt) {
  if (!d.tapes) return;
  const mix = DRIFT_VOICES[(ENGINE_TUNES[design] || ENGINE_TUNES.minos)[0]];
  if (d.voice?.mix !== mix) {
    if (d.voice) { d.voice.gain.setTargetAtTime(0, now, .03); d.voice.sources.forEach(s => s.stop(now + .3)); }
    d.voice = driftVoice(d, mix); d.on = false;
  }
  const pitch = onDirt ? DIRT_DRIFT_PITCH : 1;
  d.voice.scrubHz?.setTargetAtTime(480 * pitch, now, .05);
  const chirp = (level, rate) => {
    const src = d.ctx.createBufferSource(), g = d.ctx.createGain();
    src.buffer = d.tapes.chirp; src.playbackRate.value = rate * d.vary * pitch;
    g.gain.value = DRIFT_LEVEL * mix.trim * level * clamp(speed / 30, .4, 1);
    src.connect(g); g.connect(d.out); src.start();
  };
  if (!d.on && slide > .3 && d.quiet > .25) {               // a proper new slide, not a wobble in a corner
    d.on = true; d.vary = .97 + .06 * Math.random();        // no two slides quite the same (Joshua 12-01)
    chirp(mix.chirp, mix.chirpRate * (.95 + .004 * Math.min(40, speed)));
  }
  if (d.on && slide < .1) { d.on = false; d.quiet = 0; if (mix.out && ok) chirp(mix.out, mix.chirpRate * 1.12); }
  d.quiet += dt;
  d.voice.gain.setTargetAtTime(DRIFT_LEVEL * mix.trim * slide, now, slide > 0 ? mix.attack : .12);
  for (const l of d.voice.layers) l.speed.setTargetAtTime(l.rate * d.vary * pitch * (1 + l.bend * (slide - .5) + .003 * (Math.min(40, speed) - 30)) *
    (1 + l.wobble * Math.sin(2 * Math.PI * l.hz * now)), now, .05);
}