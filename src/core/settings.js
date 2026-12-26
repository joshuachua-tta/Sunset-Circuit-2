// ---------------------------------------------------------------- settings
// Five-speed automatic. Shift points use Medium speeds, like the engine pitch.
const SHIFT_TIME = 0.08;
const GEARS = [0, 17, 31, 45, 56, 999];       // upshift speeds in m/s (61, 112, 162, 202 km/h)
function gearOf(speed) { let g = 0; while (speed >= GEARS[g + 1]) g++; return g; }
const VMAX = 60;              // top speed, m/s (216 km/h)
const VMAX_NITRO = 72;    // nitro 25% weaker (Joshua 11-30): +12 m/s over VMAX instead of +16
const AI_VMAX = VMAX * 1.01 * 0.955;   // rivals' base top speed = a Speed-7 car on the 12-11 scale (Joshua 12-11; was 0.97 = old top-speed 7), whatever you drive
// Curvature estimate for braking advice. Vehicle steering comes from driveVehicle.
const AI_STEER = 68;
const AI_GRIP = 32;
// some tracks give the rivals extra corner grip on Hard (set per track with aiBoost)
const aiBoost = () => difficulty === 'Hard' && TRACK && TRACK.aiBoost ? TRACK.aiBoost : 1;           // sideways acceleration the rivals can hold, m/s^2
const GRAVITY = 9.8;
const KERB = 1.2;
// Loose surfaces. Grip changes in units per second, kick scales full-slide yaw.
const OVERSTEER_FLOOR = 0.15, RALLY_BREAKAWAY = 5.6, RALLY_REGRIP = 0.95, RALLY_KICK = 0.55;
// Banking gain per unit slope. Player rally assist is capped and blended in player.js.
const BANK_GRIP = 0.5;
const STEEP_BANK_ASSIST = 0.7;   // Twin Bowls (12-13): turning into a 30 deg bank turns and grips up to 20% harder, sliding or not   // 12-04 v3 (Joshua: very aggressive, like a drift button; handbrake drift is 0.12)
const FIELD_BY_DIFF = { Easy: 8, Medium: 16, Hard: 24 };   // total drivers (you included), set by difficulty
const GRID_GAP = 15;                      // maximum stagger in metres, 30 m in the same column
// Difficulty only changes how hard rivals push through corners. Their top
// speed on the straights stays below yours on every setting.
const DIFFICULTY = { Easy: 0.97, Medium: 1.15, Hard: 1.67 };    // rivals' cornering grip (+15% traction boost)
// AI target multipliers after difficulty speed scaling. Hard applies only to cornering and braking.
const AI_SPEED = { Easy: 0.85, Medium: 0.95, Hard: 0.95 };
// Car speed by difficulty: top speed and acceleration of every car (you and
// the rivals) are 20% lower on Easy and 20% higher on Hard. Grip and steering
// are the same on all three; the clock always runs in real time.
const GAME_SPEED = { Easy: 0.8, Medium: 1.0, Hard: 1.2 };   // Easy 0.75 -> 0.8 (Joshua 12-05: veterans found Easy laps slow)
const speedScale = () => GAME_SPEED[difficulty];

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth01 = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
// Test mode (career/unlocks.js) sets store.hold: from then on the career, looks, picks and lap times are only kept there,
// so a reload brings the real save back. Settings and Track Test laps are still saved.
const HELD_KEYS = /^(profile|custom-.*|car|carTier|track|reverse|difficulty|lbName|best-(?!.*-test).*)$/;
const store = {
  hold: null,
  get(k) { if (this.hold && k in this.hold) return this.hold[k]; try { return localStorage.getItem('sunset-circuit-v2-' + k); } catch (err) { return null; } },
  set(k, v) { if (this.hold && HELD_KEYS.test(k)) { this.hold[k] = String(v); return; } try { localStorage.setItem('sunset-circuit-v2-' + k, String(v)); } catch (err) {} }
};

