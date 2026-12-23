// ---------------------------------------------------------------- track unlocks
// Joshua 12-23: a new player starts with one layout, Forest Beginner. A podium on a track's normal direction (any
// difficulty) opens its reverse and the same level's track in the next biome (FOLDERS order). A podium on a
// reverse opens nothing. Places in championship races count too, and a layout with a podium is always open. Championships (cups.js) open the layouts raced in them, and are the only way into the
// first track of every later level. Saved: track medals (profile.stats.best) and the layouts opened by
// championships (profile.passed). profile.allTracks opens everything.
const TEACHER_CODE = 'openroad';           // Settings > Teacher code (or type it in the menus) opens every track
if (!profile.passed || typeof profile.passed !== 'object') profile.passed = {};
// Players from before the locks keep every track.
if (profile.allTracks == null)
  profile.allTracks = profile.stats.races > 0 || profile.stats.trialLaps > 0 || profile.xp > 0 || profile.level > 1 || prestiged();
saveProfile();
const trackEarned = def => MEDAL_DIFFS.some(d => profile.stats.best[def.id + '|' + d] <= 3);
const levelIn = (folder, level) => coursesIn(folder).find(t => t.level === level);
// the track whose podium opens this one: same level, one biome earlier (none for Forest)
const trackBefore = def => { const i = FOLDERS.findIndex(f => f[0] === folderOf(def)); return i ? levelIn(FOLDERS[i - 1][0], def.level) : null; };
function trackOpen(def, rev) {
  def = def.base || def;
  const layout = rev ? def.rev : def;
  if (mode === 'test' || profile.allTracks || profile.passed[layout.id] || trackEarned(layout)) return true;
  if (rev) return trackEarned(def);
  const before = trackBefore(def);
  return before ? trackEarned(before) : def.level === courseOrder[0];
}
// what opens this layout, for the menus ('' = it is open)
function trackGoal(def, rev) {
  def = def.base || def;
  if (trackOpen(def, rev)) return '';
  if (rev && trackOpen(def)) return 'Podium on ' + def.name + dirTag();
  const before = trackBefore(def);
  return 'Podium ' + (before && trackOpen(before) ? 'on ' + before.name + dirTag() : 'in ' + CUPS.find(c => c.legs.includes(def)).name);
}
// The menus show open tracks and the ones that can be won next; anything further away stays hidden.
// Every biome shows at least its Beginner track.
const trackShown = def => trackOpen(def) || def.level === courseOrder[0] || (trackBefore(def) && trackOpen(trackBefore(def))) ||
  CUPS.some(c => c.legs.includes(def) && cupOpen(c));
const shownIn = folder => coursesIn(folder).filter(trackShown);
const openLayouts = () => ALL_TRACKS.filter(d => trackOpen(d, d.reversed)).map(d => d.id);
// what opened since `before` (a list from openLayouts)
const newLayouts = before => ALL_TRACKS.filter(d => trackOpen(d, d.reversed) && !before.includes(d.id));
const newLayoutsHTML = list => list.length ? '<div class="opened"><small>' + mi('sparkle') + 'NEW TRACK' + (list.length > 1 ? 'S' : '') + ' OPEN</small>' +
  list.map(d => '<b>' + d.base.name + dirTag(d.reversed) + (d.reversed ? '' : ' <i class="mlv ' + d.base.level + '">' + levelName(d.base).toUpperCase() + '</i>') + '</b>').join('') + '</div>' : '';
// after a race without a podium: what a podium here would open
function podiumHint() {
  if (profile.allTracks || trackEarned(TRACK.base) || TRACK !== TRACK.base) return '';
  return '<p class="lineinfo">Finish in the top 3 here to open <b>new tracks</b>.</p>';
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
  loadTrack(trackOpen(base) ? base : shownIn(folderOf(base)).filter(t => trackOpen(t)).pop() || TRACKS[0]);
}
