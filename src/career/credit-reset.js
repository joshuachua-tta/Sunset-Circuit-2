// ---------------------------------------------------------------- credit reset
// The code "riffraff" gave 1,000,000 credits until it was taken out (Joshua 12-24). It left no mark in a save, so
// this checks each save once: credits held plus credits spent, against the most this driver can have earned. Far more
// than that = the code was used, and the balance goes to 0. Cars, looks, skill points, level and XP stay.
// Every guess below favours the player, and RESET_OVER leaves half of one code's credits as room for error.
const RESET_OVER = 500000;
// Saves checked here were played with the prices and pay from before 12-24, so these stay as they were.
const OLD_SKILL = { 1: { first: 2000, step: 500 }, 2: { first: 3000, step: 500 }, 3: { first: 5000, step: 1000 }, 4: { first: 8000, step: 1500 } };
const OLD_CARS = { kuruma: 38000, zeno: 40000, dune: 32000, gt: 35000, watta: 34000, drifter: 80000, donza: 85000, rally: 70000, eagle: 75000, ampera: 78000,
  raijin: 135000, volta: 130000, scorpion: 120000, rocket: 125000, omega: 128000 };
const OLD_CAR_DISCOUNT = { 2: 15000, 3: 25000, 4: 40000 };
const OLD_FIRST = 12000, OLD_PRESTIGE = 100000, OLD_LEVEL_MAX = 100;       // levels: oldDriver and oldXpToNext in career.js
function oldMilePay(m, i) {
  const [lo, hi] = m.car ? [1000, 15000] : m.make ? [2000, 40000] : [2000, 75000];
  return Math.round(lo * Math.pow(hi / lo, i / (m.goals.length - 1)) / 500) * 500;
}
const sumOf = (list, f) => list.reduce((t, x) => t + f(x), 0);
const xpUpTo = (level, need) => { let t = 0; for (let l = 1; l < level; l++) t += need(l); return t; };
// the least that everything in this save can have cost
function creditsSpent(p) {
  let t = 0;
  for (const tier of [2, 3, 4]) {
    const cars = CAR_TYPES.filter(c => c.tier === tier && p.owned.includes(c.id));
    if (cars.length) t += sumOf(cars, c => OLD_CARS[c.id] || 0) - OLD_CAR_DISCOUNT[tier] * (cars.length - 1);
  }
  // skill point #N: full price once per tier, half price on every other car
  for (const tier in OLD_SKILL) {
    const r = OLD_SKILL[tier], counts = CAR_TYPES.filter(c => c.tier === +tier).map(c => (p.up[c.id] || { sp: 0 }).sp);
    for (let n = 0; n < SKILL_PRICE[tier].max; n++) { const k = counts.filter(sp => sp > n).length; if (k) t += (r.first + r.step * n) * (1 + k) / 2; }
  }
  return t + sumOf(p.cos.slice(oldLooks(p)), key => { const n = UNLOCK_ORDER.findIndex(u => u.join(':') === key); return CREDIT_LOOKS[key] ? CREDIT_LOOKS[key] / 1.5 : n < 0 ? 0 : oldCosPrice(n + 2); });   // looks were 1.5x cheaper, one per level from 2
}
// Drivers from before 12-11 were given the looks of their level for free: they come first in the save, in this order.
function oldLooks(p) { const n = OLD_UNLOCKS.findIndex((u, i) => p.cos[i] !== u[1] + ':' + u[2]); return n < 0 ? OLD_UNLOCKS.length : n; }
// the most this driver can have earned
function creditsEarned(p) {
  // XP is a fifth of the pay from races, laps and cups. Levels cost more XP before 12-11, so add that for the levels gained then.
  const n = oldLooks(p), was = n < OLD_UNLOCKS.length ? OLD_UNLOCKS[n][0] - 1 : OLD_LEVEL_MAX, from = p.prestige ? was : Math.min(was, p.level);
  const old = xpUpTo(from, l => 1000 + 200 * (l - 1));
  let pay = 5 * (p.prestige * xpUpTo(OLD_LEVEL_MAX, oldXpToNext) + xpUpTo(p.level, oldXpToNext) + p.xp + old - xpUpTo(from, oldXpToNext));
  // no XP is counted at level 100, so there the pay is worked out from the metres, races and places gained
  if (p.prestige || p.level >= OLD_LEVEL_MAX) pay = Math.max(pay, 5 * old + 1.1 * p.stats.distance + 6000 * p.stats.races + 100 * p.stats.overtakes + 30000 * Object.keys(p.cups || {}).length);
  return pay + OLD_PRESTIGE * p.prestige + sumOf(MILESTONES, m => sumOf(m.goals.slice(0, p.miles[m.id] || 0), g => oldMilePay(m, m.goals.indexOf(g)))) +
    OLD_FIRST * Object.keys(p.firsts).length;
}
const creditsOver = p => p.credits + creditsSpent(p) - creditsEarned(p);
if (!profile.creditCheck) {
  profile.creditCheck = 1;                                 // once per save: credits earned after this are never touched
  if (oldDriver && creditsOver(Object.assign({}, profile, oldDriver)) >= RESET_OVER) {
    profile.credits = 0;
    setTimeout(() => { toast = 'Cheat code credits are gone, so your balance is 0. Your cars and looks are still yours!'; toastTime = 6; }, 2600);
  }
  saveProfile();
}
