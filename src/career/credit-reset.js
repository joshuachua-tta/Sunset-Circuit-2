// ---------------------------------------------------------------- credit reset
// The code "riffraff" gave 1,000,000 credits until it was taken out (Joshua 12-24). It left no mark in a save, so
// this checks each save once: credits held plus credits spent, against the most this driver can have earned. Far more
// than that = the code was used, and the balance goes to 0. Cars, looks, skill points, level and XP stay.
// Every guess below favours the player, and RESET_OVER leaves half of one code's credits as room for error.
const RESET_OVER = 500000;
const sumOf = (list, f) => list.reduce((t, x) => t + f(x), 0);
const xpUpTo = (level, need) => { let t = 0; for (let l = 1; l < level; l++) t += need(l); return t; };
// the least that everything in this save can have cost
function creditsSpent(p) {
  let t = 0;
  for (const tier of [2, 3, 4]) {
    const cars = CAR_TYPES.filter(c => c.tier === tier && p.owned.includes(c.id));
    if (cars.length) t += sumOf(cars, c => CAR_PRICES[c.id] || 0) - CAR_DISCOUNT[tier] * (cars.length - 1);
  }
  // skill point #N: full price once per tier, half price on every other car
  for (const tier in SKILL_PRICE) {
    const r = SKILL_PRICE[tier], counts = CAR_TYPES.filter(c => c.tier === +tier).map(c => (p.up[c.id] || { sp: 0 }).sp);
    for (let n = 0; n < r.max; n++) { const k = counts.filter(sp => sp > n).length; if (k) t += (r.first + r.step * n) * (1 + k) / 2; }
  }
  return t + sumOf(p.cos.slice(oldLooks(p)), key => { const [kind, id] = key.split(':'); return CREDIT_LOOKS[key] || (unlockLevel(kind, id) > 1 ? lookPrice(kind, id) : 0); });
}
// Drivers from before 12-11 were given the looks of their level for free: they come first in the save, in this order.
function oldLooks(p) { const n = OLD_UNLOCKS.findIndex((u, i) => p.cos[i] !== u[1] + ':' + u[2]); return n < 0 ? OLD_UNLOCKS.length : n; }
// the most this driver can have earned
function creditsEarned(p) {
  // XP is a fifth of the pay from races, laps and cups. Levels cost more XP before 12-11, so add that for the levels gained then.
  const n = oldLooks(p), was = n < OLD_UNLOCKS.length ? OLD_UNLOCKS[n][0] - 1 : LEVEL_MAX, from = p.prestige ? was : Math.min(was, p.level);
  const old = xpUpTo(from, l => 1000 + 200 * (l - 1));
  let pay = 5 * (p.prestige * xpUpTo(LEVEL_MAX, xpToNext) + xpUpTo(p.level, xpToNext) + p.xp + old - xpUpTo(from, xpToNext));
  // no XP is counted at level 100, so there the pay is worked out from the metres, races and places gained
  if (p.prestige || p.level >= LEVEL_MAX) pay = Math.max(pay, 5 * old + 1.1 * p.stats.distance + 6000 * p.stats.races + 100 * p.stats.overtakes + 30000 * Object.keys(p.cups || {}).length);
  return pay + PRESTIGE_PAY * p.prestige + sumOf(MILESTONES, m => sumOf(m.goals.slice(0, p.miles[m.id] || 0), g => milePay(m, m.goals.indexOf(g)))) +
    sumOf(Object.keys(p.firsts), key => FIRST_CLEAR[key.split('|')[1]] || 0);
}
const creditsOver = p => p.credits + creditsSpent(p) - creditsEarned(p);
if (!profile.creditCheck) {
  profile.creditCheck = 1;                                 // once per save: credits earned after this are never touched
  if (creditsOver(profile) >= RESET_OVER) {
    profile.credits = 0;
    setTimeout(() => { toast = 'Cheat code credits are gone, so your balance is 0. Your cars and looks are still yours!'; toastTime = 6; }, 2600);
  }
  saveProfile();
}
