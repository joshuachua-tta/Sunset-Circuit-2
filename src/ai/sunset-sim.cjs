// Node-only driving regression check. No browser saves or rendering.
// node src/ai/sunset-sim.cjs [--all] [--test | --compare] [--car=drifter] [--lines=path/to/export.json]
const fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file + '.js'), 'utf8');
const args = process.argv.slice(2);
const option = key => args.find(a => a.startsWith(key + '='))?.slice(key.length + 1);
const file = option('--lines') || args.find(a => !a.startsWith('--'));
const lines = file ? JSON.parse(fs.readFileSync(file, 'utf8')).tracks : {};
const source = [read('core/settings').split('const store =')[0],
  read('cars/car-types').slice(read('cars/car-types').indexOf('const MAKES')),
  read('game/race-setup').match(/function testCar.*$/m)[0],
  read('game/race-setup').match(/function resetDrive[^]*?\n}/)[0],
  read('input/keyboard').match(/const NITRO_MIN = [^;]+;/)[0],
  ...['tracks/track-defs','tracks/track-helpers','tracks/track-load','tracks/baked-lines',
    'scenery/terrain','scenery/quarry','scenery/lake','scenery/volcano','scenery/gorge','scenery/hybrid','scenery/markers','scenery/peaks','scenery/classic','ai/racing-line','physics/player','ai/rivals','physics/contact'].map(read)].join('\n');
module.exports = source;
if (require.main !== module) return;
const body = simulate.toString();
new Function('THREE', 'store', 'lines', 'all', 'id', 'testing', 'compare', source + '\n' + body.slice(body.indexOf('{') + 1, -1))(
  require(path.join(root, '../assets/three.min.js')), new Map(), lines, args.includes('--all'), option('--car') || 'drifter', args.includes('--test'), args.includes('--compare'));

function simulate() {
  const mode = testing ? 'test' : 'race', state = 'race', difficulty = 'Hard', player = { prog: 0 };
  const cars = [], countLaps = () => {}, raceLaps = () => 4, rolling = () => false;
  let sunsetDuel = null, raceTime = 0;
  const type = testing ? testCar() : BUILT_CARS.find(c => c.id === id);
  if (!type) throw Error('Unknown car ' + id);
  function run(track, duel, laps, hz) {
    sunsetDuel = duel ? { apex: compare } : null;
    useTrackData(track);
    const saved = lines[track.id];
    if (saved) {
      if (saved.offset?.length !== SAMPLES || saved.speed?.length !== SAMPLES) throw Error('Incompatible line: ' + track.id);
      store.set('line-' + track.id, JSON.stringify({ gridSample: saved.gridSample, t: saved.lapTime, d: saved.offset, v: saved.speed, s: !!saved.normalized }));
    }
    buildRacingLine();
    const spec = rivalSpec(type);
    const c = { ...trackPoint(0, 4.5), prog: 0, idx: 0, d: 4.5, speed: 0, bias: 1, spread: 0,
      pace: 1, wallHits: 0, spec, plan: rivalPlan(spec) };
    resetDrive(c);
    if (!testing) c.launch = gridLaunch(c.prog, c.d);
    cars[0] = c;
    const times = [];
    let last = 0, peak = 0, boost = 0, grass = 0;
    for (let step = 1; step < laps * 250 * hz; step++) {
      raceTime = step / hz;
      player.prog = c.prog;
      updateRival(c, 1 / hz);
      if (!Number.isFinite(c.speed)) throw Error(track.id + ': non-finite speed');
      peak = Math.max(peak, Math.abs(c.d));
      if (Math.abs(c.d) > RW[c.idx] + KERB) grass++;
      if (c.nitroOn) boost++;
      if (c.prog >= (times.length + 1) * SAMPLES) {
        times.push(+((step - last) / hz).toFixed(3));
        if (times.length === laps) break;
        last = step;
      }
    }
    if (compare) {
      if (times.length !== laps) throw Error(track.id + ': DNF');
      return { pi: piOf(spec.stats), lap: (times[1] + times[2])/2, hits: c.wallHits, wide: grass/hz };
    }
    if (testing) return [track.id, 'flying', ...times.slice(1), 'target', saved?.lapTime.toFixed(3),
      'hits', c.wallHits, 'wide', +(grass / hz).toFixed(2), times.length < laps ? 'DNF' : ''].join(' ');
    return [track.id, ...times, 'hits', c.wallHits, 'wide', +(grass / hz).toFixed(2), 'peak', +peak.toFixed(2), 'boost', +(boost / hz).toFixed(2), times.length < laps ? 'DNF' : ''].join(' ');
  }
  if (compare) {
    if (testing) throw Error('Choose either --compare or --test');
    // Fixed ratings per difficulty, no traffic. Discard the standing lap, average two flying laps.
    for (const t of ALL_TRACKS.filter(t => all || lines[t.id] || (!Object.keys(lines).length && t === TRACKS[0]))) {
      const apex = run(t, true, 3, 120), hard = run(t, false, 3, 120);
      console.log(t.id, 'PI' + apex.pi + '/PI' + hard.pi, 'Apex', apex.lap.toFixed(3), 'Hard', hard.lap.toFixed(3),
        'gap', (100*(hard.lap/apex.lap - 1)).toFixed(2) + '%', 'hits', apex.hits + hard.hits,
        'wide', (apex.wide + hard.wide).toFixed(2));
    }
    return;
  }
  if (testing) {
    if (!Object.keys(lines).length) throw Error('--test requires --lines=path/to/export.json');
    for (const track of ALL_TRACKS.filter(t => lines[t.id])) console.log(run(track, false, 3, 120));
    return;
  }
  console.log(type.name, 'tank', type.nitroTank, 'rival', rivalSpec(type).nitroTank);
  for (const t of all ? ALL_TRACKS : [TRACKS[0]]) console.log(run(t, false, all ? 1 : 4, 120));
  for (const hz of [60,120,240,330]) console.log('Duel', hz/2, run(TRACKS[0], true, 4, hz));
}
