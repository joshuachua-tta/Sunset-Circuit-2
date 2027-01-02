// ---------------------------------------------------------------- daily race
// Joshua 12-24: one race a day on a track from a fixed calendar, the same for everyone. The calendar holds all 60
// layouts once and then starts again. A player who has not opened today's track gets another one: the second list,
// cut down to the tracks they have open, is walked one a day, so with only the six Beginner tracks it goes round those
// six. Any difficulty and any car. The first podium of the day pays DAILY_PAY once; everything else pays as in a
// Single Race. The day changes at midnight in Singapore. Saved: profile.dailies = { day: place } for the days that paid,
// and profile.daily = { day, id } once a race has started, so opening a track never changes that day's race.
// Joshua 12-26: a Single Race on the player's daily layout counts as the Daily Race while that day is unpaid (singleDay).
// A new track needs its two ids (forward and -rev) added to both lists.
const DAILY_PAY = 30000;                                   // any top 3 place; like race pay it also gives XP (6,000)
const layoutsIn = list => list.trim().split(/\s+/).map(id => ALL_TRACKS.find(t => t.id === id)).filter(Boolean);
const DAILY_CALENDAR = layoutsIn(
  'cove2 quarry serpent manta mirage skyway-rev veil ridge-rev cascade sunset-rev ' +
  'cityhard-rev frostpeak switchyard lakeside-rev nightshift-rev rattlesnake-rev cloudbreak-rev manta-rev hillzone mirage-rev ' +
  'veil-rev canyon volcano2-rev skyway rainbird-rev lagoon2-rev meteor-rev serpent-rev kiln-rev cascade-rev ' +
  'skibowls lakeside breakwater docks-rev summit orchid volcano2 threepeaks-rev cove2-rev canyon-rev ' +
  'hillzone-rev frostpeak-rev rainbird rattlesnake lagoon2 skibowls-rev kiln quarry-rev orchid-rev sunset ' +
  'cityhard ridge cloudbreak switchyard-rev breakwater-rev docks threepeaks nightshift summit-rev meteor ');
const DAILY_FALLBACK = layoutsIn(
  'manta-rev skyway meteor volcano2 skibowls docks-rev breakwater-rev summit-rev rainbird-rev canyon-rev ' +
  'ridge-rev cascade quarry serpent-rev frostpeak meteor-rev sunset-rev orchid nightshift skibowls-rev ' +
  'volcano2-rev switchyard-rev cloudbreak-rev lagoon2 summit rattlesnake-rev veil-rev skyway-rev threepeaks-rev cityhard-rev ' +
  'cove2 orchid-rev nightshift-rev canyon hillzone mirage-rev ridge serpent lagoon2-rev veil ' +
  'lakeside-rev quarry-rev docks cloudbreak switchyard kiln cascade-rev manta sunset frostpeak-rev ' +
  'hillzone-rev breakwater threepeaks cove2-rev rainbird cityhard mirage lakeside rattlesnake kiln-rev ');
const DAY_MS = 86400000, SINGAPORE_MS = 8 * 3600000;
const today = () => Math.floor((Date.now() + SINGAPORE_MS) / DAY_MS);
if (!profile.dailies || typeof profile.dailies !== 'object') profile.dailies = {};
let dailyOn = 0, dailyBack = null, dailyDiff = null;       // the day being raced (0 = none); what to restore after; picked difficulty

let singleDay = 0;                                         // the day a Single Race counts for (0 = none), set by checkSingleDay

const dailyTrack = day => DAILY_CALENDAR[day % DAILY_CALENDAR.length];
function dailyLeg(day = today()) {
  const begun = profile.daily && profile.daily.day === day && ALL_TRACKS.find(t => t.id === profile.daily.id);
  if (begun) return begun;
  const leg = dailyTrack(day);
  if (trackOwned(leg, leg.reversed)) return leg;
  const open = DAILY_FALLBACK.filter(t => trackOwned(t, t.reversed));
  return open[day % open.length];
}
// is this Single Race today's Daily Race too? Asked on the loading screen and again at the start, so what the race opens
// or a midnight during it changes nothing. begin = the race is starting: keep this layout as the day's race
function checkSingleDay(begin) {
  const day = today();
  singleDay = mode === 'race' && !cupOn && !dailyOn && !sunsetDuel && !guideOn() && !profile.dailies[day] && TRACK.id === dailyLeg(day).id ? day : 0;
  if (begin && singleDay) { profile.daily = { day, id: TRACK.id }; saveProfile(); }
}
const singleName = () => dailyOn || singleDay ? 'Daily Race' : 'Single Race';
function startDaily() {
  showMenu('daily');
  if (sunsetDuel) leaveSunsetDuel();
  setMode('race');
  const day = today(), leg = dailyLeg(day);
  profile.daily = { day, id: leg.id }; saveProfile();
  dailyBack = menuPick();
  dailyOn = day;
  difficulty = dailyDiff; reverseOn = !!leg.reversed;
  loadTrack(leg);
  LAPS = raceLaps(TRACK); chooseField(); gridReset(); menuGrid();
  showLoading();
}
function leaveDaily() {
  if (!dailyOn) return;
  dailyOn = 0;
  returnPick(dailyBack); dailyBack = null;
}
// after a finished race: marks the day's first podium and returns its credits, which join the race pay (earn)
function payDaily(place) {
  const day = dailyOn || singleDay;
  if (!day || place > 3 || profile.dailies[day]) return 0;
  profile.dailies[day] = place;
  return DAILY_PAY;
}
const dailyPrize = () => money(DAILY_PAY) + ' and ' + (DAILY_PAY / 5).toLocaleString('en-US') + ' XP';
const dailyHint = () => (dailyOn || singleDay) && !profile.dailies[dailyOn || singleDay] ? '<p class="lineinfo">Finish in the top 3 to win <b>' + dailyPrize() + '</b>.</p>' : '';

// the bar on the home screen
function dailyBar() {
  const leg = dailyLeg(), place = profile.dailies[today()];
  return '<button type="button" class="dailyBar' + (place ? ' done' : '') + '" id="dailybtn">' + mi('calendar') + '<span><small>DAILY RACE</small><b>' + legName(leg) + '</b></span>' +
    '<em>' + (place ? mi('check') + ordinal(place) : coin + DAILY_PAY.toLocaleString('en-US')) + '</em></button>';
}
function dailyHTML() {
  const day = today(), leg = dailyLeg(day), place = profile.dailies[day], main = dailyTrack(day);
  const mins = Math.ceil(((day + 1) * DAY_MS - SINGAPORE_MS - Date.now()) / 60000);
  if (!dailyDiff) dailyDiff = difficulty;
  const laps = RACE_LAPS[dailyDiff] - (leg.hybrid ? 1 : 0);
  return topBar('daily', 'DAILY RACE') +
    '<section class="cupinfo"><header><h2>' + legName(leg) + '</h2>' + cupBadges({ level: leg.level, reverse: leg.reversed }) +
      '<time>' + mi('clock') + 'New race in ' + (mins >= 60 ? Math.floor(mins / 60) + ' h ' : '') + mins % 60 + ' min</time></header>' +
    '<div class="cupview"><div class="cupwins"><div class="cupwin cupvid"><span id="flightSlot"></span><button type="button" id="flightToggle"></button></div>' +
      '<div class="cupwin modelBox" id="modelSlot"></div></div></div>' +
    '<p class="cupnote"><b>' + (place ? 'Done for today: ' + ordinal(place) + ' place.' : 'Finish in the top 3 to win ' + dailyPrize() + '.') + '</b> ' + laps + (laps === 1 ? ' lap' : ' laps') + ', ' + FIELD_BY_DIFF[dailyDiff] + ' drivers.' +
      (leg === main ? '' : ' <span>The main track today, ' + legName(main) + ', is still locked for you.</span>') + '</p>' +
    '<footer><div><div class="mlab">Difficulty</div>' + seg(MEDAL_DIFFS.map(d => [d, '<i class="mdot ' + d + '"></i>' + d.toUpperCase()]), dailyDiff, 'dailydiff') + '</div>' +
      '<button id="go" type="button" class="mbtn">NEXT' + mi('next') + '</button></footer></section>';
}
