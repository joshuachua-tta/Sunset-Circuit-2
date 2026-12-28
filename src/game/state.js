// ---------------------------------------------------------------- game state
let state = 'menu';            // menu, countdown, race, finished
let paused = false;
// C cycles the cameras. Chase cams: how far back and how high, and how far ahead they look.
const CAMS = [{ name: 'Far chase', tilt: 1, fovFx: 0.5, back: 6.0, up: 3.0, ahead: 13, aim: 1.7, fov: 73 },
              { name: 'Close chase', tilt: 2, fovFx: 0.5, back: 4.6, up: 2.45, ahead: 10, aim: 0.79, fov: 72 },   // 0.25 m higher, 1 degree further down; view widens half as much, fovFx was 1 (Joshua 12-24)
              { name: 'Hood' }];
// Taller cars lift the close chase camera more: 0 on the shortest car to CAM_TALL metres on the tallest (Joshua 12-24).
// The aim point stays put, so the lift also tips the view up to 1 degree further down. Heights in metres, by car id,
// are typed in without spoilers or other cosmetics, so changing a look never moves the camera. New car: add its height.
const CAR_HEIGHTS = { volta: 1.188, zeno: 1.209, mallardo: 1.226, omega: 1.237, donza: 1.314, minos: 1.348, kuruma: 1.348, drifter: 1.373,
  raijin: 1.393, ampera: 1.4, gt: 1.414, buck: 1.418, eagle: 1.451, rocket: 1.461, watta: 1.553, rally: 1.679, dyna: 1.76, oasis: 1.941,
  dune: 1.965, scorpion: 2.077 };
const CAM_TALL = 0.25, CAR_LOW = Math.min(...Object.values(CAR_HEIGHTS)), CAR_HIGH = Math.max(...Object.values(CAR_HEIGHTS));
const camUp = cam => cam.up + (cam === CAMS[1] ? CAM_TALL * ((CAR_HEIGHTS[carType.id] || CAR_LOW) - CAR_LOW) / (CAR_HIGH - CAR_LOW) : 0);
let camMode = clamp(+store.get('camera') || 0, 0, CAMS.length - 1);
let raceTime = 0, countdown = 0, flashTime = 0, shake = 0, clock = 0, smokeTimer = 0;
let bestLap = null;

function fmt(t, raw) {
  if (t == null) return '-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
}
function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
function flash(text, seconds) { $('flash').textContent = text; flashTime = seconds; }

// best laps are kept per difficulty (Medium keeps the original key)
// Separate lap records and ghosts after a redesign, keeping career wins intact.
function timingId(id) {
  if (/^canyon(-rev)?$/.test(id)) return 'r6-' + id;   // Canyon dogleg
  // Hillzone was laid out again on 12-22, so its times start afresh (r3).
  // So do Mirage Mile's, whose hairpin was rounded on 12-23.
  return (/^(hillzone|mirage)/.test(id) ? 'r3-' : 'r2-') + id;
}
// Time Trial best laps and leaderboards. Rally and hybrid start afresh (r4): their
// older laps used the stronger off-road nitro of before 12-23 (Joshua). Track Test,
// race and Apex records keep timingId.
function trialId(id) {
  if (/^canyon(-rev)?$/.test(id)) return 'r6-' + id;   // Canyon dogleg
  const t = ALL_TRACKS.find(t => t.id === id);
  if (t?.startMove) return 'r5-' + id;   // start line moved 12-23: old ghosts and laps began elsewhere
  return t?.rally || t?.hybrid ? 'r4-' + id : timingId(id);
}
function bestKey(def) {
  if (sunsetDuel?.apex) return 'best-' + timingId(def.id) + '-Apex';
  if (mode === 'test') return 'best-' + timingId(def.id) + '-test';
  if (mode === 'trial') return 'best-' + trialId(def.id) + '-trial-' + difficulty + '-' + carType.id;   // Time Trial: per difficulty and car
  return 'best-' + timingId(def.id) + (difficulty === 'Medium' ? '' : '-' + difficulty);
}
function loadTrack(def) {
  def = def.base || def;
  if (reverseOn) def = def.rev;
  useTrackData(def);
  setCheckpoints();
  // Scenery is built on the loading screen, never for a track preview.
  fitMap();
  const saved = parseFloat(store.get(bestKey(def)));
  bestLap = saved > 0 ? saved : null;
  $('laps').textContent = ' / ' + LAPS;
  if (!cupOn && !dailyOn) store.set('track', def.id);   // a championship or daily race leaves your own pick alone
  playSongFor(def);
  buildRacingLine();
  gridReset();
}

