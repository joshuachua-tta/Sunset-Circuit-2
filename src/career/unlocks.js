// ---------------------------------------------------------------- track unlocks
// Each biome starts at Beginner. Clearing Forward opens Reverse and the next level in
// that biome. Race podiums, Time Trial Gold and overall cup podiums all count.
const TEACHER_CODE = 'openroad';           // Settings > Teacher code (or type it in the menus) starts test mode
if (!profile.passed || typeof profile.passed !== 'object') profile.passed = {};
saveProfile();
const trackCleared = def => !!profile.passed[def.id] || MEDAL_DIFFS.some(d => profile.stats.best[def.id + '|' + d] <= 3 || ownMedal(def.id, d) >= 3);
const levelIn = (folder, level) => coursesIn(folder).find(t => t.level === level);
const previousCourse = def => levelIn(folderOf(def), courseOrder[courseOrder.indexOf(def.level) - 1]);
// Freeze the old partner unlocks once. Access alone never counts as a clear or a medal.
function keepPartnerUnlocks() {
  if (Array.isArray(profile.legacyForwards)) return;
  profile.legacyForwards = [];
  for (const [from, to] of [['forest','jungle'], ['desert','island'], ['mountain','city']]) {
    for (const level of courseOrder.slice(1)) {
      if (trackCleared(levelIn(from, level))) profile.legacyForwards.push(levelIn(to, level).id);
    }
  }
  saveProfile();
}
// Rally and Expert swapped places on 01-02. Once per save, keep open what the old order had opened: tracks and cups.
function keepOldOrder() {
  if (Array.isArray(profile.legacyCups)) return;
  const old = ['Easy', 'Medium', 'Hard', 'Rally', 'Hybrid'];
  profile.legacyCups = [];
  for (const def of TRACKS) {
    const before = old[old.indexOf(def.level) - 1];
    if (before && !trackOwned(def) && trackCleared(levelIn(folderOf(def), before))) profile.legacyForwards.push(def.id);
  }
  for (const cup of CUPS) {
    const before = old[old.indexOf(cup.level) - 1];
    if (before && !cup.reverse && !cupOpen(cup) && cupWon(CUPS.find(c => c.level === before && c.group === cup.group && !c.reverse))) profile.legacyCups.push(cup.id);
  }
  saveProfile();
}
const trackOpen = (def, rev) => mode === 'test' || trackOwned(def, rev);      // Track Test drives everything
function trackOwned(def, rev) {
  def = def.base || def;
  if (profile.allTracks || trackCleared(rev ? def.rev : def)) return true;
  if (rev) return trackCleared(def);
  if (def.level === courseOrder[0]) return true;
  return profile.legacyForwards?.includes(def.id) || trackCleared(previousCourse(def));
}
// Tracks driven at least once, in a race or Time Trial, either direction: profile.driven['trackId']. Each one opens its song
// on the radio (songOpen in audio/radio.js, Joshua 12-26). Saves from before 12-26 get the tracks they have results on.
if (!profile.driven || typeof profile.driven !== 'object') {
  profile.driven = {};
  const seen = [profile.stats.byTrack, profile.stats.best, profile.tmedals, profile.passed].flatMap(o => Object.keys(o || {})).map(k => k.split('|')[0]);
  let laps = [];
  try { laps = Object.keys(localStorage).map(k => (/^sunset-circuit-v2-best-(?:r\d-)?([a-z0-9]+)(?!.*-test)/.exec(k) || [])[1]); } catch (err) {}
  for (const t of TRACKS) if (seen.includes(t.id) || seen.includes(t.rev.id) || laps.includes(t.id)) profile.driven[t.id] = 1;
  saveProfile();
}
function noteDriven() {
  if (mode === 'test' || profile.driven[TRACK.base.id]) return;
  profile.driven[TRACK.base.id] = 1; saveProfile();
}
// what opens this layout, for the menus ('' = it is open)
function trackGoal(def, rev) {
  def = def.base || def;
  if (trackOpen(def, rev)) return '';
  const prev = previousCourse(def);
  const from = rev && trackOpen(def) ? def : prev && trackOpen(prev) ? prev : null;
  return from ? (mode === 'trial' ? 'Gold on ' : 'Podium on ') + from.name + dirTag() : 'Podium in ' + CUPS.find(c => c.legs.includes(def)).name;
}
// The menus show open tracks and the ones that can be won next; anything further away stays hidden.
const trackShown = def => trackOpen(def) || trackOpen(previousCourse(def)) ||
  CUPS.some(c => c.legs.includes(def) && cupOpen(c));
const shownIn = folder => coursesIn(folder).filter(trackShown);
const openLayouts = () => ALL_TRACKS.filter(d => trackOpen(d, d.reversed)).map(d => d.id);
// what opened since `before` (a list from openLayouts)
const newLayouts = before => ALL_TRACKS.filter(d => trackOpen(d, d.reversed) && !before.includes(d.id));
function newLayoutsHTML(list) {
  if (!list.length) return '';
  const line = base => { const dirs = list.filter(d => d.base === base);
    return '<b>' + base.name + dirs.map(d => dirTag(d.reversed)).join('') + ' <i class="mlv ' + base.level + '">' + levelName(base).toUpperCase() + '</i></b>'; };
  return '<div class="opened"><small>' + mi('sparkle') + 'NEW TRACK' + (list.length > 1 ? 'S' : '') + ' OPEN</small>' + [...new Set(list.map(d => d.base))].map(line).join('') + '</div>';
}
// after a race without a podium or a Time Trial without Gold: what clearing this track would open
function clearHint() {
  if (profile.allTracks || trackCleared(TRACK.base) || TRACK !== TRACK.base) return '';
  return '<p class="lineinfo">' + (mode === 'trial' ? 'Win Gold' : 'Finish in the top 3') + ' here to open <b>new tracks</b>.</p>';
}
// First clear bonus (Joshua 12-24): the first podium on a layout, Forward or Reverse, pays the same once on any difficulty.
// Races and cup races count, Time Trial does not. Credits only, no XP. Saved as profile.firsts['layoutId'].
const FIRST_CLEAR = 7500;
// pay what these layouts still owe; returns the credits
function payFirstClears(layouts) {
  let cr = 0;
  for (const { id } of layouts) {
    if (profile.firsts[id] || !MEDAL_DIFFS.some(d => profile.stats.best[id + '|' + d] <= 3)) continue;
    profile.firsts[id] = 1; cr += FIRST_CLEAR;
  }
  if (cr) { creditReward(cr); saveProfile(); }
  return cr;
}
if (!profile.firsts || typeof profile.firsts !== 'object') profile.firsts = {};
// Test mode (Joshua 12-26): the teacher code opens every track, gives every car with all its skill points, and shows the
// test tools in Settings. It lasts until a reload. Nothing done in it is saved (store.hold), and Time Trial laps don't count.
let testMode = false;
function startTestMode() {
  if (testMode) return;
  testMode = true; store.hold = {};
  peekCar(null);
  profile.allTracks = true;
  for (const c of BUILT_CARS) {
    if (!owns(c)) profile.owned.push(c.id);
    profile.up[c.id] = { sp: SKILL_PRICE[c.tier].max, s: upOf(c).s };
  }
  const { credits, cv, cvCarry } = profile;
  checkAch(); checkMiles(); checkTitles();     // what the new cars earn is settled here, not after the first race
  Object.assign(profile, { credits, cv, cvCarry }); saveProfile();
  toast = 'Test mode: everything is open, nothing is saved'; toastTime = 3; levelChime();
}
// Never leave the menus on a layout that is still locked.
function toOpenTrack() {
  const base = TRACK.base || TRACK;
  if (trackOpen(base, reverseOn)) return;
  reverseOn = false; store.set('reverse', 0);
  const to = trackOpen(base) ? base : shownIn(folderOf(base)).filter(t => trackOpen(t)).pop() || TRACKS.find(t => trackOpen(t)) || TRACKS[0];
  if (to !== TRACK) loadTrack(to);
}
