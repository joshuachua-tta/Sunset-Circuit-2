// ---------------------------------------------------------------- settings
// Five-speed automatic. Shift points use Medium speeds, like the engine pitch.
const SHIFT_TIME = 0.08;
const GEARS = [0, 17, 31, 45, 56, 999];       // upshift speeds in m/s (61, 112, 162, 202 km/h)
function gearOf(speed) { let g = 0; while (speed >= GEARS[g + 1]) g++; return g; }
const VMAX = 60;              // top speed, m/s (216 km/h)
const VMAX_NITRO = 72;    // nitro 25% weaker (Joshua 11-30): +12 m/s over VMAX instead of +16
const AI_VMAX = VMAX * 1.01 * 0.955;   // rivals' base top speed = a Speed-7 car on the 12-11 scale (Joshua 12-11; was 0.97 = old top-speed 7), whatever you drive
// Rivals' steering limit (sideways m/s^2): Pony-level grip, more than the
// cars really have, so they can carry speed through tight corners.
const AI_STEER = 68;            // rivals' corner traction (was 60): they carry more speed and brake only where they must
const AI_GRIP = 32;
// some tracks give the rivals extra corner grip on Hard (set per track with aiBoost)
const aiBoost = () => difficulty === 'Hard' && TRACK && TRACK.aiBoost ? TRACK.aiBoost : 1;           // sideways acceleration the rivals can hold, m/s^2
const GRAVITY = 9.8;
const KERB = 1.2;
// Rally oversteer (Joshua 12-04): how fast grip eases down while you turn (per second) and the
// level it reaches at full lock and speed (part lock: part of the way)
const OVERSTEER_FLOOR = 0.15, RALLY_REGRIP = 1.2, RALLY_KICK = 0.8;
// Daytona banking (Joshua 12-04): grip and turn-in gain per unit of bank slope; 0.5 x the steepest bank (0.4) = 1.2x,
// and only while sliding (scales from 0 at 0 deg to full at 45 deg sideways). Rivals don't slide, so they get half (BANK_GRIP / 2).
const BANK_GRIP = 0.5;
const STEEP_BANK_ASSIST = 0.7;   // Twin Bowls (12-13): turning into a 30 deg bank turns and grips up to 20% harder, sliding or not   // 12-04 v3 (Joshua: very aggressive, like a drift button; handbrake drift is 0.12)
const FIELD_BY_DIFF = { Easy: 8, Medium: 16, Hard: 24 };   // total drivers (you included), set by difficulty
const GRID_GAP = 18;                      // metres from each grid slot to the next (about 4 car lengths)
// Difficulty only changes how hard rivals push through corners. Their top
// speed on the straights stays below yours on every setting.
const DIFFICULTY = { Easy: 0.97, Medium: 1.15, Hard: 1.67 };    // rivals' cornering grip (+15% traction boost)
// rivals' extra handicap: Easy 10% slower, Medium 5%, Hard none
const AI_SPEED = { Easy: 0.9, Medium: 0.95, Hard: 1.0 };
// Car speed by difficulty: top speed and acceleration of every car (you and
// the rivals) are 20% lower on Easy and 20% higher on Hard. Grip and steering
// are the same on all three; the clock always runs in real time.
const GAME_SPEED = { Easy: 0.8, Medium: 1.0, Hard: 1.2 };   // Easy 0.75 -> 0.8 (Joshua 12-05: veterans found Easy laps slow)
const speedScale = () => GAME_SPEED[difficulty];

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const store = {
  get(k) { try { return localStorage.getItem('sunset-circuit-v2-' + k); } catch (err) { return null; } },
  set(k, v) { try { localStorage.setItem('sunset-circuit-v2-' + k, String(v)); } catch (err) {} }
};

