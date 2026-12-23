// ---------------------------------------------------------------- rival drivers
// Rivals drive like real cars: they have a heading and a speed, and steer
// towards a point a little way ahead on the racing line (the "pure pursuit"
// method). That makes them turn in, clip the apex and run out wide, and get
// pushed off line by bumps, instead of sliding along a rail.
// Only beginners get a small reduction when the entire field has pulled away.
let backmarker = 1;
function backmarkerFactor() {
  if (difficulty === 'Hard' || sunsetDuel || mode !== 'race' || state !== 'race' || player.finish != null) return 1;
  let last = Infinity;
  for (const c of cars) if (!c.isPlayer && c.finish == null) last = Math.min(last, c.prog);
  if (last === Infinity) return 1;
  const gap = (last - player.prog) * SEG;
  return 1 - (difficulty === 'Easy' ? .08 : .04) * smooth01((gap - 80) / 180);
}
// Time the first AI through each segment. Keep the player out of the
// reference so upgrades and player pace never change the leader's speed.
let packFront = -Infinity;
const packSplits = [];
function updatePackGaps() {
  if (mode !== 'race' || state !== 'race' || sunsetDuel) return;
  let front = -Infinity;
  for (const c of cars) if (!c.isPlayer && c.finish == null) front = Math.max(front, Math.floor(c.prog));
  if (!Number.isFinite(front)) return;
  if (!Number.isFinite(packFront)) packFront = front - 1;
  while (packFront < front) packSplits[wrap(++packFront)] = raceTime;
  for (const c of cars) {
    if (c.isPlayer || c.finish != null) continue;
    const at = Math.floor(c.prog);
    c.behind = at >= front ? 0 : front - at >= SAMPLES ? 16 : raceTime - (packSplits[wrap(at)] || 0);
  }
  spacePack();
}
// Open the field up so players can overtake one car at a time (Joshua 12-23).
// Early in the race the front cars push harder on the straights, most at the
// very front, until the gaps are open or the opening stretch is over. Behind them, a car closer
// than `gap` seconds to the rival in front holds back, up to `ease` at the
// back of the field. With the gaps open everyone drives their normal pace.
// boost and ease are shares of speed, until is a share of the race distance.
const SPACING = {
  Easy:   { gap: 1.4, boost: 0,   ease: .12, until: .25 },   // no head start: first place must stay in reach
  Medium: { gap: 1.0, boost: .05, ease: .16, until: .3 },
  Hard:   { gap: .9,  boost: .06, ease: .18, until: .3 }
};
const FLOW_RATE = .06;                    // change in pace per second, too gentle to see
let packTime = 0;
function spacePack() {
  const dt = clamp(raceTime - packTime, 0, .05), { gap, boost, ease, until } = SPACING[difficulty];
  packTime = raceTime;
  const field = cars.filter(c => !c.isPlayer && c.finish == null).sort((a, b) => b.prog - a.prog);
  const last = field.length - 1, race = raceLaps(TRACK) * SAMPLES;
  const lead = field[0].behind;           // not 0 once the first cars have finished
  const spread = last ? (field[last].behind - lead) / (gap * last) : 1;
  field.forEach((c, k) => {
    const front = last ? 1 - k / last : 1;
    const ahead = k ? c.behind - field[k-1].behind : gap;
    const after = k < last ? field[k+1].behind - c.behind : gap;
    const early = 1 - smooth01((c.prog / race - until) / .15);
    const tight = Math.max(smooth01((1 - after / gap) * 2.5), smooth01((1 - spread) * 3.3));
    const hold = smooth01((1 - ahead / gap) * 2);
    const want = boost * front * early * tight - (raceTime > 2 ? ease * Math.sqrt(1 - front) * hold : 0);
    c.flow = (c.flow || 0) + clamp(want - (c.flow || 0), -FLOW_RATE * dt, FLOW_RATE * dt);
    // Stragglers get help only for time lost beyond the intended gaps.
    // Blend into each 2% acceleration / 1% grip step over one second.
    const lost = c.behind - lead - gap * k;
    c.recovery = smooth01(lost-1) + smooth01(lost-4) + smooth01(lost-9) + smooth01(lost-14);
  });
}
// Race models are visual choices. Keep the player's garage and tier caps
// separate from the fixed performance target for each difficulty.
const RIVAL_STATS = {
  Easy:   { top: 4, accel: 4, handle: 5, drift: 5, nitro: 5, brake: 5, offroad: 4 },  // 54 PI
  Medium: { top: 6, accel: 6, handle: 6, drift: 5, nitro: 6, brake: 6, offroad: 6 },  // 71 PI
  Hard:   { top: 7, accel: 7, handle: 8, drift: 7, nitro: 7, brake: 8, offroad: 8 },  // 88 PI
  Apex:   { top: 9, accel: 9, handle: 9, drift: 9, nitro: 9, brake: 10, offroad: 10 }  // 110 PI
};
function rivalSpec(type, testLevel = null) {
  const spec = { ...type };
  if (testLevel) {
    spec.testLevel = testLevel;
    spec.stats = { ...RIVAL_STATS[testLevel] };
    deriveCar(spec, spec.stats);
    if (testLevel === 'Hard') spec.nitroTank *= .5;
    return spec;
  }
  if (mode === 'race' && (!sunsetDuel || sunsetDuel.apex)) {
    spec.stats = { ...RIVAL_STATS[sunsetDuel?.apex ? 'Apex' : difficulty] };
    deriveCar(spec, spec.stats);
    // Prefer handbrake taps on the linked Veil Falls hairpins using standard tyre physics.
    if (sunsetDuel?.apex && TRACK.id === 'veil' && learned?.t === HARD_LINES.veil.t) {
      spec.tapCost = -3;
    }
  }
  // Only the unlocked biome duel matches the player’s full tank capacity.
  if (!sunsetDuel?.apex) spec.nitroTank *= .5;
  return spec;
}

// Corner entry speeds are driving advice only. Solve the player's steering
// equation for the speed at which this car can still follow the bend.
const planCache = new WeakMap();
function rivalPlan(spec, recorded = false) {
  // The wider duel line was tested flat out. Traffic can still demand braking.
  if (sunsetDuel && !sunsetDuel.apex) return LIMIT;
  if (!planCache.has(LIMIT)) planCache.set(LIMIT, new Map());
  const plans = planCache.get(LIMIT);
  // On untaught layouts Apex carries more speed into bends. Apply this
  // before the braking pass so it still has to stop with the same brakes.
  const attack = (sunsetDuel?.apex || spec.testLevel === 'Apex') && !learned?.s;
  const key = recorded + "/" + !!attack + "/" + spec.hiTurn + '/' + spec.brakePower;
  if (plans.has(key)) return plans.get(key);
  // A clean Track Test trace includes normalised speed. Use it to forecast
  // corner exits, with a separate braking pass for each car.
  const v = LIMIT.map((limit, i) => {
    const k = Math.max(CURVE[i], .00001), h = 24 * spec.hiTurn;
    if (recorded) return Math.min(learned.v[i]*speedScale()*1.06, .5*h*(Math.sqrt(1 + 20/(h*k))-1));
    const steer = looseAt(i) ? 1.65 : 2.52;
    const corner = Math.min(limit, .5 * h * (Math.sqrt(1 + 4 * steer / (h * k)) - 1));
    return attack ? Math.min(AI_VMAX * speedScale(), corner * 1.04) : corner;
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

// Line is the fraction of the ideal lateral offset. Gap is in seconds.
const RIVAL_STYLE = {
  Easy:   { line: .25, gap: .40, boostTurn: .25 },
  Medium: { line: .75, gap: .32, boostTurn: .45 },
  Hard:   { line: 1,   gap: .25, boostTurn: .6 }
};

// Aim from the actual direction of travel as well as the nose during a slide.
// Find a sustained turn (about eight degrees over 30 m), ignoring small kinks.
// Use unwrapped progress so cars behind the stripe approach the same turn.
function gridLaunch(prog, d) {
  const span = Math.max(1, Math.round(30 / SEG));
  const start = Math.max(0, Math.round(prog));
  let i = start;
  for (; i < start + SAMPLES; i++) {
    const a = wrap(i), b = wrap(i + span);
    if (TX[a]*TX[b] + TZ[a]*TZ[b] < .99027) break;
  }
  const corner = i * SEG + 15;
  const from = Math.max(prog * SEG + 20, corner - 75);
  return { d, from, to: Math.max(from + 55, corner + 10) };
}

function launchBlend(car, ahead = 0) {
  const g = car.launch;
  return g ? smooth01(((car.prog + ahead) * SEG - g.from) / (g.to - g.from)) : 1;
}

function previewTurn(c, spec, offset) {
  const i = c.idx, speed = Math.max(10, c.speed);
  const j = wrap(i + Math.round((4 + speed * .52) / SEG));
  const base = c.launch ? lerp(c.launch.d, LINE[j], launchBlend(c, loopDelta(j - i))) : LINE[j];
  const d = offset ? clamp(base + offset, 3 - RW[j], RW[j] - 3) : base;
  const ax = PX[j] + NX[j]*d - c.x, az = PZ[j] + NZ[j]*d - c.z;
  const slip = Math.atan2(c.vx*Math.cos(c.heading) - c.vz*Math.sin(c.heading), speed);
  const err = Math.atan2(ax, az) - c.heading - .55*slip;
  const rate = 2.7 / (1 + speed / (24*spec.hiTurn)) * (1 + looseAt(i)*(1-c.tyreGrip)*.4);
  return clamp(-3*Math.sin(err)*speed / (Math.max(5, Math.hypot(ax, az))*rate) - .5*c.steer, -1, 1);
}

// Each option is [steering correction, brake, handbrake]. Forecast about 1.2 s on a
// detached copy using the same tyres, steering lag and brakes as the real car.
const RIVAL_INPUTS = [[0,0,0],[-.29,0,0],[.29,0,0],[-.7,0,0],[.7,0,0],[-1.3,0,0],[1.3,0,0],
  [0,1,0],[-.65,1,0],[.65,1,0],[0,0,1],[-.6,0,1],[.6,0,1]];
const STRAIGHT_INPUTS = [RIVAL_INPUTS[0], RIVAL_INPUTS[1], RIVAL_INPUTS[2], RIVAL_INPUTS[7]];
const MIXED_INPUTS = [...RIVAL_INPUTS, [-1.5,1,0], [1.5,1,0]];
// Planned hairpin drifts, from Joshua's laps: lift, pull the handbrake while still
// braking, turn with the throttle off, then accelerate once the car points at the exit.
// Only a car arriving at speed may lift. A slow one (grid start, traffic, a knock)
// drives normally, or it would coast to a stop and block the road.
function driftZone(c, drifts) {
  return drifts?.find(([lift, , power]) => c.idx >= lift && c.idx < power &&
    c.speed > .6 * learned.v[c.idx] * speedScale());
}
function driftPedals(c, zone, dt) {
  if (c.pulled !== zone[1] && c.idx >= zone[1] && c.tyreGrip > .9) { c.pulled = zone[1]; c.pullTime = .1; }
  const hand = c.pullTime > 0 && !looseAt(c.idx);
  c.pullTime = Math.max(0, (c.pullTime || 0) - dt);
  return { hand, brake: clamp((c.speed - learned.v[c.idx] * speedScale() * zone[3]) / 3, 0, 1) };
}
function previewRival(c, spec, offset, hints, room = 0, drifts, stall = 0) {
  const mixed = RALLY || TRACK.hybrid;
  const forecast = rivalPlan(spec, true);
  // On flowing medium circuits forecast partial throttle through linked bends.
  const gas = ((mode === 'race' && !sunsetDuel) || spec.testLevel === 'Hard') && TRACK.base.level === 'Medium' ? .67 : 1;
  const step = mixed ? .04 : .05;
  let best = Infinity, choice;
  const steer = previewTurn(c, spec, offset);
  const entry = hints?.find(([start, end]) => c.idx >= start && c.idx < end);
  const tapCost = spec.tapCost ?? entry?.[2] ?? (!mixed && c.speed > 36 && Math.abs(steer) > .78 ? -1.2 : .25);
  // Skip extreme steering trials for small lane corrections on open road.
  const inputs = mixed ? MIXED_INPUTS : offset && Math.abs(steer) < .28 ? STRAIGHT_INPUTS : RIVAL_INPUTS;
  const drifting = driftZone(c, drifts);
  // A car knocked to a crawl on a fast stretch must get going again, not sit there braking.
  if (c.speed < .3*forecast[c.idx]) stall = Math.max(stall, 4);
  for (const [delta, brake, hand] of inputs) {
    if (drifting && hand) continue;
    if (hand && (looseAt(c.idx) || c.tyreGrip < .95 || Math.abs(steer) < (mixed ? .7 : .4))) continue;
    const start = clamp(steer + delta, -1, 1);
    if (delta && start === steer) continue;
    // stall: extra cost of braking when already well under the planned speed, so a slip
    // on the dirt doesn't end in a crawl (Apex on Corkscrew Ridge).
    let cost = .5*delta*delta + brake*1.45 + hand*tapCost + (brake && c.speed < .75*forecast[c.idx] ? stall : 0);
    const p = { ...c, model: null, forecastOf: c };
    for (let n = 0; n < (mixed ? 30 : 23); n++) {
      const turn = n < 5 ? start : previewTurn(p, spec, offset);
      const b = n < (mixed ? 8 : 6) ? brake : clamp((p.speed - forecast[wrap(p.idx+2)] - 1)/4, 0, 1);
      const zone = driftZone(p, drifts);
      const plan = zone && driftPedals(p, zone, step);
      driveVehicle(p, spec, step, plan ? 0 : (1-b)*gas, plan ? Math.max(plan.brake, n < 6 ? brake : 0) : b, turn, plan ? plan.hand : hand && n === 0, false);
      locateVehicle(p);
      const i = p.idx, e = p.d - (p.launch ? lerp(p.launch.d, LINE[i], launchBlend(p)) : LINE[i]) - offset;
      const risk = Math.max(0, Math.abs(p.d) - Math.min(wallAt(i)-(mixed ? 4.3 : 3.8), RW[i]-(mixed ? 1.8 : 1.4)) - room);
      // Penalise forecasts that stray more than 1.4 m from the intended path.
      cost += looseAt(i)*.002*Math.max(0, p.speed-forecast[i]-5)**2 + .007*e*e
        + .22*Math.max(0, Math.abs(e)-1.4)**2 + 8*risk*risk + (p.inWall ? 500 : 0);
      if (cost > best + 24) break;
    }
    cost -= (p.speed - c.speed)*(mixed ? .48 : .56);
    if (cost < best) { best = cost; choice = { turn: start, brake, hand }; }
  }
  return choice;
}

const BRAKE_LIGHT_HOLD = .15;            // seconds a rival's brake light stays on after it stops braking (Joshua 12-24)
function updateRival(car, dt) {
  const apex = sunsetDuel?.apex || car.spec.testLevel === 'Apex';
  const classic = sunsetDuel && !apex;
  if (state !== 'race' && state !== 'finished') return;
  locateVehicle(car);
  const i = car.idx, spec = car.spec, plan = car.plan;
  const speed = Math.max(0, car.speed);
  // Rivals keep racing after the finish line, theirs or yours (Joshua 12-23). Only the gap keeping
  // of spacePack fades out. The race clock stops when you finish, so forecasts run on their own time.
  if (car.finish != null || state === 'finished') car.flow = (car.flow || 0) - clamp(car.flow || 0, -FLOW_RATE * dt, FLOW_RATE * dt);
  car.extraTime = state === 'finished' ? (car.extraTime || 0) + dt : 0;
  const now = raceTime + car.extraTime;
  const flow = 1 + (car.flow || 0);       // pace set by spacePack to open the gaps
  const style = RIVAL_STYLE[mode === 'race' && !sunsetDuel ? difficulty : 'Hard'];
  const at = wrap(i + Math.round((2 + speed * .1) / SEG));
  const pack = (mode === 'race' && !sunsetDuel) || spec.testLevel === 'Hard';
  // Match Apex on open straights. Driver variation and the Hard handicap
  // fade in as the braking plan drops below cruising speed.
  const bend = pack && difficulty === 'Hard' ? smooth01((1 - plan[at] / (AI_VMAX * speedScale())) * 10) : 1;
  // Keep at least 35% of the driver's pace difference even at full recovery.
  const chase = pack ? .65 * smooth01((car.recovery || 0) * .5) : 0;
  const pace = lerp(car.pace, 1, chase);
  const push = sunsetDuel || (mode === 'test' && !pack) ? 1 :
    lerp(1, pace * backmarker * AI_SPEED[difficulty], bend);
  const cornerPace = pack && car.pace < 1 ? lerp(car.bias, 1, smooth01(plan[at] / (AI_VMAX * speedScale()))) : 1;
  let target = plan[at] * push * cornerPace;

  // where to aim: the racing line ahead. Cars spread across the road on the
  // straights but all squeeze onto the line through the corners.
  // On Forest dirt, a distant target cuts across tight bends. Follow the
  // line more closely at Medium pace while keeping room for traffic.
  const mediumDirt = pack && difficulty === 'Medium' && (TRACK.base.id === 'ridge' || TRACK.base.id === 'kiln');
  const look = classic ? 7 + speed * .37 : 8 + speed * (.36 + (mediumDirt ? -.10 : .06) * looseAt(i));                   // metres ahead
  const j = wrap(i + Math.round(look / SEG));
  const cornerness = clamp(1 - plan[j] / (AI_VMAX * speedScale()), 0, 1);
  const straight = 1 - Math.min(1, cornerness * 3);
  const s = car.prog * SEG, w = car.wander || { a: 0 };
  const wander = w.a ? w.a * (0.6 * Math.sin(s * w.w1 + w.p1) + 0.4 * Math.sin(s * w.w2 + w.p2)) : 0;
  // Leave room for slide recovery on dirt and for the outside wall on narrow decks.
  if (car.launch && s >= car.launch.to) car.launch = null;
  const blend = launchBlend(car, Math.round(look / SEG));
  const normal = LINE[j] * style.line * (1 - (mediumDirt ? .20 : .36) * looseAt(j)) * (wallAt(j) < RW[j] + 1 ? .9 : 1);
  const line = car.launch ? lerp(car.launch.d, normal, blend) : normal;
  // Stagger the approach and leave space at the apex, especially on open bends.
  const lane = pack ? lerp(dirtAt(j) ? .18 : .42, 1, straight) : straight;
  const hardPack = pack && difficulty === 'Hard';
  let aimD = line + blend * (car.spread * lane + wander * (0.4 + 0.6 * straight)) * (pack ? .32 : 1);
  const dirt = looseAt(i);
  const edge = Math.min(RW[i], RW[j]) - 1.7 - 2 * dirt;
  const inside = classic && Math.abs(BEND[j]) > .003 ? Math.sign(BEND[j]) : 0;
  let alongside = null;
  // Follow the nearest car in our lane. Make lateral room for existing
  // neighbours without pulling out to start an overtake.
  const preference = car.lanePref ?? .5;
  const preferred = lerp(8 + 5*preference, 15 + 6*preference, straight);
  const gapNeeded = hardPack ? lerp(5, preferred, smooth01(speed / 35)) :
    pack ? 5 + speed * style.gap * (.35 + .14*preference) : 6 + speed * style.gap;
  const horizon = pack ? clamp(15 + speed*.75, 30, 65) : 30;
  let leftRoom = edge, rightRoom = -edge;
  let closeSide = false;
  let ahead1 = null, ahead1Gap = 1e9, passing = false;
  for (const o of cars) {
    if (o === car || mode === 'test') continue;   // the test car ignores you
    const along = loopDelta(o.prog - car.prog) * SEG, side = o.d - car.d;
    if (Math.abs(along) < 9 && Math.abs(side) < 6) closeSide = true;
    // You cruise slowly after your finish: go round you instead of queueing behind.
    if (o.isPlayer && state === 'finished') {
      const closing = Math.max(0, speed - o.speed);
      if (along < -7 || along > 30 + closing * 3) { car.passSide = 0; continue; }
      // Your car follows the racing line, so aim beside the place where they will meet.
      const meet = Math.max(0, along) / Math.max(closing, 6), due = LINE[wrap(o.idx + Math.round(o.speed * Math.min(meet, 3) / SEG))] + .5 * (o.d - LINE[o.idx]);
      const od = lerp(o.d, due, smooth01(meet / 1.2));
      if (!car.passSide || (along > 25 && car.passSide * od > 1)) car.passSide = along < 12 && Math.abs(side) > 1.5 ? -Math.sign(side) : od > 0 ? -1 : 1;
      aimD = car.passSide > 0 ? Math.max(aimD, od + 4.8) : Math.min(aimD, od - 4.8);
      passing = true;
      if (along < 0 || Math.abs(side) > 2.6 || along > 10 + closing * .4 + closing * closing / (38 * spec.brakePower * gripAt(i))) continue;
    }
    if (pack && Math.abs(along) < (Math.abs(side) > 1.8 ? 8 : 6)) {
      if (side > 0) leftRoom = Math.min(leftRoom, o.d - 3);
      else rightRoom = Math.max(rightRoom, o.d + 3);
    }
    if (sunsetDuel && Math.abs(along) < 6 && Math.abs(side) < 5) alongside = o;
    if (along > -4.5 && along < 4.5 && Math.abs(side) < 2.4) {
      // alongside: never steer into it
      if (side > 0) aimD = Math.min(aimD, o.d - 2.4); else aimD = Math.max(aimD, o.d + 2.4);
    }
    if (along > 0 && along < horizon && Math.abs(side) < (pack ? 2.6 : 2.2) && along < ahead1Gap) { ahead1 = o; ahead1Gap = along; }
  }
  // Only recover on an open path. Do not push into slower traffic.
  const spaceAhead = ahead1 ? smooth01((ahead1Gap - 7) / 12) : 1;
  car.packAssist = pack ? (car.recovery || 0) * spaceAhead : 0;
  if (hardPack && car.packAssist) {
    // Recover the driver's usual corner margin, never exceed the braking plan.
    const margin = .65 * (1 - pace * car.bias) * Math.min(1, car.packAssist);
    target = Math.min(plan[at], target * (1 + (.01 * car.packAssist + margin) * bend));
  }
  // Keep traffic braking separate from the conservative fallback corner plan.
  let trafficLimit = Infinity;
  if (pack && ahead1) {
    const room = ahead1Gap - gapNeeded;
    const closingSpeed = Math.max(0, speed - ahead1.speed);
    const followingRoom = hardPack && room < 0 ? room * .15 : room;
    if (room < 5 + closingSpeed*1.5) trafficLimit = Math.max(3, ahead1.speed + followingRoom*.65);
  } else if (ahead1 && ahead1Gap < gapNeeded && Math.abs(ahead1.d - aimD) < 2.2) {
    // still stuck behind: hold station a little slower than the car in front
    const close = ahead1Gap < 5 ? 2 : 0.5;
    trafficLimit = Math.max(3, ahead1.speed - close);
  }
  // Ease back onto the line after making room.
  const off = aimD - line;
  if (car.aimOff === undefined) car.aimOff = off;
  const shift = (passing ? 7 : 3.5) * dt;
  car.aimOff += clamp(off - car.aimOff, -shift, shift);
  aimD = line + car.aimOff;
  if (car.dodgeT > 0) {                       // swerving away after a knock from you
    car.dodgeT -= dt;
    aimD += car.dodge * smooth01(car.dodgeT / 0.8);
  }
  if (alongside) {
    aimD = alongside.d > car.d ? Math.min(aimD, alongside.d - 3) : Math.max(aimD, alongside.d + 3);
  }
  if (inside && inside * aimD > RW[j] - 5.8) aimD = inside * (RW[j] - 5.8);
  if (pack && rightRoom <= leftRoom) aimD = clamp(aimD, rightRoom, leftRoom);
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
  // Compensate for sideways velocity and steering lag on loose surfaces.
  const slip = Math.atan2(car.vx*Math.cos(car.heading) - car.vz*Math.sin(car.heading), Math.max(speed,10));
  const lead = 3 * Math.sin(err - .65*slip) * Math.max(speed,10) / dist;
  const turn = clamp(lerp(-demand/rate, -lead/rate/(1 + (1-car.tyreGrip)*.65) - .5*car.steer, dirt), -1, 1);
  const closing = ahead1 ? Math.max(0, speed - ahead1.speed) : 0;
  if (ahead1 && ahead1Gap < 5 + closing * .25 + closing * closing / (2 * 30 * spec.brakePower)) {
    trafficLimit = Math.min(trafficLimit, Math.max(3, ahead1.speed - .5));
  }
  // Only Hard races ease off in bends. Prefer measured solo speed where
  // available, otherwise use the current plan until Track Test is recorded.
  target *= flow;
  const corner = hardPack && Math.abs(BEND[i]) > .003;
  const reference = corner && HARD_CORNER_SPEED[TRACK.id];
  const limit = corner ? Math.min(1, flow) * (FOREST_CORNERS[TRACK.id]?.ease ?? .95) * (reference?.length === SAMPLES ? reference[i] / 100 : target) : Infinity;
  target = Math.min(target, trafficLimit);
  // A distant car should not suppress nitro all the way to the next corner.
  const openLane = !ahead1 || (pack && ahead1Gap > (hardPack ? 12 + speed * .1 : gapNeeded + 10) + closing * 1.5);
  const clearRoad = target >= plan[at] * push * Math.min(1, flow) * .999 && plan[at] >= AI_VMAX * speedScale() - .01 && openLane;
  // Use a brief pull on tight turn-in, then let the common tyre model
  // recover. Avoid initiating a slide or firing boost while side by side.
  const attacking = classic && clearRoad && !alongside && !car.inWall;
  if (attacking && speed > 55 && Math.abs(turn) > .96 && !car.handWas && car.tyreGrip > .95) car.tap = .05;
  const hand = attacking && car.tap > 0;
  car.tap = hand ? Math.max(0, car.tap - dt) : 0;
  const boost = mode !== 'test' && clearRoad && Math.abs(turn) < (sunsetDuel ? .6 : style.boostTurn) && !car.inWall && !car.nitroLock && (car.nitroOn || car.nitro >= NITRO_MIN) &&
    (classic ? attacking && (car.nitroOn || car.nitro >= (speed < 25 ? NITRO_MIN : .46)) : speed > 20 && (car.nitroOn || car.nitro >= (apex ? .38 : .68)));
  // Let overspeed decay naturally after a burst instead of applying the
  // brakes on a clear straight. Never boost through an earlier braking point.
  if (clearRoad) {
    if (boost) target = VMAX_NITRO * spec.topSpeed * speedScale() * push * flow;
    else if (speed > VMAX * spec.topSpeed * speedScale()) target = speed + 2;
  }
  target = Math.min(target, limit);
  const gas = attacking ? 1 : clamp((target - speed + .5) / 2, 0, 1);
  const brake = attacking ? 0 : clamp((speed - target - .75) / 3, 0, 1);
  // Forecast the safe lateral offset too. Apply live traffic limits between forecasts.
  const preview = !classic && difficulty === 'Hard' && learned && learned.s &&
    !(car.dodgeT > 0) && push >= .80;
  if (preview) {
    const tuning = (mode === 'race' || spec.testLevel) && learned.t === HARD_LINES[TRACK.id]?.t ? FOREST_CORNERS[TRACK.id] : null;
    const base = car.launch ? lerp(car.launch.d, LINE[j], blend) : LINE[j];
    const offset = (pack && (ahead1 || closeSide)) || passing ? aimD - base : 0;
    if (!car.preview || now >= car.preview.until || car.preview.plan !== plan ||
        Math.abs(offset - car.preview.offset) > 1) {
      // Stagger the first update so the whole grid does not forecast on the same frame.
      const interval = !car.preview && pack ? .115 * (1 - .85 * (car.lanePref ?? 0)) : .115;
      car.preview = previewRival(car, spec, offset, apex ? tuning?.apex : tuning?.hard, apex ? 0 : tuning?.room, apex ? null : tuning?.drifts, apex ? tuning?.stall : 0);
      car.preview.offset = offset;
      car.preview.until = now + (apex ? .08 : interval);
      car.preview.plan = plan;
    }
    const a = car.preview;
    // Recorded lines use pedal decisions instead of the normal speed plan.
    const turning = smooth01((Math.abs(a.turn) - .12) * 2.5);
    // A little extra speed loss in fast sweepers gives the player room to pass.
    const scrub = pack && !boost ? turning * smooth01((speed / (VMAX * spec.topSpeed * speedScale()) - .75) * 5) * (tuning?.scrub ?? .04) : 0;
    const throttle = pack ? lerp(1, (tuning?.throttle ?? .72) * Math.min(1, flow) * pace + .055 * car.packAssist, turning) : 1;
    const blocked = trafficLimit < Infinity;
    const pedal = Math.min(clamp((limit - speed + .6) / 1.2, 0, 1), throttle, clamp((trafficLimit - speed + .5) / 2, 0, 1));
    const braking = Math.max(clamp((speed - limit) / 1.6, 0, 1), scrub, a.brake, clamp((speed - trafficLimit - .75) / 3, 0, 1));
    const zone = !apex && driftZone(car, tuning?.drifts);
    if (!zone) car.pulled = null;          // ready for the next hairpin, or this one next lap
    const drift = zone && driftPedals(car, zone, dt);
    if (drift) driveVehicle(car, spec, dt, 0, Math.max(drift.brake, braking), a.turn, !closeSide && drift.hand, false);
    else driveVehicle(car, spec, dt, (1-a.brake)*pedal, braking, a.turn, !closeSide && a.hand,
      boost && speed < limit && !blocked && !closeSide && !a.brake && !a.hand && Math.abs(a.turn) < (apex ? .4 : .25));
  } else {
    car.preview = null;
    driveVehicle(car, spec, dt, gas, brake, turn, hand, boost && speed < limit);
  }
  if (car.model) {
    const m = car.model;
    // Looks only: quick taps in traffic merge into one light instead of flickering.
    car.brakeHold = car.lightMode === 1 ? BRAKE_LIGHT_HOLD : Math.max(0, (car.brakeHold || 0) - dt);
    if (car.brakeHold > 0) car.lightMode = 1;
    for (const f of m.flames) f.visible = car.nitroOn;
    m.steerers.forEach(s => { s.rotation.y = -car.steer * .42; });
    m.wheels.forEach(w => { w.rotation.x += car.speed * dt / .4; });
    m.chassis.rotation.z = cornerRoll(car.latA);
    m.chassis.rotation.x = -car.pitch;
    placeModel(car);
    if (!spec.testLevel) skidMarks(car, car.drifting);
  }
  countLaps(car);
}
