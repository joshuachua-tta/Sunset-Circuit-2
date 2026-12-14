// ---------------------------------------------------------------- rival drivers
// Rivals drive like real cars: they have a heading and a speed, and steer
// towards a point a little way ahead on the racing line (the "pure pursuit"
// method). That makes them turn in, clip the apex and run out wide, and get
// pushed off line by bumps, instead of sliding along a rail.
// Backmarker help (Joshua 12-04): when you fall more than 50 m behind the last rival in a race,
// every rival slows 1% for each 20 m past that, down to 50% at most, until you catch up.
let backmarker = 1;
function backmarkerFactor() {
  if (mode !== 'race' || state !== 'race' || player.finish != null) return 1;
  let last = Infinity;
  for (const c of cars) if (!c.isPlayer && c.finish == null) last = Math.min(last, c.prog);
  if (last === Infinity) return 1;
  const gap = (last - player.prog) * SEG;
  return gap > 50 ? Math.max(0.5, 1 - 0.01 * (gap - 50) / 20) : 1;
}
function updateRival(car, dt) {
  const moving = state === 'race' || state === 'finished';
  if (!moving) { car.speed = 0; return; }                       // parked on the grid until green

  // where am I on the track?
  let best = 1e9, bestI = car.idx;
  for (let k = -12; k <= 12; k++) {
    const i = wrap(car.idx + k), d2 = (car.x - PX[i]) ** 2 + (car.z - PZ[i]) ** 2;
    if (d2 < best) { best = d2; bestI = i; }
  }
  car.prog += loopDelta(bestI - car.idx);
  car.idx = bestI;
  car.d = (car.x - PX[bestI]) * NX[bestI] + (car.z - PZ[bestI]) * NZ[bestI];
  const i = bestI;

  // how fast: the speed plan for the corner ahead, scaled by this car's pace
  let target;
  if (car.finish != null || state === 'finished') target = Math.min(CRUISE_SPEED, LIMIT[wrap(i + 3)]);   // cool-down laps at 80 km/h, slower only where a corner needs it (Joshua 12-14, was 50)
  else {
    const gapToPlayer = (player.prog - car.prog) * SEG;          // + means the player is ahead
    const push = car.pace + clamp(gapToPlayer / 500, -0.04, 0.04);
    const cap = AI_VMAX * car.pace * speedScale();   // no longer tied to your car's top speed
    const bias = (car.bias || 1) + (car.wander && car.wander.a ? 0.012 * Math.sin(raceTime * 0.11 + car.wander.p3) : 0);   // braver some laps, careful others
    target = Math.min(cap, LIMIT[wrap(i + 3)] * push * bias) * AI_SPEED[difficulty] * backmarker;
  }

  // where to aim: the racing line ahead. Cars spread across the road on the
  // straights but all squeeze onto the line through the corners.
  const look = 7 + Math.abs(car.speed) * 0.32;                   // metres ahead
  const j = wrap(i + Math.round(look / SEG));
  const cornerness = clamp(1 - LIMIT[j] / (AI_VMAX * speedScale()), 0, 1);
  const straight = 1 - Math.min(1, cornerness * 3);
  const s = car.prog * SEG, w = car.wander || { a: 0 };
  const wander = w.a ? w.a * (0.6 * Math.sin(s * w.w1 + w.p1) + 0.4 * Math.sin(s * w.w2 + w.p2)) : 0;
  let aimD = LINE[j] + car.spread * straight + wander * (0.4 + 0.6 * straight);   // drifts across the road, less so mid-corner
  const edge = RW[i] - 1.7;            // passing moves stay 1.7 m inside the edge too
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
  if (wasPassing && car.passTime <= 0) car.passCool = 2.5;
  car.passCool = Math.max(0, (car.passCool || 0) - dt);
  const gapNeeded = 6 + car.speed * 0.25;                       // metres: about a quarter-second gap
  let ahead1 = null, ahead1Gap = 1e9;
  for (const o of cars) {
    if (o === car || mode === 'test') continue;   // the test car ignores you
    const along = loopDelta(o.prog - car.prog) * SEG, side = o.d - car.d;
    if (along > -4.5 && along < 4.5 && Math.abs(side) < 2.4) {
      // alongside: never steer into it
      if (side > 0) aimD = Math.min(aimD, o.d - 2.4); else aimD = Math.max(aimD, o.d + 2.4);
    }
    if (along > 0 && along < 30 && Math.abs(side) < 2.2 && along < ahead1Gap) { ahead1 = o; ahead1Gap = along; }
  }
  const sideClear = d => {
    if (Math.abs(d) > edge) return false;
    for (const o of cars) {
      if (o === car) continue;
      const along = loopDelta(o.prog - car.prog) * SEG;
      if (along > -8 && along < 20 && Math.abs(o.d - d) < 2.6) return false;
    }
    return true;
  };
  if (ahead1 && ahead1Gap < 14 && ahead1.speed < car.speed - 0.5 && car.passTime <= 0 && car.passCool <= 0) {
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
  const off = aimD - LINE[j];
  if (car.aimOff === undefined) car.aimOff = off;
  car.aimOff += clamp(off - car.aimOff, -3.5 * dt, 3.5 * dt);
  aimD = LINE[j] + car.aimOff;
  if (car.dodgeT > 0) {                       // swerving away after a knock from you
    car.dodgeT -= dt;
    aimD += car.dodge * smooth01(car.dodgeT / 0.8);
  }
  aimD = clamp(aimD, -edge, edge);
  const ax = PX[j] + NX[j] * aimD, az = PZ[j] + NZ[j] * aimD;

  if (car.speed < target) car.speed = Math.min(target, car.speed + ((15 * (1 - car.speed / (72 * speedScale())) + 2) * speedScale()) * dt);
  else car.speed = Math.max(target, car.speed - 34 * Math.max(1, aiBoost() * GRIP) * dt);
  car.lightMode = car.speed > target + 0.8 && car.speed > 3 ? 1 : 0;   // brake lights while slowing for a corner

  // steer: turn rate needed to arc onto the aim point, limited by grip
  let err = Math.atan2(ax - car.x, az - car.z) - car.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  const dist = Math.max(4, Math.hypot(ax - car.x, az - car.z));
  const v = Math.max(car.speed, 3);
  const maxYaw = AI_STEER * aiBoost() / v;                                  // Pony-level cornering for every rival
  const wantYaw = clamp(2 * Math.sin(err) / dist * v, -maxYaw, maxYaw);
  car.yawRate += (wantYaw - car.yawRate) * Math.min(1, 10 * dt);     // hands on the wheel take a moment
  car.heading += car.yawRate * dt;
  car.x += Math.sin(car.heading) * car.speed * dt;
  car.z += Math.cos(car.heading) * car.speed * dt;
  if (car.kx || car.kz) {                       // a sideways shove from you, fading out
    car.x += car.kx * dt; car.z += car.kz * dt;
    const fade = Math.exp(-3 * dt);
    car.kx *= fade; car.kz *= fade;
    if (Math.abs(car.kx) + Math.abs(car.kz) < 0.05) car.kx = car.kz = 0;
  }

  // the barriers stop them too
  const dd = (car.x - PX[i]) * NX[i] + (car.z - PZ[i]) * NZ[i], limit = wallAt(i) - 1.3;
  const hitWall = Math.abs(dd) > limit;
  if (hitWall && !car.inWall) car.wallHits = (car.wallHits || 0) + 1;
  car.inWall = hitWall;
  if (hitWall) {
    const sgn = Math.sign(dd), over = Math.abs(dd) - limit;
    car.x -= NX[i] * sgn * over; car.z -= NZ[i] * sgn * over;
    car.speed *= 1 - Math.min(0.3, over * 0.1);
  }

  // height and slope
  const along = clamp(((car.x - PX[i]) * TX[i] + (car.z - PZ[i]) * TZ[i]) / SEG, -1, 1);
  if (RALLY) {
    // rally: rivals fly off jumps too (height only; their driving is unchanged)
    const nb = along >= 0 ? wrap(i + 1) : wrap(i - 1), a = Math.abs(along);
    const gy = lerp(H[i], H[nb], a) + lerp(BANK[i], BANK[nb], a) * ((car.x - PX[i]) * NX[i] + (car.z - PZ[i]) * NZ[i]);
    if (car.air) { car.vy -= GRAVITY * dt; car.y += car.vy * dt; if (car.y <= gy) { car.air = false; car.y = gy; } }
    else {
      const dd2 = (car.x - PX[i]) * NX[i] + (car.z - PZ[i]) * NZ[i];
      const ahead = tau => { const q = i + along + car.speed * tau / SEG, k0 = Math.floor(q), f = q - k0, i0 = wrap(k0), i1 = wrap(k0 + 1);
        return lerp(H[i0], H[i1], f) + lerp(BANK[i0], BANK[i1], f) * dd2; };
      const vyNow = (ahead(0.03) - gy) / 0.03;
      if (car.speed > 12 && vyNow > 0.5 && gy + vyNow * 0.15 - 0.5 * GRAVITY * 0.0225 - ahead(0.15) > 0.12) { car.air = true; car.vy = vyNow; car.y = gy; }
      else { car.vy = vyNow; car.y = gy; }
    }
    car.gyPrev = gy;
  }
  const nb = along >= 0 ? wrap(i + 1) : wrap(i - 1), bk = STEEP ? lerp(BANK[i], BANK[nb], Math.abs(along)) : BANK[i];   // steep banks blend (Twin Bowls)
  if (!RALLY) car.y = lerp(H[i], H[nb], Math.abs(along)) + bk * ((car.x - PX[i]) * NX[i] + (car.z - PZ[i]) * NZ[i]);
  car.bankRoll = Math.atan(bk * (Math.cos(car.heading) * NX[i] - Math.sin(car.heading) * NZ[i]));
  const facing = Math.sin(car.heading) * TX[i] + Math.cos(car.heading) * TZ[i];
  car.tilt = car.air ? lerp(car.tilt, -Math.atan2(car.vy, Math.max(8, car.speed)) * 0.6, Math.min(1, 4 * dt)) : -Math.atan((H[wrap(i + 1)] - H[wrap(i - 1)]) / (2 * SEG) * facing);

  // looks: front wheels turn, body leans out of the corner, tail steps out a touch
  const m = car.model, lateral = car.yawRate * car.speed;          // sideways acceleration
  car.steerAngle = lerp(car.steerAngle, clamp(Math.atan(car.yawRate / v * 2.7) * 1.6, -0.5, 0.5), Math.min(1, 12 * dt));
  car.roll = lerp(car.roll, cornerRoll(lateral), Math.min(1, 6 * dt));
  // Drifting for show: in tight, fast corners the tail swings out further and
  // the front wheels counter-steer. Lap pace is unchanged; it's only the look.
  if (car.driftStyle == null) car.driftStyle = 0.7 + ((car.phase || 0) * 7.3 % 1) * 0.6;
  // only in tight corners (radius under about 45 m), never on fast sweepers
  let tight = 0;
  for (let k = 0; k <= 8; k += 2) tight = Math.max(tight, CURVE[wrap(i + k)]);
  const wantDrift = tight > 1 / 45 && Math.abs(lateral) > 18 / car.driftStyle && car.speed > 14 ? 1 : 0;
  car.drift = clamp((car.drift || 0) + (wantDrift ? 3 : -1.6) * dt, 0, 1);
  const driftAng = Math.sign(lateral) * car.drift * car.drift * 0.3 * car.driftStyle;
  car.wob = 0;
  if (car.wobble > 0.002) {                    // a short twitch of the body after a knock
    car.wobT = (car.wobT || 0) + dt;
    car.wob = car.wobble * Math.sin(car.wobT * 17);
    car.wobble *= Math.exp(-3.2 * dt);
  }
  car.slip = lerp(car.slip, clamp(lateral * 0.0035, -0.12, 0.12) + driftAng, Math.min(1, 5 * dt));
  // faint tyre smoke, only near you
  car.smokeT = (car.smokeT || 0) - dt;
  if (RALLY && gfx.dust && !car.air && car.speed > 12 && car.smokeT <= 0 && (car.x - player.x) ** 2 + (car.z - player.z) ** 2 < 90 * 90) {
    car.smokeT = car.drift > 0.5 ? 0.06 : 0.1;          // rally: a dust trail behind every rival near you
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    puff(car.x - fx * 1.6, car.y || 0, car.z - fz * 1.6, DUST, car.drift > 0.5 ? 1 : 0.6);
  } else if (car.drift > 0.5 && car.smokeT <= 0 && (car.x - player.x) ** 2 + (car.z - player.z) ** 2 < 120 * 120) {
    car.smokeT = 0.12;
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    puff(car.x - fx * 1.6, car.y || 0, car.z - fz * 1.6, GRIP < 1 ? 0xffffff : 0xfff0e6, 0.3);
  }
  placeModel(car);
  skidMarks(car, car.drift > 0.55 && (car.x - player.x) ** 2 + (car.z - player.z) ** 2 < 150 * 150);
  m.chassis.rotation.z = car.roll;
  m.steerers.forEach(s => { s.rotation.y = clamp(car.steerAngle - car.slip * 1.4, -0.6, 0.6); });
  m.wheels.forEach(w => { w.rotation.x += car.speed * dt / 0.4; });
  countLaps(car);
}

