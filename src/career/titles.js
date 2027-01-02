// ---------------------------------------------------------------- titles and banners: the list and how each is earned
// Joshua 12-24/25: a title under your name and a banner behind it, on the profile and the leaderboard. All of them come
// from saved stats, so players get what they already earned. A ladder is one title with nine ranks: you always wear the
// highest one you have, and it moves up by itself. Level titles, by contrast, have their own names, so any earned one can be worn.
// Still to come with their events: Challenger, Weekly Racer, the weekly and season titles, and the Purple Sector and
// Punch Card banners. To add a title: a line here. To add a banner: a line here and a drawing in banner-art.js.
// Saved: profile.titles { id: rank }, profile.banners { id: 1 }, profile.title and profile.banner (worn), profile.freshT (not looked at yet).
const RANKS = ['New', 'Novice', 'Amateur', 'Intermediate', 'Skilled', 'Elite', 'Epic', 'Veteran', 'Legendary'];
const RANK_PILL = ['r1', 'r1', 'r1', 'r2', 'r2', 'r3', 'r3', 'r4', 'r5'];          // grey, green, purple, gold, rainbow edge
for (const [k, v] of [['towTime', 0], ['driftTime', 0], ['grass', 0], ['backwards', 0], ['winCar', {}], ['apex', {}], ['ghosts', {}], ['feats', {}]]) if (profile.stats[k] == null) profile.stats[k] = v;
const layoutsWith = f => ALL_TRACKS.filter(f).length;
const wonOn = diffs => () => layoutsWith(t => diffs.some(d => profile.stats.best[t.id + '|' + d] === 1));
const trialMedals = n => () => layoutsWith(t => TRIAL_DIFFS.some(d => ownMedal(t.id, d) >= n));
const cupFirst = (cup, diffs = MEDAL_DIFFS) => diffs.some(d => profile.cups[cup.id + '|' + d] === 1);
const cupsFirst = level => () => CUPS.filter(c => (!level || c.level === level) && cupFirst(c)).length;
const makeWins = make => () => CAR_TYPES.filter(c => c.make === make).reduce((a, c) => a + (profile.stats.winCar[c.id] || 0), 0);
const clearedIn = (folder, rev) => () => layoutsWith(t => !!t.reversed === rev && (!folder || folderOf(t) === folder) && trackCleared(t));
const feat = id => () => profile.stats.feats[id] ? 1 : 0;
const levelGoal = n => 'Reach ' + (starsAt(n) ? levelText(n) : 'level ' + n);
const LAYOUTS_WON = [1, 3, 6, 10, 15, 22, 30, 45, 60];
const TITLE_GROUPS = [['career', 'Career'], ['compete', 'Competition'], ['garage', 'Garage'], ['level', 'Level'], ['cups', 'Cups'], ['tracks', 'Tracks'], ['skill', 'Skill'], ['ach', 'Achievements'], ['secret', 'Secret']];
// ladders: [id, name, group, what it counts, the nine steps, count]
const TITLES = [
  ['racer', 'Racer', 'career', 'races finished', [1, 5, 15, 20, 25, 40, 60, 80, 100], () => profile.stats.races],
  ['tripper', 'Road Tripper', 'career', 'km driven', [10, 50, 100, 250, 500, 1000, 1500, 2000, 3000], () => Math.floor(profile.stats.distance / 1000)],
  ['trialist', 'Time Trialist', 'career', 'Time Trial laps', [1, 10, 25, 50, 100, 200, 400, 700, 1000], () => profile.stats.trialLaps],
  ['explorer', 'Explorer', 'career', 'different tracks raced, Reverse too', [1, 5, 10, 15, 20, 30, 40, 50, 60], () => layoutsWith(t => profile.stats.byTrack[t.id])],
  ['victor', 'Victor', 'compete', 'tracks won on Easy or harder', LAYOUTS_WON, wonOn(['Easy', 'Medium', 'Hard'])],
  ['contender', 'Contender', 'compete', 'tracks won on Medium or harder', LAYOUTS_WON, wonOn(['Medium', 'Hard'])],
  ['conqueror', 'Conqueror', 'compete', 'tracks won on Hard', LAYOUTS_WON, wonOn(['Hard'])],
  ['podium', 'Podium Hunter', 'compete', 'podium finishes', [1, 5, 10, 20, 35, 50, 80, 120, 200], () => profile.stats.podiums],
  ['overtaker', 'Overtaker', 'compete', 'cars overtaken', [10, 50, 150, 300, 500, 1000, 2000, 3500, 5000], () => profile.stats.overtakes],
  ['collector', 'Collector', 'garage', 'cars owned', [6, 8, 10, 11, 12, 14, 16, 18, 20], () => profile.owned.length],
  ['tuner', 'Tuner', 'garage', 'skill points bought', [1, 10, 25, 50, 80, 120, 170, 230, 300], () => CAR_TYPES.reduce((a, c) => a + upOf(c).sp, 0)],
  ['stylist', 'Stylist', 'garage', 'looks bought', [1, 5, 10, 20, 30, 45, 60, 80, 99], () => profile.cos.length],
  ['champion', 'Champion', 'cups', 'different cups won', [1, 2, 4, 6, 8, 10, 13, 16, 20], cupsFirst()],
  ['medalist', 'Medalist', 'tracks', 'tracks with a Time Trial Gold', LAYOUTS_WON, trialMedals(3)]
].map(([id, name, group, what, steps, count]) => ({ id, name, group, what, steps, count, ladder: true })).concat(
  // one-off titles: [id, name, group, how to earn it, goal, count]
  [[10, 'Street Racer'], [20, 'Circuit Racer'], [30, 'Pro Driver'], [40, 'Ace'], [50, 'Hotshot'], [60, 'Speed Star'], [70, 'Road King'], [80, 'Grand Driver'], [90, 'Racing Icon'], [100, 'Centurion']]
    .map(([n, name]) => ['lv' + n, name, 'level', levelGoal(n), n, () => profile.level]).concat([
  ['rising', 'Rising Star', 'cups', 'Win all four Beginner cups', 4, cupsFirst('Easy')],
  ['front', 'Front Runner', 'cups', 'Win all four Advanced cups', 4, cupsFirst('Medium')],
  ['tourer', 'Grand Tourer', 'cups', 'Win all four Expert cups', 4, cupsFirst('Hard')],
  ['dust', 'Dust Chaser', 'cups', 'Win all four Rally cups', 4, cupsFirst('Rally')],
  ['terrain', 'All-Terrain', 'cups', 'Win all four Hybrid cups', 4, cupsFirst('Hybrid')],
  ['sweep', 'Clean Sweep', 'cups', 'Win all three races in one cup', 1, feat('sweep')],
  ['comeback', 'Comeback Kid', 'cups', 'Win a cup after finishing 10th or lower in its first race', 1, feat('comeback')],
  ['slam', 'Grand Slam', 'cups', 'Win all 20 cups on Hard', 20, () => CUPS.filter(c => cupFirst(c, ['Hard'])).length],
  ['globe', 'Globetrotter', 'tracks', 'Clear a track in all six biomes', 6, () => FOLDERS.filter(([f]) => ALL_TRACKS.some(t => folderOf(t) === f && trackCleared(t))).length],
  ['path', 'Pathfinder', 'tracks', 'Clear all 30 Forward tracks', 30, clearedIn(null, false)],
  ['owl', 'Night Owl', 'tracks', 'Clear all 30 Reverse tracks', 30, clearedIn(null, true)],
  ['whisker', 'By a Whisker', 'tracks', 'Beat a Time Trial medal time by less than 0.05 s', 1, feat('whisker')],
  ['ghost', 'Ghost Chaser', 'tracks', 'Beat 10 different ghosts in Time Trial', 10, () => Object.keys(profile.stats.ghosts).length],
  ['platclub', 'Platinum Club', 'tracks', 'Earn Platinum on 10 tracks', 10, trialMedals(4)],
  ['untouch', 'Untouchable', 'tracks', 'Earn Platinum on every track, Forward and Reverse', 60, trialMedals(4)],
  ['spotless', 'Spotless', 'skill', 'Win a Hard race without touching a wall or leaving the road', 1, feat('spotless')],
  ['nofizz', 'No Fizz', 'skill', 'Win a Hard race without using nitro', 1, feat('nofizz')],
  ['underdog', 'Underdog', 'skill', 'Win a Hard race in a Tier 1 car', 1, feat('underdog')],
  ['photo', 'Photo Finish', 'skill', 'Win a race by less than 0.1 s', 1, feat('photo')],
  ['tow', 'Tow Truck', 'skill', 'Spend 10 minutes in slipstreams', 600, () => profile.stats.towTime, 60],
  ['smoke', 'Smoke Machine', 'skill', 'Drift for 30 minutes in total', 1800, () => profile.stats.driftTime, 60]
  ], ACHIEVEMENTS.filter(a => !['collector', 'veteran'].includes(a.id)).map(a => ['a-' + a.id, a.name, 'ach', a.desc, 1, () => profile.ach[a.id] ? 1 : 0]), [
  // secret: '???' until earned
  ['scenic', 'Scenic Route', 'secret', 'Finish a race in last place', 1, feat('scenic')],
  ['wrongway', 'Wrong Way', 'secret', 'Drive 500 m the wrong way', 500, () => profile.stats.backwards],
  ['gardener', 'Gardener', 'secret', 'Drive 5 km on the grass', 5000, () => profile.stats.grass],
  ['duck', 'Lucky Duck', 'secret', 'Win 10 races in the Mallardo', 10, () => profile.stats.winCar.mallardo],
  ['apex', 'Apex Hunter', 'secret', 'Beat the Apex rival', 1, () => Object.keys(profile.stats.apex).length],
  ['foodchain', 'Top of the Food Chain', 'secret', 'Beat the Apex rival in all six biomes', 6, () => Object.keys(profile.stats.apex).length]
  ]).map(([id, name, group, how, goal, count, unit]) => ({ id, name, group, how, steps: [goal], count, unit: unit || 1 })));

const BANNER_GROUPS = [['free', 'Free'], ['level', 'Level'], ['cups', 'Cups'], ['biome', 'Biomes'], ['goal', 'Other goals']];
// [id, name, group, how to earn it, goal, count, hidden]
const BANNERS = [
  ...[['midnight', 'Midnight'], ['sunsetfade', 'Sunset Fade'], ['oceanfade', 'Ocean Fade'], ['asphalt', 'Asphalt'], ['retro', 'Retro Sunset']].map(([id, name]) => [id, name, 'free', 'Yours from the start', 0, () => 0]),
  ...[['chequered', 'Chequered'], ['stripes', 'Racing Stripes'], ['carbon', 'Carbon'], ['tyres', 'Tyre Tracks'], ['neongrid', 'Neon Grid'], ['speedlines', 'Speed Lines'], ['circuit', 'Circuit Map'], ['goldrush', 'Gold Rush'], ['aurorasky', 'Aurora Sky'], ['sundown', 'Sundown Legend']]
    .map(([id, name], i) => [id, name, 'level', levelGoal(10 * i + 10), 10 * i + 10, () => profile.level]),
  ...CUPS.map(c => [c.id, c.name.replace(' Cup', ''), 'cups', 'Win the ' + c.name, 1, () => cupFirst(c) ? 1 : 0]),
  ...[['pineridge', 'Pine Ridge', 'forest'], ['dunes', 'Dunes', 'desert'], ['summitsnow', 'Summit Snow', 'mountain'], ['canopy', 'Canopy', 'jungle'], ['lagoon', 'Lagoon', 'island'], ['skyline', 'Skyline', 'city']]
    .map(([id, name, f]) => { const a = ACHIEVEMENTS.find(x => x.id === f); return [id, name, 'biome', a.desc, 1, () => profile.ach[a.id] ? 1 : 0]; }),
  ...[['darkforest', 'Forest After Dark', 'forest'], ['darkdesert', 'Desert After Dark', 'desert'], ['darkmountain', 'Mountain After Dark', 'mountain'], ['darkjungle', 'Jungle After Dark', 'jungle'], ['darkisland', 'Island After Dark', 'island'], ['daybreak', 'City Daybreak', 'city']]
    .map(([id, name, f]) => [id, name, 'biome', 'Clear all five ' + f[0].toUpperCase() + f.slice(1) + ' Reverse tracks', 5, clearedIn(f, true)]),
  ['eruption', 'Eruption', 'goal', 'Win 50 races', 50, () => profile.stats.wins],
  ['trophyroom', 'Trophy Room', 'goal', 'Reach Legendary in any title', 1, () => TITLES.some(t => t.ladder && profile.titles[t.id] === RANKS.length) ? 1 : 0],
  ['goldhour', 'Gold Rush Hour', 'goal', 'Earn Time Trial Gold on 30 tracks', 30, trialMedals(3)],
  ['platinum', 'Platinum Shine', 'goal', 'Earn Platinum on 10 tracks', 10, trialMedals(4)],
  ...[['shinobi', 'Sideways'], ['tempo', 'Grand Tour'], ['sand', 'Dune Jumper'], ['patriot', 'Star Spangled'], ['volta', 'High Voltage']].map(([m, name]) => [m, name, 'goal', 'Win 25 races in ' + MAKES.find(x => x.id === m).name + ' cars', 25, makeWins(m)]),
  ['starchart', 'Star Chart', 'goal', 'Reach Prestige 1. Each prestige lights another star, up to five', 1, () => starsAt(profile.level)],
  ['apexline', 'Apex Line', 'goal', 'Beat the Apex rival in all six biomes', 6, () => Object.keys(profile.stats.apex).length, true]
].map(([id, name, group, how, goal, count, hidden]) => ({ id, name, group, how, goal, count, hidden }));

const titleOf = id => TITLES.find(t => t.id === id), bannerOf = id => BANNERS.find(b => b.id === id);
const titleName = (t, rank) => t.ladder ? RANKS[rank - 1] + ' ' + t.name : t.name;
// '1 race finished', '5 races finished'
const ladderText = (t, n, text = n.toLocaleString('en-US')) => text + ' ' + (n === 1 ? t.what.replace('different ', '').replace('finishes', 'finish').replace(/(track|race|car|lap|point|look|cup)s\b/, '$1') : t.what);
const titlePill = (t, rank) => t.ladder ? RANK_PILL[rank - 1] : t.group === 'secret' ? 'rs' : 'r0';
// the worn ones as short codes, for drawing and for the leaderboard: 'racer:3' (rank) and 'starchart:2' (stars lit)
const wornTitle = () => titleOf(profile.title) && profile.titles[profile.title] ? profile.title + ':' + profile.titles[profile.title] : '';
const bannerCode = id => id === 'starchart' ? id + ':' + clamp(starsAt(profile.level), 1, 5) : id;
const wornBanner = () => bannerCode(bannerOf(profile.banner) && profile.banners[profile.banner] ? profile.banner : 'midnight');
// codes read back from the leaderboard: anything unknown gives nothing
function readTitle(code) {
  const [id, r] = String(code || '').split(':'), t = titleOf(id), rank = Math.floor(+r) || 1;
  return t && rank >= 1 && rank <= t.steps.length ? { name: titleName(t, rank), pill: titlePill(t, rank) } : null;
}
function readBanner(code) {
  const [id, n] = String(code || '').split(':');
  return !bannerOf(id) ? '' : id === 'starchart' ? id + ':' + clamp(Math.floor(+n) || 1, 1, 5) : id;
}
const titleHTML = code => { const t = readTitle(code); return t ? '<span class="pill ' + t.pill + '">' + t.name + '</span>' : ''; };

for (const k of ['titles', 'banners']) if (!profile[k] || typeof profile[k] !== 'object') profile[k] = {};
if (!Array.isArray(profile.freshT)) profile.freshT = [];
for (const b of BANNERS) if (b.group === 'free') profile.banners[b.id] = 1;
// give everything newly earned; returns { titles, banners, ups } (ups = ladders that went up a rank), or null when there is nothing
function checkTitles() {
  const got = { titles: [], banners: [], ups: [] };
  for (const t of TITLES) {
    const n = t.count() || 0, rank = t.steps.filter(s => n >= s).length, had = profile.titles[t.id] || 0;
    if (rank <= had) continue;                 // what you earned stays yours
    profile.titles[t.id] = rank;
    got[had ? 'ups' : 'titles'].push(t);
    if (!had) profile.freshT.push('t:' + t.id);
  }
  for (const b of BANNERS) if (!profile.banners[b.id] && (b.count() || 0) >= b.goal) { profile.banners[b.id] = 1; got.banners.push(b); profile.freshT.push('b:' + b.id); }
  if (!got.titles.length && !got.banners.length && !got.ups.length) return null;
  if (profile.title === undefined && got.titles.length) profile.title = got.titles[0].id;       // your first title goes on by itself
  saveProfile();
  return got;
}
// in the menus: a purchase or anything else that earned one says so
function announceTitles() {
  const got = checkTitles();
  if (!got) return;
  const names = got.titles.map(t => titleName(t, profile.titles[t.id])).concat(got.ups.map(t => titleName(t, profile.titles[t.id]))), n = got.banners.length;
  const text = (names.length > 2 ? names.length + ' new titles' : names.length ? 'New title: ' + names.join(', ') : '') + (n ? (names.length ? ' · ' : '') + (n > 1 ? n + ' new banners' : 'New banner: ' + got.banners[0].name) : '') + '! See your profile';
  toast = toastTime > 0 && toast ? toast + ' · ' + text : text; toastTime = 4;
}

// ---- what the driving titles count (called once a frame from main/loop.js)
let raceNotes = {};                             // this race: touched a wall, left the road, used nitro
function noteDriving(dt) {
  if (state !== 'race' || sunsetDuel || mode === 'test') return;
  const p = player, st = profile.stats, i = p.idx, off = !dirtAt(i) && !onPlanks(i) && Math.abs(p.d) > RW[i] + KERB, back = -(p.vx * TX[i] + p.vz * TZ[i]);
  raceNotes.elapsed = raceTime;
  if (p.inWall && !raceNotes.touching) raceNotes.hits = (raceNotes.hits || 0) + 1;
  if (off && !raceNotes.outside) raceNotes.excursions = (raceNotes.excursions || 0) + 1;
  raceNotes.touching = p.inWall; raceNotes.outside = off;
  if (p.drifting) raceNotes.sliding = (raceNotes.sliding || 0) + dt;
  if (p.inWall) raceNotes.wall = 1;
  if (p.nitroOn) raceNotes.nitro = 1;
  if (off) { raceNotes.off = 1; st.grass += Math.abs(p.speed || 0) * dt; }
  if (back > 1) st.backwards += back * dt;
  if (p.inTow) st.towTime += dt;
  if (p.drifting) st.driftTime += dt;
}
// how far ahead of 2nd you crossed the line, in seconds: the distance to them at their speed
function winGap(second) {
  const at = c => c.prog * SEG + (c.x - PX[c.idx]) * TX[c.idx] + (c.z - PZ[c.idx]) * TZ[c.idx];
  return (at(player) - at(second)) / Math.max(5, second.speed || 0);
}
function noteRace(place, order) {               // a finished race, daily and cup races too
  const f = profile.stats.feats, hard = difficulty === 'Hard' && place === 1;
  if (place === 1) { const w = profile.stats.winCar; w[carType.id] = (w[carType.id] || 0) + 1; if (order[1] && winGap(order[1]) < 0.1) f.photo = 1; }
  if (place === order.length) f.scenic = 1;
  if (hard && !raceNotes.wall && !raceNotes.off) f.spotless = 1;
  if (hard && !raceNotes.nitro) f.nofizz = 1;
  if (hard && carType.tier === 1) f.underdog = 1;
}
function noteCup(c, rank) {                     // a finished cup: c.sum is 3 for three wins, c.first the place in race 1
  if (rank !== 1) return;
  if (c.me.sum === CUP_RACES) profile.stats.feats.sweep = 1;
  if (c.first >= 10) profile.stats.feats.comeback = 1;
}
function noteTrialLap(lap) {                    // a counted Time Trial lap
  const st = profile.stats, under = medalTimes() ? medalTimes().map(t => t - lap) : [];
  if (under.some(d => d >= 0 && d < 0.05)) st.feats.whisker = 1;
  const own = (lbJSON('lbAuth') || {}).uid;
  if (ghostBoardOk() && ghostPick.status === 'ready' && ghostPick.uid !== own && lap < ghostPick.lap && Object.keys(st.ghosts).length < 10) st.ghosts[ghostPick.board + '|' + ghostPick.uid] = 1;
}
