// ---------------------------------------------------------------- driving help on Easy and Medium
// Joshua 01-02: a gentle steering and braking assist with one switch in Settings (Driving help). Steering works on Easy and,
// lighter, on Medium; braking only on Easy; races only, so Hard, Time Trial and the leaderboards never see it.
// Steering, key let go: a small turn back towards the road when the car is heading for the edge, never as strong as full lock.
// Steering, key held too long (new drivers turn too much and don't release): once the nose points past the road ahead and the
// car is heading for the inside, the held turn gets weaker. It never turns against the player, full lock still works into every
// bend, and the handbrake or a slide switches it off. The steering itself is untouched (Joshua: no eased turning).
// Braking: slows the car for the bend ahead, even with the accelerator held, a little more than a good driver would.
const HELP = { Easy: { nudge: 0.5, ease: 0.75, brake: true }, Medium: { nudge: 0.25, ease: 0.45, brake: false } };   // shares of full lock
const HELP_LOOK = 0.75;                                  // how far ahead it looks, in seconds
const HELP_SPEED = 0.94;                                 // it aims for this share of the speed the bend allows
let driveHelp = store.get('driveHelp') !== '0', helpTurn = 0;
function setDriveHelp(on) { driveHelp = on; store.set('driveHelp', on ? '1' : '0'); }
// Where the car will be in t seconds if nothing changes: d = metres from the middle of the road, w = half the road's width
// there, turn = the way to steer back (+1 right, -1 left)
function roadAhead(t) {
  const p = player, x = p.x + p.vx * t, z = p.z + p.vz * t;
  let i = p.idx, best = 1e9;
  const n = Math.ceil(Math.hypot(p.vx, p.vz) * t / SEG) + 4;
  for (let k = -n; k <= n; k++) {
    const j = wrap(p.idx + k), q = (x - PX[j]) ** 2 + (z - PZ[j]) ** 2;
    if (q < best) { best = q; i = j; }
  }
  const d = (x - PX[i]) * NX[i] + (z - PZ[i]) * NZ[i], right = -Math.cos(p.heading) * NX[i] + Math.sin(p.heading) * NZ[i];
  return { d, w: RW[i], turn: d * right > 0 ? -1 : 1 };
}
// What the driver does, in; what the car gets, out
function helpDriver(dt, input) {
  const p = player, help = HELP[difficulty], on = driveHelp && help && mode === 'race' && !sunsetDuel && !input.hand && p.speed > 8 && Math.abs(p.d) <= RW[p.idx] + KERB;
  let nudge = 0, keep = 1;
  if (on && coachTaught('steer')) {
    const a = roadAhead(HELP_LOOK);
    nudge = a.turn * help.nudge * smooth01((Math.abs(a.d) / a.w - 0.5) / 0.45);
    if (input.turn * nudge < 0) nudge = helpTurn = 0;
    if (input.turn && (p.tyreGrip ?? 1) > 0.9) {              // not in a handbrake or dirt slide
      const way = Math.sign(input.turn), side = -a.turn * way * Math.abs(a.d) / a.w;     // side: + when heading for the edge it turns to
      keep = 1 - help.ease * smooth01((-noseLeft(way) + 0.1) / 0.2) * smooth01((side + 0.3) / 0.5);
    }
  }
  helpTurn = input.hand ? 0 : helpTurn + (nudge - helpTurn) * Math.min(1, 10 * dt);
  const out = { ...input, turn: clamp(input.turn * keep + helpTurn, -1, 1) };
  if (on && help.brake && coachTaught('brake')) {
    const plan = raceLinePlan(), over = p.speed / (HELP_SPEED * plan[wrap(p.idx + Math.round(p.speed * 0.2 / SEG))]) - 1;
    if (over > 0) { out.gas *= 1 - Math.min(1, over * 12); out.brake = Math.max(out.brake, clamp(over * 5, 0, 0.7)); }
  }
  return out;
}
