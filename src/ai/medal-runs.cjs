// Node-only. Time Trial medal times and ghosts (Joshua 12-23), driven by a simulated
// car on the recorded racing lines. Never type medal times in by hand.
//   node src/ai/medal-runs.cjs                    simulate all 60 layouts (about 5 minutes)
//   node src/ai/medal-runs.cjs --track=ridge,kiln only these ids (add -rev for reverse)
//   node src/ai/medal-runs.cjs --stale            only layouts whose track, line or physics changed
//   node src/ai/medal-runs.cjs --check            list stale layouts (build.js runs this)
// Writes career/medal-times.js and career/medal-ghosts.js. Then run node build.js.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const src = f => path.join(__dirname, '..', f);
const TIMES = src('career/medal-times.js'), GHOSTS = src('career/medal-ghosts.js');

// Bronze, Silver, Gold, Platinum: every stat, and the share of normal car speed.
const MEDAL_RUNS = [[1, .85], [4, .9], [7, .95], [10, 1]];
const only = process.argv.find(a => a.startsWith('--track='))?.slice(8).split(',');

function load() {
  let s = require('./sunset-sim.cjs');
  const swap = (a, b) => { if (!s.includes(a)) throw Error('medal-runs: missing ' + a); s = s.replaceAll(a, b); };
  // The player's nitro: corner bonus, and refill while boosting.
  swap('(!p.nitroOn || p.isPlayer)', 'true');
  swap('const fullLock = p.isPlayer && vf', 'const fullLock = vf');
  swap('p.isPlayer ? dirtNitro(vf, side) : .22', 'dirtNitro(vf, side)');
  swap('p.isPlayer ? dirtNitro(vf, side) : dirtNitro(vf, side, 60, .165)', 'dirtNitro(vf, side)');
  swap('p.isPlayer ? .08 : .05', '.08');
  // Lines that run close to a wall need the same extra room the Hard rivals get, or the car brakes to a crawl.
  swap('apex ? 0 : tuning?.room', 'tuning?.room');
  // One careful driver on both difficulties. PEN is the medal's speed penalty.
  swap("const preview = difficulty === 'Hard' &&", 'const preview =');
  swap('AI_GRIP * DIFFICULTY[difficulty] * aiBoost()', 'AI_GRIP * DIFFICULTY.Hard * aiBoost()');
  swap('const speedScale = () => GAME_SPEED[difficulty];', 'let PEN = 1; const speedScale = () => GAME_SPEED[difficulty] * PEN;');
  const ghost = fs.readFileSync(src('online/ghost.js'), 'utf8');
  return s + '\n' + ghost.match(/const GHOST_HZ[^\n]*/)[0] + '\n' +
    ['ghostPose', 'ghostEncode'].map(n => ghost.match(new RegExp('function ' + n + '[^]*?\\n}'))[0]).join('\n');
}
function run(job, send) {
  const body = simulate.toString();
  new Function('THREE', 'store', 'job', 'send', load() + '\n' + body.slice(body.indexOf('{') + 1, -1))(
    require('../../assets/three.min.js'), new Map(), job, send);
}
// What a medal time depends on besides its track: the driving model and the car stats.
// Comments, spacing and upgrade prices are ignored. The rival driver is left out, as a better or worse
// simulated driver does not change what the player can do.
function physicsHash() {
  const text = ['physics/player.js', 'cars/car-types.js', 'core/settings.js'].map(f => fs.readFileSync(src(f), 'utf8')).join('\n').replace(/^const SKILL_PRICE.*$/m, '');
  return crypto.createHash('sha1').update(text.replace(/\/\/.*$/gm, '').replace(/\s+/g, '') + JSON.stringify(MEDAL_RUNS)).digest('hex');
}
// A hash of everything typed in (physics, grip, the recorded line) and of the road's shape in
// memory, then one weighted sum of the road's worked-out numbers. The same track comes out up to
// 2 cm different on another computer or Node version, so the sum only has to be close.
const SUM_SLACK = 5, SUM_WEIGHT = { H: 3, BANK: 100, K: 100, RW: 10, loose: 10, dirt: 10, BR: 10, TUN: 10 };
function fingerprint(physics, text) {
  const [road, ...typed] = JSON.parse(text);
  let sum = 0;
  const shape = Object.entries(road).map(([key, data]) => {
    let i = 0;
    return key + JSON.stringify(data, (k, v) => typeof v === 'number' ? (sum += v * (SUM_WEIGHT[key] || 1) * (0.5 + ++i * 2654435761 % 4294967296 / 4294967296), 0) : v);
  });
  return crypto.createHash('sha1').update(physics + shape + JSON.stringify(typed)).digest('hex').slice(0, 10) + ' ' + sum.toFixed(1);
}
const samePrint = (a, b) => {
  const [hash, sum] = (a || '').split(' '), [hash2, sum2] = b.split(' ');
  return hash === hash2 && Math.abs(sum - sum2) < SUM_SLACK;
};
function prints() {
  const out = {}, physics = physicsHash();
  run({ print: true }, r => { out[r.id] = fingerprint(physics, r.text); });
  return out;
}
const readData = (file, name) => {
  try { return JSON.parse(fs.readFileSync(file, 'utf8').match(new RegExp('const ' + name + ' = (.*);'))[1]); } catch (err) { return {}; }
};

if (isMainThread) {
  const times = readData(TIMES, 'TRIAL_MEDALS'), ghosts = readData(GHOSTS, 'MEDAL_GHOSTS'), now = prints();
  const stale = Object.keys(now).filter(id => !samePrint(times[id]?.print, now[id]));
  if (process.argv.includes('--check')) {
    if (stale.length) { console.log('Medal times are out of date for ' + (stale.length > 8 ? stale.length + ' layouts' : stale.join(', ')) + '. Run: node src/ai/medal-runs.cjs --stale'); process.exitCode = 1; }
  } else {
    const ids = only || (process.argv.includes('--stale') ? stale : Object.keys(now));
    const unknown = ids.filter(id => !now[id]);
    if (unknown.length) throw Error('Unknown layout: ' + unknown.join(', '));
    const count = Math.min(ids.length, Math.max(1, os.cpus().length));
    let left = count;
    for (let w = 0; w < count; w++) {
      const worker = new Worker(__filename, { workerData: { ids: ids.filter((_, i) => i % count === w) } });
      worker.on('message', r => {
        times[r.id] = { print: now[r.id], Medium: r.Medium.map(x => x.t), Hard: r.Hard.map(x => x.t) };
        ghosts[r.id] = { Medium: r.Medium.map(x => x.g), Hard: r.Hard.map(x => x.g) };
        for (const d of ['Medium', 'Hard']) {
          const t = times[r.id][d], steps = t.slice(1).map((x, i) => t[i] / x - 1);
          console.log(r.id.padEnd(16), d.padEnd(6), t.map(x => x.toFixed(2)).join('  '), steps.some(x => x < .04 || x > .16) ? '  CHECK: uneven step' : '');
        }
      });
      worker.on('error', err => { throw err; });
      worker.on('exit', code => {
        if (code) throw Error('Simulation failed');
        if (--left) return;
        const order = Object.keys(now), pick = o => JSON.stringify(Object.fromEntries(order.filter(id => o[id]).map(id => [id, o[id]])));
        fs.writeFileSync(TIMES, '// Generated by ai/medal-runs.cjs. Seconds for Bronze, Silver, Gold, Platinum. print: the track, line and physics they were driven on.\r\nconst TRIAL_MEDALS = ' + pick(times) + ';\r\n');
        fs.writeFileSync(GHOSTS, '// Generated by ai/medal-runs.cjs. The same laps as ghosts (online/ghost.js format).\r\nconst MEDAL_GHOSTS = ' + pick(ghosts) + ';\r\n');
        console.log('Wrote ' + ids.length + ' layouts');
      });
    }
  }
} else run({ ids: workerData.ids, runs: MEDAL_RUNS }, r => parentPort.postMessage(r));

function simulate() {
  const mode = 'race', state = 'race', raceLaps = () => 3, rolling = () => false, countLaps = () => {};
  let cars = [], difficulty = 'Hard', player = {}, sunsetDuel = { apex: true }, raceTime = 0;
  if (job.print) {
    for (const t of ALL_TRACKS) send({ id: t.id, text: JSON.stringify([t.data, t.grip, t.rally, HARD_LINES[t.id]?.d, HARD_LINES[t.id]?.v],
      (k, v) => ArrayBuffer.isView(v) ? Array.from(v) : v) });
    return;
  }
  const hz = 120;
  // Up to three flying laps from Time Trial's rolling start. Returns the best clean one.
  function drive(stat, share, tapCost, drift) {
    PEN = share;
    buildRacingLine();
    const spec = { ...CAR_TYPES[0], stats: Object.fromEntries(STAT_KEYS.map(([k]) => [k, stat])) };
    if (drift) spec.stats.drift = drift;
    deriveCar(spec, spec.stats);
    if (tapCost != null) spec.tapCost = tapCost;
    const from = -250 / SEG, at = trackPoint(from, 0), speed = 100 / 3.6;
    const c = { ...at, prog: from, idx: wrap(Math.round(from)), d: 0, speed, bias: 1, spread: 0, pace: 1, wallHits: 0, spec, plan: rivalPlan(spec) };
    resetDrive(c);
    Object.assign(c, { nitro: 1, vx: Math.sin(c.heading) * speed, vz: Math.cos(c.heading) * speed });
    cars = [c];
    let lap = -1, start = 0, hits = 0, wide = 0, poses = [], best = null;
    for (let step = 1; step < hz * 900 && lap < 3; step++) {
      raceTime = step / hz; player.prog = c.prog;
      updateRival(c, 1 / hz);
      if (!Number.isFinite(c.speed + c.prog)) throw Error(TRACK.id + ': lost the car');
      if (lap >= 0) {
        if (Math.abs(c.d) > RW[c.idx] + KERB && !dirtAt(c.idx)) wide++;
        if ((step - start) % (hz / GHOST_HZ) === 0) poses.push(ghostPose(c, lap));
      }
      if (c.prog >= (lap + 1) * SAMPLES) {
        const t = (step - start) / hz;
        if (lap >= 0 && c.wallHits === hits && wide < .3 * hz && (!best || t < best.t)) best = { t: +t.toFixed(3), poses };
        lap++; start = step; hits = c.wallHits; wide = 0; c.nitro = 1; poses = [ghostPose(c, lap)];
      }
    }
    return best;
  }
  for (const id of job.ids) {
    useTrackData(ALL_TRACKS.find(t => t.id === id));
    const row = { id };
    for (difficulty of ['Medium', 'Hard']) row[difficulty] = job.runs.map(([stat, share]) => {
      // Two driving styles: the usual one, and one freer with the handbrake. High Drift can make
      // the all-10 car slide too much, so Platinum also tries Drift 7. The fastest clean lap counts.
      const laps = [];
      for (const drift of stat === 10 ? [0, 7] : [0]) for (const tap of [null, -1.2]) laps.push(drive(stat, share, tap, drift));
      const best = laps.filter(Boolean).sort((a, b) => a.t - b.t)[0];
      if (!best) throw Error(id + ' ' + difficulty + ': no clean lap');
      return { t: best.t, g: ghostEncode(best.poses) };
    });
    for (const d of ['Medium', 'Hard']) if (row[d].some((x, i) => i && x.t >= row[d][i - 1].t)) throw Error(id + ' ' + d + ': medals out of order');
    send(row);
  }
}
