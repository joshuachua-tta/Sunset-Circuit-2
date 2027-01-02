// ---------------------------------------------------------------- the coach in a new player's first race
// Joshua 01-02: the whole race slows to a crawl to teach each control at the right spot on Sunset Circuit. The keys to press
// are shown big; full speed comes back once the player presses them, and there is no time limit. Each control slows the race
// once. When the car is about to run onto the grass it slows again and shows which way to steer (the player steers), up to
// GRASS_SAVES times, then the same tip comes at full speed. Only while the new player guide is on (menus/guide.js).
const COACH_PACE = 0.001, GRASS_SAVES = 3;
// [id, lap, metres after the line, length of road where it may still start]. A lesson that was missed comes a lap later.
const COACH_LESSONS = [['steer', 0, 385, 70], ['brake', 0, 845, 70], ['nitro', 1, 25, 200]];
// Drifting is taught later (Joshua 01-02: Sunset Circuit is too easy for it), in the first race on Rattlesnake Rails, on any
// difficulty: its first three bends are right angles the same way round. One slowdown, at the first
// of them that the car reaches slowly enough to hold the slide (DRIFT_TOP m/s), then a tip at full speed before the others.
const DRIFT_TRACK = 'rattlesnake', DRIFT_TOP = 54, DRIFT_LESSON = [['drift', 0, 250, 30], ['drift', 0, 432, 20], ['drift', 0, 612, 20]];
// Dirt (Joshua 01-02): the tail slides out there without the handbrake. In the first race with dirt, any track and difficulty, the
// race slows once in the first real slide, when the nose already points past the road ahead, to teach steering the other way.
const DIRT_SLIDE = 0.3;                          // radians between where the car points and where it goes
let coach = null, driveInput = { gas: 0, brake: 0, turn: 0, hand: false, nitro: false };
const coachBox = document.createElement('div');
coachBox.id = 'coach'; coachBox.hidden = true;
coachBox.innerHTML = '<div class="cveil"></div><div class="csay" role="status"></div>';
document.body.appendChild(coachBox);

function startCoach() {                          // every race start; a restart teaches again
  const first = guideOn() && !cupOn, drift = profile.guide === 'done' && profile.drift !== 'done' && !testMode && TRACK.id === DRIFT_TRACK;
  const dirt = profile.guide === 'done' && profile.dirt !== 'done' && !testMode && (RALLY || !!TRACK.data.dirt?.some(Boolean));
  coach = mode === 'race' && !sunsetDuel && (first || drift || dirt) ? { first, dirt, lessons: first ? COACH_LESSONS : drift ? DRIFT_LESSON : [], done: first ? {} : { go: true, steer: true, brake: true },
    now: first ? 'go' : null, turn: 0, held: 0, slow: 0, wait: 0.9, praise: 0, saves: 0, tip: '', tipFor: 0, grassWait: 0, stuck: 0, passed: false } : null;
  showCoach();
}
// the driving help waits for the lesson it belongs to
const coachTaught = id => !coach || !!coach.done[id] && !coach.now;
const coachPace = () => coach ? lerp(1, COACH_PACE, smooth01(coach.slow)) : 1;
// +1 right, -1 left: the way the road goes over the next m metres
function bendAhead(m) {
  const a = player.idx, b = wrap(a + Math.round(m / SEG));
  return TX[a] * TZ[b] - TZ[a] * TX[b] > 0 ? 1 : -1;
}
// How far the car slides: radians from where it goes to where it points, + when the nose is turned to the right
function slideAngle() {
  const p = player, a = Math.atan2(p.vx, p.vz) - p.heading;
  return p.speed < 10 ? 0 : Math.atan2(Math.sin(a), Math.cos(a));
}
// How much further the nose still has to turn (sine) in direction turn to point along the road half a second ahead
function noseLeft(turn) {
  const p = player, j = wrap(p.idx + Math.round(p.speed * 0.5 / SEG));
  return (Math.sin(p.heading) * TZ[j] - Math.cos(p.heading) * TX[j]) * turn;
}
// the keys, and the phone buttons to light up, for one control
function coachKeys(id, turn) {
  const side = turn < 0 ? 'left' : 'right', steer = touch.on ? [turn < 0 ? '&#9664;' : '&#9654;', turn < 0 ? 'tbL' : 'tbR'] : pad.on ? ['Stick ' + side] : [turn < 0 ? 'A' : 'D'];
  const pick = (key, button, zone) => touch.on ? [button, zone] : pad.on ? [button] : [key];
  const gas = touch.on ? ['ACCEL', 'tbA'] : [pad.on ? 'RT' : 'W'], brake = touch.on ? ['BRAKE', 'tbB'] : [pad.on ? 'LT' : 'S'];
  const drift = [touch.on ? brake : [pad.on ? 'A button' : 'Space'], steer];
  return { go: [gas], steer: [steer], grass: [steer], dirt: [steer], brake: [brake], drift, again: drift,
    nitro: touch.on ? [['ACCEL &#9650; slide up', 'tbA']] : [gas, [pad.on ? 'X' : 'Shift']], stuck: [touch.on ? ['Pause, then Back to track'] : [pad.on ? 'LB' : 'R']] }[id] || [];
}
function coachText(id, turn) {
  const side = turn < 0 ? 'left' : 'right';
  return {
    go: ['Let’s go!', 'Hold to drive.'],
    steer: ['A bend is coming', 'Hold to turn ' + side + '.'],
    brake: ['Sharp bend!', 'Hold to slow down, then turn.'],
    drift: ['Time to drift!', 'Hold both to slide round the bend.'],
    nitro: ['Straight road!', touch.on ? 'Keep holding and slide your finger up for a burst of speed.' : 'Hold both for a burst of speed.'],
    grass: ['Grass ahead!', 'Hold to turn ' + side + '.'],
    dirt: ['The back is sliding!', 'Steer the other way to catch it. Hold ' + side + '.'],
    caught: ['You caught it!', 'Let go now. On dirt, steer early and gently.'],
    good: ['Nice!', { dirt: 'Hold until the car is straight.', go: 'Keep holding.', steer: 'Let go when the car is straight.', grass: 'Let go when the car is straight.', brake: 'Now turn ' + side + '.', drift: 'Keep holding.', nitro: 'The blue bar fills up again by itself.' }[coach.last]],
    letgo: ['Let go now!', 'The car straightens up. Drifting fills your nitro.'],
    again: ['Drift again!', 'Hold both, then let go.'],
    pass: ['Car ahead', 'Follow close to go faster, then pull out and pass.'],
    stuck: ['Stuck or facing the wrong way?', 'This puts you back on the road.']
  }[id];
}
let coachShown = '';
function showCoach() {
  const c = coach, live = c && state === 'race' && !paused, id = !live ? '' : c.now ? (c.wait > 0 ? '' : c.now) : c.praise > 0 ? 'good' : c.tipFor > 0 ? c.tip : '';
  coachBox.classList.toggle('slow', !!(live && c.now));
  const key = id && [id, c.turn, touch.on, pad.on].join();
  if (key === coachShown) return;
  coachShown = key;
  coachBox.hidden = !id;
  const keys = id ? coachKeys(id, c.turn) : [], [title, text] = id ? coachText(id, c.turn) : [];
  for (const z of ['tbL', 'tbR', 'tbB', 'tbA']) $(z).classList.toggle('teach', keys.some(k => k[1] === z));
  if (id) coachBox.lastChild.innerHTML = '<b>' + title + '</b>' + (keys.length ? '<div>' + keys.map(k => '<kbd>' + k[0] + '</kbd>').join('<i>+</i>') + '</div>' : '') + '<p>' + text + '</p>';
}
function coachPressed(id, turn) {
  const q = driveInput, steering = q.turn * turn > 0.3;
  return id === 'go' ? q.gas > 0.2 : id === 'brake' ? q.brake > 0.2 : id === 'drift' ? q.hand && steering : id === 'nitro' ? q.nitro && q.gas > 0.2 : steering;
}
function coachTip(id, seconds) { coach.tip = id; coach.tipFor = seconds; }
// Once a frame, in real seconds, before the race moves on
function updateCoach(dt) {
  const c = coach;
  if (!c || paused) { if (c) showCoach(); return; }
  if (state !== 'race') { if (state !== 'countdown') coach = null; showCoach(); return; }
  const p = player, pace = coachPace();
  c.wait -= dt; c.praise -= dt; c.tipFor -= dt; c.grassWait -= dt;
  if (c.now) {
    c.held = c.wait < -0.4 && coachPressed(c.now, c.turn) ? c.held + dt : 0;       // long enough on screen to be seen
    if (c.held > 0.08) { c.done[c.now] = true; c.last = c.now; c.praise = 1.4; if (c.now === 'drift' || c.now === 'dirt') { c.slide = true; c.praise = 4; profile[c.now] = 'done'; saveProfile(); } c.grassWait = 1.2; c.now = null; }
  } else if (Math.abs(p.d) < RW[p.idx] && p.speed > 9) {
    const m = p.prog * SEG, lesson = c.lessons.find(([id, lap, at, len]) => !c.done[id] && m >= lap * TRACK_LEN + at && (m - at) % TRACK_LEN < len && (id !== 'drift' || p.speed < DRIFT_TOP));
    const begin = id => { c.now = id; c.held = 0; c.wait = 0.12; c.tipFor = 0; };
    if (lesson && flashTime > 0) { /* GO or Final lap is still on the screen */ }
    else if (lesson) {
      c.turn = bendAhead(70);
      if (lesson[0] === 'nitro') p.nitro = Math.max(p.nitro, 0.7);                // never an empty tank for this one
      begin(lesson[0]);
    } else if (c.dirt && !c.done.dirt && dirtAt(p.idx) && flashTime <= 0 && p.speed > 24 && p.prog * SEG > 60 && !driveInput.hand && Math.abs(slideAngle()) > DIRT_SLIDE && noseLeft(Math.sign(slideAngle())) < 0) {
      c.turn = -Math.sign(slideAngle()); begin('dirt');
    } else if (c.first && c.done.steer && c.grassWait <= 0 && !driveInput.hand && !p.drifting) {
      const a = roadAhead(0.6);
      if (Math.abs(a.d) > a.w + 0.5 && driveInput.turn * a.turn <= 0) {
        c.turn = a.turn;
        if (c.saves < GRASS_SAVES) { c.saves++; begin('grass'); } else { coachTip('grass', 1.8); c.grassWait = 5; }
      }
    }
  }
  if (!c.now) {
    // tips at full speed
    if (c.slide) {                                // the first slide: say when to let go
      const right = c.last === 'drift' ? noseLeft(c.turn) < 0.06 || !driveInput.hand : slideAngle() * -c.turn < 0.26;
      if (c.slow <= 0.5 && right) { c.slide = false; c.praise = 0; coachTip(c.last === 'drift' ? 'letgo' : 'caught', 2.5); }
      else if (c.praise <= 0) c.slide = false;
    } else if (!c.first && c.done.drift && c.tipFor <= 0 && !driveInput.hand && p.speed < DRIFT_TOP && p.prog * SEG < TRACK_LEN && DRIFT_LESSON.some(l => p.prog * SEG > l[2] - 45 && p.prog * SEG < l[2] - 20)) {
      c.turn = bendAhead(90); coachTip('again', 2);
    }
    const wrong = Math.sin(p.heading) * TX[p.idx] + Math.cos(p.heading) * TZ[p.idx] < -0.3;
    c.stuck = raceTime > 4 && (p.speed < 4 || wrong || Math.abs(p.d) > RW[p.idx] + KERB) ? c.stuck + dt * pace : 0;
    if (c.stuck > 2.5) coachTip('stuck', 0.3);
    else if (c.first && !c.passed && c.done.brake && c.praise <= 0 && c.tipFor <= 0 && p.inTow) { c.passed = true; coachTip('pass', 5); }
  }
  c.slow = clamp(c.slow + (c.now ? dt / 0.2 : -dt / 0.5), 0, 1);
  showCoach();
}
