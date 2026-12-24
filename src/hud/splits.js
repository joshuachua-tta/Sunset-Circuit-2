// ---------------------------------------------------------------- race split times and lap records (Joshua 12-24)
// At every checkpoint and every time you start a new lap, a race shows how far you are behind 1st place, or, while you
// lead, how far ahead of 2nd you are. Both cars are timed at the same spot on the road, so in the lead the time comes
// up when 2nd place gets there. Beating your own best lap shows a notice too, in races and in Time Trial.
// Looks only: this reads the cars and never changes them. Time Trial's own checkpoint times are in menus/results.js.
const SPLIT_SHOW = 2.2;                       // seconds, as long as splitShow in extras.css
let splitWait = {}, splitLeft = 0, splitOn = false, gapAsks = [];
function resetSplits() {                      // called by startRace, once the grid is set
  for (const car of cars) { car.gates = []; car.gateAt = null; }
  player.record = null;
  splitWait = {}; splitLeft = 0; gapAsks = [];
  hideSplit();
}
function hideSplit() { splitOn = false; $('split').className = 'hud'; }
// The timing spots of a race, counted from the start: each lap's checkpoints, then the start line. In track samples.
function gatePos(n) {
  const per = CP_AT.length + 1, lap = Math.floor(n / per), k = n % per;
  return lap * SAMPLES + (k < CP_AT.length ? CP_AT[k] : SAMPLES);
}
// Called for every car after it moves (countLaps).
function timeGates(car) {
  if (mode !== 'race' || state !== 'race' || !car.gates) return;
  if (car.gateAt == null) car.gateAt = gatePos(car.gates.length);
  while (car.prog >= car.gateAt && car.gates.length < LAPS * (CP_AT.length + 1) - 1) {      // the finish line is not one of them
    const n = car.gates.length, i = wrap(car.gateAt);
    // progress counts whole samples, so work out when the car was exactly on the line
    const past = ((car.x - PX[i]) * TX[i] + (car.z - PZ[i]) * TZ[i]) / Math.max(5, Math.abs(car.speed || 0));
    car.gates.push(raceTime - clamp(past, -0.2, 0.2));
    car.gateAt = gatePos(n + 1);
    if (car.isPlayer) {
      gapAsks.push(n);
      if (n % (CP_AT.length + 1) < CP_AT.length) beep(880, 0.07);
    }
  }
}
// your best lap so far has just been beaten
function lapRecord(time) {
  player.record = time;
  splitWait.record = '<div class="record"><small>New lap record</small>' + fmt(time) + '</div>';
}
const recordNote = () => player.record == null ? '' : '<p class="lineinfo"><b>New lap record ' + fmt(player.record) + '</b></p>';
// once a frame, after every car has moved
function updateSplits(dt) {
  if (state !== 'race') { if (splitOn) hideSplit(); return; }
  if (paused) return;
  gapAsks = gapAsks.filter(n => {
    const mine = player.gates[n], there = cars.filter(c => !c.isPlayer && c.gates[n] != null).sort((a, b) => a.gates[n] - b.gates[n]);
    if (!there.length) return true;           // you got there first: wait for 2nd place
    const lead = standings()[0], first = !lead.isPlayer && lead.gates[n] <= mine ? lead : there[0], gap = mine - first.gates[n];
    splitWait.gap = '<div class="' + (gap < 0 ? 'faster' : 'slower') + '"><small>' + (gap < 0 ? 'Ahead of 2nd' : 'Behind 1st') + '</small>' + (gap < 0 ? '\u2212' : '+') + Math.abs(gap).toFixed(2) + '</div>';
    return false;
  });
  splitLeft -= dt;
  if (splitLeft > 0 || !(splitWait.gap || splitWait.record)) return;
  // "Final lap" and the lap time use the same part of the screen, and on phones so does the message line
  if (flashTime > 0 || (toastTime > 0 && window.innerHeight <= 500)) return;
  const el = $('split');
  if (splitWait.record) beep(1560, 0.12);
  el.innerHTML = '<div class="pair">' + (splitWait.gap || '') + (splitWait.record || '') + '</div>';
  el.className = 'hud'; void el.offsetWidth; el.classList.add('show');
  splitWait = {}; splitLeft = SPLIT_SHOW; splitOn = true;
}
