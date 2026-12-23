// ---------------------------------------------------------------- track unlocks
// Joshua 12-23: a new player has the Forest, Desert and Mountain Beginner tracks. Clearing a track's forward direction
// opens its reverse and its partner, the same level's track three biomes on: Forest opens Jungle, Desert opens Island,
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
function trackOpen(def, rev) {
  def = def.base || def;
  const partner = trackPartner(def);
  if (mode === 'test' || profile.allTracks || trackCleared(rev ? def.rev : def)) return true;
  if (rev) return trackCleared(def);
  return partner ? trackCleared(partner) : def.level === courseOrder[0];
}
// what opens this layout, for the menus ('' = it is open)
function trackGoal(def, rev) {
  def = def.base || def;
  if (trackOpen(def, rev)) return '';
  const partner = trackPartner(def), from = rev && trackOpen(def) ? def : partner && trackOpen(partner) ? partner : null;
  return from ? (mode === 'trial' ? 'Gold on ' : 'Podium on ') + from.name + dirTag() : 'Podium in ' + CUPS.find(c => c.legs.includes(def)).name;
}
// The menus show open tracks and the ones that can be won next; anything further away stays hidden.
// Every biome shows at least its Beginner track.
const trackShown = def => trackOpen(def) || def.level === courseOrder[0] || (trackPartner(def) && trackOpen(trackPartner(def))) ||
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
// First clear bonus (Joshua 12-23): the first podium on a layout, Forward or Reverse, pays each difficulty's part once. A harder podium
// also pays the easier parts that are still unpaid, so Hard first pays 12,000. Races and cup races count, Time Trial
// does not. Credits only, no XP. Saved as profile.firsts['layoutId|Difficulty'].
const FIRST_CLEAR = { Easy: 5000, Medium: 4000, Hard: 3000 };
// pay what these layouts still owe; returns the credits
function payFirstClears(layouts) {
  let cr = 0;
  for (const { id } of layouts) for (const d of MEDAL_DIFFS) {
    const key = id + '|' + d;
    if (profile.firsts[key] || !(medalPos(id, d) <= 3)) continue;
    profile.firsts[key] = 1; cr += FIRST_CLEAR[d];
  }
  if (cr) { profile.credits += cr; saveProfile(); }
  return cr;
}
if (!profile.firsts || typeof profile.firsts !== 'object') profile.firsts = {};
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
