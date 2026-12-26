// ---------------------------------------------------------------- race split times and lap records (Joshua 12-24)
// At every checkpoint and every time you start a new lap, a race shows how far you are behind 1st place, or, while you
// lead, how far ahead of 2nd you are. Both cars are timed at the same spot on the road, so in the lead the time comes
// up when 2nd place gets there. Beside it is your own time: into the lap at a checkpoint, the lap time at the line
// (Joshua 12-26), and both stay on the board under the race times. Beating your own best lap shows a notice too, in races and in Time Trial.
// Looks only: this reads the cars and never changes them. Time Trial's own checkpoint times are in menus/results.js.
const SPLIT_SHOW = 2.2;                       // seconds
// own = your time, gap = the gap to a rival: { label, text, cls }, waiting for their turn on the screen
let splitWait = {}, splitLeft = 0, splitOn = false, gapAsks = [];
const splitCards = { own: $('spOwn'), gap: $('spGap') };
function fillSplit(card, it) {
  card.className = 'card' + (it ? ' on ' + (it.cls || '') : '');
  if (it) { card.querySelector('small').textContent = it.label; card.querySelector('b').textContent = it.text; }
}
const signed = d => (d < 0 ? '\u2212' : '+') + Math.abs(d).toFixed(2);

// ---- the board under the race times: this lap's checkpoints and every finished lap. Races only.
let board = { cps: [], laps: [] };
function buildBoard() {                       // once per race, so nothing is created while driving
  const box = $('lapboard'), on = mode === 'race';
  const row = (label, hidden) => {
    const name = document.createElement('span'), val = document.createElement('span');
    name.className = 'label'; val.className = 'tnum'; name.textContent = label; val.textContent = '-'; name.hidden = val.hidden = hidden;
    box.append(name, val);
    return { name, val };
  };
  box.replaceChildren(document.createElement('i')); box.hidden = !on;      // <i> = the thin line above it
  board = { cps: on ? CP_AT.map((_, i) => row(CP_AT.length > 1 ? 'Check ' + (i + 1) : 'Checkpoint', false)) : [],
    laps: on ? Array.from({ length: LAPS - 1 }, (_, i) => row('Lap ' + (i + 1), true)) : [] };       // the last lap ends the race
}
function boardCheckpoint(k, time) { if (board.cps[k]) board.cps[k].val.textContent = fmt(time); }
// your lap is done: its time joins the board and the checkpoints start again
function raceLapDone(time) {
  if (mode !== 'race') return;
  const n = player.laps.length, r = board.laps[n - 1], best = Math.min(...player.laps.map(l => l.t));
  if (r) { r.val.textContent = fmt(time); r.name.hidden = r.val.hidden = false; }
  board.laps.forEach((b, i) => { b.val.classList.toggle('best', i < n && player.laps[i].t === best); for (const el of [b.name, b.val]) el.classList.toggle('old', i < n - 1); });
  for (const c of board.cps) c.val.textContent = '-';
  splitWait.own = { label: 'Lap ' + n + (player.record === time ? ' \u00b7 New record' : ''), text: fmt(time), cls: player.record === time ? 'record' : '' };
}
function resetSplits() {                      // called by startRace, once the grid is set
  for (const car of cars) { car.gates = []; car.gateAt = null; }
  player.record = null;
  splitWait = {}; splitLeft = 0; gapAsks = [];
  buildBoard();
  hideSplit();
}
function hideSplit() { splitOn = false; $('split').classList.remove('show'); }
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
      const k = n % (CP_AT.length + 1);
      if (k < CP_AT.length) {
        const t = car.gates[n] - car.lapStart;
        boardCheckpoint(k, t);
        splitWait.own = { label: 'Checkpoint ' + (k + 1), text: fmt(t) };
        beep(880, 0.07);
      }
    }
  }
}
// your best lap so far has just been beaten
function lapRecord(time) {
  player.record = time;
  splitWait.own = { label: 'New lap record', text: fmt(time), cls: 'record' };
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
    splitWait.gap = { label: gap < 0 ? 'Ahead of 2nd' : 'Behind 1st', text: signed(gap), cls: gap < 0 ? 'faster' : 'slower' };
    return false;
  });
  splitLeft -= dt;
  if (splitOn && splitLeft <= 0) hideSplit();
  if (!splitWait.gap && !splitWait.own) return;
  // "Final lap" and the lap time use the same part of the screen, and on phones so does the message line
  if (flashTime > 0 || (toastTime > 0 && window.innerHeight <= 500)) return;
  if (splitLeft > 0 && splitWait.own) return;      // the next time waits its turn; a late gap joins the card that is up
  if (!splitOn) { fillSplit(splitCards.own, null); fillSplit(splitCards.gap, null); }
  if (splitWait.own) { fillSplit(splitCards.own, splitWait.own); if (splitWait.own.cls === 'record') beep(1560, 0.12); }
  if (splitWait.gap) fillSplit(splitCards.gap, splitWait.gap);
  $('split').className = 'hud show' + (mode === 'race' ? '' : ' solo');
  splitWait = {}; splitLeft = SPLIT_SHOW; splitOn = true;
}
