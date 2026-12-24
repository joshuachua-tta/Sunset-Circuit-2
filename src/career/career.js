// ---------------------------------------------------------------- career
// Credits buy cars, XP raises your driver level, and levels unlock looks
// for the Garage (Joshua's numbers, 2026-11-29). Saved in this browser.
const CAR_PRICES = { kuruma: 38000, zeno: 40000, dune: 32000, gt: 35000, drifter: 80000, donza: 85000, rally: 70000, eagle: 75000,
                     raijin: 135000, volta: 130000, scorpion: 120000, rocket: 125000,   // Joshua 12-04: tier 3 70-85k, tier 4 120-135k
                     watta: 34000, ampera: 78000, omega: 128000 };   // Volta (12-13); Dyna is tier 1, free
// Joshua 12-11: every level look is spread over driver levels 2-100 (roughly simple to flashy),
// and once your level reaches it you buy it for 1,000 + level x 200 cr. Level 1 looks are free.
// The 16 achievement looks (ACHIEVEMENTS) are free, but only by earning them.
const UNLOCK_ORDER = [
  ['nitro', 'blue'], ['glow', 'orange'], ['vinyl', 'pinstripe'], ['decal', 'circle'], ['rim', 'split'], ['nitro', 'red'], ['finish', 'matte'],
  ['glow', 'pink'], ['vinyl', 'speed'], ['decal', 'square'], ['nitro', 'green'], ['rim', 'six'], ['glow', 'red'], ['finish', 'satin'],
  ['vinyl', 'twotone'], ['nitro', 'cyan'], ['decal', 'oval'], ['glow', 'mint'], ['rim', 'dial'], ['nitro', 'lemon'], ['vinyl', 'chequer'],
  ['decal', 'outline'], ['finish', 'metallic'], ['glow', 'cyan'], ['nitro', 'purple'], ['rim', 'tenspoke'], ['vinyl', 'lightning'], ['decal', 'bold'],
  ['nitro', 'lime'], ['glow', 'sky'], ['vinyl', 'flames'], ['finish', 'candy'], ['rim', 'threepiece'], ['nitro', 'pink'], ['decal', 'split'],
  ['glow', 'lime'], ['vinyl', 'tiger'], ['decal', 'stencil'], ['nitro', 'coral'], ['rim', 'twinblade'], ['finish', 'pearl'], ['glow', 'gold'],
  ['vinyl', 'zebra'], ['nitro', 'mint'], ['decal', 'pixel'], ['nitro', 'magenta'], ['glow', 'teal'], ['rim', 'rally'], ['vinyl', 'shark'],
  ['finish', 'velvet'], ['nitro', 'indigo'], ['decal', 'star'], ['glow', 'blue'], ['vinyl', 'circuit'], ['rim', 'yspoke'], ['nitro', 'teal'],
  ['glow', 'lavender'], ['decal', 'diamond'], ['finish', 'flake'], ['vinyl', 'stars'], ['nitro', 'white'], ['rim', 'lattice'], ['glow', 'violet'],
  ['vinyl', 'splatter'], ['decal', 'chequer'], ['nitro', 'smoke'], ['rim', 'fan'], ['finish', 'brushed'], ['glow', 'amber'], ['vinyl', 'claws'],
  ['nitro', 'ember'], ['decal', 'speed'], ['nitro', 'gold'], ['rim', 'spiral'], ['glow', 'magenta'], ['vinyl', 'retro'], ['finish', 'rust'],
  ['nitro', 'sunset'], ['decal', 'retro'], ['glow', 'white'], ['rim', 'monoblock'], ['vinyl', 'tribal'], ['nitro', 'plasma'], ['decal', 'tag'],
  ['finish', 'neon'], ['glow', 'blood'], ['vinyl', 'comet'], ['rim', 'aero'], ['nitro', 'venom'], ['decal', 'carbon'], ['glow', 'pulse'],
  ['vinyl', 'wings'], ['finish', 'chrome'], ['nitro', 'aurora'], ['rim', 'starmesh'], ['decal', 'gold'], ['glow', 'rainbow'], ['vinyl', 'camo'],
  ['nitro', 'rainbow']
];
// Cosmetics rebalance (Joshua 12-12): 99 level looks, exactly one on every driver level 2-100, the six kinds
// mixed so no kind waits long (finishes, the fewest, at most 9 levels apart; the rest 8 or less)
const UNLOCKS = UNLOCK_ORDER.map(([kind, id], i) => [i + 2, kind, id]);
// the levels before 12-11: anything a driver could already use stays theirs for free
const OLD_UNLOCKS = [[2, 'decal', 'circle'], [3, 'finish', 'matte'], [4, 'glow', 'orange'], [5, 'nitro', 'blue'], [6, 'rim', 'split'], [7, 'decal', 'square'],
  [8, 'glow', 'pink'], [9, 'nitro', 'green'], [10, 'finish', 'metallic'], [11, 'rim', 'six'], [12, 'glow', 'red'], [13, 'rim', 'dial'], [14, 'nitro', 'purple'],
  [15, 'glow', 'cyan'], [16, 'decal', 'bold'], [17, 'rim', 'threepiece'], [18, 'glow', 'lime'], [19, 'finish', 'pearl'], [20, 'nitro', 'pink'], [22, 'glow', 'gold'],
  [24, 'rim', 'rally'], [26, 'glow', 'blue'], [28, 'rim', 'lattice'], [30, 'decal', 'star'], [32, 'glow', 'violet'], [34, 'nitro', 'white'], [36, 'rim', 'spiral'],
  [38, 'finish', 'chrome'], [40, 'glow', 'white'], [42, 'rim', 'starmesh'], [44, 'nitro', 'gold'], [46, 'nitro', 'rainbow'], [48, 'glow', 'rainbow']];
const cosPrice = lv => 1000 + lv * 200;
// Looks bought with credits alone, at any driver level: 'kind:id' -> price. This table is the whole rule: a look listed
// here is for sale from the start, and lookPrice / hasCos do the rest. (Prices set by Claude at Joshua's request, 12-24; they will review the full price list later.)
const CREDIT_LOOKS = {
  // spoilers (Joshua 12-24); Default and None are free
  'spoiler:whale': 3000, 'spoiler:twin': 4000, 'spoiler:fins': 5000, 'spoiler:drag': 5000, 'spoiler:hoop': 6000,
  'spoiler:gull': 7000, 'spoiler:surf': 8000, 'spoiler:bat': 9000, 'spoiler:light': 12000,
  'antenna:whip': 2000, 'antenna:twin': 3000, 'antenna:cone': 4000, 'antenna:snow': 4000, 'antenna:smile': 5000, 'antenna:ball': 5000,
  'antenna:flag': 6000, 'antenna:star': 6000, 'antenna:bolt': 6000, 'antenna:buoy': 7000, 'antenna:tree': 7000, 'antenna:cactus': 7000,
  'antenna:gift': 8000, 'antenna:santa': 8000, 'antenna:dice': 8000, 'antenna:pin': 9000, 'antenna:duck': 9000, 'antenna:n67': 10000,
  'antenna:puppy': 10000, 'antenna:train': 12000, 'antenna:sun': 12000, 'antenna:led': 15000, 'antenna:crown': 20000,
  'speedo:dials': 5000, 'speedo:pixel': 6000, 'speedo:digital': 7500, 'speedo:doodle': 8000, 'speedo:tape': 10000, 'speedo:jet': 10000,
  'speedo:pit': 12000, 'speedo:comic': 12000, 'speedo:street': 15000, 'speedo:fizz': 15000, 'speedo:neon': 20000
};
const lookPrice = (kind, id) => CREDIT_LOOKS[kind + ':' + id] || cosPrice(unlockLevel(kind, id));
// Achievement looks (Joshua 12-11): 4 vinyls, 4 finishes, 4 underglows, 4 decals.
// Biome sweeps count every track in that folder (new tracks join automatically), both directions, on Hard.
const ACHIEVEMENTS = [
  { id: 'island',    name: 'Island Champion', desc: 'Win a Hard race on every Island track, forward and reverse', kind: 'vinyl'  , item: 'waves',     sweep: 'island' },
  { id: 'night',     name: 'Night Rider',     desc: 'Win a Hard race on every track in reverse (night)',         kind: 'vinyl'  , item: 'galaxy',    sweep: 'rev' },
  { id: 'streak',    name: 'Hot Streak',      desc: 'Win 5 Hard races in a row',                                 kind: 'vinyl'  , item: 'inferno',   count: () => profile.stats.bestStreak, goal: 5 },
  { id: 'legend',    name: 'Sunset Legend',   desc: 'Win a Hard race on every track, forward and reverse',        kind: 'vinyl'  , item: 'sundown',   sweep: 'all' },
  { id: 'collector', name: 'Collector',       desc: 'Own every car',                                             kind: 'finish',  item: 'holo',      own: null },
  { id: 'veteran',   name: 'Veteran',         desc: 'Finish 50 races',                                           kind: 'finish',  item: 'magma',     count: () => profile.stats.races, goal: 50 },
  { id: 'jungle',    name: 'Jungle Master',   desc: 'Win a Hard race on every Jungle track, forward and reverse', kind: 'finish',  item: 'chameleon', sweep: 'jungle' },
  { id: 'laps',      name: 'Lap Machine',     desc: 'Drive 200 Time Trial laps',                                 kind: 'finish',  item: 'carbon',    count: () => profile.stats.trialLaps, goal: 200 },
  { id: 'city',      name: 'Street King',     desc: 'Win a Hard race on every City track, forward and reverse',   kind: 'glow',    item: 'police',    sweep: 'city' },
  { id: 'mountain',  name: 'Peak Performer',  desc: 'Win a Hard race on every Mountain track, forward and reverse', kind: 'glow',   item: 'aurora',    sweep: 'mountain' },
  { id: 'desert',    name: 'Desert Storm',    desc: 'Win a Hard race on every Desert track, forward and reverse', kind: 'glow',    item: 'fire',      sweep: 'desert' },
  { id: 'forest',    name: 'Forest Ranger',   desc: 'Win a Hard race on every Forest track, forward and reverse', kind: 'glow',    item: 'ocean',     sweep: 'forest' },
  { id: 'patriot',   name: 'Patriot Garage',  desc: 'Own every Patriot car',                                     kind: 'decal',   item: 'shield',    own: 'patriot' },
  { id: 'shinobi',   name: 'Shinobi Garage',  desc: 'Own every Shinobi car',                                     kind: 'decal',   item: 'hex',       own: 'shinobi' },
  { id: 'tempo',     name: 'Tempo Garage',    desc: 'Own every Tempo car',                                       kind: 'decal',   item: 'bolt',      own: 'tempo' },
  { id: 'sand',      name: 'Sand Lover Garage', desc: 'Own every Sand Lover car',                                kind: 'decal',   item: 'flag',      own: 'sand' },
  { id: 'volta',     name: 'Volta Garage',    desc: 'Own every Volta car',                                       kind: 'decal',   item: 'plug',      own: 'volta' },
  // Joshua 12-13: the two flashiest animated decals are earned, not bought
  { id: 'nightshift', name: 'Night Shift',    desc: 'Win 15 Hard races on reverse (night) tracks',               kind: 'decal',   item: 'neon',
    count: () => Object.keys(profile.stats.hardWins).filter(k => k.endsWith('-rev')).reduce((t, k) => t + profile.stats.hardWins[k], 0), goal: 15 },
  { id: 'champion',  name: 'Champion',        desc: 'Win 50 races',                                              kind: 'decal',   item: 'badge',     count: () => profile.stats.wins, goal: 50 }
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
// Prestige (Joshua 12-11): at level 100 you can go back to level 1 for 100,000 cr and a star on your badge.
// These looks are hidden until your first prestige and free once you have enough stars.
const LEVEL_MAX = 100, PRESTIGE_PAY = 100000;
const PRESTIGE_LOOKS = [
  { kind: 'vinyl', id: 'laurel', need: 1 }, { kind: 'glow', id: 'halo', need: 1 },
  { kind: 'finish', id: 'gilded', need: 2 }, { kind: 'nitro', id: 'starfire', need: 2 },
  { kind: 'vinyl', id: 'crown', need: 3 }, { kind: 'glow', id: 'prism', need: 3 },
  { kind: 'finish', id: 'opal', need: 4 }, { kind: 'nitro', id: 'eclipse', need: 4 },
  { kind: 'vinyl', id: 'legend', need: 5 }, { kind: 'glow', id: 'legend', need: 5 }
];
const presFor = (kind, id) => PRESTIGE_LOOKS.find(p => p.kind === kind && p.id === id);
const prestiged = () => (profile.prestige || 0) > 0;
const unlockLv = () => prestiged() ? LEVEL_MAX : profile.level;     // after a prestige nothing locks again
// can this driver use the look? (level 1 looks are free; level looks are bought; achievement looks are earned)
function hasCos(kind, id) {
  const a = achFor(kind, id), pr = presFor(kind, id);
  if (a) return !!profile.ach[a.id];
  if (pr) return (profile.prestige || 0) >= pr.need;
  return (unlockLevel(kind, id) <= 1 && !CREDIT_LOOKS[kind + ':' + id]) || profile.cos.includes(kind + ':' + id);
}
const KIND_NAMES = { finish: 'paint finish', decal: 'number decal', nitro: 'nitro colour', rim: 'rims', spoiler: 'spoiler', glow: 'underglow', vinyl: 'vinyl', stripes: 'stripes', antenna: 'antenna', speedo: 'speedometer' };
// a car that comes without a spoiler has 'None' as its own look
const spoilerName = id => id === 'stock' && !hasStockSpoiler(carType.id) ? 'None' : SPOILERS[id].name;
function itemName(kind, id) {
  return kind === 'speedo' ? SPEEDOS[id].name : kind === 'antenna' ? ANTENNAS[id].name : kind === 'finish' ? FINISHES[id].name : kind === 'nitro' ? NITRO_COLOURS[id].name : kind === 'decal' ? DECALS[id] : kind === 'rim' ? (RIM_NAMES[id] || id) : kind === 'spoiler' ? spoilerName(id) : kind === 'glow' ? (UNDERGLOW[id] ? UNDERGLOW[id].name : id) : kind === 'vinyl' ? (VINYL_NAMES[id] || id) : kind === 'stripes' ? (STRIPES[id] || id) : id[0].toUpperCase() + id.slice(1);
}
function unlockLevel(kind, id) { const u = UNLOCKS.find(x => x[1] === kind && x[2] === id); return u ? u[0] : achFor(kind, id) || presFor(kind, id) ? 0 : 1; }
const xpToNext = level => 1000 + 500 * Math.floor((Math.min(level, LEVEL_MAX) - 1) / 10);   // Joshua 12-11: 1,000 XP a level for levels 1-10, 1,500 for 11-20, +500 every 10 levels (was 1,000 + 200 per level)
let profile = null;
try { profile = JSON.parse(store.get('profile')); } catch (err) {}
if (!profile || typeof profile.credits !== 'number') profile = { credits: 0, xp: 0, level: 1, owned: [] };
for (const c of CAR_TYPES) if (c.tier === 1 && !profile.owned.includes(c.id)) profile.owned.push(c.id);
// 12-11: stats (for achievements and the profile screen), achievements, bought looks
profile.stats = Object.assign({ races: 0, wins: 0, podiums: 0, overtakes: 0, distance: 0, trialLaps: 0, topSpeed: 0, time: 0,
  byTrack: {}, byCar: {}, hardWins: {}, streak: 0, bestStreak: 0 }, profile.stats || {});
profile.ach = profile.ach || {};
// Track medals (Joshua 12-11): best Race finish per layout ('trackId|Difficulty', reverse ids end in -rev).
// Old saves only know Hard wins, so those count as Hard golds.
if (!profile.stats.best) { profile.stats.best = {}; for (const id in profile.stats.hardWins) profile.stats.best[id + '|Hard'] = 1; }
const MEDAL_DIFFS = ['Easy', 'Medium', 'Hard'];
// the place to show: your own best, lifted by any podium on a harder difficulty of the same layout
// (b = where to look: track medals, or championship trophies in profile.cups)
function medalPos(id, diff, b = profile.stats.best) {
  let p = b[id + '|' + diff];
  for (const d of MEDAL_DIFFS.slice(MEDAL_DIFFS.indexOf(diff) + 1)) { const q = b[id + '|' + d]; if (q <= 3 && (p == null || q < p)) p = q; }
  return p;
}
if (Array.isArray(profile.cos)) profile.cos = profile.cos.map(k => /^stripes:/.test(k) && !RIBBONS[k.slice(8)] ? 'vinyl:' + k.slice(8) : k);
if (!Array.isArray(profile.cos)) {               // first run of the 12-11 garage: keep every look this driver had already unlocked
  profile.cos = OLD_UNLOCKS.filter(u => u[0] <= profile.level).map(u => u[1] + ':' + u[2]);
}
// 12-12 rebalance: these looks were taken out. Anyone who bought one gets the credits back (price at its old level).
const RETIRED = { 'vinyl:hash': 3, 'vinyl:dots': 22, 'vinyl:swoosh': 34, 'vinyl:pixels': 38, 'vinyl:hex': 40, 'glow:coral': 26, 'glow:lemon': 51,
  'decal:neon': 91, 'decal:badge': 97 };      // 12-13: Neon and Rosette became achievement looks
{
  const back = profile.cos.filter(k => RETIRED[k]);
  if (back.length) {
    const cr = back.reduce((t, k) => t + cosPrice(RETIRED[k]), 0);
    profile.credits += cr; profile.cos = profile.cos.filter(k => !RETIRED[k]); saveProfile();
    setTimeout(() => { toast = 'Some looks changed: ' + cr.toLocaleString('en-US') + ' cr refunded'; toastTime = 6; }, 2500);
  }
}
// the 12-11 XP curve is never steeper than the old one: drivers keep their level, and spare XP rolls into new levels
while (profile.level < LEVEL_MAX && profile.xp >= xpToNext(profile.level)) { profile.xp -= xpToNext(profile.level); profile.level++; }
if (profile.level >= LEVEL_MAX) { profile.level = LEVEL_MAX; profile.xp = 0; }
profile.prestige = Math.max(0, Math.floor(+profile.prestige) || 0);
function saveProfile() { store.set('profile', JSON.stringify(profile)); }
// Car upgrades (Joshua 12-11): skill points are bought per car (SKILL_PRICE by tier, dearer each
// time) and are extra PI points to spend on that car's stats, at each stat's PI cost, up to 10.
// profile.up = { carId: { sp: skill points bought, s: { stat: points added } } }
if (!profile.up || typeof profile.up !== 'object') profile.up = {};
for (const c of CAR_TYPES) {
  const u = profile.up[c.id];
  if (!u) continue;
  const r = SKILL_PRICE[c.tier];
  u.sp = Math.max(0, Math.min(r.max, Math.floor(+u.sp) || 0));
  const s = {};
  for (const [key] of STAT_KEYS) { const n = Math.max(0, Math.min(STAT_MAX - c.base[key], Math.floor(+(u.s || {})[key]) || 0)); if (n) s[key] = n; }
  u.s = s;
  while (spSpent(c) > u.sp) { const key = STAT_KEYS.map(x => x[0]).reverse().find(k => u.s[k]); u.s[key]--; }   // a broken save never keeps more than it paid for
}
function upOf(c) { return profile.up[c.id] || { sp: 0, s: {} }; }
function spSpent(c) { const s = upOf(c).s; return STAT_KEYS.reduce((a, [key]) => a + (s[key] || 0) * PI_COST[key], 0); }
const spFree = c => upOf(c).sp - spSpent(c);
// Joshua 12-12: skill point #N costs full price only the first time any car of the tier buys point #N;
// on every other car of that tier, point #N is half price (from point 1 on). Points past the tier's
// highest count on any car are full price again.
const spFull = c => { const r = SKILL_PRICE[c.tier], n = upOf(c).sp; return n >= r.max ? 0 : r.first + r.step * n; };
const spHalf = c => CAR_TYPES.some(t => t !== c && t.tier === c.tier && upOf(t).sp > upOf(c).sp);
const spPrice = c => { const p = spFull(c); return p && spHalf(c) ? p / 2 : p; };
// c.stats = factory stats + upgrades (max 10), and the physics follow them
function applyUpgrades(c) {
  const s = upOf(c).s, k = {};
  for (const [key] of STAT_KEYS) k[key] = Math.min(STAT_MAX, c.base[key] + (s[key] || 0));
  c.stats = k; deriveCar(c, k);
}
for (const c of CAR_TYPES) applyUpgrades(c);
function buySkillPoint(c) {
  const price = spPrice(c);
  if (!owns(c) || !price || profile.credits < price) return false;
  profile.credits -= price;
  const u = profile.up[c.id] = upOf(c); u.sp++;
  saveProfile(); return price;
}
// add (+1) or take back (-1) one stat point. Bought skill points are never refunded as credits
// (Joshua 12-12), but taking a point back returns its SP to the car's free pool to spend elsewhere.
function tuneStat(c, key, dir) {
  const u = profile.up[c.id] = upOf(c), now = u.s[key] || 0;
  if (dir > 0 && (c.stats[key] >= STAT_MAX || spFree(c) < PI_COST[key])) return false;
  if (dir < 0 && !now) return false;
  if (now + dir) u.s[key] = now + dir; else delete u.s[key];
  applyUpgrades(c); saveProfile(); return true;
}

saveProfile();
const owns = c => profile.owned.includes(c.id);
// Car discount (Joshua 12-12): once you own a car of a tier, every other car of that tier is cheaper
const CAR_DISCOUNT = { 2: 15000, 3: 25000, 4: 40000 };
const carDiscounted = c => !!CAR_DISCOUNT[c.tier] && !owns(c) && CAR_TYPES.some(t => t !== c && t.tier === c.tier && owns(t));
const carPrice = c => CAR_PRICES[c.id] - (carDiscounted(c) ? CAR_DISCOUNT[c.tier] : 0);
// the price as HTML: the full price struck through when discounted
const priceHTML = c => (carDiscounted(c) ? '<s>' + CAR_PRICES[c.id].toLocaleString('en-US') + '</s> ' : '') + carPrice(c).toLocaleString('en-US');
function canBuy(c) {
  if (owns(c)) return { ok: false, why: '' };
  if (c.tier === 3 && CAR_TYPES.filter(t => t.tier === 2 && owns(t)).length < 2) return { ok: false, why: 'Needs two Tier 2 cars' };
  if (c.tier === 4 && CAR_TYPES.filter(t => t.tier === 3 && owns(t)).length < 2) return { ok: false, why: 'Needs two Tier 3 cars' };
  if (profile.credits < carPrice(c)) return { ok: false, why: 'Need ' + money(carPrice(c) - profile.credits) + ' more' };
  return { ok: true, why: '' };
}
// ---- Milestones (Joshua 12-11): small credit rewards (no XP) for everything you do, counted from your
// saved stats so they are retroactive. Each line pays once per goal reached: PAY[step] x its scale.
// Joshua 12-11 v2: each line has its own goals and pays from lo to hi credits, rising evenly
// (geometric, rounded to 500) step by step.
const MAIN_PAY = [2000, 75000], MAKE_PAY = [2000, 40000], CAR_PAY = [1000, 15000];
const makeRaces = id => CAR_TYPES.filter(c => c.make === id).reduce((a, c) => a + (profile.stats.byCar[c.id] || 0), 0);
const MILESTONES = [
  { id: 'races', name: 'Races finished', icon: 'flag', count: () => profile.stats.races, goals: [1, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 100, 125, 150, 175, 200, 225, 250] },
  { id: 'wins', name: 'Wins', icon: 'medal', count: () => profile.stats.wins, goals: [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 115, 130, 150] },
  { id: 'podiums', name: 'Podium finishes', icon: 'podium', count: () => profile.stats.podiums, goals: [1, 3, 5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 90, 100, 125, 150, 175, 200] },
  { id: 'overtakes', name: 'Cars overtaken', icon: 'pass', count: () => profile.stats.overtakes, goals: [10, 25, 50, 100, 150, 200, 300, 400, 500, 750, 1000, 1250, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000] },
  { id: 'km', name: 'Kilometres driven', icon: 'road', count: () => Math.floor((profile.stats.distance || 0) / 1000), goals: [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 3000] },
  { id: 'laps', name: 'Laps completed', icon: 'watch', count: () => profile.stats.laps, goals: [10, 20, 30, 50, 75, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900, 950, 1000] },
  { id: 'hours', name: 'Hours behind the wheel', icon: 'clock', count: () => Math.floor((profile.stats.time || 0) / 3600), goals: [1, 2, 3, 4, 5, 7, 10, 15, 20, 25, 35, 50, 75, 100] },
  { id: 'owned', name: 'Cars owned', icon: 'car', count: () => profile.owned.length, goals: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16] },
  { id: 'hardtracks', name: 'Tracks won on Hard', icon: 'medal', count: () => Object.keys(profile.stats.hardWins).length, goals: [1, 2, 3, 4, 5, 7, 10, 13, 16, 20, 25, 30, 40, 50] }
].concat(MAKES.map(m => ({ id: 'make-' + m.id, name: m.name + ' races', icon: 'flag', make: m.id, count: () => makeRaces(m.id), goals: [2, 5, 8, 10, 15, 20, 25, 30, 40, 50, 75, 100], pay: MAKE_PAY })))
 .concat(CAR_TYPES.map(c => ({ id: 'car-' + c.id, name: 'Races in the ' + c.name, icon: 'car', car: c.id, count: () => profile.stats.byCar[c.id] || 0, goals: [1, 2, 3, 4, 5, 7, 10, 13, 16, 20], pay: CAR_PAY })));
function milePay(m, i) {
  const [lo, hi] = m.pay || MAIN_PAY, n = m.goals.length;
  return Math.round(lo * Math.pow(hi / lo, n > 1 ? i / (n - 1) : 0) / 500) * 500;
}
const mileStep = m => m.goals.filter(g => (m.count() || 0) >= g).length;
// pay every newly reached goal; returns [{ m, goal, cr }]
function checkMiles() {
  const got = [];
  for (const m of MILESTONES) {
    const done = mileStep(m), paid = profile.miles[m.id] || 0;
    for (let i = paid; i < done; i++) { const cr = milePay(m, i); profile.credits += cr; got.push({ m, goal: m.goals[i], cr }); }
    if (done > paid) profile.miles[m.id] = done;
  }
  if (got.length) saveProfile();
  return got;
}
const milesCr = got => got.reduce((a, g) => a + g.cr, 0);
const milesText = got => got.length === 1 ? got[0].m.name + ' ' + got[0].goal.toLocaleString('en-US') : got.length + ' milestones';
if (profile.stats.laps == null) profile.stats.laps = (profile.stats.trialLaps || 0) + 3 * (profile.stats.races || 0);   // 12-11: new stat; old saves get an estimate
let milesBoot = null;
if (!profile.miles) { profile.miles = {}; const got = checkMiles(); if (got.length) milesBoot = got; }   // first run: pay what this driver already did
else checkMiles();
setTimeout(() => { if (milesBoot) { toast = 'Milestones for what you have already done: +' + money(milesCr(milesBoot)) + '!'; toastTime = 5; } }, 1500);
// Prestige: level 100 -> level 1, +100,000 cr (no XP), one more star; bought looks stay, nothing locks again
function doPrestige() {
  if (profile.level < LEVEL_MAX) return false;
  profile.prestige++; profile.level = 1; profile.xp = 0; profile.credits += PRESTIGE_PAY;
  saveProfile(); return true;
}
// the stars on the level badge
const starsHTML = () => { const p = profile.prestige || 0; return p ? '<i class="mstars" title="Prestige ' + p + '">' + (p <= 5 ? '&#9733;'.repeat(p) : '&#9733;' + p) + '</i>' : ''; };
function money(n) { return Math.round(n).toLocaleString('en-US') + ' cr'; }
// add credits (and credits / 5 XP); returns what was unlocked on the way up
function earn(credits) {
  profile.credits += credits;
  profile.xp += Math.round(credits / 5);
  const unlocked = [], from = profile.level;
  while (profile.level < LEVEL_MAX && profile.xp >= xpToNext(profile.level)) { profile.xp -= xpToNext(profile.level); profile.level++; if (!prestiged()) UNLOCKS.filter(u => u[0] === profile.level).forEach(u => unlocked.push(u)); }
  if (profile.level >= LEVEL_MAX) profile.xp = 0;      // level 100 is the top: prestige from the profile screen
  saveProfile();
  return { levels: profile.level - from, unlocked };
}
// Joshua 12-13: finishing pays by distance driven, per full 100 m (Easy pays more per metre: its laps are slower)
const RACE_PAY_100M = { Easy: 100, Medium: 90, Hard: 80 };
function raceReward(place, start, diff, metres) {       // start = your grid slot (last in a Single Race)
  const km = Math.floor(Math.max(0, metres || 0) / 100) / 10, finish = Math.round(km * 10) * (RACE_PAY_100M[diff] || 90), overtakes = Math.max(0, start - place) * 100;
  let bonus = 0;
  if (diff === 'Easy') bonus = [3000, 2000, 1000][place - 1] || 0;
  else if (diff === 'Hard') bonus = Math.max(0, 6000 - 300 * (place - 1));
  else bonus = Math.max(0, 4000 - 400 * (place - 1));
  return { km, finish, overtakes, bonus, total: finish + overtakes + bonus };
}
// looks are kept per car
function loadCustom(id) {
  let c = null;
  try { c = JSON.parse(store.get('custom-' + id)); } catch (err) {}
  if (!c) { const old = parseInt(store.get('paint'), 16); c = { body: old >= 0 ? old : DEFAULT_CUSTOM.body }; }
  const out = Object.assign({}, DEFAULT_CUSTOM, c);
  if (!(out.rim in RIM_STYLES)) out.rim = 'stock';     // Turbine, Dish and Mesh were removed (12-01)
  if (out.stripes === 'both') out.stripes = 'twin'; if (out.stripes === 'side') out.stripes = 'wide';   // 12-12: Twin + side -> Twin, Side -> Bold
  if (!RIBBONS[out.stripes]) { if (VINYLS[out.stripes] && out.vinyl === 'none') { out.vinyl = out.stripes; if (out.vinylc == null) out.vinylc = out.stripe; } out.stripes = 'none'; }
  if (!VINYL_NAMES[out.vinyl]) out.vinyl = 'none';
  // 12-12: retired or unknown looks fall back to the default (Side stripes became Bold, Twin + side became Twin)
  for (const [k, list] of [['stripes', RIBBONS], ['finish', FINISHES], ['rim', RIM_STYLES], ['spoiler', SPOILERS], ['decal', DECALS], ['nitro', NITRO_COLOURS], ['glow', UNDERGLOW], ['antenna', ANTENNAS], ['speedo', SPEEDOS]])
    if (!(out[k] in list)) out[k] = DEFAULT_CUSTOM[k];
  if (out.spoiler === 'none' && !hasStockSpoiler(id)) out.spoiler = 'stock';     // nothing to take off this car
  out.num = Math.max(1, Math.min(maxNum(), out.num | 0 || 1));
  for (const [k, def] of [['stripes', 'none'], ['vinyl', 'none'], ['finish', 'gloss'], ['rim', 'stock'], ['spoiler', 'stock'], ['decal', 'none'], ['nitro', 'orange'], ['glow', 'none'], ['antenna', 'none'], ['speedo', 'classic']])
    if (!hasCos(k, out[k])) out[k] = def;              // only looks you have
  return out;
}
function saveCustom() { store.set('custom-' + carType.id, JSON.stringify(custom)); }
// Joshua 12-11: the number on your car can go up to your driver level (max 99)
function maxNum() { return Math.max(1, Math.min(99, unlockLv())); }

// your car: type and looks are remembered between visits
let carType = BUILT_CARS.find(c => c.id === store.get('car') && owns(c)) || CAR_TYPES.find(c => c.id === 'minos');
let custom = loadCustom(carType.id);
const player = { name: 'You', isPlayer: true, colour: custom.body };
player.model = makeCarModel(player.colour, carType.id, custom);
let menuMake = carType.make;           // which make's cars the car screen is showing
// Car picking by tier (Joshua 12-14): tapping a car you own (or buying one) remembers its tier. Switching make
// then drives that make's car of the remembered tier, or the next tier down you own there (the lowest you own if
// none is lower). A fallback never changes the remembered tier, so the next make you own it in goes back up.
let prefTier = +store.get('carTier') || carType.tier;
function rememberTier(c) { prefTier = c.tier; store.set('carTier', prefTier); }
function switchMake(make) {
  menuMake = make;
  const mine = CAR_TYPES.filter(c => c.make === make && !c.soon && owns(c));
  const pick = mine.filter(c => c.tier <= prefTier).sort((a, b) => b.tier - a.tier)[0] || mine.sort((a, b) => a.tier - b.tier)[0];
  if (pick) { peekCar(null); if (pick !== carType) { setCarType(pick); refreshBest(); } }
  else peekCar(carType.make === make ? null : CAR_TYPES.find(c => c.make === make && !c.soon) || null);   // own none: preview its first car
}
