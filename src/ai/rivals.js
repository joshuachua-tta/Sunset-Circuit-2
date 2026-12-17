// ---------------------------------------------------------------- rival drivers
// Rivals drive like real cars: they have a heading and a speed, and steer
// towards a point a little way ahead on the racing line (the "pure pursuit"
// method). That makes them turn in, clip the apex and run out wide, and get
// pushed off line by bumps, instead of sliding along a rail.
// Backmarker help (Joshua 12-04): when you fall more than 50 m behind the last rival in a race,
// every rival slows 1% for each 20 m past that, down to 50% at most, until you catch up.
let backmarker = 1;
function backmarkerFactor() {
  if (sunsetDuel || mode !== 'race' || state !== 'race' || player.finish != null) return 1;
  let last = Infinity;
  for (const c of cars) if (!c.isPlayer && c.finish == null) last = Math.min(last, c.prog);
  if (last === Infinity) return 1;
  const gap = (last - player.prog) * SEG;
  return gap > 50 ? Math.max(0.5, 1 - 0.01 * (gap - 50) / 20) : 1;
}
// Use factory specs for the field. Apex mirrors the selected build, including upgrades.
// Fuel is stored as a fraction, so the same flow fills and drains a smaller tank faster.
function rivalSpec(type, factory) {
  const spec = { ...type };
  if (factory) deriveCar(spec, type.base);
  spec.nitroTank *= .5;
  return spec;
}

// Corner entry speeds are driving advice only. Solve the player's steering
// equation for the speed at which this car can still follow the bend.
const planCache = new WeakMap();
function rivalPlan(spec) {
  // The wider duel line was tested flat out. Traffic can still demand braking.
  if (sunsetDuel) return LIMIT;
  if (!planCache.has(LIMIT)) planCache.set(LIMIT, new Map());
  const plans = planCache.get(LIMIT);
  const key = spec.hiTurn + '/' + spec.brakePower;
  if (plans.has(key)) return plans.get(key);
  const v = LIMIT.map((limit, i) => {
    const k = Math.max(CURVE[i], .00001), h = 24 * spec.hiTurn;
    const steer = looseAt(i) ? 1.65 : 2.52;
    return Math.min(limit, .5 * h * (Math.sqrt(1 + 4 * steer / (h * k)) - 1));
  });
  for (let n = 2 * SAMPLES - 1; n >= 0; n--) {
    const i = n % SAMPLES, j = wrap(i + 1);
    const step = Math.hypot(PX[i] + NX[i]*LINE[i] - PX[j] - NX[j]*LINE[j],
      PZ[i] + NZ[i]*LINE[i] - PZ[j] - NZ[j]*LINE[j]);
    v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * 29 * spec.brakePower * gripAt(i) * step));
  }
  plans.set(key, v);
  return v;
}

// Line is the fraction of the ideal lateral offset. Gap and cooldown are seconds.
const RIVAL_STYLE = {
  Easy:   { line: .25, gap: .40, cooldown: 5,   straight: .75, closing: 3,   boostTurn: .25 },
  Medium: { line: .75, gap: .32, cooldown: 3.5, straight: .45, closing: 1.5, boostTurn: .45 },
  Hard:   { line: 1,   gap: .25, cooldown: 2.5, straight: 0,   closing: .5,  boostTurn: .65 }
};

function updateRival(car, dt) {
  if (state !== 'race' && state !== 'finished') return;
  locateVehicle(car);
  const i = car.idx, spec = car.spec, plan = car.plan;
  const speed = Math.max(0, car.speed);
  const cooling = car.finish != null || state === 'finished';
  const style = RIVAL_STYLE[mode === 'race' && !sunsetDuel ? difficulty : 'Hard'];
  const push = sunsetDuel || mode === 'test' ? 1 :
    Math.min(1, (car.pace + clamp((player.prog - car.prog) * SEG / 500, -.04, .04)) * car.bias * backmarker) * AI_SPEED[difficulty];
  const at = wrap(i + Math.round((2 + speed * .1) / SEG));
  let target = cooling ? Math.min(CRUISE_SPEED, plan[at]) : plan[at] * push;

  // where to aim: the racing line ahead. Cars spread across the road on the
  // straights but all squeeze onto the line through the corners.
  const look = sunsetDuel ? 7 + speed * .37 : 8 + speed * (.36 + .06 * looseAt(i));                   // metres ahead
  const j = wrap(i + Math.round(look / SEG));
  const cornerness = clamp(1 - plan[j] / (AI_VMAX * speedScale()), 0, 1);
  const straight = 1 - Math.min(1, cornerness * 3);
  const s = car.prog * SEG, w = car.wander || { a: 0 };
  const wander = w.a ? w.a * (0.6 * Math.sin(s * w.w1 + w.p1) + 0.4 * Math.sin(s * w.w2 + w.p2)) : 0;
  // Leave room for slide recovery on dirt and for the outside wall on narrow decks.
  const line = LINE[j] * style.line * (1 - .36 * looseAt(j)) * (wallAt(j) < RW[j] + 1 ? .9 : 1);
  let aimD = line + car.spread * straight + wander * (0.4 + 0.6 * straight);   // drifts across the road, less so mid-corner
  const dirt = looseAt(i);
  const edge = Math.min(RW[i], RW[j]) - 1.7 - 2 * dirt;
  const inside = sunsetDuel && Math.abs(BEND[j]) > .003 ? Math.sign(BEND[j]) : 0;
  let alongside = null;
  // Traffic. Rivals look at every car near them (you included):
  //  - a car close ahead in my lane: pick a side to pass, but only a side that
  //    is clear; if neither is, sit behind and match its speed
  //  - a car right beside me: keep a car's width away from it
  //  - a car ahead and close: brake in time instead of driving into it
  // Less swaying: rivals only pull out when really held up (closing on a
  // slower car), commit to that side for 3 s, then wait before trying again.
  // Side-by-side they only keep a car's width (2.4 m), not a lane apart.
  const wasPassing = (car.passTime || 0) > 0;
  car.passTime = Math.max(0, (car.passTime || 0) - dt);
  if (wasPassing && car.passTime <= 0) car.passCool = style.cooldown;
  car.passCool = Math.max(0, (car.passCool || 0) - dt);
  const gapNeeded = 6 + car.speed * style.gap;
  let ahead1 = null, ahead1Gap = 1e9;
  for (const o of cars) {
    if (o === car || mode === 'test') continue;   // the test car ignores you
    const along = loopDelta(o.prog - car.prog) * SEG, side = o.d - car.d;
    if (sunsetDuel && Math.abs(along) < 6 && Math.abs(side) < 5) alongside = o;
    if (along > -4.5 && along < 4.5 && Math.abs(side) < 2.4) {
      // alongside: never steer into it
      if (side > 0) aimD = Math.min(aimD, o.d - 2.4); else aimD = Math.max(aimD, o.d + 2.4);
    }
    if (along > 0 && along < 30 && Math.abs(side) < 2.2 && along < ahead1Gap) { ahead1 = o; ahead1Gap = along; }
  }
  const sideClear = d => {
    if (Math.abs(d) > edge || inside * d > RW[j] - 5.8) return false;
    for (const o of cars) {
      if (o === car) continue;
      const along = loopDelta(o.prog - car.prog) * SEG;
      if (along > -8 && along < 20 && Math.abs(o.d - d) < 2.6) return false;
    }
    return true;
  };
  // Do not start a lane change into a dirt hairpin.
  const passRoom = !dirt || (plan[j] > 38 && Math.abs(car.slideV) < 4);
  if (passRoom && straight >= style.straight && ahead1 && ahead1Gap < 14 && ahead1.speed < car.speed - style.closing && car.passTime <= 0 && car.passCool <= 0) {
    const pref = car.d >= ahead1.d ? 1 : -1;
    const left = ahead1.d + pref * 2.8, right = ahead1.d - pref * 2.8;
    if (sideClear(left)) { car.passD = left; car.passTime = 3; }
    else if (sideClear(right)) { car.passD = right; car.passTime = 3; }
  }
  if (car.passTime > 0) aimD = lerp(aimD, car.passD, Math.min(1, car.passTime));
  if (ahead1 && ahead1Gap < gapNeeded && Math.abs(ahead1.d - aimD) < 2.2) {
    // still stuck behind: hold station a little slower than the car in front
    const close = ahead1Gap < 5 ? 2 : 0.5;
    target = Math.min(target, Math.max(3, ahead1.speed - close));
  }
  // the offset from the racing line slides at most 3.5 m/s, so no twitchy lane hops
  const off = aimD - line;
  if (car.aimOff === undefined) car.aimOff = off;
  car.aimOff += clamp(off - car.aimOff, -3.5 * dt, 3.5 * dt);
  aimD = line + car.aimOff;
  if (car.dodgeT > 0) {                       // swerving away after a knock from you
    car.dodgeT -= dt;
    aimD += car.dodge * smooth01(car.dodgeT / 0.8);
  }
  if (alongside) {
    aimD = alongside.d > car.d ? Math.min(aimD, alongside.d - 3) : Math.max(aimD, alongside.d + 3);
  }
  if (inside && inside * aimD > RW[j] - 5.8) aimD = inside * (RW[j] - 5.8);
  aimD = clamp(aimD, -edge, edge);
  if (dirt && (Math.abs(car.aimOff) > 1 || Math.abs(car.d) > edge)) {
    target *= 1 - .14 * dirt;
  }
  const ax = PX[j] + NX[j] * aimD, az = PZ[j] + NZ[j] * aimD;

  // Convert a target point into steering input. Account for lateral slip
  // and the time it takes the front wheels to move, especially on dirt.
  const err = Math.atan2(ax - car.x, az - car.z) - car.heading;
  const dist = Math.max(4, Math.hypot(ax - car.x, az - car.z));
  const rate = 2.7 / (1 + speed / (24 * spec.hiTurn));
  const demand = 2 * Math.sin(err) * Math.max(speed, 10) / dist;
  const turn = clamp(-demand / rate / (1 + looseAt(i) * (1 - car.tyreGrip) * 2.4), -1, 1);
  const closing = ahead1 ? Math.max(0, speed - ahead1.speed) : 0;
  if (ahead1 && ahead1Gap < 5 + closing * .25 + closing * closing / (2 * 30 * spec.brakePower)) {
    target = Math.min(target, Math.max(3, ahead1.speed - .5));
  }
  const clearRoad = target >= plan[at] * push && plan[at] >= AI_VMAX * speedScale() - .01 && !ahead1 && !cooling;
  // Use a brief pull on tight turn-in, then let the common tyre model
  // recover. Avoid initiating a slide or firing boost while side by side.
  const attacking = sunsetDuel && clearRoad && !alongside && !car.inWall;
  if (attacking && speed > 55 && Math.abs(turn) > .96 && !car.handWas && car.tyreGrip > .95) car.tap = .05;
  const hand = attacking && car.tap > 0;
  car.tap = hand ? Math.max(0, car.tap - dt) : 0;
  const boost = mode !== 'test' && clearRoad && Math.abs(turn) < (sunsetDuel ? .6 : style.boostTurn) && !car.inWall && !car.nitroLock && (car.nitroOn || car.nitro >= NITRO_MIN) &&
    (sunsetDuel ? attacking && (car.nitroOn || car.nitro >= (speed < 25 ? NITRO_MIN : .46)) : speed > 20 && (car.nitroOn || car.nitro >= .68));
  // Let overspeed decay naturally after a burst instead of applying the
  // brakes on a clear straight. Never boost through an earlier braking point.
  if (clearRoad) {
    if (boost) target = VMAX_NITRO * spec.topSpeed * speedScale() * push;
    else if (speed > VMAX * spec.topSpeed * speedScale()) target = speed + 2;
  }
  const gas = attacking ? 1 : clamp((target - speed + .5) / 2, 0, 1);
  const brake = attacking ? 0 : clamp((speed - target - .75) / 3, 0, 1);
  driveVehicle(car, spec, dt, gas, brake, turn, hand, boost);
  if (car.model) {
    const m = car.model;
    for (const f of m.flames) f.visible = car.nitroOn;
    m.steerers.forEach(s => { s.rotation.y = -car.steer * .42; });
    m.wheels.forEach(w => { w.rotation.x += car.speed * dt / .4; });
    m.chassis.rotation.z = cornerRoll(car.latA);
    m.chassis.rotation.x = -car.pitch;
    placeModel(car);
    skidMarks(car, car.drifting);
  }
  countLaps(car);
}
