// ---------------------------------------------------------------- player physics
// Cool-down autopilot (Joshua 12-11): steer toward a point on the racing line a little
// ahead (the rivals' pure-pursuit aim) and hold CRUISE_SPEED, 80 km/h (Joshua 12-14, was 50),
// easing off for corners the same way the rivals do. The rivals race on past you (ai/rivals.js).
const CRUISE_SPEED = 80 / 3.6;
function cruiseInput(p) {
  const look = 7 + Math.abs(p.speed || 0) * 0.32, j = wrap(p.idx + Math.round(look / SEG));
  const ax = PX[j] + NX[j] * LINE[j], az = PZ[j] + NZ[j] * LINE[j];
  let err = Math.atan2(ax - p.x, az - p.z) - p.heading;
  while (err > Math.PI) err -= Math.PI * 2;
  while (err < -Math.PI) err += Math.PI * 2;
  const vf = (p.vx || 0) * Math.sin(p.heading) + (p.vz || 0) * Math.cos(p.heading);
  let want = CRUISE_SPEED;                                // slow for any corner in the next ~40 m
  for (let k = 0; k * SEG <= 40; k++) want = Math.min(want, LIMIT[wrap(p.idx + k)]);
  return { turn: clamp(-err * 3, -1, 1),                 // + steer turns toward lower heading
    gas: clamp((want - vf) * 0.25, 0, 1),
    brake: vf > want + 2 ? clamp((vf - want - 2) * 0.12, 0.15, 0.6) : 0 };
}
// Hold the higher gear until speed falls 2 m/s below its upshift point.
function updateGear(p, speed, underPower) {
  const next = gearOf(Math.max(0, speed) / speedScale());
  if (next > p.gear) {
    p.gear = next;
    p.shiftLeft = underPower ? SHIFT_TIME : 0;
  } else if (next < p.gear && speed < (GEARS[p.gear] - 2) * speedScale()) {
    p.gear = gearOf(Math.max(0, speed) / speedScale() + 2);
    p.shiftLeft = 0;
  }
}

// Briefly unload the engine, then blend power back in. Never brake the car.
function shiftPower(p, dt) {
  if (!p.shiftLeft) return 1;
  const power = smooth01(1 - (p.shiftLeft - dt / 2) / SHIFT_TIME);
  p.shiftLeft = Math.max(0, p.shiftLeft - dt);
  return power;
}

function updatePlayer(dt) {
  const p = player;
  const racing = state === 'race';
  if (racing && !sunsetDuel && mode !== 'test' && !paused) {      // profile stats: driving time, distance, top speed
    const sp = Math.abs(p.speed || 0), st = profile.stats;
    st.time += dt; st.distance += sp * dt;
    if (sp * 3.6 > st.topSpeed) st.topSpeed = Math.round(sp * 3.6);
  }
  // keyboard is on/off; a gamepad's triggers and stick are analog (0..1, -1..1)
  // After the flag (Joshua 12-11) the car drives itself round the racing line at
  // cool-down pace, while the camera circles it (cruiseInput).
  const auto = state === 'finished' ? cruiseInput(p) : null;
  const gas = auto ? auto.gas : racing ? Math.max((keys.KeyW || keys.ArrowUp) ? 1 : 0, pad.gas, touch.gas) : 0;
  const brake = auto ? auto.brake : racing ? Math.max((keys.KeyS || keys.ArrowDown) ? 1 : 0, pad.brake, touch.brake) : 0;
  const turn = auto ? auto.turn : racing ? clamp(((keys.KeyD || keys.ArrowRight) ? 1 : 0) - ((keys.KeyA || keys.ArrowLeft) ? 1 : 0) + pad.steer + touch.steer, -1, 1) : 0;
  const hand = !!(racing && (keys.Space || pad.hand || touch.hand || (mode === 'test' && p.rec.tap)));
  if (mode === 'test' && p.rec) p.rec.tap = false;
  const nitroHeld = racing && (keys.ShiftLeft || keys.ShiftRight || pad.nitro || touch.nitro);
  locateVehicle(p);
  // Sample the current input when the cooldown ends. Short taps never queue a boost.
  p.nitroCooldown = Math.max(0, p.nitroCooldown - dt);
  const wasBoosting = p.nitroOn;
  driveInput = { gas, brake, turn, hand, nitro: !!nitroHeld };
  const go = racing ? helpDriver(dt, driveInput) : driveInput;      // Easy races: driving-help.js
  driveVehicle(p, carType, dt, go.gas, go.brake, go.turn, hand, nitroHeld && p.nitroCooldown < 1e-9);
  if (wasBoosting && !p.nitroOn) p.nitroCooldown = 0.2;
}

// Find the nearest road sample once per tick, before the driver chooses a target.
function locateVehicle(p) {
  let best = 1e9, bestI = p.idx;
  for (let k = -14; k <= 14; k++) {
    const i = wrap(p.idx + k), d2 = (p.x - PX[i]) ** 2 + (p.z - PZ[i]) ** 2;
    if (d2 < best) { best = d2; bestI = i; }
  }
  p.prog += loopDelta(bestI - p.idx);
  p.idx = bestI;
  p.d = (p.x - PX[bestI]) * NX[bestI] + (p.z - PZ[bestI]) * NZ[bestI];
}

// Off-road nitro refill (Joshua 12-23): only the slide angle counts, not steering lock or the
// handbrake. 5.5% of the tank a second at 10 degrees, rising evenly to 20% at 45 (Joshua 12-25, was 16.5%). It always
// stays under the .3 burn, so a boost can no longer pay for itself.
function dirtNitro(forward, sideways) {
  if (forward <= 0 || Math.hypot(forward, sideways) < 8) return 0;
  const angle = Math.atan2(Math.abs(sideways), forward) * 57.3;
  return angle < 10 ? 0 : lerp(.055, .2, Math.min(1, (angle - 10) / 35));
}

// Both human and AI drivers supply pedal and steering inputs to this same integrator.
function driveVehicle(p, carType, dt, gas, brake, turn, hand, nitroHeld) {
  const racing = state === 'race';
  p.lightMode = brake > 0.05 && (racing || Math.hypot(p.vx || 0, p.vz || 0) > 0.5) ? 1 : hand ? 2 : 0;
  const rdt = dt;
  const bestI = p.idx;
  const loose = looseAt(bestI), onDirt = dirtAt(bestI), dirtHold = 1 + loose * carType.dirtBoost, surfaceGrip = gripAt(bestI) * dirtHold;   // Offroad stat: more grip and pull on dirt
  // Keep road steering as-is. On dirt, ease in consistently across frame rates.
  const roadStep = Math.min(1, (turn === 0 ? 5 : 9) * rdt);
  const previousSteer = p.steer;
  const steerStep = loose ? lerp(roadStep, 1 - Math.exp(-(turn === 0 ? 6 : 9) * rdt), loose) : roadStep;
  p.steer += (turn - p.steer) * steerStep;
  // Sample halfway through the steering movement for this frame's yaw.
  const steering = lerp(p.steer, previousSteer, 0.5 * loose);
  const offRoad = !onDirt && !onPlanks(bestI) && Math.abs(p.d) > RW[bestI] + KERB;   // rally: no grass, the whole width is dirt; plank bridges: wood to the walls

  // split velocity into forward and sideways parts
  let fx = Math.sin(p.heading), fz = Math.cos(p.heading);
  let vf = p.vx * fx + p.vz * fz;
  const before = vf;

  // Nitro: needs at least 20% in the tank to fire. Once fired it burns until
  // you let go or the tank is empty. Emptying it (or pressing with under 20%)
  // locks the nitro until you release the button; the tank keeps refilling.
  if (!nitroHeld) p.nitroLock = false;
  const canFire = p.nitroOn ? p.nitro > 0 : p.nitro >= NITRO_MIN;
  if (nitroHeld && !p.nitroOn && !canFire) p.nitroLock = true;   // pressed with under 20%: let go and press again
  p.nitroOn = nitroHeld && !p.nitroLock && gas > 0.2 && canFire && mode !== 'test';   // no nitro in Track Test
  // Settle gain and burn together before checking for an empty tank.
  // Drifting keeps filling the tank while boosting. Rivals follow the same rules as the player (Joshua 12-25).
  let gain = 0;
  if (state !== 'countdown') {
    const realSlide = p.drifting && (p.tyreGrip ?? 1) < .9;
    // Full lock at speed earns the corner bonus even before the tyres slide.
    const fullLock = vf > 12 && Math.abs(p.steer) >= .95;
    const side = p.vx * fz - p.vz * fx;
    // A handbrake drift on road pays by its angle like a dirt slide (Joshua 12-25). Apex never gets less than its slideNitro.
    const roadGain = Math.max(p.drifting ? .055 : 0, realSlide ? Math.max(dirtNitro(vf, side), carType.slideNitro || 0) : 0, fullLock ? .055 : 0);
    const slideGain = loose ? lerp(roadGain, dirtNitro(vf, side), loose) : roadGain;
    // The Drift stat raises only the nitro earned by drifting, not the slow refill or the slipstream (Joshua 12-24).
    // The slow refill: 8% a second, empty to full in 12.5 s (Joshua 12-25, was 5%).
    gain = ((p.nitroOn ? 0 : .08) + (p.inTow ? .055 : 0)) * carType.idleGain + slideGain * carType.nitroGain;
  }
  // Every tank takes the same time to fill, whatever its size; a bigger one only burns longer (Joshua 12-24).
  p.nitro = clamp(p.nitro + (gain / carType.fillTank - (p.nitroOn ? .3 : 0) / carType.nitroTank) * dt, 0, 1);
  if (p.nitroOn) {
    if (p.nitro <= 0) {
      p.nitroOn = false; p.nitroLock = true; p.nitroBeep = 0;
      if (p.isPlayer) nitroBlowout();
    } else if (p.isPlayer && p.nitro < NITRO_MIN) {
      // Warning beeps speed up as the tank empties.
      p.nitroBeep = (p.nitroBeep || 0) - dt;
      if (p.nitroBeep <= 0) { beep(1320, 0.06); p.nitroBeep = 0.08 + 0.22 * p.nitro / NITRO_MIN; }
    } else p.nitroBeep = 0;
  }

  // hills: climbing slows you a little, going downhill helps
  const slope = (H[wrap(bestI + 1)] - H[wrap(bestI - 1)]) / (2 * SEG), facing = fx * TX[bestI] + fz * TZ[bestI];
  p.grade = slope * facing;
  vf -= GRAVITY * p.grade * dt;
  const held = state === 'countdown' && !rolling();     // brakes on until the green light (Time Trial rolls instead)

  // Offroad scales only the loss, fading in across hybrid surface transitions.
  const extraLoss = loose * carType.dirtLoss;
  const turnScrub = 1 - 0.05 * (1 + extraLoss) * Math.min(1, Math.abs(p.steer || 0));
  // slipstream (Joshua 11-30): tucked in up to ~12 m behind another car builds up
  // to +5% top speed over 3 s; it fades over about 1.5 s once you pull out
  p.inTow = false;
  if (racing && mode === 'race' && vf > 15) {
    for (const c of cars) {
      if (c === p || c === p.forecastOf) continue;
      const rx = c.x - p.x, rz = c.z - p.z, along = rx * fx + rz * fz, side = rx * fz - rz * fx;
      if (along > 4 && along < 16 && Math.abs(side) < 2.4) { p.inTow = true; break; }   // 4 m car length + 12 m gap
    }
  }
  p.tow = clamp((p.tow || 0) + (p.inTow ? dt / 3 : -dt / 1.5), 0, 1);   // NOT p.slip: that is the body's visual yaw
  const flow = p.flow || 0, push = Math.max(0, flow);        // rivals only: spacePack in ai/rivals.js
  const top = (p.nitroOn ? VMAX_NITRO : VMAX) * carType.topSpeed * speedScale() * (offRoad ? 0.5 : 1) * turnScrub * (1 + 0.05 * p.tow) * (1 + flow);
  // acceleration while sliding is 20% weaker (Joshua 11-30), scaled by how deep the slide is
  const slideNow = clamp((1 - (p.tyreGrip == null ? 1 : p.tyreGrip)) / (1 - DRIFT_SET), 0, 1);
  const driftThrottle = 1 - 0.2 * slideNow;
  const power = shiftPower(p, dt);
  const packAssist = p.packAssist || 0;
  // A sideways car on dirt must not regain throttle headroom just by rotating.
  const driveSpeed = loose && vf > 0 ? lerp(vf, Math.hypot(vf, p.vx * fz - p.vz * fx), loose) : vf;
  if (gas) vf += (p.nitroOn ? 30.75 * carType.nitroPower : 21) * power * driftThrottle * gas * carType.accel * dirtHold * (1 + .02 * packAssist + 2 * push) * speedScale() * Math.max(0, 1 - driveSpeed / top) * dt;
  const speedForDrag = driveSpeed > vf ? driveSpeed : vf;
  if (speedForDrag > top) vf -= (speedForDrag - top) * (offRoad ? 1.32 * carType.grassLoss : 0.42) * dt;   // on road: another 30% gentler after nitro (Joshua 12-11, was 0.6; 11-30 halved it); off road 40% gentler (Joshua 12-04, was 2.2)
  if (brake) vf = vf > 0.5 ? vf - 38 * surfaceGrip * carType.brakePower * brake * dt : Math.max(vf - 12 * brake * dt, state === 'finished' ? 0 : -14);
  if (!gas && !brake) vf -= vf * 0.1 * dt;      // coasting: a quarter of the original engine braking
  // handbrake slows a third as hard as the brake pedal (Joshua 11-30); with the throttle down it
  // becomes a powerslide instead, and the throttle cancels most of that braking
  if (hand && vf > 0.5) vf = Math.max(0, vf - 38 * surfaceGrip / 3 * (1 - 0.8 * gas) * dt);

  const sp = Math.abs(vf);
  // Tyre grip, 0 to 1. Pulling the handbrake drops it fast; letting go brings
  // it back more slowly (each car type sets both rates), so slides carry on.
  if (p.tyreGrip == null) p.tyreGrip = 1;
  // Drift model (Joshua 11-30), easy to start, deep to control:
  //  - pulling the handbrake drops grip to one set level (DRIFT_SET); the slide then holds for a
  //    moment (0.2 s at drift 1 up to 0.92 s at drift 10) before grip starts to come back
  //  - while the handbrake is still held, recovery is always the slow 0.5x
  //  - then grip comes back 3x slower than it used to, at a rate you steer:
  //    into the slide 0.5x, no steering 1x, counter-steering builds from 1x up to 2x over half a second
  const vrNow = p.vx * Math.cos(p.heading) - p.vz * Math.sin(p.heading);
  const steerAmt = Math.min(1, Math.abs(p.steer || 0));
  const counter = steerAmt > 0.15 && Math.abs(vrNow) > 1 && (p.steer || 0) * vrNow < 0;
  const into = steerAmt > 0.15 && Math.abs(vrNow) > 1 && !counter;
  p.counterT = counter ? Math.min(0.5, (p.counterT || 0) + dt) : 0;
  p.driftMult = counter ? 1 + steerAmt * p.counterT / 0.5 : into ? 1 - 0.5 * steerAmt : 1;
  if (hand && sp > 6 && !p.handWas) {        // a fresh pull snaps the car into the set slide
    p.tyreGrip = Math.min(p.tyreGrip, DRIFT_SET);
    p.driftHold = carType.driftHold;
    p.slideOpened = false;                   // the alignment snap waits until the car has swung out
  }
  p.handWas = !!(hand && sp > 6);
  // alignment snap (Joshua 11-30): once the nose lines up with where the car is going, grip comes
  // back fast: 1x extra at 20 deg of slide, ramping to 6x at 5 deg and under (and the hold ends)
  const slideDeg = Math.abs(Math.atan2(vrNow, Math.max(1, p.vx * Math.sin(p.heading) + p.vz * Math.cos(p.heading)))) * 57.3;
  if (slideDeg > 12) p.slideOpened = true;                          // only snap back after the car has really gone sideways
  const align = p.slideOpened ? clamp((20 - slideDeg) / 15, 0, 1) : 0;
  p.driftMult = lerp(p.driftMult, Math.max(p.driftMult, 6), align);
  if (align >= 1 && !hand) p.driftHold = 0;
  if (hand) p.driftMult = 0.5;               // still holding the handbrake: always the slow 0.5x recovery
  if (p.driftHold > 0 && p.tyreGrip < 1) {
    p.driftHold -= p.driftMult * rdt;
  } else {
    p.driftHold = 0;
    p.tyreGrip = Math.min(1, p.tyreGrip + carType.gripBack / 3 * p.driftMult * rdt);
  }
  // Build slip progressively. A handbrake pull still breaks traction immediately.
  // While sideways, ease the return of grip even as the steering crosses centre.
  const sideways = loose ? smooth01(slideDeg / 28) : 0;
  const previousGrip = p.rallyGrip;
  if (loose) {
    const speedFactor = smooth01((Math.hypot(p.vx, p.vz) - 8) / 17);
    const demand = smooth01(steerAmt / 0.72) * speedFactor;
    const target = hand ? DRIFT_SET : 1 - demand * (1 - OVERSTEER_FLOOR - 0.24 * (1 - gas));
    const grip = p.rallyGrip;
    const recovery = RALLY_REGRIP * (1 - 0.52 * sideways * speedFactor);
    p.rallyGrip = hand ? target : grip + clamp(target - grip, -RALLY_BREAKAWAY * rdt, recovery * rdt);
    p.tyreGrip = lerp(p.tyreGrip, p.rallyGrip, loose);
  } else p.rallyGrip = p.tyreGrip;
  const slide = 1 - p.tyreGrip;
  // steering ignores the slipstream bonus speed, so a tow never makes the car turn wider (Joshua 11-30)
  const spSeen = (loose ? lerp(sp, Math.hypot(vf, vrNow), loose) : sp) / (1 + 0.05 * (p.tow || 0));
  // lifting off the throttle eases in up to 20% extra turn-in (Joshua 11-30), over about a quarter second
  p.liftTurn = (p.liftTurn || 0) + ((1 - gas) - (p.liftTurn || 0)) * Math.min(1, 6 * dt);
  const yawSlide = loose && !hand ? lerp(slide, 1 - previousGrip, 0.5 * loose) : slide;
  // Hairpins: use total speed so a fast car going sideways doesn't get the
  // low-speed bonus. Fade out when straightening, countersteering or spinning.
  const slowSlide = slide > .05 && vf > 5 && steering * vrNow > 0
    ? smooth01((40 - Math.hypot(vf, vrNow)) / 25) * smooth01((slide - .05) / .65)
      * smooth01(steering * vrNow / 3) * smooth01((80 - slideDeg) / 25)
    : 0;
  const turnRate = 2.7 * Math.min(1, spSeen / 9) / (1 + spSeen / (24 * carType.hiTurn)) * (1 + carType.slideTurn * yawSlide) * (1 + 0.2 * p.liftTurn + .18 * slowSlide);
  // Filter bank changes and fade assistance through centre or countersteer.
  // Limit the combined yaw and grip bonus to 12% even on steep banks.
  let bankAssist = 0;
  if (!loose) p.rallyBank = 0;
  if (loose) {
    const direction = steering * (vf < 0 ? -1 : 1);
    const bank = clamp(roadSlope(bestI, p.d) * facing, -0.24, 0.24);
    p.rallyBank += (bank - p.rallyBank) * (1 - Math.exp(-7 * dt));
    const intoSlide = smooth01(steering * vrNow / 4);
    bankAssist = loose * Math.max(0, Math.sign(direction) * p.rallyBank) * intoSlide * smooth01(slideDeg / 40);
  } else if (STEEP) { const turnN = -p.steer * (vf < 0 ? -1 : 1), facingT = fx * TX[bestI] + fz * TZ[bestI];
    bankAssist = STEEP_BANK_ASSIST * Math.max(0, -Math.sign(turnN) * BANK[bestI] * Math.sign(facingT)); }
  // rally kick (Joshua 12-04: the slide must show within ~0.2 s): a loose car swings its tail out faster
  const rallyKick = loose ? 1 + loose * RALLY_KICK * clamp(yawSlide / (1 - OVERSTEER_FLOOR), 0, 1) : 1;
  const yawNow = -steering * turnRate * rallyKick * (1 + BANK_GRIP * bankAssist) * (vf < 0 ? -1 : 1);
  p.heading += yawNow * rdt;
  p.latA = lerp(p.latA || 0, yawNow * vf, Math.min(1, 6 * dt));    // sideways acceleration, + when turning toward +x

  // tyres scrub off sideways speed; less grip while drifting, on grass or on snow
  const sx0 = Math.cos(p.heading), sz0 = -Math.sin(p.heading);
  let vr = p.vx * sx0 + p.vz * sz0;
  // Bug fix (11-30): vf was measured along the nose BEFORE this frame's turn, while vr is measured
  // after it, so every turn while sliding added free sideways speed on top of an unchanged forward
  // speed. Re-measure forward speed along the new nose and keep this frame's throttle/brake changes.
  vf = p.vx * Math.sin(p.heading) + p.vz * Math.cos(p.heading) + (vf - before);
  // Drift middle ground (Joshua 11-30): sliding tyres keep 50% more sideways
  // grip than before, and part of the sideways speed they scrub off carries on
  // forwards, so the car swings round to head where it faces sooner
  // without losing its momentum.
  const vrBefore = vr;
  // Let established slides carry a little further on dirt, retaining car differences.
  const slideGrip = carType.slideFloor * DRIFT_GRIP * (1 - 0.16 * loose * sideways);
  // Extra lateral traction for handbrake and natural dirt slides. Blend at hybrid transitions.
  const dirtGrip = onDirt && (hand || p.drifting) ? 1 + .20 * loose : 1;
  vr *= Math.exp(-lerp(slideGrip, (offRoad ? 3.5 : 7.5) * surfaceGrip * (1 + .01 * packAssist + push) * (1 + BANK_GRIP * bankAssist), p.tyreGrip * p.tyreGrip) * dirtGrip * rdt);
  if (vf > 0 && !offRoad) {
    // never more than the scrubbed speed itself: the car can't gain overall speed by sliding
    // gripping (no handbrake slide): ordinary cornering keeps its speed, the tyres turn the car's
    // travel with the nose (Joshua 11-30). Drift sets the share carried forward during a slide.
    const slideK = clamp((1 - p.tyreGrip) / (1 - DRIFT_SET), 0, 1);
    const carried = vf + Math.abs(vrBefore - vr) * lerp(1, carType.driftCarry, slideK);
    const energyLimit = Math.sqrt(vf * vf + vrBefore * vrBefore - vr * vr);
    vf = Math.max(vf, Math.min(carried, energyLimit, top));
    if (extraLoss > 0 && vf < energyLimit) {
      // Multiply only the speed actually lost after drift carry. Preserve the slide angle.
      const speed = Math.hypot(vf, vr);
      const lost = Math.hypot(energyLimit, vr) - speed;
      const keep = Math.max(0, 1 - extraLoss * lost / speed);
      vf *= keep; vr *= keep;
    }
  }
  // Powerslide (Joshua 11-30): on the throttle mid-slide, the rear tyres swing the car's
  // direction of travel round toward where the nose points without losing speed (a turn of
  // the velocity, not a speed gain).
  if ((gas > 0 || slowSlide > 0) && vf > 5 && slide > 0.05 && !offRoad) {
    const ang = Math.atan2(vr, vf), spd = Math.hypot(vf, vr);
    // Taper throttle alignment near straight ahead so small slides ease out.
    const catchUp = loose ? lerp(1, smooth01(Math.abs(ang) / 0.35), loose) : 1;
    // Rotate travel as well as the nose, including on a throttle lift.
    const alignRate = POWERSLIDE * gas + (.22 + .13 * p.liftTurn) * slowSlide;
    const turn = Math.min(Math.abs(ang), catchUp * alignRate * Math.min(1, slide / (1 - DRIFT_SET)) * rdt);
    const a2 = ang - Math.sign(ang) * turn;
    vf = spd * Math.cos(a2); vr = spd * Math.sin(a2);
  }
  p.drifting = Math.abs(vr) > 4.5 && sp > 12;
  if (held) { vf = 0; vr = 0; }

  fx = Math.sin(p.heading); fz = Math.cos(p.heading);
  p.vx = fx * vf + sx0 * vr;
  p.vz = fz * vf + sz0 * vr;
  p.x += p.vx * dt;
  p.z += p.vz * dt;

  // barriers
  const limit = wallAt(bestI) - 1.1;
  const d = (p.x - PX[bestI]) * NX[bestI] + (p.z - PZ[bestI]) * NZ[bestI];
  const hitWall = Math.abs(d) > limit;
  if (!p.isPlayer && hitWall && !p.inWall) p.wallHits++;
  p.inWall = hitWall;
  if (hitWall) {
    const sgn = Math.sign(d), over = Math.abs(d) - limit;
    p.x -= NX[bestI] * sgn * over; p.z -= NZ[bestI] * sgn * over;
    const into = (p.vx * NX[bestI] + p.vz * NZ[bestI]) * sgn;
    if (into > 0) {
      p.vx -= NX[bestI] * sgn * into * 1.3; p.vz -= NZ[bestI] * sgn * into * 1.3;
      const loss = Math.min(0.45, into * 0.035);
      p.vx *= 1 - loss; p.vz *= 1 - loss;
      if (p.isPlayer) shake = Math.max(shake, Math.min(1, into / 9));
      if (p.model && into > 3) for (let i = 0; i < 3; i++) puff(p.x, p.y, p.z, 0xffd9a0);
      if (p.model && into > 2) sparks(p.x + NX[bestI] * sgn * 1.0, p.y + 0.4, p.z + NZ[bestI] * sgn * 1.0, p.vx, p.vz, Math.min(24, 6 + into * 2));
    }
    // scraping along the barrier: a steady trickle of sparks
    if (p.model && Math.hypot(p.vx, p.vz) > 9 && Math.random() < 0.7) sparks(p.x + NX[bestI] * sgn * 1.0, p.y + 0.35, p.z + NZ[bestI] * sgn * 1.0, p.vx, p.vz, 1);
  }

  // height on the hill: blend between the two nearest track points
  const along = clamp(((p.x - PX[bestI]) * TX[bestI] + (p.z - PZ[bestI]) * TZ[bestI]) / SEG, -1, 1);
  const pd = (p.x - PX[bestI]) * NX[bestI] + (p.z - PZ[bestI]) * NZ[bestI];
  // Follow the road through crests and blend the steep banks between samples.
  const nb = along >= 0 ? wrap(bestI + 1) : wrap(bestI - 1), bk = (STEEP || RALLY || TRACK.hybrid) ? lerp(roadSlope(bestI, pd), roadSlope(nb, pd), Math.abs(along)) : BANK[bestI];
  p.y = lerp(H[bestI], H[nb], Math.abs(along)) + (TRACK.data.apron ? lerp(roadRise(bestI, pd), roadRise(nb, pd), Math.abs(along)) : bk * pd);
  // Pitch follows the actual lane as a bank rises or unwinds across a slalom.
  // Keep longitudinal acceleration tied to the original centreline grade.
  let pitch = p.grade;
  if (TRACK.data.apron?.[bestI]) {
    const prev = wrap(bestI - 1), next = wrap(bestI + 1);
    const length = Math.hypot(PX[next] - PX[prev] + pd * (NX[next] - NX[prev]),
                              PZ[next] - PZ[prev] + pd * (NZ[next] - NZ[prev]));
    const grade = (H[next] + roadRise(next, pd) - H[prev] - roadRise(prev, pd)) / Math.max(1, length);
    pitch = lerp(pitch, grade * facing + bk * (fx * NX[bestI] + fz * NZ[bestI]), TRACK.data.apron[bestI]);
  }
  p.tilt = -Math.atan(pitch);
  p.bankRoll = Math.atan(bk * (Math.cos(p.heading) * NX[bestI] - Math.sin(p.heading) * NZ[bestI]));
  if (racing && p.rec) { p.rec.d[bestI] = p.d; p.rec.v[bestI] = Math.abs(vf); }
  if (racing && mode === 'test' && p.isPlayer && p.timing && p.rec.clean) {
    sampleTestInput(p.rec, bestI, p.steer, gas, brake, hand, p.drifting);
  }
  // Track Test checks the course boundary even on loose surfaces and bridges. Time
  // Trial forgives the grass (Joshua 12-04: students are still learning); an R reset still voids the lap.
  if (racing && p.rec && p.rec.clean && mode === 'test' && p.timing && Math.abs(p.d) > RW[bestI] + KERB) {
    p.rec.clean = false; toast = 'Lap invalid: off the track'; toastTime = 2.5; beep(330, 0.25);
  }

  p.speed = p.vx * fx + p.vz * fz;
  updateGear(p, p.speed, racing && gas > 0);
  p.pitch = lerp(p.pitch, clamp((p.speed - before) / dt * 0.0022, -0.06, 0.05), Math.min(1, 6 * dt));

  if (!p.isPlayer) return;

  // looks
  const m = p.model;
  placeModel(p);
  // Body shake: an arcade-style nose-to-tail rocking buzz (no side to side). None
  // below 100 km/h, building to full at 300 km/h; harder on kerbs and grass.
  // Only the body moves; the wheels stay planted.
  const base = m.chassis.userData.baseY ?? (m.chassis.userData.baseY = m.chassis.position.y);
  p.vibT = (p.vibT || 0) + dt;
  const t = p.vibT, kmh = sp * 3.6, v = clamp((kmh - 100) / 200, 0, 1);
  const deck = onPlanks(p.idx), planks = deck && !onHw(p.idx);   // (highway: smooth tarmac wall to wall, no kerbs, no rattle)
  const onKerb = !onDirt && !deck && Math.abs(p.d) > RW[p.idx] && !offRoad;
  const surface = offRoad ? 3.2 : onKerb ? 2.2 : planks ? 1.5 : 1;   // plank bridges: a light board rattle     // rally: no extra rattle (Joshua 12-04: disorientating)
  const amp = 0.021 * v * surface;
  const buzz = Math.sin(t * 157) * 0.5 + Math.sin(t * 241 + 1.3) * 0.3 + (Math.random() - 0.5) * 0.6;
  const rumble = onKerb ? Math.sign(Math.sin(t * 2 * Math.PI * Math.max(4, sp / 1.6))) * 0.6 : 0;   // kerb stripes
  // rock nose-against-tail around the middle of the body (a see-saw on the
  // pitch axis); the ends move about as far as the old up-and-down shake
  m.chassis.position.y = base;
  m.chassis.rotation.z = cornerRoll(p.latA);
  m.chassis.rotation.x = -p.pitch + amp * (buzz + rumble) / 2.1;
  m.steerers.forEach(s => { s.rotation.y = -p.steer * 0.42; });
  m.wheels.forEach(w => { w.rotation.x += p.speed * dt / 0.4; });

  smokeTimer -= dt;
  // nitro shows as flickering flames at the exhausts (no smoke)
  for (const f of m.flames) {
    f.visible = !!p.nitroOn;
    if (p.nitroOn) { const k = 0.75 + Math.random() * 0.5; f.scale.set(k, k, (0.7 + Math.random() * 0.7) * (gfx.boostFX ? 1.55 : 1)); }
  }
  if (m.rainbow && p.nitroOn) m.flame.color.setHSL((clock * 0.8) % 1, 1, 0.55);
  const dirt = offRoad || onDirt;
  if (smokeTimer <= 0 && (p.drifting || (dirt && sp > 10))) {
    smokeTimer = offRoad && gfx.dust ? 0.025 : onDirt ? (p.drifting ? 0.03 : 0.06) : 0.04;
    const tint = dirt ? (gfx.dust ? DUST : surfaceGrip < 1 ? 0xffffff : 0xb89a6a) : 0xfff0e6;
    for (const side of [-0.9, 0.9]) puff(p.x - fx * 1.6 + sx0 * side, p.y, p.z - fz * 1.6 + sz0 * side, tint, dirt && gfx.dust ? (onDirt && !p.drifting ? 0.7 : 1.3) : 1);
  }
  skidMarks(p, !offRoad && (p.drifting || (brake > 0.5 && sp > 14) || (hand && sp > 10)));
  // Time Trial rolling start: during the countdown the car cruises along the
  // middle of the road towards the line, then you take over at GO
  if (state === 'countdown' && rolling()) {
    p.rollS = -ROLL_DISTANCE - ROLL_SPEED() * countdown;
    const pt = trackPoint(p.rollS / SEG, 0), v = ROLL_SPEED();
    p.x = pt.x; p.z = pt.z; p.y = pt.y; p.heading = pt.heading;
    p.speed = v;
    p.vx = Math.sin(pt.heading) * v; p.vz = Math.cos(pt.heading) * v; p.steer = 0;
    if (loose) { p.rallyGrip = p.tyreGrip = 1; p.rallyBank = 0; }
    p.prog = p.rollS / SEG; p.idx = wrap(Math.round(p.prog));
  }
  if (state !== 'finished') countLaps(p);      // cool-down laps don't count (no Time Trial pay or records)
}
function ROLL_SPEED() { return (mode === 'test' ? 180 : 100) / 3.6; }   // rolling-start speed, m/s

