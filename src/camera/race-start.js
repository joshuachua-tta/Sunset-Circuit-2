// ---------------------------------------------------------------- race start show
// 12-24: title shots of the track and the grid, then 3-2-1-GO, and on "1" the camera flies into your driving
// view without a cut, for every camera. The grid pan is longer on the harder difficulties, which have bigger
// grids (Joshua 12-01). Every race picks other shots than the last one. Space, Enter, A or a tap skips to the 3.
// Looks only: nothing here touches the cars, the clock or the driving cameras.
const INTRO_BY_DIFF = { Easy: 3, Medium: 4, Hard: 5 }, COUNT_T = 3.2;
let intro = 0, introLen = 4, cineOn = false;
let startCuts = null, gridPop = 0;            // this race's shots; time left of an exhaust pop
const lastCuts = {};
const showEl = document.createElement('div');
showEl.id = 'startShow';
showEl.innerHTML = '<div class="showCard" id="showCard"></div><div class="lamps" id="lamps" aria-hidden="true"><i></i><i></i><i></i></div>' +
  '<button type="button" class="showSkip" id="introSkip"><i class="byKey">Press space to skip</i><i class="byTap">Tap to skip</i><i class="byPad">Press A to skip</i></button>';
document.body.appendChild(showEl);
$('introSkip').addEventListener('click', () => { showSkip(); canvas.focus(); });

function setCine(on) {
  on = on && !quietMenus.matches; cineOn = on;
  document.body.classList.toggle('cine', on);
  if (!on) { document.body.classList.remove('cineOut', 'cineIntro'); showCard(''); updateCineBars(); }
}
// a point on the track at a fractional sample position, d metres to the side, up metres high
function trackPt(prog, d, up) {
  const i = Math.floor(prog), t = prog - i, a = wrap(i), b = wrap(i + 1);
  return new THREE.Vector3(lerp(PX[a] + NX[a] * d, PX[b] + NX[b] * d, t), lerp(H[a] + roadRise(a, d), H[b] + roadRise(b, d), t) + up,
                           lerp(PZ[a] + NZ[a] * d, PZ[b] + NZ[b] * d, t));
}
// the furthest a camera can stand to one side (side = -1 or 1) without leaving the road's barriers
const besideRoad = (prog, side, want) => { const i = wrap(Math.round(prog)); return side * Math.min(want, wallAt(i) - 0.8); };
// cinema bars: full height through the shots, then they slide away on the last beat (and at the finish: finish-show.js)
function updateCineBars() {
  if (cineOn && state !== 'countdown') setCine(false);           // left for the menu mid-countdown
  const full = Math.max(0.07, (1 - (window.innerWidth / window.innerHeight) / 2.39) / 2);
  if (showEl.barNow !== full) showEl.style.setProperty('--bar', ((showEl.barNow = full) * 100).toFixed(2) + 'vh');      // the Skip button sits on the bar
  const k = fin ? finishBars() : !cineOn ? 0 : intro > 0 ? 1 : smooth01(countdown);
  const hgt = (k * full * 100).toFixed(2) + 'vh';
  if ($('lbTop').style.height !== hgt) { $('lbTop').style.height = hgt; $('lbBot').style.height = hgt; }
}

// ---- the titles
let cardNow = '';
function showCard(html) {
  if (html === cardNow) return;
  cardNow = html;
  const el = $('showCard');
  el.classList.remove('in');
  if (!html) return;
  el.innerHTML = html;
  void el.offsetWidth; el.classList.add('in');
}
const cardHTML = (kicker, title, sub) => '<small>' + kicker + '</small><b>' + title + '</b><span>' + sub + '</span>';
function trackCard() {
  const def = TRACK.base || TRACK;
  return cardHTML(def.biome + ' · ' + levelName(def), def.name + dirTag(reverseOn),
    (sunsetDuel ? 'Duel vs Apex' : (cupOn ? cupOf(profile.cup.id).name + ' · Race ' + (profile.cup.race + 1) + ' of ' + CUP_RACES : 'Single Race') + ' · ' + difficulty) + ' · ' + lapText(TRACK));
}

// ---- the shots. Each takes u (0 to 1) and returns where the camera is, what it looks at, its tilt and its zoom.
const carPt = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(player.model.group.quaternion).add(player.model.group.position);
const PAN_CARS = 6, panFront = () => cars[Math.max(0, cars.length - PAN_CARS)].prog;   // only the back of the grid (Joshua 12-23)
const START_SHOTS = {
  track: [
    (u, front) => ({ pos: trackPt(front + lerp(3, -7, u) / SEG, lerp(-9, 4, u), lerp(18, 11, u)), look: trackPt(front - 34 / SEG, 0, 0.7), tilt: lerp(-6, 0, u), fov: 57 }),
    // from the kerb in front of pole, rising to show the whole grid
    (u, front) => ({ pos: trackPt(front + lerp(9, 15, u) / SEG, besideRoad(front, 1, lerp(6.5, 2, u)), lerp(0.55, 5.6, smooth01(u))), look: trackPt(front - lerp(3, 26, u) / SEG, lerp(-1.5, 0, u), 0.8), tilt: lerp(5, 0, u), fov: lerp(50, 58, u) }),
    // over the back of the grid towards the start line
    (u, front, rear) => ({ pos: trackPt(rear + lerp(-16, 4, u) / SEG, lerp(3, -1, u), lerp(4, 6.2, u)), look: trackPt(rear + lerp(14, 44, u) / SEG, 0, 1.2), tilt: lerp(4, 0, u), fov: 60 })
  ],
  grid: [
    // The pan covers the last PAN_CARS cars. Between the two columns, low, ending at the last car
    (u, front, rear) => { front = panFront(); const k = lerp(front, rear + 4 / SEG, u);
      return { pos: trackPt(k, 0, lerp(2.7, 0.92, u)), look: trackPt(k - 12 / SEG, cars[cars.length - 1].d * u ** 5, 0.65), tilt: lerp(1, 7, u), fov: 68 }; },
    // along the outside of the grid with a longer lens
    (u, front, rear) => { front = panFront(); const k = lerp(front + 2 / SEG, rear + 3 / SEG, smooth01(u) * 0.5 + u * 0.5), side = player.d > 0 ? 1 : -1;
      return { pos: trackPt(k, besideRoad(k, side, 9.4), 1.05), look: trackPt(k - 5 / SEG, side * 2, 0.7), tilt: -3 * side, fov: 50 }; }
  ],
  you: [
    (u, f, r, side) => { const a = lerp(0.95, 0.4, u) * side; return { pos: carPt(Math.sin(a) * 5, lerp(0.55, 0.95, u), Math.cos(a) * 5), look: carPt(0, 0.62, 0.2), tilt: -4 * side, fov: 44 }; },
    (u, f, r, side) => { const a = lerp(2.5, 1.75, u) * side; return { pos: carPt(Math.sin(a) * 4.8, lerp(1.5, 0.6, u), Math.cos(a) * 4.8), look: carPt(0, 0.6, 0), tilt: 4 * side, fov: 46 }; }
  ],
  // the 3 and the 2, as pairs
  beats: [
    [(u, f, r, side) => ({ pos: carPt(side * lerp(2.65, 1.28, u), 0.53 + 0.32 * u, 3.83), look: carPt(0.26 * side, 0.72, 1.62), tilt: -11, fov: 43 }),
     (u, f, r, side) => { const m = player.model; return { pos: carPt(side * (m.wheelX + 1.6), 0.48, m.wheelZ + 0.85 - 1.55 * u), look: carPt(side * m.wheelX, 0.5, m.wheelZ - 0.24), tilt: 13, fov: 45 }; }],
    [(u, f, r, side) => ({ pos: carPt(side * 0.35, lerp(0.34, 0.5, u), lerp(5.6, 4.3, u)), look: carPt(0, 0.62, 1), tilt: 5 * side, fov: 40 }),
     (u, f, r, side) => ({ pos: carPt(side * 3.5, 0.62, lerp(1.5, -0.7, u)), look: carPt(0, 0.62, lerp(0.7, -0.5, u)), tilt: -7 * side, fov: 47 })],
    [(u, f, r, side) => ({ pos: carPt(side * lerp(1.7, 1.25, u), lerp(0.42, 0.52, u), lerp(-4.2, -3.5, u)), look: carPt(side * 0.3, 0.5, -1.7), tilt: 9 * side, fov: 42 }),
     (u, f, r, side) => ({ pos: carPt(side * lerp(3.1, 2.5, u), lerp(1.5, 0.85, u), lerp(2.6, 3.3, u)), look: carPt(0, 0.62, 0.5), tilt: -8 * side, fov: 44 })]
  ]
};
function newCut(kind) {
  const n = START_SHOTS[kind].length;
  let k = Math.floor(Math.random() * n);
  if (k === lastCuts[kind]) k = (k + 1) % n;
  return START_SHOTS[kind][lastCuts[kind] = k];
}
// called by startRace once the grid is set
function startShow() {
  setCine(!rolling());
  introLen = INTRO_BY_DIFF[difficulty] || 4;
  intro = cineOn ? introLen : 0;                                  // nothing to wait for with reduced motion
  gridPop = 0;
  $('lamps').className = 'lamps';
  // Easy's 3 seconds hold two shots, the longer intros also introduce your car
  startCuts = { beats: newCut('beats'), plan: introLen <= 3 ? [[0.45, newCut('track'), trackCard], [1, newCut(player.startSlot === cars.length ? 'grid' : 'you')]] :
    [[0.36, newCut('track'), trackCard], [0.7, newCut('grid')], [1, newCut('you')]] };
}
// Space, Enter, gamepad A or a tap: leave the intro, the finish shots or a reward card. True when there was one to leave.
function showSkip() {
  if (rewardOn) { rewardNext(); return true; }
  if (pod && !pod.on) return true;                                // fading to the podium
  if (payOn) { payOn.skip(); return true; }                       // the rewards are counting up
  if (fin) { if (fin.t > 0.8) endFinishShow(); return true; }
  if (state !== 'countdown' || paused || !cineOn || intro <= 0) return false;
  intro = 0;
  if (!music.lead?.paused) musicLeadIn(countdown);                // the chorus still lands on GO; after a pause the song just plays on
  return true;
}
function cineCamera() {
  const front = cars[0].prog, rear = cars[cars.length - 1].prog, side = player.d > 0 ? -1 : 1;
  const aim = s => { camera.position.copy(s.pos); camera.lookAt(s.look); camera.rotateZ(s.tilt * Math.PI / 180); camera.fov = s.fov; };
  if (intro > 0) {
    const t = clamp(1 - intro / introLen, 0, 1), k = startCuts.plan.findIndex(s => t <= s[0]), from = k ? startCuts.plan[k - 1][0] : 0;
    aim(startCuts.plan[k][1]((t - from) / (startCuts.plan[k][0] - from), front, rear, side));
    return;
  }
  if (countdown > 2) { aim(startCuts.beats[0]((COUNT_T - countdown) / (COUNT_T - 2), front, rear, side)); return; }
  if (countdown > 1) { aim(startCuts.beats[1](2 - countdown, front, rear, side)); return; }
  // The last beat is one move from low behind the car into the driving view, eased along a sine (Joshua 12-23):
  // at rest on "1", fastest halfway, at rest again on GO. Place, direction and zoom share the same easing.
  const e = (1 - Math.cos(Math.PI * clamp(1 - countdown, 0, 1))) / 2;
  const from = carPt(-side * 1.85, 0.6, -3.7), to = camera.position.clone(), toRot = camera.quaternion.clone(), toFov = camera.fov;
  // a gentle arc; the hood view goes over the roof instead of through the rear glass
  const via = camMode === 2 ? carPt(-side * 0.6, 3.4, -2.6) : from.clone().lerp(to, 0.5).add(new THREE.Vector3(0, 0.15, 0));
  const arc = u => from.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(via, 2 * u * (1 - u)).addScaledVector(to, u * u);
  // measured along the arc, so the camera's real speed follows the sine
  const run = [0]; let last = from;
  for (let n = 1; n <= 40; n++) { const pt = arc(n / 40); run.push(run[n - 1] + pt.distanceTo(last)); last = pt; }
  const want = e * run[40]; let n = 1; while (n < 40 && run[n] < want) n++;
  camera.position.copy(from); camera.lookAt(carPt(0, 0.72, -0.6)); camera.rotateZ(-side * 8 * Math.PI / 180);
  camera.quaternion.slerp(toRot, e);
  camera.position.copy(arc((n - 1 + (want - run[n - 1]) / Math.max(1e-6, run[n] - run[n - 1])) / 40));
  camera.fov = lerp(47, toFov, e);
}

// ---- 3, 2, 1, GO. The sounds are in this one place.
function startBeat(n) {
  flash(String(n), 1.2);
  if (n === lastBeep) return;
  lastBeep = n; beep(523, 0.2, START_BEEP);
  document.body.classList.remove('go');
  $('lamps').className = 'lamps on' + (4 - n);
  if (quietMenus.matches) return;
  gridPop = 0.16;
  $('flash').animate?.([{ scale: '1.9', opacity: 0 }, { scale: '.94', opacity: 1, offset: 0.55 }, { scale: '1', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
let goTimer = 0;
function startGo() {
  flash('GO!', 0.85); beep(1046, 0.55, START_BEEP);
  document.body.classList.add('go');
  $('lamps').className = 'lamps green';
  clearTimeout(goTimer);
  goTimer = setTimeout(() => { document.body.classList.remove('go'); $('lamps').className = 'lamps'; }, 850);
  if (!cineOn) return;
  setCine(false);
  $('flash').animate?.([{ scale: '.5', opacity: 0 }, { scale: '1.12', opacity: 1, offset: 0.2 }, { scale: '1', opacity: 1, offset: 0.65 }, { scale: '1.7', opacity: 0 }], { duration: 850, easing: 'ease-out', fill: 'none' });
  const wf = $('whiteflash'); wf.classList.remove('go'); void wf.offsetWidth; wf.classList.add('go');
}
// The race display stays hidden until 1 s after GO, then fades in over 1 s (Joshua 12-23). 0 = hidden, 1 = shown.
// Rolling starts (Time Trial, Track Test) keep it all the time.
const hudAlpha = () => rolling() ? 1 : state === 'countdown' ? 0 : state === 'race' ? clamp(raceTime - 1, 0, 1) : 1;
// every frame, after the cars have moved: titles, the HUD coming back, brake lights, revs and exhaust pops
function updateStartShow(dt) {
  const hud = hudAlpha();
  document.body.classList.toggle('hudHide', hud <= 0);
  document.body.classList.toggle('hudFade', hud > 0 && hud < 1);
  if (state !== 'finished') { if (fin) { fin = null; finEl.hidden = true; } if (rewardOn) closeRewards(); if (pod) closePodium(); }   // left for the menu
  if (!cineOn || state !== 'countdown') return;
  const t = 1 - intro / introLen;
  // the only message (Joshua 12-23): it stays up, then fades out over the whole of the last shot, the one on your car
  const last = startCuts.plan[startCuts.plan.length - 2][0];
  showCard(intro > 0 ? trackCard() : '');
  $('showCard').style.opacity = intro > 0 && t > last ? (1 - (t - last) / (1 - last)).toFixed(3) : '';
  document.body.classList.toggle('cineIntro', intro > 0);
  document.body.classList.toggle('cineOut', intro <= 0 && countdown < 0.9);
  if (paused) return;
  for (const car of cars) setTailLights(car.model, 1);            // the whole grid on its brakes; they let go at GO
  // the body trembles only while its engine is revved, and stays still at idle (Joshua 12-23)
  const m = player.model;
  for (const car of cars) {
    const revs = car.isPlayer ? audio?.me?.freeRev || 0 : intro > 0 ? car.gridRev || 0 : 0;
    car.model.chassis.rotation.x = -(car.pitch || 0) + 0.0028 * smooth01((revs - 0.08) / 0.8) * Math.sin(clock * 74 + car.prog);
  }
  if ((gridPop -= dt) > 0) for (const f of m.flames) { f.visible = true; f.scale.set(0.8, 0.8, 0.5 + Math.random() * 0.6); }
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
// Garage camera (12-12): eases between the slow orbit, the nitro page's rear three-quarter view and VIEW's free
// camera, and shifts the picture so the car sits in the space right of the menu panel (phones too)
let gcam = null, gshift = 0;
const gcamP = new THREE.Vector3(), gcamL = new THREE.Vector3();
function updateCamera(dt) {
  const p = player;
  nitroPulse(p, dt);
  updateChaseMotion(p, dt);
  const inGarage = state === 'menu' && menuStep === 'garage';
  if (!inGarage && (gcam || gshift)) { gcam = null; gshift = 0; camera.clearViewOffset(); }
  const cruising = state === 'finished';
  if (cruising !== document.body.classList.contains('cruise')) document.body.classList.toggle('cruise', cruising);
  if (cruising) finishCamera(p, dt);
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
    const cam = CAMS[camMode], up = camUp(cam);
    // The camera rides along with the car: only its offset is smoothed, so it
    // no longer trails further behind as you speed up.
    const nitroFov = cam.fovFx * (NITRO_KICK * (p.nKick || 0) + NITRO_RAMP * (p.nRamp || 0));
    const wide = (camFovBase || cam.fov) - cam.fov, far = camBack(cam, wide), near = camBack(cam, wide, nitroFov) - far, ahead = cam.ahead - (far + near - cam.back);     // further back at low speed, at the same downward angle
    const back = far + Math.abs(p.speed) * .001 + chaseMotion.surge;   // 0.1 cm per m/s: distance barely changes, arcade style (Joshua 12-05)
    // Keep the view level on slopes (no pitching). Going downhill the road behind
    // is higher, so lift the camera and its aim point together to stay above it.
    const lift = Math.max(0, -p.grade) * back;
    const rise = gfx.motion && !quietMenus.matches ?
      -.38 * smooth01(p.speed / 69) - chaseMotion.dip : .2 * clamp(Math.abs(p.speed) / 69,0,1);
    camOff.set(-Math.sin(camHeading) * back, up + lift + rise, -Math.cos(camHeading) * back);
    camOffNow.lerp(camOff, Math.min(1, 14 * dt));
    const nfx = camMode === 0 ? 0.7 : 1;            // far chase: nitro camera effects 30% softer (Joshua 12-05)
    const lag = (gfx.boostFX && !quietMenus.matches ? NITRO_LAG : .1) * nfx * (p.nLag || 0) + near;  // near: moves in at once with the nitro zoom. Nitro: the camera trails for a moment, the car lurches away
    camera.position.set(p.x + camOffNow.x - Math.sin(camHeading) * lag, p.y + camOffNow.y, p.z + camOffNow.z - Math.cos(camHeading) * lag);
    camLook.set(p.x + Math.sin(aimHeading) * ahead, p.y + cam.aim + camOffNow.y - up - rise, p.z + Math.cos(aimHeading) * ahead);
    camera.lookAt(camLook);
    camera.rotateX(cam.tilt * Math.PI / 180);       // positive tilt raises the view above the aim point
    camera.rotateZ(chaseMotion.roll);
    // nitro: the kick (nitroPulse) sits on top of the smoothed speed FOV, so it lands at once
    // far chase: every FOV change (speed widening and nitro) at half strength (Joshua 12-05)
    camFovBase = lerp(camFovBase || camera.fov, cam.fov + speedFov(p) * cam.fovFx, Math.min(1, 4 * dt));
    camera.fov = camFovBase + nitroFov;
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

