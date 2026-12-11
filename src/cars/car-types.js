// ---------------------------------------------------------------- cars
// A soft round dot used as a transparency mask for shadows and smoke.
const softDot = canvasTexture(64, 64, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.46);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
// ---------------------------------------------------------------- car types
// Four makes, three cars each, in three tiers (Joshua 11-30): tier 1 (starter)
// cars share out 30 points over five stats with top speed 3-4, tier 2 cars 33
// with top speed 5-7, and tier 3 cars 36 with top speed 7-10. Tier 4 (Joshua 12-04):
// one flagship per make with 38 points, stats still capped at 10 (no faster than the Pegasus)
// (1 to 10 each), using Joshua's rules:
//   top    10 = Pegasus's top speed; each point less is 1% slower
//   accel  10 = Pegasus's acceleration; each point less is 2% weaker
//   handle 10 = Mesa's high-speed steering, 1 = Pegasus's (hiTurn 1.7 .. 1.0)
//   drift  10 = Pegasus's slides, 1 = Mesa's (can barely drift). It also sets
//          nitro refill: 5 is the base rate, each point either side is 6%
//   nitro  10 = the full-size nitro tank; each point less is 5% smaller
// Drift blends these tyre settings between Mesa (1) and Pegasus (10):
//     gripDrop  how fast grip drains while the handbrake is held (per second)
//     gripBack  how fast it returns after you let go (per second)
//     slideFloor sideways grip left at zero tyre grip (higher = less slidey)
//     slideTurn extra turning while sliding;  handDrag  handbrake slowing force
const MAKES = [
  { id: 'shinobi', name: 'Shinobi', blurb: 'Light, twitchy Japanese sports cars. The best at drifting.' },
  { id: 'tempo', name: 'Tempo', blurb: 'Italian wedge supercars. Huge top speed, heavier in the turns.' },
  { id: 'sand', name: 'Sand Lover', blurb: 'Off-roaders. Quick off the line and sure-footed, but not fast flat out.' },
  { id: 'patriot', name: 'Patriot', blurb: 'American muscle. Big shove off the line, and happy to slide.' }
];
const STAT_KEYS = [['top', 'Top speed'], ['accel', 'Accel'], ['handle', 'Handling'], ['drift', 'Drift'], ['nitro', 'Nitro']];
const DRIFT_SET = 0.12;
const POWERSLIDE = { 1: 0.3, 2: 0.45, 3: 0.6, 4: 0.65 };   // radians per second the throttle swings a slide's travel toward the nose, by tier   // the tyre grip a handbrake pull drops to
const DRIFT_GRIP = 1.8, DRIFT_CARRY = { 1: 0.12, 2: 0.22, 3: 0.35, 4: 0.4 };   // by tier (Joshua 11-30: lower-tier drift cars shouldn't carry as much)   // see the player's sideways grip
const DRIFT_ENDS = { gripDrop: [2.6, 5], gripBack: [1.3, 0.585], slideFloor: [1.7, 0.6], slideTurn: [0.3, 0.45], handDrag: [0.35, 0.1375] };
const TIER_POINTS = { 1: 30, 2: 33, 3: 36, 4: 38 };
const CAR_TYPES = [
  { id: 'minos', make: 'shinobi', name: 'Minos', tier: 1, stats: { top: 3, accel: 6, handle: 6, drift: 8, nitro: 7 },
    blurb: 'A light 80s hatchback with pop-up lamps. Easy to slide and easy to catch: a great first drifter.' },
  { id: 'kuruma', make: 'shinobi', name: 'Kuruma', tier: 2, stats: { top: 6, accel: 9, handle: 4, drift: 7, nitro: 7 },
    blurb: 'A boxy, high-powered coupe with a mini spoiler. Brutal pace, but it fights you at speed.' },
  { id: 'drifter', make: 'shinobi', name: 'Pegasus', tier: 3, stats: { top: 10, accel: 10, handle: 1, drift: 10, nitro: 5 },
    blurb: 'The original winged drift car. Fastest off the line and huge slides, but it takes skill to hold.' },
  { id: 'raijin', make: 'shinobi', name: 'Raijin', tier: 4, stats: { top: 10, accel: 9, handle: 6, drift: 8, nitro: 5 },
    blurb: 'A time-attack coupe with a swan-neck wing. Pegasus pace, but you can actually steer it.' },
  { id: 'mallardo', make: 'tempo', name: 'Mallardo', tier: 1, stats: { top: 4, accel: 6, handle: 5, drift: 5, nitro: 10 },
    blurb: 'A sharp-edged wedge with a louvred engine cover. The most balanced Tempo.' },
  { id: 'zeno', make: 'tempo', name: 'Zeno', tier: 2, stats: { top: 7, accel: 6, handle: 5, drift: 5, nitro: 10 },
    blurb: 'A wind-tunnel hypercar with a race-car nose. Untouchable flat out, less happy in tight turns.' },
  { id: 'donza', make: 'tempo', name: 'Donza', tier: 3, stats: { top: 10, accel: 9, handle: 4, drift: 3, nitro: 10 },
    blurb: 'A bubble-canopy brute with a giant wing and a quad-pipe roar. Fast, wild and a handful.' },
  { id: 'volta', make: 'tempo', name: 'Volta', tier: 4, stats: { top: 10, accel: 8, handle: 6, drift: 5, nitro: 9 },
    blurb: 'A mid-engine hypercar with a split rear wing. Flat out it is untouchable, and it finally turns in.' },
  { id: 'oasis', make: 'sand', name: 'Oasis', tier: 1, stats: { top: 3, accel: 9, handle: 9, drift: 4, nitro: 5 },
    blurb: 'An open dune buggy. Explodes off the line and turns on a coin, but tops out early.' },
  { id: 'dune', make: 'sand', name: 'Dune', tier: 2, stats: { top: 5, accel: 9, handle: 9, drift: 5, nitro: 5 },
    blurb: 'A raised rally hatch with a roof scoop, light pod and big wing. Quick and grippy, a little sideways.' },
  { id: 'rally', make: 'sand', name: 'Mesa', tier: 3, stats: { top: 7, accel: 8, handle: 10, drift: 1, nitro: 10 },
    blurb: 'A chunky rally off-roader. Grips hard and turns in at any speed, with a big nitro tank, but it will not drift.' },
  { id: 'scorpion', make: 'sand', name: 'Scorpion', tier: 4, stats: { top: 9, accel: 10, handle: 10, drift: 2, nitro: 7 },
    blurb: 'A desert-raid prototype on giant tyres. Grips anywhere and launches hard, but it will not slide.' },
  { id: 'buck', make: 'patriot', name: 'Buck', tier: 1, stats: { top: 3, accel: 9, handle: 5, drift: 8, nitro: 5 },
    blurb: 'A 60s fastback with chrome bumpers and side pipes. Low top speed, but loves to slide.' },
  { id: 'gt', make: 'patriot', name: 'Stallion', tier: 2, stats: { top: 6, accel: 8, handle: 6, drift: 7, nitro: 6 },
    blurb: 'A long, low muscle grand tourer. Quick, with drifts that are easy to catch.' },
  { id: 'eagle', make: 'patriot', name: 'Eagle', tier: 3, stats: { top: 8, accel: 10, handle: 7, drift: 5, nitro: 6 },
    blurb: 'A low, wide endurance racer with twin stripes. Patriot\'s quickest launch.' },
  { id: 'rocket', make: 'patriot', name: 'Rocket', tier: 4, stats: { top: 9, accel: 10, handle: 6, drift: 7, nitro: 6 },
    blurb: 'Widebody drag muscle with a supercharger through the hood. A brutal launch and long, lazy slides.' }
];
for (const c of CAR_TYPES) {
  const k = c.stats, t = (k.drift - 1) / 9;
  const total = Object.values(k).reduce((a, b) => a + b, 0);
  const budget = TIER_POINTS[c.tier];
  if (total !== budget) console.warn(c.name + ' has ' + total + ' stat points, not ' + budget);
  Object.assign(c, {
    topSpeed: 1.01 * (1 - 0.01 * (10 - k.top)), accel: 1 - 0.02 * (10 - k.accel), hiTurn: 1 + 0.7 * (k.handle - 1) / 9,
    nitroGain: 1 + 0.06 * (k.drift - 5), nitroTank: 1 - 0.05 * (10 - k.nitro),
    driftHold: 0.2 + 0.08 * (k.drift - 1),     // seconds a handbrake slide holds before it starts to recover
    design: c.id, makeName: MAKES.find(m => m.id === c.make).name });
  for (const [key, [mesa, peg]] of Object.entries(DRIFT_ENDS)) c[key] = mesa + (peg - mesa) * t;
}
const BUILT_CARS = CAR_TYPES.filter(c => !c.soon);

