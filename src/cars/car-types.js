// ---------------------------------------------------------------- cars
// A soft round dot used as a transparency mask for shadows and smoke.
const softDot = canvasTexture(64, 64, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  const r = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.46);
  r.addColorStop(0, '#fff'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, w, h);
});
// ---------------------------------------------------------------- car types
// Five makes (Volta, the electric make, added 12-13), four cars each, in four tiers. Performance Index (Joshua 12-11): every stat
// point costs PI points (Speed 3, Accel 2, Handling 2, Drift 1, Nitro 2, Braking 1, Offroad 1) and each
// tier's base cars spend exactly their tier's PI, under per-tier caps (TIER_RULES). Players then
// buy skill points per car (SKILL_PRICE) and spend them on stats up to 10, at the same PI cost.
// Stat meanings (1 to 10 each):
//   top    Speed: 10 = Pegasus's old top speed; each point less is 1.5% slower (Joshua 12-11, was 1%)
//   accel  10 = Pegasus's acceleration; each point less is 4% weaker (Joshua 12-26, was 2%)
//   handle 10 = Mesa's old high-speed steering, 1 = Pegasus's old (hiTurn 1.7 .. 1.0)
//   drift  10 = Pegasus's slides, 1 = Mesa's (can barely drift). It also sets
//          nitro refill: 5 is the base rate, each point either side is 6%
//   nitro  a bigger tank, and each point above 1 makes the boost push 10% harder (nitroPower, Joshua 12-26); its top speed stays the same
//   brake  Braking (Joshua 12-11): 6 = the old brake pedal; each point is 6% stronger or weaker
//   offroad  Each point below 10 adds 10% to dirt turn and slide losses. Each point above 1 makes the car lose
//          speed 5% more slowly off the track (grassLoss, Joshua 12-26); the 50% speed limit there stays.
//          On dirt each point above 1 also adds 1.5% grip and acceleration (dirtBoost, Joshua 12-26)
// Drift blends these tyre settings between Mesa (1) and Pegasus (10):
//     gripDrop  how fast grip drains while the handbrake is held (per second)
//     gripBack  how fast it returns after you let go (per second)
//     slideFloor sideways grip left at zero tyre grip (higher = less slidey)
//     slideTurn extra turning while sliding;  handDrag  handbrake slowing force
const MAKES = [
  { id: 'shinobi', name: 'Shinobi', blurb: 'Light, twitchy Japanese sports cars. The best at drifting.' },
  { id: 'tempo', name: 'Tempo', blurb: 'Italian wedge supercars. Huge top speed, heavier in the turns.' },
  { id: 'sand', name: 'Sand Lover', blurb: 'Off-roaders. Quick off the line and sure-footed, but not fast flat out.' },
  { id: 'patriot', name: 'Patriot', blurb: 'American muscle. Big shove off the line, and happy to slide.' },
  { id: 'volta', name: 'Volta', blurb: 'Electric cars. Instant shove and the biggest nitro tanks, but they hate to slide.' }
];
const STAT_KEYS = [['top', 'Speed'], ['accel', 'Accel'], ['handle', 'Handling'], ['drift', 'Drift'], ['nitro', 'Nitro'], ['brake', 'Braking'], ['offroad', 'Offroad']];
const PI_COST = { top: 3, accel: 2, handle: 2, drift: 1, nitro: 2, brake: 1, offroad: 1 };   // PI points (and skill points) per stat point
const STAT_MAX = 10;
// base-car rules per tier: total PI, the Speed/Accel cap (fast) and the cap on every stat
const TIER_RULES = { 1: { pi: 55, fast: 5, cap: 7 }, 2: { pi: 65, fast: 6, cap: 8 }, 3: { pi: 75, fast: 8, cap: 9 }, 4: { pi: 85, fast: 9, cap: 9 } };
// skill point prices per car: the first costs `first`, each one after costs `step` more, up to `max` per car
const SKILL_PRICE = { 1: { first: 1000, step: 400, max: 25 }, 2: { first: 4000, step: 400, max: 20 }, 3: { first: 6000, step: 1000, max: 15 }, 4: { first: 12500, step: 2500, max: 10 } };
const piOf = k => STAT_KEYS.reduce((a, [key]) => a + k[key] * PI_COST[key], 0);
const DRIFT_SET = 0.12;
const DRIFT_GRIP = 1.8;
// All cars share the former Tier 4 assistance, including the Testca and rivals.
const POWERSLIDE = 0.65;   // rad/s under throttle
const DRIFT_ENDS = { driftCarry: [0.40, 0.60], gripDrop: [2.6, 5], gripBack: [1.3, 0.585], slideFloor: [1.7, 0.6], slideTurn: [0.3, 0.45], handDrag: [0.35, 0.1375] };
const CAR_TYPES = [
  { id: 'minos', make: 'shinobi', name: 'Minos', tier: 1, stats: { top: 5, accel: 4, handle: 4, drift: 7, nitro: 4, brake: 5, offroad: 4 },
    blurb: 'A light 80s hatchback with pop-up lamps. Easy to slide and easy to catch: a great first drifter.' },
  { id: 'kuruma', make: 'shinobi', name: 'Kuruma', tier: 2, stats: { top: 6, accel: 6, handle: 4, drift: 8, nitro: 6, brake: 4, offroad: 3 },
    blurb: 'A boxy, high-powered coupe with a mini spoiler. Brutal pace, but it fights you at speed.' },
  { id: 'drifter', make: 'shinobi', name: 'Pegasus', tier: 3, stats: { top: 8, accel: 8, handle: 3, drift: 9, nitro: 5, brake: 7, offroad: 3 },
    blurb: 'The original winged drift car. Fastest off the line and huge slides, but it takes skill to hold.' },
  { id: 'raijin', make: 'shinobi', name: 'Raijin', tier: 4, stats: { top: 9, accel: 9, handle: 5, drift: 9, nitro: 5, brake: 7, offroad: 4 },
    blurb: 'A time-attack coupe with a swan-neck wing. Pegasus pace, but you can actually steer it.' },
  { id: 'mallardo', make: 'tempo', name: 'Mallardo', tier: 1, stats: { top: 5, accel: 4, handle: 5, drift: 4, nitro: 5, brake: 5, offroad: 3 },
    blurb: 'A sharp-edged wedge with a louvred engine cover. The most balanced Tempo.' },
  { id: 'zeno', make: 'tempo', name: 'Zeno', tier: 2, stats: { top: 6, accel: 5, handle: 5, drift: 5, nitro: 7, brake: 6, offroad: 2 },
    blurb: 'A wind-tunnel hypercar with a race-car nose. Untouchable flat out, less happy in tight turns.' },
  { id: 'donza', make: 'tempo', name: 'Donza', tier: 3, stats: { top: 8, accel: 7, handle: 4, drift: 5, nitro: 7, brake: 6, offroad: 4 },
    blurb: 'A bubble-canopy brute with a low, wide wing and twin centre exhausts. Fast, wild and a handful.' },
  { id: 'volta', make: 'tempo', name: 'Lambda', tier: 4, stats: { top: 9, accel: 8, handle: 5, drift: 5, nitro: 8, brake: 8, offroad: 3 },
    blurb: 'A mid-engine hypercar with a full-width rear wing. Flat out it is untouchable, and it finally turns in.' },
  { id: 'oasis', make: 'sand', name: 'Oasis', tier: 1, stats: { top: 4, accel: 5, handle: 6, drift: 3, nitro: 3, brake: 5, offroad: 7 },
    blurb: 'An open two-seat dune buggy with a braced cage and exposed engine. Quick off the line and nimble in the bends.' },
  { id: 'dune', make: 'sand', name: 'Dune', tier: 2, stats: { top: 5, accel: 6, handle: 7, drift: 4, nitro: 4, brake: 4, offroad: 8 },
    blurb: 'A short two-door 4x4 with chunky tyres and a tailgate spare. Strong traction on tight trails.' },
  { id: 'rally', make: 'sand', name: 'Mesa', tier: 3, stats: { top: 7, accel: 8, handle: 8, drift: 2, nitro: 4, brake: 3, offroad: 9 },
    blurb: 'A compact rally hatch with a roof scoop, four spotlights and a high wing. Quick to launch and hard to slide.' },
  { id: 'scorpion', make: 'sand', name: 'Scorpion', tier: 4, stats: { top: 8, accel: 9, handle: 9, drift: 2, nitro: 5, brake: 4, offroad: 9 },
    blurb: 'A four-door expedition SUV with a roof basket and a snorkel. Strong acceleration and excellent grip.' },
  { id: 'buck', make: 'patriot', name: 'Buck', tier: 1, stats: { top: 4, accel: 5, handle: 4, drift: 6, nitro: 4, brake: 6, offroad: 5 },
    blurb: 'A classic 60s fastback with chrome bumpers and side pipes. Low top speed, but loves to slide.' },
  { id: 'gt', make: 'patriot', name: 'Stallion', tier: 2, stats: { top: 5, accel: 6, handle: 5, drift: 7, nitro: 5, brake: 7, offroad: 4 },
    blurb: 'A retro 80s coupe with a long hood and square headlights. Quick, with drifts that are easy to catch.' },
  { id: 'eagle', make: 'patriot', name: 'Eagle', tier: 3, stats: { top: 7, accel: 8, handle: 6, drift: 5, nitro: 5, brake: 5, offroad: 6 },
    blurb: 'Modern muscle with a vented hood, broad shoulders and twin centre exhausts. Strong off the line.' },
  { id: 'rocket', make: 'patriot', name: 'Rocket', tier: 4, stats: { top: 8, accel: 9, handle: 6, drift: 8, nitro: 6, brake: 6, offroad: 5 },
    blurb: 'Futuristic drag muscle with a glass roof and a supercharger through the hood. A brutal launch and long, lazy slides.' },
  // Volta (Joshua 12-13): electric. Top Accel for the tier, the biggest nitro tank, very little drift
  // (so nitro refills slowly). Car id 'volta' above is still the Tempo Lambda (renamed 12-13, id kept for saves).
  { id: 'dyna', make: 'volta', name: 'Dyna', tier: 1, stats: { top: 4, accel: 5, handle: 4, drift: 2, nitro: 7, brake: 3, offroad: 6 },
    blurb: 'An electric kei truck, first built from bricks by a student. Zippy off the line with a big battery for nitro.' },
  { id: 'watta', make: 'volta', name: 'Watta', tier: 2, stats: { top: 5, accel: 6, handle: 5, drift: 2, nitro: 8, brake: 5, offroad: 5 },
    blurb: 'A cute retro city hatch with round eyes. Instant shove and long nitro, but it will not slide.' },
  { id: 'ampera', make: 'volta', name: 'Ampera', tier: 3, stats: { top: 7, accel: 8, handle: 4, drift: 2, nitro: 9, brake: 6, offroad: 4 },
    blurb: 'A compact electric sports coupe with a curved roof and a short tail. Huge launch and a huge battery, heavy in the turns.' },
  { id: 'omega', make: 'volta', name: 'Omega', tier: 4, stats: { top: 8, accel: 9, handle: 6, drift: 2, nitro: 9, brake: 5, offroad: 6 },
    blurb: 'An electric hypercar with air tunnels through its tail. Brutal launch and the longest nitro in the game.' }
];
// Nitro (Joshua 12-26): a tank holds 240 points + 10 a stat point (250 at 1, 290 at 5, 340 at 10) and boosting burns 100 a second,
// so it lasts 2.5 s at 1, 2.9 s at 5 and 3.4 s at 10. Here 0.3 = 100 points.
// physics settings from a set of stats (base, or base + the player's upgrades)
function deriveCar(c, k) {
  const t = (k.drift - 1) / 9;
  Object.assign(c, {
    topSpeed: 1.01 * (1 - 0.015 * (10 - k.top)), accel: 1 - 0.04 * (10 - k.accel), hiTurn: 1 + 0.7 * (k.handle - 1) / 9,
    nitroGain: 1 + 0.06 * (k.drift - 5), nitroTank: 0.72 + 0.03 * k.nitro, nitroPower: 1 + 0.1 * (k.nitro - 1), idleGain: 1, fillTank: 1, brakePower: 1 + 0.06 * (k.brake - 6),
    dirtLoss: (STAT_MAX - k.offroad) * 0.1, grassLoss: 1 - 0.05 * (k.offroad - 1), dirtBoost: 0.015 * (k.offroad - 1),
    driftHold: 0.2 + 0.08 * (k.drift - 1) });    // seconds a handbrake slide holds before it starts to recover
  for (const [key, [mesa, peg]] of Object.entries(DRIFT_ENDS)) c[key] = mesa + (peg - mesa) * t;
  return c;
}
for (const c of CAR_TYPES) {
  const k = c.stats, r = TIER_RULES[c.tier];
  if (piOf(k) !== r.pi) console.warn(c.name + ' has PI ' + piOf(k) + ', not ' + r.pi);
  for (const [key] of STAT_KEYS) if (k[key] > (key === 'top' || key === 'accel' ? r.fast : r.cap) || k[key] < 1) console.warn(c.name + ' ' + key + ' breaks the tier ' + c.tier + ' caps');
  c.base = Object.assign({}, k);              // factory stats; c.stats becomes base + upgrades (applyUpgrades)
  Object.assign(c, { design: c.id, makeName: MAKES.find(m => m.id === c.make).name });
  deriveCar(c, k);
}
// Track Test drives the Testca (Joshua 12-13), a test-only car: Speed 10, Accel 10, Handling 3, Braking 4
// (drift and nitro left as before; Track Test has no nitro). Was the old Pegasus (Handling 1, Braking 6).
// Old note: Track Test always drove the old Pegasus (Speed 10, Accel 10, Handling 1, Drift 10, Nitro 5,
// stock brakes), so recorded lines and the Hard AI target stay comparable with earlier laps.
const TEST_STATS = { top: 10, accel: 10, handle: 3, drift: 10, nitro: 5, brake: 4, offroad: 10 };
const BUILT_CARS = CAR_TYPES.filter(c => !c.soon);

