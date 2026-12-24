// ---------------------------------------------------------------- fresh start
// Fresh start (Joshua 12-24): the first load of this version clears everything a browser had saved, once: career, looks,
// best laps, splits and online times still waiting to upload. Settings, the driver's name, the online sign-in and Track
// Test lines stay. To do it again some day, raise SAVE_ERA (and LB.era in online/leaderboard.js for the online boards).
const SAVE_ERA = 2, ERA_KEEPS = /^(gfx|music|sfx|camera|mirror|crowd|fpsDiv|uiScale|lbName|lbAuth|line-.*)$/;
const freshStart = store.get('era') !== String(SAVE_ERA) && !!store.get('profile');       // this driver lost a career just now
if (store.get('era') !== String(SAVE_ERA)) {
  const own = 'sunset-circuit-v2-';
  try { for (const k of Object.keys(localStorage)) if (k.startsWith(own) && !ERA_KEEPS.test(k.slice(own.length))) localStorage.removeItem(k); } catch (err) {}
  store.set('era', SAVE_ERA);
}
