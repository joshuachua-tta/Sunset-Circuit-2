// ---------------------------------------------------------------- career
// Credits buy cars, XP raises your driver level, and levels unlock looks
// for the Garage (Joshua's numbers, 2026-11-29). Saved in this browser.
const CAR_PRICES = { kuruma: 38000, zeno: 40000, dune: 32000, gt: 35000, drifter: 80000, donza: 85000, rally: 70000, eagle: 75000,
                     raijin: 135000, volta: 130000, scorpion: 120000, rocket: 125000 };   // Joshua 12-04: tier 3 70-85k, tier 4 120-135k
// Joshua 12-11: every level look is spread over driver levels 2-100 (roughly simple to flashy),
// and once your level reaches it you buy it for 1,000 + level x 200 cr. Level 1 looks are free.
// The 16 achievement looks (ACHIEVEMENTS) are free, but only by earning them.
const UNLOCK_ORDER = [
  ['decal', 'circle'], ['vinyl', 'hash'], ['finish', 'matte'], ['glow', 'orange'], ['vinyl', 'pinstripe'], ['nitro', 'blue'], ['rim', 'split'],
  ['vinyl', 'speed'], ['decal', 'square'], ['glow', 'pink'], ['finish', 'satin'], ['vinyl', 'twotone'], ['nitro', 'green'], ['rim', 'six'],
  ['glow', 'red'], ['vinyl', 'dots'], ['finish', 'metallic'], ['vinyl', 'chequer'], ['glow', 'coral'], ['rim', 'dial'], ['decal', 'bold'],
  ['vinyl', 'lightning'], ['nitro', 'purple'], ['glow', 'mint'], ['vinyl', 'swoosh'], ['finish', 'candy'], ['glow', 'cyan'], ['vinyl', 'pixels'],
  ['rim', 'threepiece'], ['vinyl', 'hex'], ['glow', 'sky'], ['nitro', 'pink'], ['vinyl', 'flames'], ['finish', 'pearl'], ['glow', 'lime'],
  ['decal', 'pixel'], ['vinyl', 'tiger'], ['glow', 'lemon'], ['rim', 'rally'], ['vinyl', 'zebra'], ['finish', 'velvet'], ['glow', 'gold'],
  ['vinyl', 'shark'], ['nitro', 'white'], ['glow', 'teal'], ['vinyl', 'circuit'], ['rim', 'lattice'], ['finish', 'flake'], ['glow', 'blue'],
  ['vinyl', 'stars'], ['decal', 'star'], ['vinyl', 'splatter'], ['glow', 'lavender'], ['vinyl', 'claws'], ['finish', 'brushed'], ['rim', 'spiral'],
  ['glow', 'violet'], ['vinyl', 'retro'], ['nitro', 'gold'], ['vinyl', 'tribal'], ['glow', 'amber'], ['decal', 'diamond'], ['vinyl', 'comet'],
  ['finish', 'rust'], ['glow', 'magenta'], ['rim', 'starmesh'], ['vinyl', 'wings'], ['glow', 'white'], ['finish', 'neon'], ['vinyl', 'camo'],
  ['glow', 'blood'], ['finish', 'chrome'], ['glow', 'pulse'], ['nitro', 'rainbow'], ['glow', 'rainbow']
];
const UNLOCKS = UNLOCK_ORDER.map(([kind, id], i) => [Math.round(2 + i * 98 / (UNLOCK_ORDER.length - 1)), kind, id]);
// the levels before 12-11: anything a driver could already use stays theirs for free
const OLD_UNLOCKS = [[2, 'decal', 'circle'], [3, 'finish', 'matte'], [4, 'glow', 'orange'], [5, 'nitro', 'blue'], [6, 'rim', 'split'], [7, 'decal', 'square'],
  [8, 'glow', 'pink'], [9, 'nitro', 'green'], [10, 'finish', 'metallic'], [11, 'rim', 'six'], [12, 'glow', 'red'], [13, 'rim', 'dial'], [14, 'nitro', 'purple'],
  [15, 'glow', 'cyan'], [16, 'decal', 'bold'], [17, 'rim', 'threepiece'], [18, 'glow', 'lime'], [19, 'finish', 'pearl'], [20, 'nitro', 'pink'], [22, 'glow', 'gold'],
  [24, 'rim', 'rally'], [26, 'glow', 'blue'], [28, 'rim', 'lattice'], [30, 'decal', 'star'], [32, 'glow', 'violet'], [34, 'nitro', 'white'], [36, 'rim', 'spiral'],
  [38, 'finish', 'chrome'], [40, 'glow', 'white'], [42, 'rim', 'starmesh'], [44, 'nitro', 'gold'], [46, 'nitro', 'rainbow'], [48, 'glow', 'rainbow']];
const cosPrice = lv => 1000 + lv * 200;
// Achievement looks (Joshua 12-11): 4 vinyls, 4 finishes, 4 underglows, 4 decals.
// Biome sweeps count every track in that folder (new tracks join automatically), both directions, on Hard.
const ACHIEVEMENTS = [
  { id: 'island',    name: 'Island Champion', desc: 'Win a Hard race on every Island track, normal and reverse', kind: 'vinyl'  , item: 'waves',     sweep: 'island' },
  { id: 'night',     name: 'Night Rider',     desc: 'Win a Hard race on every track in reverse (night)',         kind: 'vinyl'  , item: 'galaxy',    sweep: 'rev' },
  { id: 'streak',    name: 'Hot Streak',      desc: 'Win 5 Hard races in a row',                                 kind: 'vinyl'  , item: 'inferno',   count: () => profile.stats.bestStreak, goal: 5 },
  { id: 'legend',    name: 'Sunset Legend',   desc: 'Win a Hard race on every track, normal and reverse',        kind: 'vinyl'  , item: 'sundown',   sweep: 'all' },
  { id: 'collector', name: 'Collector',       desc: 'Own every car',                                             kind: 'finish',  item: 'holo',      own: null },
  { id: 'veteran',   name: 'Veteran',         desc: 'Finish 50 races',                                           kind: 'finish',  item: 'magma',     count: () => profile.stats.races, goal: 50 },
  { id: 'jungle',    name: 'Jungle Master',   desc: 'Win a Hard race on every Jungle track, normal and reverse', kind: 'finish',  item: 'chameleon', sweep: 'jungle' },
  { id: 'laps',      name: 'Lap Machine',     desc: 'Drive 200 Time Trial laps',                                 kind: 'finish',  item: 'carbon',    count: () => profile.stats.trialLaps, goal: 200 },
  { id: 'city',      name: 'Street King',     desc: 'Win a Hard race on every City track, normal and reverse',   kind: 'glow',    item: 'police',    sweep: 'city' },
  { id: 'mountain',  name: 'Peak Performer',  desc: 'Win a Hard race on every Mountain track, normal and reverse', kind: 'glow',   item: 'aurora',    sweep: 'mountain' },
  { id: 'desert',    name: 'Desert Storm',    desc: 'Win a Hard race on every Desert track, normal and reverse', kind: 'glow',    item: 'fire',      sweep: 'desert' },
  { id: 'forest',    name: 'Forest Ranger',   desc: 'Win a Hard race on every Forest track, normal and reverse', kind: 'glow',    item: 'ocean',     sweep: 'forest' },
  { id: 'patriot',   name: 'Patriot Garage',  desc: 'Own every Patriot car',                                     kind: 'decal',   item: 'shield',    own: 'patriot' },
  { id: 'shinobi',   name: 'Shinobi Garage',  desc: 'Own every Shinobi car',                                     kind: 'decal',   item: 'hex',       own: 'shinobi' },
  { id: 'tempo',     name: 'Tempo Garage',    desc: 'Own every Tempo car',                                       kind: 'decal',   item: 'bolt',      own: 'tempo' },
  { id: 'sand',      name: 'Sand Lover Garage', desc: 'Own every Sand Lover car',                                kind: 'decal',   item: 'flag',      own: 'sand' }
];
// [done, total] for an achievement right now
function achProgress(a) {
  if (a.count) return [Math.min(a.goal, a.count() || 0), a.goal];
  if (a.own !== undefined) { const list = BUILT_CARS.filter(c => !a.own || c.make === a.own); return [list.filter(c => profile.owned.includes(c.id)).length, list.length]; }
  const list = ALL_TRACKS.filter(d => a.sweep === 'all' || (a.sweep === 'rev' ? d.reversed : folderOf(d) === a.sweep));
  return [list.filter(d => (profile.stats.hardWins[d.id] || 0) > 0).length, list.length];
}
// award anything newly earned; returns the new ones
function checkAch() {
  const got = [];
  for (const a of ACHIEVEMENTS) if (!profile.ach[a.id]) { const [d, t] = achProgress(a); if (t > 0 && d >= t) { profile.ach[a.id] = Date.now(); got.push(a); } }
  if (got.length) saveProfile();
  return got;
}
const achFor = (kind, id) => ACHIEVEMENTS.find(a => a.kind === kind && a.item === id);
// can this driver use the look? (level 1 looks are free; level looks are bought; achievement looks are earned)
function hasCos(kind, id) {
  const a = achFor(kind, id);
  if (a) return !!profile.ach[a.id];
  return unlockLevel(kind, id) <= 1 || profile.cos.includes(kind + ':' + id);
}
const KIND_NAMES = { finish: 'paint finish', decal: 'number decal', nitro: 'nitro colour', rim: 'rims', glow: 'underglow', vinyl: 'vinyl', stripes: 'stripes' };
function itemName(kind, id) {
  return kind === 'finish' ? FINISHES[id].name : kind === 'nitro' ? NITRO_COLOURS[id].name : kind === 'decal' ? DECALS[id] : kind === 'rim' ? (RIM_NAMES[id] || id) : kind === 'glow' ? (UNDERGLOW[id] ? UNDERGLOW[id].name : id) : kind === 'vinyl' ? (VINYL_NAMES[id] || id) : kind === 'stripes' ? (STRIPES[id] || id) : id[0].toUpperCase() + id.slice(1);
}
function unlockLevel(kind, id) { const u = UNLOCKS.find(x => x[1] === kind && x[2] === id); return u ? u[0] : achFor(kind, id) ? 0 : 1; }
const xpToNext = level => 1000 + (level - 1) * 200;
let profile = null;
try { profile = JSON.parse(store.get('profile')); } catch (err) {}
if (!profile || typeof profile.credits !== 'number') profile = { credits: 0, xp: 0, level: 1, owned: [] };
for (const c of CAR_TYPES) if (c.tier === 1 && !profile.owned.includes(c.id)) profile.owned.push(c.id);
// 12-11: stats (for achievements and the profile screen), achievements, bought looks
profile.stats = Object.assign({ races: 0, wins: 0, podiums: 0, overtakes: 0, distance: 0, trialLaps: 0, topSpeed: 0, time: 0,
  byTrack: {}, byCar: {}, hardWins: {}, streak: 0, bestStreak: 0 }, profile.stats || {});
profile.ach = profile.ach || {};
if (Array.isArray(profile.cos)) profile.cos = profile.cos.map(k => /^stripes:/.test(k) && !RIBBONS[k.slice(8)] ? 'vinyl:' + k.slice(8) : k);
if (!Array.isArray(profile.cos)) {               // first run of the 12-11 garage: keep every look this driver had already unlocked
  profile.cos = OLD_UNLOCKS.filter(u => u[0] <= profile.level).map(u => u[1] + ':' + u[2]);
}
function saveProfile() { store.set('profile', JSON.stringify(profile)); }
saveProfile();
const owns = c => profile.owned.includes(c.id);
function canBuy(c) {
  if (owns(c)) return { ok: false, why: '' };
  if (c.tier === 3 && CAR_TYPES.filter(t => t.tier === 2 && owns(t)).length < 2) return { ok: false, why: 'Needs two Tier 2 cars' };
  if (c.tier === 4 && CAR_TYPES.filter(t => t.tier === 3 && owns(t)).length < 2) return { ok: false, why: 'Needs two Tier 3 cars' };
  if (profile.credits < CAR_PRICES[c.id]) return { ok: false, why: 'Need ' + money(CAR_PRICES[c.id] - profile.credits) + ' more' };
  return { ok: true, why: '' };
}
function money(n) { return Math.round(n).toLocaleString('en-US') + ' cr'; }
// add credits (and credits / 5 XP); returns what was unlocked on the way up
function earn(credits) {
  profile.credits += credits;
  profile.xp += Math.round(credits / 5);
  const unlocked = [], from = profile.level;
  while (profile.xp >= xpToNext(profile.level)) { profile.xp -= xpToNext(profile.level); profile.level++; UNLOCKS.filter(u => u[0] === profile.level).forEach(u => unlocked.push(u)); }
  saveProfile();
  return { levels: profile.level - from, unlocked };
}
function raceReward(place, field, diff) {
  const finish = { Easy: 3000, Medium: 5000, Hard: 7000 }[diff] || 5000, overtakes = Math.max(0, field - place) * 100;
  let bonus = 0;
  if (diff === 'Easy') bonus = [3000, 2000, 1000][place - 1] || 0;
  else if (diff === 'Hard') bonus = Math.max(0, 6000 - 300 * (place - 1));
  else bonus = Math.max(0, 4000 - 400 * (place - 1));
  return { finish, overtakes, bonus, total: finish + overtakes + bonus };
}
// looks are kept per car
function loadCustom(id) {
  let c = null;
  try { c = JSON.parse(store.get('custom-' + id)); } catch (err) {}
  if (!c) { const old = parseInt(store.get('paint'), 16); c = { body: old >= 0 ? old : DEFAULT_CUSTOM.body }; }
  const out = Object.assign({}, DEFAULT_CUSTOM, c);
  if (!(out.rim in RIM_STYLES)) out.rim = 'stock';     // Turbine, Dish and Mesh were removed (12-01)
  if (!RIBBONS[out.stripes]) { if (VINYLS[out.stripes] && out.vinyl === 'none') { out.vinyl = out.stripes; if (out.vinylc == null) out.vinylc = out.stripe; } out.stripes = 'none'; }
  if (!VINYL_NAMES[out.vinyl]) out.vinyl = 'none';
  out.num = Math.max(1, Math.min(Math.max(1, Math.min(99, profile.level)), out.num | 0 || 1));
  for (const [k, def] of [['stripes', 'none'], ['vinyl', 'none'], ['finish', 'gloss'], ['rim', 'stock'], ['decal', 'none'], ['nitro', 'orange'], ['glow', 'none']])
    if (!hasCos(k, out[k])) out[k] = def;              // only looks you have
  return out;
}
function saveCustom() { store.set('custom-' + carType.id, JSON.stringify(custom)); }
// Joshua 12-11: the number on your car can go up to your driver level (max 99)
const maxNum = () => Math.max(1, Math.min(99, profile.level));

// your car: type and looks are remembered between visits
let carType = BUILT_CARS.find(c => c.id === store.get('car') && owns(c)) || CAR_TYPES.find(c => c.id === 'minos');
let custom = loadCustom(carType.id);
const player = { name: 'You', isPlayer: true, colour: custom.body };
player.model = makeCarModel(player.colour, carType.id, custom);
let menuMake = carType.make;           // which make's cars the car screen is showing
