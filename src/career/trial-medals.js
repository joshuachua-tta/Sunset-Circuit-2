// ---------------------------------------------------------------- Time Trial medals
// Joshua 12-23: Bronze, Silver, Gold and Platinum lap times per layout, apart from the race
// medals. The times (TRIAL_MEDALS) and matching ghosts (MEDAL_GHOSTS) are simulated laps on his
// racing line, made by ai/medal-runs.cjs. Any car can win any medal on a counted lap. A Hard medal
// also shows on Medium. Medals stay won if the times change later. No credits for them yet.
const TRIAL_MEDAL_NAMES = ['Bronze', 'Silver', 'Gold', 'Platinum'];
const TRIAL_MEDAL_LOOKS = [0xb8733a, 0xc3ccd6, 0xf2b705, 0x9fe8ff];      // ghost body colours
const medalTimes = (id = TRACK.id, diff = difficulty) => (TRIAL_MEDALS[id] || {})[diff];
// compare in hundredths, as shown: a lap that reads the same as the medal time wins it
const fmtCs = t => Math.round(t * 100);
// how many medals a lap is worth, 0 to 4
const medalsFor = (lap, id, diff) => { const t = medalTimes(id, diff); return t && lap > 0 ? t.filter(x => fmtCs(lap) <= fmtCs(x)).length : 0; };
const ownMedal = (id, diff) => profile.tmedals[id + '|' + diff] || 0;
const trialMedal = (id = TRACK.id, diff = difficulty) => Math.max(ownMedal(id, diff), diff === 'Medium' ? ownMedal(id, 'Hard') : 0);
// Platinum stays hidden until Gold is won on that layout and difficulty (Joshua 12-23)
const shownMedals = () => medalTimes().slice(0, trialMedal() >= 3 ? 4 : 3);
// a counted lap: returns the medal it won, or 0 if you already had it
function awardMedal(lap) {
  const n = medalsFor(lap);
  if (n <= trialMedal()) return 0;
  profile.tmedals[TRACK.id + '|' + difficulty] = n;
  saveProfile();
  return n;
}
// First run: best laps already saved in this browser count. Laps with dirt in them do not, because
// off-road nitro was far stronger before 12-23.
if (!profile.tmedals || typeof profile.tmedals !== 'object') {
  profile.tmedals = {};
  for (const t of ALL_TRACKS) if (!t.rally && !t.hybrid) for (const d of TRIAL_DIFFS) {
    const laps = CAR_TYPES.map(c => parseFloat(store.get('best-' + timingId(t.id) + '-trial-' + d + '-' + c.id))).filter(x => x > 0);
    const n = laps.length ? medalsFor(Math.min(...laps), t.id, d) : 0;
    if (n) profile.tmedals[t.id + '|' + d] = n;
  }
  saveProfile();
}

// n: 1 Bronze to 3 Gold are coins, 4 Platinum is a cut diamond, 0 an empty ring
function medalIcon(n) {
  if (!n) return '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2.4" opacity=".5"/></svg>';
  if (n === 4) return '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><path fill="#dff8ff" d="M7 3h10l5 6H2z"/><path fill="#8fdcf7" d="M2 9h20L12 22z"/><path fill="#fff" d="M7 3 8 9H2zM12 3 8 9h8z"/><path fill="#b9ecff" d="M17 3l5 6h-6z"/><path fill="#c9f3ff" d="M8 9h8l-4 13z"/><path fill="#5fbfe6" d="M22 9h-6l-4 13z"/></svg>';
  const [rim, face, ink] = [['#7a4520', '#d08a4c', '#5a3015'], ['#7c8895', '#d3dbe4', '#56616d'], ['#b8860b', '#ffd34d', '#8a6200']][n - 1];
  return '<svg class="tmi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="' + rim + '"/><circle cx="12" cy="12" r="8" fill="' + face + '"/>' +
    '<path fill="' + ink + '" d="M12 6.4l1.7 3.5 3.8.5-2.8 2.7.7 3.8-3.4-1.8-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z"/></svg>';
}
// the track card: your medal each way, on the picked difficulty
function trialMedalBoard(def) {
  const chip = (id, rev) => { const n = trialMedal(id); return '<span class="tmchip" aria-label="' + (rev ? 'Reverse' : 'Forward') + ': ' + (n ? TRIAL_MEDAL_NAMES[n - 1] : 'no medal') + '">' + mi(nightOf(def, rev) ? 'moon' : 'sun') + medalIcon(n) + '</span>'; };
  return '<span class="mmedals"><span class="tmset">' + chip(def.id, false) + chip(def.id + '-rev', true) + '</span></span>';
}
// the setup screen: the medal times. Tap one to race its ghost, tap again to clear it.
// The ghost is a random car of the medal's tier, Bronze 1 to Platinum 4 (Joshua). Only its looks change: the lap is the same.
function medalRow() {
  if (!medalTimes()) return '';
  const t = shownMedals();
  const won = trialMedal(), pick = ghostBoardOk() ? ghostPick.uid : '';
  return '<div class="tmrow">' + t.map((x, i) => '<button type="button" class="tmbtn' + (won > i ? ' won' : '') + (won === i ? ' next' : '') + '" data-tmedal="' + i + '" aria-pressed="' + (pick === 'medal-' + i) +
    '" title="Race the ' + TRIAL_MEDAL_NAMES[i] + ' ghost" aria-label="' + TRIAL_MEDAL_NAMES[i] + ' ' + fmt(x) + (won > i ? ', won' : '') + '. Race this ghost">' + medalIcon(i + 1) + '<b>' + fmt(x) + '</b>' + GHOST_ICON + '</button>').join('') + '</div>';
}
function bindMedalRow(box) {
  box.querySelectorAll('[data-tmedal]').forEach(b => { b.onclick = () => {
    const i = +b.dataset.tmedal, uid = 'medal-' + i;
    if (ghostBoardOk() && ghostPick.uid === uid) ghostPick = null;
    else try {
      const cars = BUILT_CARS.filter(c => c.tier === i + 1), car = cars[Math.floor(Math.random() * cars.length)];
      ghostPick = { board: lbBoard(), uid, name: TRIAL_MEDAL_NAMES[i], lap: medalTimes()[i], cid: car.id, car: car.name,
        look: JSON.stringify({ body: TRIAL_MEDAL_LOOKS[i] }), data: ghostDecode(MEDAL_GHOSTS[TRACK.id][difficulty][i]), status: 'ready' };
    } catch (err) { ghostPick = null; toast = 'Ghost unavailable'; toastTime = 2; }
    refreshRival();
  }; });
}
// the results screen: the medal times, with what you have and what is new
function medalResults(before) {
  if (!medalTimes()) return '';
  const t = shownMedals(), won = trialMedal();
  return '<div class="tmrow end">' + t.map((x, i) => '<span class="tmbtn' + (won > i ? ' won' : '') + (won > i && i >= before ? ' new' : '') + '">' + medalIcon(i + 1) + '<b>' + fmt(x) + '</b></span>').join('') + '</div>';
}
