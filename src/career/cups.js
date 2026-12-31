// ---------------------------------------------------------------- championships
// Joshua 12-23: 20 cups of three races cover all 60 layouts once, two forward and two reverse cups per level.
// The player picks the race difficulty; trophies are kept per difficulty like the track medals, and every race
// counts for its layout's medal too. All three races score the same, against the same drivers. Race 1 starts from
// the back. After that only the player's slot is reversed, from the last race's finish (won it = last on the
// grid, came last = first; Joshua 12-31), and the rivals fill the other slots in cup order. Rival speeds are untouched. The
// Sunrise and Breeze Cups are open from the start. A top 3 overall on any difficulty clears the layouts raced (see unlocks.js) and, for a forward cup,
// its reverse cup and the next level's cup in the same biomes.
// The cup being driven is saved between races in profile.cup; trophies in profile.cups ('id|difficulty').
const CUP_RACES = 3;
const CUP_BIOMES = [['forest', 'desert', 'mountain'], ['jungle', 'island', 'city']];
// per level: the recommended car tier, then forward and reverse names for each biome group
const CUP_LEVELS = {
  Easy: [1, ['Sunrise', 'Twilight'], ['Breeze', 'Firefly']],
  Medium: [2, ['Horizon', 'Ember'], ['Monsoon', 'Neon']],
  Hard: [3, ['Summit', 'Aurora'], ['Cyclone', 'Typhoon']],
  Rally: [3, ['Trailblazer', 'Campfire'], ['Safari', 'Nightfall']],
  Hybrid: [4, ['Mirage', 'Eclipse'], ['Titan', 'Infinity']]
};
const CUP_PAY = { Easy: [10000, 6000, 3000], Medium: [12000, 7500, 4000], Hard: [15000, 9000, 5000] };   // 1st, 2nd, 3rd overall
// Typhoon was called Phantom until 12-24 (Joshua): saves still know it by its old id.
const CUPS = courseOrder.flatMap(level => CUP_BIOMES.flatMap((folders, g) => {
  const [tier, ...names] = CUP_LEVELS[level], tracks = folders.map(f => levelIn(f, level));
  return names[g].map((name, rev) => ({ id: name === 'Typhoon' ? 'phantom' : name.toLowerCase(), name: name + ' Cup', level, tier, group: g, reverse: !!rev, legs: rev ? tracks.map(t => t.rev) : tracks }));
}));
if (!profile.cups || typeof profile.cups !== 'object') profile.cups = {};
if (profile.cup && !(CUPS.some(c => c.id === profile.cup.id) && profile.cup.race < CUP_RACES && CAR_TYPES.some(c => c.id === profile.cup.car))) profile.cup = null;
allRivals.forEach((car, i) => { car.uid = i; });           // which car (paint and model) a saved rival drives
const cupOf = id => CUPS.find(c => c.id === id);
const cupWon = cup => MEDAL_DIFFS.some(d => profile.cups[cup.id + '|' + d] <= 3);
// the cup to beat first: the forward cup for a reverse cup, none for Sunrise and Breeze, else the level before in the same biomes
const cupBefore = cup => CUPS[CUPS.indexOf(cup) - (cup.reverse ? 1 : 4)];
const cupOpen = cup => profile.allTracks || !cupBefore(cup) || cupWon(cupBefore(cup));
const legName = leg => leg.base.name + dirTag(leg.reversed);
const legMap = leg => '<img src="' + MINI[TRACKS.indexOf(leg.base)] + '" alt="">';
let cupOn = false, cupSlot = null, cupBack = null;         // driving a cup race; the player's grid slot; what to restore after
let cupPick = null, cupLeg = 0, cupDiff = null, cupSure = false;       // the championships screen

// everyone in the cup, best first: points, then the better total of places, then the last race
function cupTable(c = profile.cup) {
  return c.field.concat([c.me]).sort((a, b) => b.pts - a.pts || a.sum - b.sum || a.last - b.last);
}
const cupRank = c => cupTable(c).indexOf(c.me) + 1;
const cupStart = c => c.race === 0 || !c.field ? FIELD_BY_DIFF[c.diff] : FIELD_BY_DIFF[c.diff] - c.me.last + 1;   // 1 = front
function startCup(cup, diff) {
  profile.cup = { id: cup.id, diff, car: carType.id, race: 0, field: null, me: { pts: 0, sum: 0, last: 0 } };
  saveProfile(); driveCup();
}
// a cup or daily race borrows the menus' track, difficulty and car, and gives them back after
const menuPick = () => ({ track: TRACK.base, reverseOn, difficulty, car: carType });
function returnPick(b) {
  difficulty = b.difficulty; reverseOn = b.reverseOn;
  if (b.car !== carType) setCarType(b.car, true);
  loadTrack(b.track);
}
// get ready for the cup's next race and show the loading screen
function driveCup() {
  cupSure = false;
  showMenu('cups');
  if (sunsetDuel) leaveSunsetDuel();
  setMode('race');
  const c = profile.cup, own = CAR_TYPES.find(t => t.id === c.car);
  cupBack = menuPick();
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
  returnPick(cupBack); cupBack = null;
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
  if (!c.race) c.first = c.me.last;                        // for the Comeback Kid title
  c.race++;
  const out = { cup, race: c.race, diff: c.diff, table: cupTable(c), me: c.me, rank: cupRank(c), start: cupStart(c), done: c.race >= CUP_RACES, bonus: 0, opened: [] };
  if (out.done) {
    const key = c.id + '|' + c.diff, before = openLayouts(), cups = CUPS.filter(cupOpen);
    if (!(profile.cups[key] <= out.rank)) profile.cups[key] = out.rank;
    out.bonus = CUP_PAY[c.diff][out.rank - 1] || 0;
    out.passed = out.rank <= 3;
    noteCup(c, out.rank);
    if (out.passed) cup.legs.forEach(t => { profile.passed[t.id] = 1; });
    out.opened = newLayouts(before);
    out.cups = CUPS.filter(k => cupOpen(k) && !cups.includes(k));
    profile.cup = null; cupPick = null;
  }
  saveProfile();
  return out;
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
      (res.cups.length ? '<p class="lineinfo">New cups: <b>' + res.cups.map(k => k.name).join('</b>, <b>').replace(/, (?=[^,]*$)/, ' and ') + '</b></p>' : '') +
      (res.passed || profile.allTracks ? '' : '<p class="lineinfo">Finish in the top 3 overall to beat this cup.</p>')
      : '<h2 class="cuprace">Standings after race ' + res.race + ' of ' + CUP_RACES + '</h2>') +
    '<table class="standings cuptab">' + rows + '</table>' + (res.done ? '</div></div>' : '') +
    (res.done ? '' : '<p class="lineinfo">Next: <b>' + legName(res.cup.legs[res.race]) + '</b>. You start <b>' + ordinal(res.start) + '</b>.</p>') +
    '<button id="cont" type="button">Click to continue</button>';
  if (res.done) cupPodium(p.querySelector('.lbpod'), table.slice(0, 3));
  let done = false;
  const go = () => { if (done) return; done = true; resultNext = p.onclick = null; next(); };
  resultNext = p.onclick = go;
  $('cont').focus();
}

// ---- the championships screen: the cups you can enter and the next ones, or the cup you are driving
function cupPreviewHTML(leg, extra = '') {
  return '<div class="cupwins' + (extra ? ' withplace' : '') + '">' +
        '<div class="cupwin cupvid"><span id="flightSlot"></span><div id="cupLegName">' + legName(leg) + '</div><button type="button" id="flightToggle"></button></div>' +
        '<div class="cupwin modelBox" id="modelSlot"></div>' + extra + '</div>';
}
// the small window beside the 3D model: the top 3, you, and your place on the next grid (Joshua 12-31)
function cupPlaceHTML(c) {
  const table = cupTable(c), rank = cupRank(c);
  const row = e => { const n = table.indexOf(e) + 1; return '<li class="p' + n + (e === c.me ? ' me' : '') + '"><b>' + ordinal(n) + '</b><span>' + (e === c.me ? 'You' : e.name) + '</span><i>' + e.pts + '</i></li>'; };
  return '<div class="cupwin cupplace"><h3>Standings</h3><ol>' + table.slice(0, 3).map(row).join('') + (rank > 3 ? row(c.me) : '') + '</ol>' +
    '<p>You start race ' + (c.race + 1) + ' in <b>' + ordinal(cupStart(c)) + '</b></p></div>';
}
function cupsHTML() {
  const c = profile.cup;
  if (c) {
    const cup = cupOf(c.id);
    return topBar('cups', 'CHAMPIONSHIPS') + '<div class="cupnow"><section><span class="mlv ' + cup.level + '">' + levelName(cup).toUpperCase() + '</span><h2>' + cup.name + '</h2>' +
        '<p>' + c.diff + ' · ' + CAR_TYPES.find(t => t.id === c.car).name + '</p>' +
        '<ol class="cuplegs">' + cup.legs.map((t, i) => '<li class="' + (i < c.race ? 'done' : i === c.race ? 'on' : '') + '">' + legMap(t) + '<b>' + legName(t) + '</b><small>' + (i < c.race ? 'Finished' : i === c.race ? (c.race ? 'Next' : 'Next · start ' + ordinal(cupStart(c))) : 'Race ' + (i + 1)) + '</small></li>').join('') + '</ol></section>' + cupPreviewHTML(cup.legs[c.race], c.race ? cupPlaceHTML(c) : '') + '</div>' +
      '<div class="mbar"><button type="button" class="ghost" id="cupquit">' + (cupSure ? 'Tap again to give up' : 'Give up this cup') + '</button>' +
        '<button type="button" class="ghost" id="cuppause">Pause cup</button>' +
        '<button id="go" type="button" class="mbtn">RACE ' + (c.race + 1) + mi('next') + '</button></div>';
  }
  if (!cupPick) { cupPick = CUPS.find(c => cupOpen(c) && !cupWon(c)) || CUPS[0]; cupLeg = 0; }
  if (!cupDiff) cupDiff = Object.keys(profile.cups).length ? difficulty : 'Easy';
  // all 20 cups down the left (Joshua 12-24), the picked one on the right
  return topBar('cups', 'CHAMPIONSHIPS') +
    '<div class="cuplist" style="' + FOLDERS.map(([id, , icon]) => '--' + id + ':url(' + icon + ')').join(';') + '">' + CUPS.map(cup =>
      '<button type="button" class="cupcard' + (cup === cupPick ? ' on' : '') + (cupOpen(cup) ? '' : ' locked') + '" data-cup="' + cup.id + '" aria-pressed="' + (cup === cupPick) + '">' +
        '<span class="cuphead"><b>' + cup.name + '</b>' + cupBadges(cup) + '</span>' +
        '<span class="cupbiomes">' + cup.legs.map(leg => '<i role="img" aria-label="' + leg.base.biome + '" style="--icon:var(--' + folderOf(leg) + ')"></i>').join('') + '</span>' +
        (cupOpen(cup) ? '<span class="cupbest">' + cupTrophies(cup) + '</span>' : '<span class="cuplock">' + mi('lock') + 'Beat ' + cupBefore(cup).name + '</span>') + '</button>').join('') + '</div>' +
    cupInfoHTML(cupPick);
}
const cupBadges = cup => '<span class="mlv ' + cup.level + '">' + levelName(cup).toUpperCase() + '</span>' + (cup.reverse ? '<span class="cuprev">' + mi('moon') + 'REVERSE</span>' : '');
// your best result on each difficulty (a dash = not raced)
const cupTrophies = cup => MEDAL_DIFFS.map(d => {
  const p = medalPos(cup.id, d, profile.cups);
  return '<span class="cuppill ' + (['gold', 'silver', 'bronze'][p - 1] || '') + '" aria-label="' + d + ': ' + (p ? ordinal(p) : 'not raced') + '"><i class="mdot ' + d + '"></i>' + (p ? ordinal(p) : '&ndash;') + '</span>';
}).join('');
// the picked cup: its three track buttons, the video and map windows for one of them, suggested car, difficulty
function cupInfoHTML(cup) {
  const open = cupOpen(cup);
  return '<section class="cupinfo"><header><h2>' + cup.name + '</h2>' + cupBadges(cup) + '</header>' +
    '<div class="cupview">' + cupPreviewHTML(cupPick.legs[cupLeg]) +
      '<div class="cuptracks">' + cup.legs.map((leg, i) => '<button type="button" class="' + (i === cupLeg ? 'on' : '') + '" data-leg="' + i + '" aria-pressed="' + (i === cupLeg) + '" aria-label="Track ' + (i + 1) + ': ' + legName(leg) + '">' +
        '<b>#' + (i + 1) + '</b>' + legMap(leg) + '</button>').join('') + '</div></div>' +
    '<p class="cupnote"><b>Suggested: Tier ' + cup.tier + ' car.</b> <span>Finish in the top 3 overall to beat the cup. The winner gets ' + money(CUP_PAY[cupDiff][0]) + '.</span></p>' +
    '<footer><div><div class="mlab">Difficulty</div>' + seg(MEDAL_DIFFS.map(d => [d, '<i class="mdot ' + d + '"></i>' + d.toUpperCase()]), cupDiff, 'cupdiff') + '</div>' +
      '<button id="go" type="button" class="mbtn"' + (open ? '' : ' disabled') + '>' + (open ? 'NEXT' + mi('next') : 'LOCKED' + mi('lock')) + '</button></footer></section>';
}
// Pointing at a track button (or tapping it, or moving to it with keys) swaps both windows to that track.
function showCupLeg(i) {
  if (i === cupLeg) return;
  cupLeg = i;
  const leg = cupPick.legs[i], slot = document.createElement('span');
  $('panel').querySelectorAll('[data-leg]').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
  releaseFlight();
  $('panel').querySelector('.cupvid > img')?.remove();
  slot.id = 'flightSlot';
  $('cupLegName').before(slot);
  mountFlight(null, leg);
  $('cupLegName').textContent = legName(leg);
  mountTrackModel($('modelSlot'), leg);
}
const cupFocus = () => focusSel(profile.cup ? '#go' : '[data-cup="' + cupPick.id + '"]');
function setupCups(on) {
  $('panel').querySelector('.cupcard.on')?.scrollIntoView({ block: 'nearest' });
  on('[data-cup]', b => { cupPick = cupOf(b.dataset.cup); cupLeg = 0; showMenu('cups'); if (cupOpen(cupPick)) focusSel('#go'); else cupFocus(); });
  for (const b of $('panel').querySelectorAll('[data-leg]'))
    for (const type of ['pointerenter', 'focus', 'click']) b.addEventListener(type, () => showCupLeg(+b.dataset.leg));
  on('[data-cupdiff]', b => { cupDiff = b.dataset.cupdiff; showMenu('cups'); focusSel('[data-cupdiff="' + cupDiff + '"]'); });
  on('#cuppause', menuBack);
  on('#cupquit', () => {
    if (!cupSure) cupSure = true; else { cupSure = false; profile.cup = null; saveProfile(); }
    showMenu('cups');
    if (cupSure) focusSel('#cupquit'); else cupFocus();
  });
}
