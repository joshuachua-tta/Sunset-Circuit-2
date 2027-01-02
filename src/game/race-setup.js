// Track select groups the tracks into biome folders (Joshua 12-05), each with Joshua's icon (a mask, so
// it takes the text colour). A track's folder comes from FOLDER_OF by id; reverse tracks share their base's.
const FOLDERS = [
  ['forest', 'Forest', 'data:image/png;base64,@asset(icons/biome-forest.png)'],
  ['desert', 'Desert', 'data:image/png;base64,@asset(icons/biome-desert.png)'],
  ['mountain', 'Mountain', 'data:image/png;base64,@asset(icons/biome-mountain.png)'],
  ['jungle', 'Jungle', 'data:image/png;base64,@asset(icons/biome-jungle.png)'],
  ['island', 'Island', 'data:image/png;base64,@asset(icons/biome-island.png)'],
  ['city', 'City', 'data:image/png;base64,@asset(icons/biome-city.png)']
];
const FOLDER_OF = { sunset: 'forest', lakeside: 'forest', hillzone: 'forest', rattlesnake: 'desert', quarry: 'desert', skyway: 'city', cityhard: 'city', serpent: 'jungle', cascade: 'jungle', veil: 'jungle', ridge: 'forest', threepeaks: 'mountain', manta: 'island', meteor: 'desert', orchid: 'jungle', switchyard: 'city', frostpeak: 'mountain', skibowls: 'mountain', summit: 'mountain', cove2: 'island', lagoon2: 'island', volcano2: 'island',
  canyon: 'desert', docks: 'city',
  nightshift: 'city', mirage: 'desert', cloudbreak: 'mountain', rainbird: 'jungle', kiln: 'forest', breakwater: 'island' };
const folderOf = def => FOLDER_OF[(def.base || def).id] || 'forest';
const courseOrder = ['Easy', 'Medium', 'Rally', 'Hard', 'Hybrid'];   // the unlock order too: Rally before Expert (Joshua 01-02)
// What players see (Joshua 12-23). The code and saves keep the old words, which are also the race difficulties.
const levelName = def => ({ Easy: 'Beginner', Medium: 'Advanced', Hard: 'Expert' }[def.level] || def.level);
const dirTag = rev => rev ? ' (R)' : ' (F)';             // short form of Forward / Reverse (Joshua 12-23)
function coursesIn(folder) {
  return TRACKS.filter(t => folderOf(t) === folder).sort((a, b) => courseOrder.indexOf(a.level) - courseOrder.indexOf(b.level));
}
function setCarType(type, keepSaved) {
  carType = type;
  if (!keepSaved) store.set('car', type.id);
  const old = player.model;
  scene.remove(old.group);
  old.paint.dispose(); applyAntenna(old, 'none');
  custom = loadCustom(type.id); player.colour = custom.body;
  player.model = makeCarModel(player.colour, type.id, custom);
  if (player.x != null) placeModel(player);
}
// Track Test's car: the Testca (Joshua 12-13), the Pegasus body with fixed TEST_STATS. Not buyable, not a rival, outside the PI rules.
function testCar() { const c = { ...CAR_TYPES.find(t => t.id === 'drifter') }; Object.assign(c, { name: 'Testca', makeName: 'Test' }); c.stats = Object.assign({}, TEST_STATS); deriveCar(c, c.stats); return c; }
function setCustom(changes) {
  Object.assign(custom, changes);
  player.colour = custom.body;
  wearLooks();                           // with the cart's looks on top, in the Garage
  saveCustom();
}
let cars = [];
let fieldSize = 16, difficulty = 'Medium', mode = 'race';   // mode: race, trial or test
// Joshua 12-04: Time Trial is endless with a rolling start, like Track Test;
// every lap pays credits + XP, and crossing the line refills the nitro
const ROLL_DISTANCE = 250; // metres remaining at GO in either rolling mode
const rolling = () => mode === 'test' || mode === 'trial';
// Joshua 12-20: each Time Trial lap pays like Race finish pay: full 100 m steps of TRACK_LEN x RACE_PAY_100M
const trialPay = () => Math.floor(TRACK_LEN / 100) * (RACE_PAY_100M[difficulty] || 90);
const RACE_LAPS = { Easy: 2, Medium: 3, Hard: 4 };   // Joshua 11-30: race length by difficulty
function raceLaps(def) { return RACE_LAPS[difficulty] - (def.hybrid ? 1 : 0); }
function lapText(def) { const n = raceLaps(def); return n + (n === 1 ? ' lap' : ' laps'); }
// Time Trial: alone, any car, any difficulty, nitro on, standing start, 3 laps.
// Track Test: the Pegasus (best top speed and launch, worst handling) at Hard speed, no nitro, rolling start, lap until you
// quit. Your fastest clean lap becomes the rivals' line, and Hard and Apex drive
// that line beside you (they cannot hit you) so you can see it copes.
// A private challenge uses race controls and a separate two-car field.
let sunsetDuel = null;
// Apex is a race selection. The duel retains Hard's player physics and lap counts.
function apexUnlocked(def) {
  const tracks = coursesIn(folderOf(def));
  return tracks.length === 5 && tracks.every(t => [t.id, t.rev.id].every(id =>
    profile.stats.hardWins[id] > 0 || profile.stats.best[id + '|Hard'] === 1));
}
function selectRaceDifficulty(value) {
  if (value === 'Apex') {
    if (mode !== 'race' || !apexUnlocked(TRACK)) return;
    if (!sunsetDuel) sunsetDuel = { apex: true, difficulty };
    difficulty = 'Hard';
  } else {
    sunsetDuel = null;
    difficulty = value;
    store.set('difficulty', difficulty);
  }
  diffBeforeTrial = null;
  refreshBest();
}
function leaveSunsetDuel() {
  const previous = sunsetDuel;
  sunsetDuel = null;
  difficulty = previous.difficulty;
  refreshBest();
}
let savedCar = null, raceDifficulty = null;
// Time Trial has no Easy (Joshua 12-11: fewer leaderboards as tracks are added); Easy stays in Race
const TRIAL_DIFFS = ['Medium', 'Hard'];
let diffBeforeTrial = null;
function setMode(m) {
  if (m === mode) return;
  if (m === 'trial' && !TRIAL_DIFFS.includes(difficulty)) { diffBeforeTrial = difficulty; difficulty = 'Medium'; }
  else if (mode === 'trial' && diffBeforeTrial) { if (difficulty === 'Medium') difficulty = diffBeforeTrial; diffBeforeTrial = null; }
  if (m === 'test') { savedCar = carType; raceDifficulty = difficulty; difficulty = 'Hard'; setCarType(testCar(), true); }
  else if (mode === 'test') { if (savedCar) setCarType(savedCar, true); if (raceDifficulty) difficulty = raceDifficulty; }
  mode = m;
  document.body.classList.toggle('test', m === 'test');
  refreshBest();
}
function refreshBest() { const v = parseFloat(store.get(bestKey(TRACK))); bestLap = v > 0 ? v : null; }

// Test ghosts borrow the two grid models. Never mutate shared paint or glass.
function testGhostLook(car, level) {
  if (car.undoGhost) { car.undoGhost(); car.undoGhost = null; }
  if (!level) return;
  const originals = new Map(), copies = new Map();
  function tint(mat) {
    if (!copies.has(mat)) {
      const copy = mat.clone();
      copy.transparent = true; copy.depthWrite = false; copy.opacity *= .32;
      if (copy.color) copy.color.lerp(new THREE.Color(level === 'Hard' ? 0x54e0e8 : 0xff68af), .65);
      copies.set(mat, copy);
    }
    return copies.get(mat);
  }
  car.model.group.traverse(o => {
    if (!o.material) return;
    originals.set(o, o.material);
    o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material);
  });
  car.undoGhost = () => {
    originals.forEach((mat, obj) => { obj.material = mat; });
    copies.forEach(mat => mat.dispose());
  };
}

function chooseField() {
  const racing = mode === 'race';
  fieldSize = sunsetDuel ? 2 : racing ? FIELD_BY_DIFF[difficulty] || 16 : mode === 'test' ? 3 : 1;
  if (sunsetDuel) {
    const match = allRivals.findIndex(c => c.model.design === carType.design);
    if (match > 0) [allRivals[0], allRivals[match]] = [allRivals[match], allRivals[0]];
  }
  allRivals.forEach((car, i) => {
    testGhostLook(car, mode === 'test' && i < 2 ? (i ? 'Apex' : 'Hard') : null);
    car.model.group.visible = i < fieldSize - 1; });
  const rivals = allRivals.slice(0, fieldSize - 1);
  // Vary driver targets across the grid without changing the underlying car.
  rivals.forEach((car, i) => {
    // Mix nearby skill ranks so faster drivers can catch slower starters.
    const group = Math.floor(i / 4) * 4;
    const rank = group + 4 <= rivals.length ? group + [0, 3, 1, 2][i % 4] : i;
    const t = rivals.length > 1 ? rank / (rivals.length - 1) : 0;
    const range = { Easy: .10, Medium: .06, Hard: .06 }[difficulty];
    car.pace = 1 - range * t;
    car.spread = (i % 2 ? -1 : 1) * (1.1 + (i % 3)*.55);
    // Each driver has their own habits, so they don't all trace the same rail:
    // a slow wander across the road (a few hundred metres per sway) and a
    // slightly braver or more careful corner speed, which moves braking points.
    const r = k => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
    car.wander = { a: 0.8 + 0.7 * r(1), w1: 2 * Math.PI / (280 + 260 * r(2)), w2: 2 * Math.PI / (130 + 90 * r(3)), p1: r(4) * 6.28, p2: r(5) * 6.28, p3: r(6) * 6.28 };
    car.bias = 1 - .025 * r(7);
    car.lanePref = r(8);
    car.driver = racing && !sunsetDuel ? DRIVER_STYLES[i % DRIVER_STYLES.length] : null;
    car.packAssist = car.recovery = car.flow = 0;
    if (sunsetDuel || mode === 'test') { car.pace = 1; car.spread = 0; car.wander.a = 0; car.bias = 1; }   // the test car drives the pure line
  });
  cars = rivals.concat([player]);
  if (cupOn && cupSlot != null) { cars.pop(); cars.splice(cupSlot, 0, player); }   // championship grid slot
  player.startSlot = cars.indexOf(player) + 1;
  if (TRACK) buildRacingLine();
}

// the body roll a car standing at prog (facing heading) needs to sit flat on the banked road, as player.js works it out
function gridRoll(prog, heading, d = 0) {
  const k = Math.floor(prog), f = prog - k, i = wrap(k), j = wrap(k + 1);
  return Math.atan(lerp(roadSlope(i, d), roadSlope(j, d), f) * (Math.cos(heading) * NX[i] - Math.sin(heading) * NZ[i]));
}
// Menus (Joshua 12-13): no rivals on the grid behind the track and car screens, and your car alone
// on the start line (its nose on the line), centred and tipped with the bank (Tundra Trails is steep).
// The race itself still lines up the full grid (startRace runs chooseField + gridReset again).
function menuGrid() {
  allRivals.forEach(car => { car.model.group.visible = false; });
  const p = player;
  p.prog = -2.4 / SEG; p.d = 0;
  const t = trackPoint(p.prog, 0);
  p.x = t.x; p.z = t.z; p.y = t.y; p.heading = t.heading; p.tilt = -Math.atan(t.grade);
  p.bankRoll = gridRoll(p.prog, p.heading);
  p.idx = wrap(Math.round(p.prog));
  placeModel(p);
}

// Measure each end of the grid in its driving direction. Some older lines sit
// on a gentle kink, so check for tight turns beyond the central 40 metres
// on either side, leaving room for the end cars and the chase camera.
function gridGap(middle) {
  let gap = GRID_GAP;
  for (const sign of [-1, 1]) {
    const slots = sign > 0 ? middle : cars.length - 1 - middle;
    if (!slots) continue;
    const heading = metres => trackPoint(sign * metres / SEG, 0).heading;
    const margin = sign < 0 ? 10 : 5;
    for (let m = 40; m <= slots * gap + margin; m += 2) {
      if (Math.cos(heading(m + 4) - heading(m - 4)) < Math.cos(Math.PI / 60)) {
        gap = Math.min(gap, (m - margin) / slots);
        break;
      }
    }
  }
  return Math.max(10, gap);  // keep 10 m along the road even when the grid extends into a bend
}

function resetDrive(car) {
  Object.assign(car, { vx: 0, vz: 0, gear: 0, shiftLeft: 0, steer: 0, nitro: mode === 'race' ? 0.5 : 1, nitroLock: false, nitroCooldown: 0, nitroBeep: 0, tyreGrip: 1, rallyGrip: 1, rallyBank: 0, liftTurn: 0, latA: 0, slideOpened: false,
                          pitch: 0, grade: 0, drifting: false, nitroOn: false, tow: 0, inTow: false, driftHold: 0, counterT: 0, driftMult: 1, handWas: false, nitroFov: 0 });
}

function gridReset() {
  packFront = -Infinity; packSplits.length = 0; packTime = 0;
  clearSkids();
  const beam = player.model?.beam;
  if (beam) {
    const wide = NIGHT;
    beam.material.map = wide ? sunsetHeadlights() : beamTex;
    beam.material.color.setHex(wide ? 0xffebc8 : 0xffd896);
    beam.scale.set(wide ? 12/7 : 1, wide ? 28/18 : 1, 1);
    beam.position.z = player.model.wheelZ + (wide ? 14.2 : 9.2);
  }
  const solo = cars.length === 1 || mode === 'test';
  // Even fields put the second middle driver on the stripe, with the player last.
  const middle = Math.floor(cars.length / 2), gap = solo ? GRID_GAP : gridGap(middle);
  cars.forEach((car, slot) => {
    if (car.model?.paint) {
      car.model.circuitLight = TRACK.theme;
      reflectModel(car.model);
    }
    // F1-style staggered grid: two columns, each car one gap behind the one before.
    // The player is always last in the list, so always at the back.
    car.prog = (solo ? -9 - slot * gap : (middle - slot) * gap) / SEG;
    car.d = solo ? 0 : (slot % 2 ? -4.5 : 4.5);
    if (!car.isPlayer) {
      const type = sunsetDuel || mode === 'test' ? carType : BUILT_CARS.find(c => c.design === car.model.design);
      car.tap = 0; car.preview = null;
      car.launch = mode === 'race' ? gridLaunch(car.prog, car.d) : null;
      const level = mode === 'test' ? (slot ? 'Apex' : 'Hard') : null;
      car.spec = rivalSpec(type, level);
      if (level) { car.name = level; car.lastTestLap = null; }
      car.plan = rivalPlan(car.spec);
      for (const f of car.model.flames) f.visible = false;
      if (sunsetDuel) car.name = 'Apex';
    }
    car.wallHits = 0; car.inWall = false;
    car.speed = 0; car.lightMode = 0; car.brakeHold = 0;      // brake lights never carry over from the last race
    car.finish = null;
    car.best = null;
    car.lapStart = 0;
    car.timing = false;
    // Distance remaining under player control after the rolling countdown.
    if (car.isPlayer && rolling()) { car.prog = -(ROLL_SPEED() * 3.2 + ROLL_DISTANCE) / SEG; car.d = 0; car.rollS = car.prog * SEG; }
    if (!car.isPlayer && mode === 'test') { car.prog = -ROLL_DISTANCE / SEG; car.d = slot ? 2.5 : -2.5; }
    car.lapsDone = 0; car.cpNext = 0; car.splits = [];
    const p = trackPoint(car.prog, car.d);
    car.x = p.x; car.z = p.z; car.y = p.y; car.heading = p.heading; car.tilt = -Math.atan(p.grade);
    car.bankRoll = gridRoll(car.prog, car.heading, car.d);   // sit tipped with the road's bank (was left flat on banked grids)
    car.idx = wrap(Math.round(car.prog));
    resetDrive(car);
    if (mode === 'test') {
      car.speed = ROLL_SPEED();
      car.vx = Math.sin(car.heading) * car.speed;
      car.vz = Math.cos(car.heading) * car.speed;
      car.gear = gearOf(car.speed / speedScale());
    }
    car.yawRate = 0; car.steerAngle = 0; car.roll = 0; car.slip = 0; car.pass = null; car.passAfter = 0; car.aimOff = undefined; car.dodgeT = 0; car.dodge = 0; car.wobble = 0; car.wob = 0;
  });
  if (mode === 'trial') {
    player.speed = ROLL_SPEED();
    player.vx = Math.sin(player.heading) * player.speed;
    player.vz = Math.cos(player.heading) * player.speed;
    player.gear = gearOf(player.speed / speedScale());
  }
  cars.forEach(placeModel);
}

// position plus heading, with the car tipped to match the slope it is on
// 0 lamps off, 1 braking (red glow), 2 handbrake (faint yellow glow)
function setTailLights(m, mode) {
  if (m.lightMode === mode || !m.brakeMat) return;
  m.lightMode = mode;
  m.brakeMat.color.setHex(mode === 1 ? 0xffffff : mode === 2 ? 0xc0a070 : BRAKE_DIM);
  m.glowMat.color.setHex(mode === 1 ? 0xff2a3c : 0xffd070);
  m.glowMat.opacity = mode === 1 ? 0.9 : 0.35;
  m.glows.forEach(sp => { sp.visible = mode > 0; });
}
// The road ribbon is 6 cm above the driving reference. Keep the decals
// parallel to the road even when the car has extra visual yaw in a slide.
const ROAD_SURFACE_Y = .06;
const roadPose = new THREE.Euler(), roadYaw = new THREE.Quaternion();
function placeModel(car) {
  const m = car.model;
  setTailLights(m, car.lightMode || 0);
  m.group.position.set(car.x, (car.y || 0) + ROAD_SURFACE_Y, car.z);
  const yaw = car.heading + (car.slip || 0) + (car.wob || 0);
  m.group.rotation.set(car.tilt || 0, yaw, car.bankRoll || 0, 'YXZ');
  const ground = m.ground;
  ground.quaternion.copy(m.group.quaternion).invert();
  ground.position.set(0, .008, 0).applyQuaternion(ground.quaternion);
  roadPose.set(car.tilt || 0, car.heading, car.bankRoll || 0, 'YXZ');
  ground.quaternion.multiply(roadYaw.setFromEuler(roadPose));
  ground.rotateY(yaw - car.heading);
  m.pools.position.copy(ground.position);
  m.pools.quaternion.copy(ground.quaternion);
  if (m.ug && m.ug.visible) {
    m.ugPool.opacity = NIGHT ? 0.95 : 0.7;                       // stronger at night
    if (m.glowAnim) animGlow(m, clock, m.ugPool.opacity);
  }
  if (m.beam) {
    // rivals' beams only near you: two dozen see-through beams was a lot of overdraw at night
    const on = NIGHT && gfx.lights && (car.isPlayer || (car.x - player.x) ** 2 + (car.z - player.z) ** 2 < 4900);
    if (m.beam.visible !== on) m.beam.visible = on;
    if (on) m.beam.material.opacity = car.isPlayer ? 0.42 : 0.14;     // rivals' lights are dim
  }
  if (gfx.shadows && m.cast) {
    // turn the world-space "away from the sun" offset into the car's own frame
    const c = Math.cos(yaw), sn = Math.sin(yaw), L = SUN_AWAY.len;
    m.cast.position.x = (SUN_AWAY.x * c - SUN_AWAY.z * sn) * L;
    m.cast.position.z = (SUN_AWAY.x * sn + SUN_AWAY.z * c) * L;
  }
}
// Body roll from cornering: the body leans to the outside of the bend (the
// inside lifts), and only once the car is cornering hard (over 20 m/s^2).
function cornerRoll(lat) {
  return Math.sign(lat) * clamp((Math.abs(lat) - 20) / 25, 0, 1) * 0.07;
}

