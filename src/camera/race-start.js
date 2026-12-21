// ---------------------------------------------------------------- TV-style race start
// the grid pan is longer on the harder difficulties, which have bigger grids (Joshua 12-01)
const INTRO_BY_DIFF = { Easy: 3, Medium: 4, Hard: 5 }, COUNT_T = 3.2;
let intro = 0, introLen = 4, cineOn = false;
// Steep banks (Twin Bowls, Joshua 12-13: OK for the camera to tilt with the bank): the chase and hood cams
// roll with the road's full tilt under the car (1:1, Joshua 12-13), quickly smoothed. Every other track keeps a level camera.
function bankCam(p, dt) {
  camRoll = lerp(camRoll, STEEP && state !== 'garage' ? (p.bankRoll || 0) : 0, Math.min(1, 12 * dt));   // Joshua 12-13: full 1:1 roll, quick follow (was 0.5x at 5/s)
  if (Math.abs(camRoll) > 1e-4) camera.rotateZ(-camRoll);
}
function setCine(on) { on = on && !quietMenus.matches; cineOn = on; document.body.classList.toggle('cine', on); if (!on) updateCineBars(); }
// a point on the track at a fractional sample position, d metres to the side, up metres high
function trackPt(prog, d, up) {
  const i = Math.floor(prog), t = prog - i, a = wrap(i), b = wrap(i + 1);
  return new THREE.Vector3(lerp(PX[a] + NX[a] * d, PX[b] + NX[b] * d, t), lerp(H[a] + roadRise(a, d), H[b] + roadRise(b, d), t) + up,
                           lerp(PZ[a] + NZ[a] * d, PZ[b] + NZ[b] * d, t));
}
// cinema bars: full height through the grid pan, then they slide away as the countdown runs out
function updateCineBars() {
  if (cineOn && state !== 'countdown') setCine(false);           // left for the menu mid-countdown
  const full = Math.max(0.07, (1 - (window.innerWidth / window.innerHeight) / 2.39) / 2);
  const k = !cineOn ? 0 : intro > 0 ? 1 : smooth01(countdown / COUNT_T);
  const hgt = (k * full * 100).toFixed(2) + 'vh';
  if ($('lbTop').style.height !== hgt) { $('lbTop').style.height = hgt; $('lbBot').style.height = hgt; }
}
// Two establishing shots, then one detail per countdown beat. Work in the
// model's frame to follow the slope and bank even on the starting grid.
function cineCamera() {
  const car = player.model, time = COUNT_T - countdown;
  let pos, look, tilt, fov;
  if (intro > 0) {
    const t = 1 - intro / introLen;
    const front = cars[0].prog, rear = player.prog;
    if (t < .43) {
      const u = t / .43, k = lerp(front + 12 / SEG, front, u);
      pos = trackPt(k, lerp(-10, 4, u), lerp(19, 11, u));
      look = trackPt(front - 24 / SEG, 0, 0.7);
      tilt = lerp(-6, 0, u); fov = 57;
    } else {
      const u = (t - .43) / .57, k = lerp(front, rear + 4 / SEG, u);
      pos = trackPt(k, 0, lerp(2.7, .92, u));
      look = trackPt(k - 12 / SEG, player.d * u ** 5, .65);
      tilt = lerp(1, 7, u); fov = 68;
    }
  } else {
    const local = (x,y,z) => new THREE.Vector3(x,y,z).applyQuaternion(car.group.quaternion).add(car.group.position);
    const side = player.d > 0 ? -1 : 1;
    if (countdown > 2) {
      const u = time / (COUNT_T - 2);
      pos = local(side * lerp(2.65,1.28,u), .53 + .32*u, 3.83);
      look = local(.26*side,.72,1.62);
      tilt = -11; fov = 43;
    } else if (countdown > 1) {
      const u = 2 - countdown, z = car.wheelZ;
      pos = local(side * (car.wheelX + 1.6), .48, z + .85 - 1.55*u);
      look = local(side * car.wheelX,.5,z-.24);
      tilt = 13; fov = 45;
    } else {
      const u = 1-countdown;
      pos = local(-side * (1.9 - 1.6*u), .62 + u*.9, -3.85 - u);
      look = local(0,.75,-1.55);
      tilt = -9 + 6*u; fov = 47;
    }
  }
  // Blend orientation directly, including tilt. Cut to the hood view instead
  // of flying through the rear glass. All views are ready before GO.
  const hand = smooth01((.46 - countdown) / .38);
  if (hand >= 1 || (camMode === 2 && hand > .5)) return;
  const blend = camMode === 2 ? 0 : hand;
  const normal = camera.quaternion.clone();
  const drivingPosition = camera.position.clone();
  camera.position.copy(pos);
  camera.lookAt(look);
  camera.rotateZ(tilt * Math.PI / 180);
  camera.position.lerp(drivingPosition,blend);
  camera.quaternion.slerp(normal,blend);
  camera.fov = lerp(fov,camera.fov,blend);
}

const chaseMotion = { speed:0, grade:0, surge:0, roll:0, dip:0, crest:0 };
function updateChaseMotion(p, dt) {
  const c = chaseMotion;
  if (paused || dt <= 0) return;
  const active = state === 'race' && gfx.motion && !quietMenus.matches;
  const acceleration = (p.speed - c.speed) / dt;
  const vertical = (p.grade - c.grade) * p.speed / dt;
  c.speed = p.speed; c.grade = p.grade || 0;
  if (!active) { c.surge = c.roll = c.dip = c.crest = 0; return; }
  const speed = smooth01(p.speed / 44);
  c.surge = lerp(c.surge, clamp(acceleration * .019,-.34,.39),1-Math.exp(-6*dt));
  c.roll = TRACK.base.id === 'cove2' ? 0 : lerp(c.roll,clamp((p.latA || 0) * .001,-.032,.032)*speed,1-Math.exp(-5*dt));
  c.crest = Math.max(0,c.crest-dt);
  if (vertical < -8 && p.speed > 22) c.crest = 1.4;
  c.dip *= Math.exp(-8*dt);
  if (c.crest && vertical > 5) { c.dip = Math.min(.17,vertical*.012); c.crest = 0; }
}
// Nitro camera (Joshua 12-05). On ignition the view kicks wider fast (NITRO_KICK degrees in about
// 0.12 s), then eases back to NITRO_HOLD over 2 s while the boost carries on; bloom follows the same shape.
// The first half second adds a fine engine-vibration shake, and the chase camera falls back up to
// NITRO_LAG metres for a moment so the car lurches away from you (Joshua 12-05: builds to 55 cm over 0.4 s).
const NITRO_KICK = 13, NITRO_HOLD = 9, NITRO_LAG = 0.55, NITRO_RAMP = 15;
function nitroPulse(p, dt) {
  if (paused) return;
  const on = !!p.nitroOn && state === 'race';
  if (on && !p.nitroWas) p.ignT = 0;
  p.nitroWas = on;
  if (on) p.ignT = (p.ignT || 0) + dt;
  const t = p.ignT || 0;
  // kick shape, 0..1: up fast, then back to NITRO_HOLD / NITRO_KICK
  const want = on ? (t < 0.12 ? smooth01(t / 0.12) : 1 - (1 - NITRO_HOLD / NITRO_KICK) * smooth01((t - 0.12) / 2)) : 0;
  p.nKick = want > (p.nKick || 0) ? want : Math.max(want, (p.nKick || 0) - 2.2 * dt);   // lets go over about half a second
  // held (Joshua 12-05): the view keeps widening, NITRO_RAMP degrees more over 3 s; on release it eases back with the kick
  p.nRamp = on ? Math.min(1, t / 3) : Math.max(0, (p.nRamp || 0) - 2.2 * dt);
  p.nShake = on && t < 0.5 ? 1 - t / 0.5 : 0;
  // Brief pullback and recovery on ignition.
  p.nLag = on ? (t < .14 ? smooth01(t / .14) : 1 - smooth01((t - .14) / .87)) : Math.max(0, (p.nLag || 0) - 0.5 * dt);
}
// Finish orbit (Joshua 12-11): after the flag your car cruises round the racing line and
// the camera swings out from the chase view and circles it endlessly, under the results
// screens, until you leave. Offsets ride along with the car and ease in, so there's no cut.
// On screens 700 px and wider the results panel moves left and the car is framed on the right.
const CRUISE_R = 8.5, CRUISE_UP = 2.3, CRUISE_SPIN = 0.3;   // metres, metres, radians per second
let cruise = null;
// Garage camera (12-12): eases between the slow orbit, the nitro page's rear three-quarter view and VIEW's free
// camera, and shifts the picture so the car sits in the space right of the menu panel (phones too)
let gcam = null, gshift = 0;
const gcamP = new THREE.Vector3(), gcamL = new THREE.Vector3();
function cruiseCamera(p, dt) {
  if (!cruise) cruise = { spin: 0, head: p.heading, shift: 0,
    off: camera.position.clone().sub(new THREE.Vector3(p.x, p.y, p.z)),
    look: (camMode === 2 ? new THREE.Vector3(Math.sin(p.heading) * 20, 1.2, Math.cos(p.heading) * 20) : camLook.clone().sub(new THREE.Vector3(p.x, p.y, p.z))) };
  let dh = p.heading - cruise.head;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  cruise.head += dh * Math.min(1, 2 * dt);         // follows the car's heading smoothly, no corner jolts
  cruise.spin += CRUISE_SPIN * dt;
  const a = cruise.head + Math.PI + cruise.spin;   // starts right behind the car
  const k = 1 - Math.exp(-1.6 * dt);
  cruise.off.x += (Math.sin(a) * CRUISE_R - cruise.off.x) * k;
  cruise.off.y += (CRUISE_UP - cruise.off.y) * k;
  cruise.off.z += (Math.cos(a) * CRUISE_R - cruise.off.z) * k;
  cruise.look.x += (0 - cruise.look.x) * k;
  cruise.look.y += (0.7 - cruise.look.y) * k;
  cruise.look.z += (0 - cruise.look.z) * k;
  camera.position.set(p.x + cruise.off.x, p.y + cruise.off.y, p.z + cruise.off.z);
  camera.lookAt(p.x + cruise.look.x, p.y + cruise.look.y, p.z + cruise.look.z);
  camFovBase = lerp(camFovBase || camera.fov, 55, Math.min(1, 1.5 * dt));
  camera.fov = camFovBase;
  // frame the car in the free space right of the results panel
  const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight, pan = $('panel');
  const pw = cw >= 700 && !pan.classList.contains('hidden') ? pan.offsetWidth * uiS + 16 : 0;   // offsetWidth is before the --ui zoom
  cruise.shift += (pw / 2 - cruise.shift) * Math.min(1, 3 * dt);
  if (Math.abs(cruise.shift) > 0.5) camera.setViewOffset(cw, ch, -cruise.shift, 0, cw, ch);
}
function updateCamera(dt) {
  const p = player;
  nitroPulse(p, dt);
  updateChaseMotion(p, dt);
  const inGarage = state === 'menu' && menuStep === 'garage';
  if (!inGarage && (gcam || gshift)) { gcam = null; gshift = 0; camera.clearViewOffset(); }
  const cruising = state === 'finished';
  if (cruising !== document.body.classList.contains('cruise')) document.body.classList.toggle('cruise', cruising);
  if (!cruising && cruise) { cruise = null; camera.clearViewOffset(); }
  if (cruising) cruiseCamera(p, dt);
  else
  if (state === 'menu' || state === 'loading') {                 // slow fly-round of your car
    // circle slowly round your car, so you can see its design and paint
    const a = clock * 0.2, c = { x: player.x, y: player.y || 0, z: player.z }, garage = inGarage;
    const view = garage && garageView, nitroCam = garage && !view && garageTab === 'look' && garageSub === 'nitro';
    if (document.body.classList.contains('gview') !== view) document.body.classList.toggle('gview', view);
    // the Garage shows off a new nitro colour for a moment, and boosts all the time on the Nitro colour page
    if (garage && garageTab === 'look' && garageSub === 'nitro') nitroPreview = Math.max(nitroPreview, 0.1);   // keeps boosting in VIEW too
    if (nitroPreview > 0) nitroPreview -= dt;
    for (const f of player.model.flames) { f.visible = nitroPreview > 0; if (f.visible) { const k = 0.85 + Math.random() * 0.4; f.scale.set(k, k, 0.8 + Math.random() * 0.6); } }
    if (player.model.rainbow && nitroPreview > 0) player.model.flame.color.setHSL((clock * 0.8) % 1, 1, 0.55);
    if (garage) {
      const phone = window.innerHeight <= 500;
      if (view) {
        const cp = Math.cos(gview.pitch);
        gcamP.set(c.x + Math.sin(gview.yaw) * cp * gview.dist, c.y + 0.7 + Math.sin(gview.pitch) * gview.dist, c.z + Math.cos(gview.yaw) * cp * gview.dist);
        gcamL.set(c.x, c.y + 0.7, c.z);
      } else if (nitroCam) {             // low, behind and to one side, looking at the exhausts
        const fx = Math.sin(player.heading), fz = Math.cos(player.heading), back = phone ? 5.6 : 3.6;
        gcamP.set(c.x - fx * back + fz * 2, c.y + 0.8, c.z - fz * back - fx * 2);
        gcamL.set(c.x - fx * 1.8, c.y + 0.35, c.z - fz * 1.8);
      } else {
        const rad = phone ? 8.5 : 7;
        gcamP.set(c.x + Math.cos(a) * rad, c.y + 2.4, c.z + Math.sin(a) * rad);
        gcamL.set(c.x, c.y + 0.8, c.z);
      }
      if (!gcam) gcam = { p: gcamP.clone(), l: gcamL.clone() };
      const t = Math.min(1, (view ? 14 : 4) * dt);
      gcam.p.lerp(gcamP, t); gcam.l.lerp(gcamL, t);
      camera.position.copy(gcam.p); camera.lookAt(gcam.l);
      // centre the car in the space right of the menu panel
      const pn = view || document.body.classList.contains('peek') ? null : $('panel').querySelector('.gpanel');
      const cw = canvas.clientWidth || window.innerWidth, ch = canvas.clientHeight || window.innerHeight;
      const want = pn ? pn.getBoundingClientRect().right / 2 : 0;
      gshift += (want - gshift) * Math.min(1, 5 * dt);
      if (Math.abs(gshift) > 0.5) camera.setViewOffset(cw, ch, -gshift, 0, cw, ch); else camera.clearViewOffset();
    } else {
      const rad = 9;
      camera.position.set(c.x + Math.cos(a) * rad, c.y + 3.2, c.z + Math.sin(a) * rad);
      // on wide screens the menu sits on the left, so frame the car on the right
      const wide = window.innerWidth >= 1100, fx = -Math.cos(a), fz = -Math.sin(a), k = wide ? 3.2 : 0;
      camera.lookAt(c.x + fz * k, c.y + 0.8, c.z - fx * k);
    }
    camera.fov = 60;
  } else if (camMode === 2) {
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    camera.position.set(p.x + fx * 0.2, p.y + 1.75, p.z + fz * 0.2);
    camera.lookAt(p.x + fx * 20, p.y + 1.2, p.z + fz * 20);   // level: no pitch on slopes
    bankCam(p, dt);
    camFovBase = lerp(camFovBase || camera.fov, 78 + speedFov(p), Math.min(1, 4 * dt));
    camera.fov = camFovBase + NITRO_KICK * (p.nKick || 0) + NITRO_RAMP * (p.nRamp || 0);
  } else {
    // Drift cam: the more the car slides sideways, the more the camera swings
    // round to follow where the car is actually going instead of where its nose
    // points, so you see the car angled across the screen mid-drift.
    const spd = Math.hypot(p.vx || 0, p.vz || 0);
    const side = Math.abs((p.vx || 0) * Math.cos(p.heading) - (p.vz || 0) * Math.sin(p.heading));
    const wantDrift = spd > 8 && p.speed > 0 ? clamp((side - 2) / 7, 0, 1) : 0;
    p.camDrift = lerp(p.camDrift || 0, wantDrift, Math.min(1, (wantDrift > (p.camDrift || 0) ? 4 : 2.5) * dt));
    let slipA = Math.atan2(p.vx || 0, p.vz || 0) - p.heading;
    while (slipA > Math.PI) slipA -= Math.PI * 2;
    while (slipA < -Math.PI) slipA += Math.PI * 2;
    const aimHeading = p.heading + slipA * (gfx.motion && !quietMenus.matches ? .97 : .85) * p.camDrift;
    let turn = aimHeading - camHeading;
    while (turn > Math.PI) turn -= Math.PI * 2;
    while (turn < -Math.PI) turn += Math.PI * 2;
    camHeading += turn * Math.min(1, 5.5 * dt);
    const cam = CAMS[camMode];
    // The camera rides along with the car: only its offset is smoothed, so it
    // no longer trails further behind as you speed up.
    const back = cam.back + Math.abs(p.speed) * .001 + chaseMotion.surge;   // 0.1 cm per m/s: distance barely changes, arcade style (Joshua 12-05)
    // Keep the view level on slopes (no pitching). Going downhill the road behind
    // is higher, so lift the camera and its aim point together to stay above it.
    const lift = Math.max(0, -p.grade) * back;
    const rise = gfx.motion && !quietMenus.matches ?
      -.38 * smooth01(p.speed / 69) - chaseMotion.dip : .2 * clamp(Math.abs(p.speed) / 69,0,1);
    camOff.set(-Math.sin(camHeading) * back, cam.up + lift + rise, -Math.cos(camHeading) * back);
    camOffNow.lerp(camOff, Math.min(1, 14 * dt));
    const nfx = camMode === 0 ? 0.7 : 1;            // far chase: nitro camera effects 30% softer (Joshua 12-05)
    const lag = (gfx.boostFX && !quietMenus.matches ? NITRO_LAG : .1) * nfx * (p.nLag || 0);         // nitro: the camera trails for a moment, the car lurches away
    camera.position.set(p.x + camOffNow.x - Math.sin(camHeading) * lag, p.y + camOffNow.y, p.z + camOffNow.z - Math.cos(camHeading) * lag);
    camLook.set(p.x + Math.sin(aimHeading) * cam.ahead, p.y + cam.aim + camOffNow.y - cam.up - rise, p.z + Math.cos(aimHeading) * cam.ahead);
    camera.lookAt(camLook);
    camera.rotateX(cam.tilt * Math.PI / 180);       // positive tilt raises the view above the aim point
    bankCam(p, dt);
    camera.rotateZ(chaseMotion.roll);
    // nitro: the kick (nitroPulse) sits on top of the smoothed speed FOV, so it lands at once
    // far chase: every FOV change (speed widening and nitro) at half strength (Joshua 12-05)
    camFovBase = lerp(camFovBase || camera.fov, cam.fov + speedFov(p) * cam.fovFx, Math.min(1, 4 * dt));
    camera.fov = camFovBase + cam.fovFx * (NITRO_KICK * (p.nKick || 0) + NITRO_RAMP * (p.nRamp || 0));
  }
  if (cineOn && state === 'countdown') cineCamera();
  if (state !== 'menu') updateTunnel(dt);
  // a very small shake while the nitro burns, plus a fine engine buzz for the first half second
  if (gfx.shake && !quietMenus.matches && p.nitroOn && state === 'race' && !paused) {
    camera.position.x += (Math.random() - 0.5) * 0.04;
    camera.position.y += (Math.random() - 0.5) * 0.03;
    if (p.nShake > 0 && gfx.shake) {
      const a = 0.05 * p.nShake * (camMode === 0 ? 0.7 : 1);
      camera.position.x += Math.sin(clock * 97) * a + (Math.random() - 0.5) * a;
      camera.position.y += Math.sin(clock * 131 + 1.7) * a * 0.8;
    }
  }
  if (shake > 0.01 && !gfx.shake) shake = 0;
  if (shake > 0.01) {
    camera.position.x += (Math.random() - 0.5) * shake * 0.7;
    camera.position.y += (Math.random() - 0.5) * shake * 0.55;
    shake *= Math.exp(-6 * dt);
  }
  camera.updateProjectionMatrix();
}

