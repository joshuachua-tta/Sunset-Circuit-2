// Reverse: the same road driven the other way. Sample 0 (the start line) stays
// put; every other sample is mirrored round the loop, and the side vectors flip.
function reverseData(T) {
  const n = T.n, at = k => (n - k) % n, flip = (arr, sg) => arr.map((_, k) => sg * arr[at(k)]);
  return Object.assign({}, T, { PX: flip(T.PX, 1), PZ: flip(T.PZ, 1), TX: flip(T.TX, -1), TZ: flip(T.TZ, -1), NX: flip(T.NX, -1), NZ: flip(T.NZ, -1),
    // Vertex weights reverse around sample zero. Segment i runs from vertex i to i+1.
    apron: T.apron && flip(T.apron, 1),
    loose: T.loose && flip(T.loose, 1), widthMix: T.widthMix && flip(T.widthMix, 1),
    dirt: T.dirt && T.dirt.map((_, k) => T.dirt[at(k + 1)]),
    H: flip(T.H, 1), RW: Float32Array.from(flip(Array.from(T.RW), 1)), BANK: flip(T.BANK, -1), K: flip(T.K, -1), BR: Uint8Array.from(flip(Array.from(T.BR), 1)), TUN: Uint8Array.from(flip(Array.from(T.TUN), 1)),
    cross: T.cross && { up: at(T.cross.up), lo: at(T.cross.lo), id: T.cross.id }, crosses: (T.crosses || []).map(c => ({ up: at(c.up), lo: at(c.lo), id: c.id })),
    lake: T.lake && Object.assign({}, T.lake, { t0: at((T.lake.t0 + T.lake.len) % n) }), tun: T.tun && Object.assign({}, T.tun, { t0: at((T.tun.t0 + T.tun.len) % n) }), tuns: T.tuns && T.tuns.map(t => Object.assign({}, t, { t0: at((t.t0 + t.len) % n) })),
    viaduct: T.viaduct && { t0: at((T.viaduct.t0 + T.viaduct.len) % n), len: T.viaduct.len },
    HW: T.HW && Uint8Array.from(flip(Array.from(T.HW), 1)), TOP: T.TOP && Uint8Array.from(flip(Array.from(T.TOP), 1)),
    overs: T.overs && T.overs.map(o => ({ up: at(o.up), lo: at(o.lo) })), SHED: T.SHED && Uint8Array.from(flip(Array.from(T.SHED), 1)) });
}
TRACKS.forEach(def => {
  const r = Object.create(def);
  Object.assign(r, { id: def.id + '-rev', name: def.name + ' Reverse', base: def, reversed: true, rev: null, autoLine: null, data: reverseData(def.data) });
  def.rev = r; def.base = def;
  // Reverse flips the time of day (Joshua 12-11; Sunset Circuit first, 12-04): every reverse is
  // at night with lamp posts and a lit road (see buildScenery), except Midnight Docks, already a
  // night circuit, whose reverse is in daylight (th.day: no neon, grey towers, a blue harbour).
  r.theme = def.theme.scenery === 'city' ? dayTheme(def.theme) : nightTheme(def.theme);
});
const ALL_TRACKS = TRACKS.concat(TRACKS.map(d => d.rev));
let reverseOn = store.get('reverse') === '1';

// the live track: everything below reads these
let TRACK, LAPS, ROAD_HALF, WALL, GRIP, SAMPLES, TRACK_LEN, SEG, PX, PZ, TX, TZ, NX, NZ, H, BANK, BEND, BR, TUN, WALLS, RW, RALLY = false;
// Follow the bank on the high side. On the low side integrate a smooth
// falloff of the cross-slope so the last 20% of the road is level.
function roadRise(i, d) {
  const b = BANK[i], rise = b * d, mix = TRACK.data.apron?.[i];
  if (rise >= 0 || !mix) return rise;
  const span = .6 * RW[i], t = Math.min(1, Math.abs(d) / span);
  return lerp(rise, -Math.abs(b) * span * (t - t*t*t*(1 - .5*t)), mix);
}
function roadSlope(i, d) {
  const b = BANK[i], mix = TRACK.data.apron?.[i];
  if (b * d >= 0 || !mix) return b;
  return b * (1 - mix * smooth01(Math.min(1, Math.abs(d) / (.6 * RW[i]))));
}
// the barrier's distance from the centre line at sample k (closer in on bridges and in tunnels)
// (data.loose and data.dirt: hybrids, and rally stages with tarmac bridges)
const looseAt = k => TRACK.data.loose ? TRACK.data.loose[k] : RALLY ? 1 : 0;
const dirtAt = k => TRACK.data.dirt ? !!TRACK.data.dirt[k] : RALLY;
const gripAt = k => TRACK.data.loose ? lerp(1, 0.7, looseAt(k)) : GRIP;
const wallAt = k => WALLS[k];
// Lakeside's bridges over the lake are wooden planks with low stone walls (Joshua 12-11)
let PLANKS = false, VIADUCT = false, HIGHWAY = false, HWS = null;   // HWS: 1 on the highway deck (all of Skyway Loop, part of City Hard)
const HW_SHOULDER = 0.6, HW_WALL_H = 1.5;   // highway: tarmac from the road edge out to the wall; wall height (others ~1.1 m)
// (also the rail viaduct deck, bridge id 8: sleepers and rails barrier to barrier, no kerbs, its own railings;
// and an elevated highway (Skyway Loop, 12-11): road from wall to wall all the way round, no grass or kerbs)
const onHw = k => HIGHWAY && HWS[k] === 1;
let MINE = false, STEEP = false;   // STEEP: Twin Bowls' 30 deg banks (12-13): blended ride, bank grip
// MINE: the quarry's mine shaft (12-13): rail track laid wall to wall inside, like the viaduct deck
const onPlanks = k => onHw(k) || (PLANKS && BR[k] === 9) || (VIADUCT && BR[k] === 8) || (MINE && TUN[k] === 1) || woodX(k);
// timber crossing bridges (def.woodCross, Mountain Hard 12-13): plank deck wall to wall
const woodX = k => (!!(TRACK && TRACK.woodCross && !TRACK.tarmacDecks) && BR[k] >= 1 && BR[k] <= 7) || BR[k] === 6;   // (BR 6: Cascade Gorge's rope bridges, gorge.js)
// a sideways offset, pulled in on the inside of a bend tighter than the offset
const safeOff = (k, off) => (off * BEND[k] > 0 ? Math.sign(off) * Math.min(Math.abs(off), 0.85 / Math.abs(BEND[k])) : off);
let LINE, LIMIT, CURVE, learned = null;   // CURVE: how sharply the rivals' line bends at each sample (1 / radius)
