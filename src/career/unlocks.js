// ---------------------------------------------------------------- track unlocks
// Joshua 12-24: everyone has all six Beginner tracks, forward. Clearing a track's forward direction opens its reverse
// and, above Beginner, its partner, the same level's track three biomes on: Forest opens Jungle, Desert opens Island,
// Mountain opens City. Clearing a reverse opens nothing. A track is cleared by a podium in any race, by Gold in Time
// Trial, or by a top 3 overall in a championship it is part of, all on any difficulty. The first three tracks of the
// higher levels open through their championship (cups.js). Saved: track medals (profile.stats.best), Time Trial medals
// (profile.tmedals) and the layouts of beaten championships (profile.passed). profile.allTracks opens everything.
const TEACHER_CODE = 'openroad';           // Settings > Teacher code (or type it in the menus) opens every track
if (!profile.passed || typeof profile.passed !== 'object') profile.passed = {};
// Players from before the locks keep every track.
if (profile.allTracks == null)
  profile.allTracks = profile.stats.races > 0 || profile.stats.trialLaps > 0 || profile.xp > 0 || profile.level > 1 || prestiged();
saveProfile();
const trackCleared = def => !!profile.passed[def.id] || MEDAL_DIFFS.some(d => profile.stats.best[def.id + '|' + d] <= 3 || ownMedal(def.id, d) >= 3);
const levelIn = (folder, level) => coursesIn(folder).find(t => t.level === level);
// the track that opens this one when cleared (none for Forest, Desert and Mountain)
const trackPartner = def => { const i = FOLDERS.findIndex(f => f[0] === folderOf(def)); return i < 3 ? null : levelIn(FOLDERS[i - 3][0], def.level); };
const trackOpen = (def, rev) => mode === 'test' || trackOwned(def, rev);      // Track Test drives everything
function trackOwned(def, rev) {
  def = def.base || def;
  if (profile.allTracks || trackCleared(rev ? def.rev : def)) return true;
  if (rev) return trackCleared(def);
  if (def.level === courseOrder[0]) return true;
  const partner = trackPartner(def);
  return !!partner && trackCleared(partner);
}
// what opens this layout, for the menus ('' = it is open)
function trackGoal(def, rev) {
  def = def.base || def;
  if (trackOpen(def, rev)) return '';
  const partner = trackPartner(def), from = rev && trackOpen(def) ? def : partner && trackOpen(partner) ? partner : null;
  return from ? (mode === 'trial' ? 'Gold on ' : 'Podium on ') + from.name + dirTag() : 'Podium in ' + CUPS.find(c => c.legs.includes(def)).name;
}
// The menus show open tracks and the ones that can be won next; anything further away stays hidden.
const trackShown = def => trackOpen(def) || (trackPartner(def) && trackOpen(trackPartner(def))) ||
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
  if (cr) { profile.credits += cr; saveProfile(); }
  return cr;
}
if (!profile.firsts || typeof profile.firsts !== 'object') profile.firsts = {};
// Until 12-24 each difficulty paid its own part ('layoutId|Difficulty'): a layout that paid any part is done.
for (const key in profile.firsts) if (key.includes('|')) { profile.firsts[key.split('|')[0]] = 1; delete profile.firsts[key]; }
{
  const cr = payFirstClears(ALL_TRACKS);                   // podiums from before the bonus
  if (cr) setTimeout(() => { toast = 'First clear bonus for your earlier podiums: +' + money(cr) + '!'; toastTime = 5; }, milesBoot ? 7000 : 1500);
}
function openAllTracks() {
  profile.allTracks = true; saveProfile();
  toast = 'Every track is open'; toastTime = 2.5; levelChime();
}
// Never leave the menus on a layout that is still locked.
function toOpenTrack() {
  const base = TRACK.base || TRACK;
  if (trackOpen(base, reverseOn)) return;
  reverseOn = false; store.set('reverse', 0);
  const to = trackOpen(base) ? base : shownIn(folderOf(base)).filter(t => trackOpen(t)).pop() || TRACKS.find(t => trackOpen(t)) || TRACKS[0];
  if (to !== TRACK) loadTrack(to);
}
