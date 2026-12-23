// ---------------------------------------------------------------- championships
// Joshua 12-23: 20 cups of three races cover all 60 layouts once, two forward and two reverse cups per level.
// The player picks the race difficulty; trophies are kept per difficulty like the track medals, and every race
// counts for its layout's medal too. All three races score the same, against the same drivers. Race 1 starts from
// the back. After that only the player's slot is reversed (leading the cup = last on the grid, lowest score =
// first) and the rivals fill the other slots in cup order. Rival speeds are untouched. A top 3 overall on any
// difficulty opens the layouts raced (see unlocks.js), the cup's reverse and, for a forward cup, the next one.
// The cup being driven is saved between races in profile.cup; trophies in profile.cups ('id|difficulty').
const CUP_RACES = 3;
const CUP_BIOMES = [['forest', 'desert', 'mountain'], ['jungle', 'island', 'city']];
// per level: the recommended car tier, then forward and reverse names for each biome group
const CUP_LEVELS = {
  Easy: [1, ['Sunrise', 'Twilight'], ['Breeze', 'Firefly']],
  Medium: [2, ['Horizon', 'Ember'], ['Monsoon', 'Neon']],
  Hard: [3, ['Summit', 'Aurora'], ['Cyclone', 'Phantom']],
  Rally: [3, ['Trailblazer', 'Campfire'], ['Safari', 'Nightfall']],
  Hybrid: [4, ['Mirage', 'Eclipse'], ['Titan', 'Infinity']]
};
const CUP_PAY = { Easy: [10000, 6000, 3000], Medium: [12000, 7500, 4000], Hard: [15000, 9000, 5000] };   // 1st, 2nd, 3rd overall
const CUPS = courseOrder.flatMap(level => CUP_BIOMES.flatMap((folders, g) => {
  const [tier, ...names] = CUP_LEVELS[level], tracks = folders.map(f => levelIn(f, level));
  return names[g].map((name, rev) => ({ id: name.toLowerCase(), name: name + ' Cup', level, tier, reverse: !!rev, legs: rev ? tracks.map(t => t.rev) : tracks }));
}));
if (!profile.cups || typeof profile.cups !== 'object') profile.cups = {};
if (profile.cup && !(CUPS.some(c => c.id === profile.cup.id) && profile.cup.race < CUP_RACES && CAR_TYPES.some(c => c.id === profile.cup.car))) profile.cup = null;
allRivals.forEach((car, i) => { car.uid = i; });           // which car (paint and model) a saved rival drives
const cupOf = id => CUPS.find(c => c.id === id);
const cupWon = cup => MEDAL_DIFFS.some(d => profile.cups[cup.id + '|' + d] <= 3);
// the cup that has to end on the podium first: a reverse cup follows its forward cup, a forward cup the one before
const cupBefore = cup => cup.reverse ? CUPS[CUPS.indexOf(cup) - 1] : CUPS[CUPS.indexOf(cup) - 2];
const cupOpen = cup => profile.allTracks || cup === CUPS[0] || cupWon(cupBefore(cup));
const cupShown = cup => cupOpen(cup) || cupOpen(cupBefore(cup));
const legName = leg => leg.base.name + dirTag(leg.reversed);
const legMap = leg => '<img src="' + MINI[TRACKS.indexOf(leg.base)] + '" alt="">';
let cupOn = false, cupSlot = null, cupBack = null;         // driving a cup race; the player's grid slot; what to restore after
let cupPick = null, cupDiff = null, cupSure = false;       // the championships screen

// everyone in the cup, best first: points, then the better total of places, then the last race
function cupTable(c = profile.cup) {
  return c.field.concat([c.me]).sort((a, b) => b.pts - a.pts || a.sum - b.sum || a.last - b.last);
}
const cupRank = c => cupTable(c).indexOf(c.me) + 1;
const cupStart = c => c.race === 0 || !c.field ? FIELD_BY_DIFF[c.diff] : FIELD_BY_DIFF[c.diff] - cupRank(c) + 1;   // 1 = front
function startCup(cup, diff) {
  profile.cup = { id: cup.id, diff, car: carType.id, race: 0, field: null, me: { pts: 0, sum: 0, last: 0 } };
  saveProfile(); driveCup();
}
// get ready for the cup's next race and show the loading screen
function driveCup() {
  showMenu('cups');
  if (sunsetDuel) leaveSunsetDuel();
  setMode('race');
  const c = profile.cup, own = CAR_TYPES.find(t => t.id === c.car);
  cupBack = { track: TRACK.base, reverseOn, difficulty, car: carType };
  cupOn = true; cupSlot = null;
  const leg = cupOf(c.id).legs[c.race];
  difficulty = c.diff; reverseOn = leg.reversed;
  if (own !== carType) setCarType(own, true);
  loadTrack(leg);
  LAPS = raceLaps(TRACK); chooseField(); gridReset(); menuGrid();
  showLoading();
}
function leaveCup() {
  if (!cupOn) return;
  cupOn = false; cupSlot = null;
  const b = cupBack; cupBack = null;
  difficulty = b.difficulty; reverseOn = b.reverseOn;
  if (b.car !== carType) setCarType(b.car, true);
  loadTrack(b.track);
}
// the grid for this race: line the saved rivals up (chooseField puts the player in cupSlot)
function cupGrid() {
  const c = profile.cup, size = FIELD_BY_DIFF[c.diff];
  if (!c.field) {
    shuffleField();
    c.field = allRivals.slice(0, size - 1).map(car => ({ uid: car.uid, name: car.name, pts: 0, sum: 0, last: 0 }));
    saveProfile();
  }
  const order = c.race ? cupTable(c).filter(e => e !== c.me) : c.field;
  const front = order.map(e => { const car = allRivals.find(r => r.uid === e.uid); car.name = e.name; return car; });
  allRivals.sort((a, b) => (front.indexOf(a) + 1 || 99) - (front.indexOf(b) + 1 || 99));
  cupSlot = cupStart(c) - 1;
}
// score a finished race; order = the cars, first to last. Every finisher scores: last 1, each place above 1 more.
function cupScore(order) {
  const c = profile.cup, cup = cupOf(c.id);
  order.forEach((car, i) => {
    const e = car.isPlayer ? c.me : c.field.find(f => f.uid === car.uid);
    e.gain = order.length - i; e.pts += e.gain; e.sum += i + 1; e.last = i + 1;
  });
  c.race++;
  const out = { cup, race: c.race, diff: c.diff, table: cupTable(c), me: c.me, rank: cupRank(c), start: cupStart(c), done: c.race >= CUP_RACES, bonus: 0, opened: [] };
  if (out.done) {
    const key = c.id + '|' + c.diff, before = openLayouts(), cups = CUPS.filter(cupOpen);
    if (!(profile.cups[key] <= out.rank)) profile.cups[key] = out.rank;
    out.bonus = CUP_PAY[c.diff][out.rank - 1] || 0;
    out.passed = out.rank <= 3;
    if (out.passed) cup.legs.forEach(t => { profile.passed[t.id] = 1; });
    out.opened = newLayouts(before);
    out.cups = CUPS.filter(k => cupOpen(k) && !cups.includes(k));
    profile.cup = null; cupPick = null;
  }
  saveProfile();
  return out;
}
// leaving or stalling mid-race: this race counts as last place
function cupForfeit() {
  const res = cupScore(standings().filter(c => c !== player).concat([player]));
  if (res.bonus) earn(res.bonus);
  state = 'finished'; paused = false;
  cupStandings(res, () => showMenu('cups'));
}
function cupPodium(host, top) {
  lbPodium(host, top.map(e => e.uid == null ? { cid: carType.id, car: carType.name, look: lbLookOut(custom) }
    : (car => ({ cid: BUILT_CARS.find(t => t.design === car.model.design).id, look: JSON.stringify({ body: car.colour }) }))(allRivals.find(r => r.uid === e.uid))));
}
// the standings after a cup race, and the podium after the last one
function cupStandings(res, next) {
  resultStep = 1;
  const { table, me, rank } = res, name = e => e === me ? 'You' : e.name;
  const show = [...new Set([0, 1, 2, rank - 2, rank - 1, rank])].filter(i => i >= 0 && i < table.length).sort((a, b) => a - b);
  const rows = show.map((i, k) => (k && i > show[k - 1] + 1 ? '<tr class="gap"><td colspan="4">···</td></tr>' : '') +
    '<tr' + (table[i] === me ? ' class="me"' : '') + ' data-podium="' + (i + 1) + '"><td>' + ordinal(i + 1) + '</td><td>' + name(table[i]) + '</td><td>+' + table[i].gain + '</td><td>' + table[i].pts + '</td></tr>').join('');
  const p = $('panel');
  p.className = 'endscreen cupend' + (res.done ? ' final' : '');
  p.innerHTML = '<p class="kicker">' + res.cup.name + '</p>' +
    (res.done ? '<div class="cupcols"><div><div class="placed"><span>You finished</span><b' + (rank <= 3 ? ' class="podium"' : '') + '>' + ordinal(rank) + '</b></div>' +
      '<div class="lbpod"><div class="pn">' + [1, 0, 2].map(i => '<div class="p' + (i + 1) + '"><b>' + name(table[i]) + '</b><span>' + table[i].pts + ' pts</span></div>').join('') + '</div></div></div><div>' +
      (res.bonus ? '<p class="lineinfo">Podium bonus <b>+' + money(res.bonus) + '</b></p>' : '') + newLayoutsHTML(res.opened) +
      (res.cups.length ? '<p class="lineinfo">Now open: <b>' + res.cups.map(k => k.name).join('</b> and <b>') + '</b></p>' : '') +
      (res.passed || profile.allTracks ? '' : '<p class="lineinfo">Finish in the top 3 overall to open these tracks.</p>')
      : '<h2 class="cuprace">Standings after race ' + res.race + ' of ' + CUP_RACES + '</h2>') +
    '<table class="standings cuptab">' + rows + '</table>' + (res.done ? '</div></div>' : '') +
    (res.done ? '' : '<p class="lineinfo">Next: <b>' + legName(res.cup.legs[res.race]) + '</b>. You start <b>' + ordinal(res.start) + '</b>.</p>') +
    '<button id="cont" type="button">Click to continue</button>';
  if (res.done) cupPodium(p.querySelector('.lbpod'), table.slice(0, 3));
  let done = false;
  const go = () => { if (done) return; done = true; resultNext = null; p.removeEventListener('click', go); next(); };
  resultNext = go;
  p.addEventListener('click', go);
  $('cont').focus();
}

// ---- the championships screen: the cups you can enter and the next ones, or the cup you are driving
function cupsHTML() {
  const c = profile.cup;
  if (c) {
    const cup = cupOf(c.id), rank = c.race ? cupRank(c) : 0;
    const rows = c.race ? cupTable(c).map((e, i) => '<tr' + (e === c.me ? ' class="me"' : '') + ' data-podium="' + (i + 1) + '"><td>' + ordinal(i + 1) + '</td><td>' + (e === c.me ? 'You' : e.name) + '</td><td>' + e.pts + '</td></tr>').join('') : '';
    return topBar('cups', 'CHAMPIONSHIPS') + '<div class="cupnow"><section><span class="mlv ' + cup.level + '">' + levelName(cup).toUpperCase() + '</span><h2>' + cup.name + '</h2>' +
        '<p>' + c.diff + ' · ' + CAR_TYPES.find(t => t.id === c.car).name + (rank ? ' · You are ' + ordinal(rank) : '') + '</p>' +
        '<ol class="cuplegs">' + cup.legs.map((t, i) => '<li class="' + (i < c.race ? 'done' : i === c.race ? 'on' : '') + '">' + legMap(t) + '<b>' + legName(t) + '</b><small>' + (i < c.race ? 'Finished' : i === c.race ? 'Next · start ' + ordinal(cupStart(c)) : 'Race ' + (i + 1)) + '</small></li>').join('') + '</ol></section>' +
        (rows ? '<div class="cupscroll"><table class="standings">' + rows + '</table></div>' : '') + '</div>' +
      '<div class="mbar"><button type="button" class="ghost" id="cupquit">' + (cupSure ? 'Tap again to give up' : 'Give up this cup') + '</button>' +
        '<button id="go" type="button" class="mbtn">RACE ' + (c.race + 1) + mi('next') + '</button></div>';
  }
  const list = CUPS.filter(cupShown), open = list.filter(cupOpen);
  if (!open.includes(cupPick)) cupPick = open.find(c => !cupWon(c)) || open.at(-1);
  if (!cupDiff) cupDiff = Object.keys(profile.cups).length ? difficulty : 'Easy';
  const trophy = (cup, d) => { const p = medalPos(cup.id, d, profile.cups);
    return '<span class="mmd ' + (['gold', 'silver', 'bronze'][p - 1] || (p ? 'place' : 'none')) + '" aria-label="' + d + (p ? ' ' + ordinal(p) : ' not raced') + '"><i class="mdot ' + d + '"></i><b>' + (p ? ordinal(p) : '&ndash;') + '</b></span>'; };
  return topBar('cups', 'CHAMPIONSHIPS') + '<div class="cuplist">' + list.map(cup =>
    '<button type="button" class="cupcard' + (cup === cupPick ? ' on' : '') + '" data-cup="' + cup.id + '" aria-pressed="' + (cup === cupPick) + '"' + (cupOpen(cup) ? '' : ' disabled') + '>' +
      '<span class="mlv ' + cup.level + '">' + levelName(cup).toUpperCase() + '</span><b>' + cup.name + '</b><span class="cuprule">Recommended: Tier ' + cup.tier + ' car</span>' +
      '<span class="cupmaps">' + cup.legs.map(legMap).join('') + '</span>' +
      '<small>' + cup.legs.map(legName).join(' · ') + '</small>' +
      (cupOpen(cup) ? '<span class="cupbest">' + MEDAL_DIFFS.map(d => trophy(cup, d)).join('') + '</span>'
        : '<small class="cuplock">' + mi('lock') + 'Podium in ' + cupBefore(cup).name + '</small>') + '</button>').join('') +
    '</div><div class="mbar"><div><div class="mlab">Difficulty</div>' + seg(MEDAL_DIFFS.map(d => [d, '<i class="mdot ' + d + '"></i>' + d.toUpperCase()]), cupDiff, 'cupdiff') + '</div>' +
    '<p class="cupnote">Finish in the top 3 overall to open these tracks. Winner gets ' + money(CUP_PAY[cupDiff][0]) + '.</p>' +
    '<button id="go" type="button" class="mbtn">NEXT' + mi('next') + '</button></div>';
}
function setupCups(on) {
  on('[data-cup]', b => { cupPick = cupOf(b.dataset.cup); showMenu('cups'); focusSel('[data-cup="' + cupPick.id + '"]'); });
  on('[data-cupdiff]', b => { cupDiff = b.dataset.cupdiff; showMenu('cups'); focusSel('[data-cupdiff="' + cupDiff + '"]'); });
  on('#cupquit', () => {
    if (!cupSure) cupSure = true; else { cupSure = false; profile.cup = null; saveProfile(); }
    showMenu('cups'); focusSel(cupSure ? '#cupquit' : '#go');
  });
}
