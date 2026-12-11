// ---------------------------------------------------------------- tracks
// A track is either raw control points (smooth already), or a list of corners
// [x, z, radius] that get rounded into proper arcs joined by straights.
const ISLAND = {
  sky: [['#2f8fd8', 0], ['#6fc3ee', 0.3], ['#bfe9f2', 0.5], ['#d6f1f0', 0.56], ['#d6f1f0', 1]],
  fog: [0xd6f1f0, 160, 1400], hemi: [0xffffff, 0x7fb8a8, 1.0], light: [0xfff6e0, 1.0],
  sun: [0xfffbe6, 90, 900, 620, 1500], ground: ['#e6d29c', 'rgba(190,160,100,0.25)', 'rgba(255,250,230,0.35)'],
  road: '#4a4752', walls: [[0.1, 0.72, 0.82], [0.98, 0.96, 0.9]], scenery: 'beach', far: 'islands', farColour: 0x3f8f7a, island: true
};
// Jungle (12-01): misty rainforest, mossy stone barriers, muddy road edges
const JUNGLE = {
  sky: [['#3f7f9a', 0], ['#8dbdb4', 0.3], ['#cfe2bf', 0.5], ['#c6dbb8', 0.56], ['#c6dbb8', 1]],
  fog: [0xb7cfab, 70, 820], hemi: [0xf4ffe6, 0x355a2a, 0.95], light: [0xfff1cc, 0.9],
  sun: [0xfff6d8, 80, 700, 560, -1300], ground: ['#36602a', 'rgba(20,45,15,0.32)', 'rgba(120,170,70,0.16)'],
  road: '#45403c', walls: [[0.62, 0.58, 0.5], [0.3, 0.42, 0.22]], scenery: 'jungle', far: 'jungle', farColour: 0x24502f,
  dirt: [104, 78, 48], grains: ['rgba(92,68,42,0.55)', 'rgba(70,96,46,0.5)']
};
// Desert (Red Rock Canyon, Rattlesnake Rails): clear blue sky over red rock and sand
const DESERT = {
  sky: [['#3d6fb0', 0], ['#7fb2d9', 0.3], ['#f2c48d', 0.5], ['#eebb93', 0.56], ['#eebb93', 1]],
  fog: [0xeebb93, 150, 1400], hemi: [0xfff1d6, 0x8a5a3a, 1.0], light: [0xfff0d0, 0.95],
  sun: [0xfffbe6, 90, 800, 520, 2100], ground: ['#d3a062', 'rgba(140,80,40,0.2)', 'rgba(255,230,180,0.2)'],
  road: '#46404a', walls: [[0.92, 0.45, 0.15], [0.95, 0.93, 0.88]], scenery: 'cactus', far: 'mesas', farColour: 0xb45a3c
};
// City at night (Midnight Docks, Skyway Loop): neon barriers, lit towers, the harbour off to one side
const CITY = {
  sky: [['#05040f', 0], ['#130c33', 0.35], ['#3a1650', 0.5], ['#5a1f5e', 0.56], ['#5a1f5e', 1]],
  fog: [0x2a1240, 90, 900], hemi: [0x9b98ff, 0x301a40, 0.8], light: [0xb0c0ff, 0.45],
  sun: [0xe8ecff, 55, 900, 420, 1800], ground: ['#24212c', 'rgba(0,0,0,0.25)', 'rgba(255,255,255,0.05)'],
  road: '#34313c', walls: [[0.3, 0.88, 1.0], [1.0, 0.3, 0.43]], scenery: 'city', far: 'towers', farColour: 0x1b1430
};
const TRACKS = [
  { id: 'sunset', name: 'Sunset Circuit', biome: 'Forest', level: 'Easy', music: 'synthwave', laps: 3, road: 11, grip: 1, grade: 0.06, hills: [[2, 0.4, 1], [3, 2.1, 0.6], [5, 0.9, 0.25]],
    blurb: 'The original. Flowing sweepers at golden hour.',
    points: [[0, -150], [0, 150], [60, 280], [200, 320], [330, 250], [350, 100],
             [250, 20], [230, -90], [330, -180], [300, -320], [150, -360], [40, -290]],
    theme: {
      sky: [['#2b1b5e', 0], ['#7a3f86', 0.3], ['#ff8a6a', 0.47], ['#ffb38a', 0.56], ['#ffb38a', 1]],
      fog: [0xffb38a, 115, 1150], hemi: [0xffd9c2, 0x4a3a5e, 0.95], light: [0xffc58a, 0.9],
      sun: [0xfff0b8, 110, -1200, 230, 2000], ground: ['#4c8a55', 'rgba(30,70,40,0.22)', 'rgba(150,200,120,0.16)'],
      road: '#3a3742', walls: [[0.85, 0.16, 0.2], [0.95, 0.93, 0.88]], scenery: 'pines', far: 'mountains', farColour: 0x8b4f8c
    } },
  // Lakeside Sprint (Joshua's own layout, 12-05; Forest, Medium): the lake follows Joshua's shoreline
  // (lake.shore, before scale), and wherever the road is over the water it runs low on a stone bridge.
  { id: 'lakeside', name: 'Lakeside Sprint', biome: 'Forest', level: 'Medium', music: 'synthwave', laps: 3, road: 12, grip: 1, grade: 0.06,
    hills: [[2, 0.4, 1], [3, 2.1, 0.6], [5, 0.9, 0.25]],
    blurb: 'Over the lake on the long bridge, round the pines and back across the water through the S-bends.',
    start: [-168, 56],
    lake: { shore: [[-232, 128], [-144, 156], [-72, 124], [88, 152], [184, 76], [164, -32], [160, -96], [88, -136], [-216, -144], [-312, -64], [-312, 0]] },
    corners: [[-242, -176, 48], [-220, -320, 56], [272, -332, 36], [280, -212, 32], [36, -200, 32], [24, 8, 48], [308, 40, 20],
              [316, 240, 20], [200, 240, 28], [128, 336, 36], [-40, 340, 32]],
    theme: {
      sky: [['#2b1b5e', 0], ['#7a3f86', 0.3], ['#ff8a6a', 0.47], ['#ffb38a', 0.56], ['#ffb38a', 1]],
      fog: [0xffb38a, 115, 1150], hemi: [0xffd9c2, 0x4a3a5e, 0.95], light: [0xffc58a, 0.9],
      sun: [0xfff0b8, 110, -1200, 230, 2000], ground: ['#4c8a55', 'rgba(30,70,40,0.22)', 'rgba(150,200,120,0.16)'],
      road: '#3a3742', walls: [[0.85, 0.16, 0.2], [0.95, 0.93, 0.88]], scenery: 'pines', far: 'mountains', farColour: 0x8b4f8c
    } },
  // Hillzone Scramble (Joshua's own layout, 12-11; Forest, Hard): a long uphill start straight to the
  // little loop at the top of the hill, then down through the S-bends and hairpins. The road climbing out of
  // the bottom-left hairpin crosses OVER the start straight on a bridge (cross over 'first').
  // Scaled to 90% (Joshua 12-11, 2.9 km), road width kept. About 50 m from the lowest point (top-left loop) to the highest (the loop at the east end).
  { id: 'hillzone', name: 'Hillzone Scramble', biome: 'Forest', level: 'Hard', music: 'synthwave', laps: 3, road: 11, grip: 1, grade: 0.08,
    hills: [[1, 0, 1], [2, 1, 0.4]],
    blurb: 'Up the long drag to the hilltop loop, down through the hairpins and back over the bridge. 50 m of climb.',
    start: [0, 52], scale: 0.9, cross: { at: [-247, 52], clear: 10, ramp: 150, span: 50, over: 'first' },
    corners: [[339, 52, 26], [345, 101, 31], [403, 96, 31], [399, 39, 26], [364, 33, 21], [364, -32, 26], [277, -36, 26], [273, -159, 59],
              [87, -253, 31], [72, -200, 31], [189, -136, 39], [189, -39, 29], [130, -39, 29], [130, -136, 29], [-22, -136, 29],
              [-64, -47, 29], [-100, -55, 29], [-136, -172, 31], [-199, -146, 39], [-355, -127, 39], [-407, -5, 34], [-332, -5, 34],
              [-329, -60, 39], [-247, -60, 31], [-247, 137, 39], [-123, 179, 26], [-139, 234, 26], [-253, 221, 52], [-347, 140, 52], [-337, 52, 42]],
    // golden hour like the other Forest tracks (Joshua 12-11)
    theme: {
      sky: [['#2b1b5e', 0], ['#7a3f86', 0.3], ['#ff8a6a', 0.47], ['#ffb38a', 0.56], ['#ffb38a', 1]],
      fog: [0xffb38a, 115, 1150], hemi: [0xffd9c2, 0x4a3a5e, 0.95], light: [0xffc58a, 0.9],
      sun: [0xfff0b8, 110, -1200, 230, 2000], ground: ['#4c8a55', 'rgba(30,70,40,0.22)', 'rgba(150,200,120,0.16)'],
      road: '#3a3742', walls: [[0.85, 0.16, 0.2], [0.95, 0.93, 0.88]], scenery: 'pines', far: 'mountains', farColour: 0x8b4f8c
    } },
  { id: 'canyon', n: 810, name: 'Red Rock Canyon', biome: 'Desert', level: 'Medium', rail: { at: [555, -190] }, music: 'desertRock', laps: 3, road: 12.5, grip: 1, grade: 0.06, hills: [[3, 1.3, 1], [4, 0.2, 0.5], [7, 2.5, 0.2]],
    blurb: 'Huge desert straights and wide, fast bends. Save nitro for the long run home.',
    start: [0, 0],
    corners: [[0, 330, 80], [210, 450, 70], [430, 340, 70], [370, 130, 60], [570, -40, 70],
              [540, -330, 80], [270, -400, 60], [150, -200, 55], [0, -330, 70]],
    theme: DESERT },
  // Rattlesnake Rails (Joshua's own layout + name, 12-11; Desert, Easy): three loops strung on one long
  // north-south straight that runs up on a railway viaduct (def.viaduct: bridge id 8, 10% narrower,
  // a sleepers-and-rails deck) over both roads that cross it.
  { id: 'rattlesnake', name: 'Rattlesnake Rails', biome: 'Desert', level: 'Easy', music: 'desertRock', laps: 3, road: 12, grip: 1, grade: 0.035,
    hills: [[1, 1.57, 1], [3, 0.5, 0.3]],
    blurb: 'Up the old railway viaduct, round three desert loops and back underneath it twice.',
    start: [2, 8], viaduct: { from: [28, -210], to: [49, 169] },
    crosses: [{ at: [15, 108], over: 'first', clear: 9, ramp: 140 }, { at: [1, -103], over: 'second', clear: 9, ramp: 140 }],
    corners: [[8, 83, 225], [64, 206, 68], [65, 306, 53], [-137, 303, 60], [-134, 108, 45], [176, 105, 71], [176, -111, 64], [79, -118, 113],
              [-64, -87, 113], [-172, -90, 45], [-169, -298, 56], [46, -298, 28], [-2, -105, 195]],
    theme: DESERT },
  { id: 'docks', n: 780, name: 'Midnight Docks', biome: 'City', level: 'Medium', bank: false, aiBoost: 1.24, music: 'darkTechno', laps: 3, road: 10.5, grip: 1, grade: 0.04, hills: [[2, 1.0, 1], [5, 0.3, 0.3]],
    blurb: 'A night street circuit of square corners and hairpins. Brake early.',
    start: [0, -50],
    corners: [[0, 180, 26], [150, 180, 26], [150, 330, 26], [360, 330, 30], [360, -330, 30],
              [170, -330, 28], [170, -70, 28], [60, -70, 28], [60, -280, 28], [0, -280, 28]],
    theme: CITY },
  // Skyway Loop (Joshua's own layout, 12-11; City, Easy): the whole lap is an elevated highway (def.highway):
  // the road sits on a concrete deck on piers with the city below, 10% narrower (road 9.9 = 11 x 0.9),
  // no grass or kerbs (the road runs to the walls, so the walls are the track limits), tall grey
  // concrete walls and the usual slight banking in the bends.
  { id: 'skyway', name: 'Skyway Loop', biome: 'City', level: 'Easy', music: 'darkTechno', laps: 3, road: 9.9, grip: 1, grade: 0.025,
    hills: [[1, 0.5, 1], [2, 1.3, 0.4]], highway: { lift: 10 },
    blurb: 'A night run on the elevated highway, high above the city lights.',
    start: [-59, -181],
    corners: [[113, -181, 102], [350, -19, 43], [330, 85, 47], [128, -9, 77], [49, -10, 30], [48, 47, 34], [92, 194, 47],
              [-81, 191, 47], [-85, 60, 34], [-353, 49, 38], [-357, -183, 43]],
    theme: CITY },
  // Frostpeak Pass v2 (Joshua's own layout, 12-05): the start straight crosses a frozen lake on a long,
  // gently rising bridge (def.lake, the lowest part of the lap), the two spiky hairpins at the top are the
  // peaks (the highest part), and the little loop on the right comes back over the climbing road (cross).
  { id: 'frostpeak', name: 'Frostpeak Pass', biome: 'Mountain', level: 'Medium', scale: 0.985, cross: { clear: 10, ramp: 150, span: 50 }, lake: { from: [-320, 8], to: [-150, 4], ice: true },
    aiBoost: 1.2, music: 'chipBells', laps: 3, road: 11, grip: 0.8, grade: 0.08, hills: [[1, -1.5, 1], [2, 0.6, 0.35], [4, 1.5, 0.12]],
    blurb: 'Across the frozen lake, up to the twin peaks and back over the high bridge. Snow means less grip.',
    start: [0, 0],
    corners: [[149, 2, 28], [156, 384, 38], [264, 384, 43], [264, 270, 47], [-34, 270, 33], [-193, 459, 21], [-224, 248, 17],
              [-268, 241, 21], [-385, 410, 30], [-455, 400, 26], [-404, 185, 57], [-591, -59, 21], [-540, -92, 33], [-365, 10, 38]],
    theme: {
      sky: [['#6f8fc4', 0], ['#a9c4e6', 0.35], ['#e4e3f0', 0.5], ['#d8e2f2', 0.56], ['#d8e2f2', 1]],
      fog: [0xd8e2f2, 100, 980], hemi: [0xffffff, 0x6f7a99, 1.0], light: [0xfff4e8, 0.75],
      sun: [0xfff7ea, 80, -1000, 300, 1900], ground: ['#e6ecf2', 'rgba(110,130,170,0.18)', 'rgba(255,255,255,0.5)'],
      road: '#3d3b46', walls: [[0.85, 0.16, 0.2], [0.95, 0.93, 0.88]], scenery: 'snowpines', far: 'peaks', farColour: 0x7d86a8
    } },
  // ---- Island biome: three tracks over a tropical island (easy, medium, hard)
  // Coconut Cove v2 (Lighthouse Point, picked by Joshua 12-05): out along a headland, through a rock
  // arch, round one slow hairpin under the lighthouse at the tip and back; wide and fast everywhere else.
  { id: 'cove2', name: 'Coconut Cove', biome: 'Island', level: 'Easy', music: 'islandSteel', laps: 3, road: 13, grip: 1, grade: 0.07,
    hills: [[1, 0.6, 1], [2, 1.9, 0.5], [4, 0.3, 0.15]],
    blurb: 'Out along the headland, through the rock arch and round the lighthouse hairpin.',
    start: [0, 0], scale: 0.8, tunnel: { from: [560, 290], to: [700, 282], dip: 2 }, lighthouse: [815, 230],
    corners: [[0, 280, 100], [220, 360, 110], [420, 300, 120], [760, 280, 48], [760, 180, 48], [480, 130, 110], [520, -120, 90], [300, -260, 100], [40, -200, 90]],
    theme: ISLAND },
  // Lagoon Loop v2 (Joshua's own layout, 12-05): a road that crosses itself twice (crosses, each
  // `at` a point near the crossing, `over` says which pass is on top), with the start on the long diagonal.
  { id: 'lagoon2', name: 'Lagoon Loop', biome: 'Island', level: 'Medium', music: 'islandSteel', laps: 3, road: 12, grip: 1, grade: 0.08,
    hills: [[1, 2.2, 1], [2, 0.4, 0.6], [5, 1.1, 0.2]],
    blurb: 'Two bridges and a long diagonal across the lagoon: under one, over the other, round the loop.',
    start: [0, -4], crosses: [{ at: [44, -40], over: 'first' }, { at: [-164, 118], over: 'first' }],
    corners: [[-268, 184, 28], [-264, 276, 36], [-120, 272, 36], [-124, 176, 32], [-308, -16, 32], [-306, -208, 40], [32, -202, 32],
              [38, 216, 36], [260, 192, 22], [320, 16, 18], [168, -126, 32]],
    theme: ISLAND },
  // Volcano Ridge v2 (Joshua's own layout, 12-05, Hard): a chicane, a spiral that winds in twice and
  // leaves on a long viaduct over both windings (crosses with the same span merge into one bridge),
  // then into the volcano (def.volcano: centre, crater radius, rim radius, base radius, peak height over
  // the crater road) through a tunnel in its side (Joshua 12-08: a tall cone, in and out by tunnels),
  // a horseshoe above the lava in the crater, out by a second tunnel, and a teardrop loop under its own bridge.
  { id: 'volcano2', name: 'Volcano Ridge', biome: 'Island', level: 'Hard', music: 'islandSteel', laps: 3, road: 11, grip: 1, grade: 0.08,
    hills: [[1, 2.6, 1], [3, 0.5, 0.25]],
    blurb: 'Spiral in, fly out over the viaduct, then right through the crater above the lava.',
    start: [-39, 212], volcano: { at: [111, 70], r: 80, rim: 95, R: 185, top: 88 },
    crosses: [{ at: [-82, -70], gap: 60 }, { at: [-117, -97], gap: 60 }, { at: [111, -129], gap: 60, ramp: 80, span: 30 }],
    corners: [[-101, 212, 31], [-164, 164, 31], [-312, 158, 27], [-320, 31, 14], [-287, 2, 12], [-320, -28, 14], [-316, -97, 31], [-222, -218, 35],
              [-72, -218, 66], [-72, -30, 70], [-236, -30, 70], [-236, -178, 62], [-111, -178, 43], [-111, -64, 39], [-198, -64, 35], [-198, -140, 27],
              [75, 48, 31], [76, 95, 50], [105, 124, 50], [147, 124, 50], [176, 95, 50], [176, 53, 50], [111, -12, 62], [111, -201, 25],
              [48, -193, 25], [55, -129, 25], [300, -125, 74], [310, 212, 82]],
    theme: ISLAND },
  // ---- Jungle biome: a figure eight. The second diagonal crosses OVER the first on an old
  // stone bridge (cross), and the road dips into a cave through a temple hill (tunnel).
  { id: 'serpent', name: 'Serpent Knot', biome: 'Jungle', level: 'Easy', music: 'jungleDrums', laps: 3, road: 12, grip: 1, grade: 0.06,
    hills: [[1, 0.9, 1], [3, 2.3, 0.35]],
    blurb: 'A jungle figure eight: under the old stone bridge, back over it, and through a torch-lit cave in the temple hill.',
    start: [520, 0], scale: 0.65,
    corners: [[520, -170, 70], [330, -260, 60], [-330, 260, 60], [-560, 160, 55], [-480, -40, 40], [-600, -200, 55],
              [-330, -260, 60], [330, 260, 60], [520, 170, 70]],
    cross: { clear: 10, ramp: 150, span: 50 }, tunnel: { from: [-540, 110], to: [-552, -130], dip: 5 },
    theme: JUNGLE },
  // ---- Rally (Joshua 12-04): dirt stages. def.rally gives random width segments (80-120%), steep
  // Daytona-style banking, random hills and a few jumps on straights (see rallyShape), no grass,
  // barriers right at the edge, 20% less grip and oversteer when you hold a turn too long.
  { id: 'canopy', name: 'Canopy Run', biome: 'Jungle', level: 'Rally', rally: { seed: 4127, jumps: 3 }, music: 'jungleDrums', laps: 3, road: 11, grip: 0.7, grade: 0.1,
    blurb: 'Rally stage: a red-dirt jungle road with banked bends, blind crests and a few jumps. Hold a turn too long and the tail steps out.',
    start: [0, 0], scale: 1.1,
    corners: [[0, 300, 52], [220, 400, 48], [440, 300, 44], [400, 80, 34], [520, -120, 48], [300, -300, 52], [60, -240, 44]],
    theme: Object.assign({}, JUNGLE, { rally: { dirt: '#8a5a3c', rut: 'rgba(52,30,18,0.3)', light: 'rgba(214,170,120,0.16)' } }) }
];

// Turn a corner list into points: each corner becomes a circular arc.
function roundCorners(def) {
  const k = def.scale || 1;          // resize a whole layout (corner radii too)
  const C = def.corners.map(([x, z, r]) => [x * k, z * k, r * k]), n = C.length, out = [[def.start[0] * k, def.start[1] * k]];
  for (let k = 0; k < n; k++) {
    const A = C[(k + n - 1) % n], P = C[k], B = C[(k + 1) % n];
    const d1 = norm2(P[0] - A[0], P[1] - A[1]), d2 = norm2(B[0] - P[0], B[1] - P[1]);
    const theta = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1));
    const len1 = Math.hypot(P[0] - A[0], P[1] - A[1]), len2 = Math.hypot(B[0] - P[0], B[1] - P[1]);
    let r = P[2];
    const t = Math.min(r * Math.tan(theta / 2), len1 * 0.48, len2 * 0.48);
    r = t / Math.tan(theta / 2);
    const bis = norm2(d2[0] - d1[0], d2[1] - d1[1]);
    const cx = P[0] + bis[0] * r / Math.cos(theta / 2), cz = P[1] + bis[1] * r / Math.cos(theta / 2);
    const t1 = [P[0] - d1[0] * t, P[1] - d1[1] * t], t2 = [P[0] + d2[0] * t, P[1] + d2[1] * t];
    let a0 = Math.atan2(t1[1] - cz, t1[0] - cx), a1 = Math.atan2(t2[1] - cz, t2[0] - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const steps = Math.max(4, Math.ceil(Math.abs(da) / (Math.PI / 36)));   // dense, so the spline stays a true arc (no wobbly edges)
    for (let s = 0; s <= steps; s++) {
      const a = a0 + da * s / steps;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  // fill long straights so the spline stays straight
  const filled = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    filled.push(a);
    const parts = Math.floor(L / 50);
    for (let s = 1; s < parts; s++) filled.push([lerp(a[0], b[0], s / parts), lerp(a[1], b[1], s / parts)]);
  }
  return filled;
}
function norm2(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }

// Sample a track into evenly spaced points with tangents and side vectors.
function computeTrack(def) {
  const pts = def.points || roundCorners(def);
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  curve.arcLengthDivisions = Math.max(4000, pts.length * 40);   // fine arc-length table, so samples stay evenly spaced
  const len = curve.getLength(), n = def.n || Math.round(len / 3);   // def.n keeps baked rival lines lined up
  const T = { len, n, seg: len / n, PX: [], PZ: [], TX: [], TZ: [], NX: [], NZ: [], H: [] };
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), l = Math.hypot(t.x, t.z);
    T.PX.push(p.x); T.PZ.push(p.z); T.TX.push(t.x / l); T.TZ.push(t.z / l);
    T.NX.push(t.z / l); T.NZ.push(-t.x / l);
  }
  // Hills: a few gentle waves along the lap, scaled so the steepest bit is
  // def.grade (a 5% grade climbs 5 m every 100 m), then lifted so the lowest point is 0.
  for (let i = 0; i < n; i++) {
    let h = 0;
    for (const [waves, phase, weight] of def.hills) h += weight * Math.sin(Math.PI * 2 * waves * i / n + phase);
    T.H.push(h);
  }
  let steepest = 0;
  for (let i = 0; i < n; i++) steepest = Math.max(steepest, Math.abs(T.H[(i + 1) % n] - T.H[i]) / T.seg);
  const k = def.grade / steepest, low = Math.min(...T.H) * k;
  for (let i = 0; i < n; i++) T.H[i] = T.H[i] * k - low + 0.5;
  // an elevated highway (Joshua 12-11, Skyway Loop): the whole lap is lifted onto a deck, the city ground stays at 0
  if (def.highway) { for (let i = 0; i < n; i++) T.H[i] += def.highway.lift; T.highway = { lift: def.highway.lift }; }
  T.BR = new Uint8Array(n); T.TUN = new Uint8Array(n);      // samples on a bridge span / inside a tunnel
  if (def.cross || def.crosses || def.tunnel || def.lake || def.volcano || def.viaduct) shapeLevels(def, T);
  T.climb = Math.max(...T.H) - Math.min(...T.H);
  // Banking: corners tilt the road a little, outside edge higher. BANK is the
  // rise per metre across the road (+ means the +N side is higher). It follows
  // how tight the bend is (up to about 4 degrees), is smoothed so it rolls
  // in and out, and stays flat around the start line.
  const raw = [];
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const c = ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg);   // 1/radius, + bends toward +N
    raw.push(def.bank === false ? 0 : def.rally ? clamp(-c * 22, -0.4, 0.4) : clamp(-c * 3, -0.08, 0.08));   // rally: up to about 20 deg
  }
  let B = raw;
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    for (let i = 0; i < n; i++) { let t = 0; for (let k = -8; k <= 8; k++) t += B[(i + k + n) % n]; out.push(t / 17); }
    B = out;
  }
  for (let i = 0; i < n; i++) { const from = Math.min(i, n - i); B[i] *= clamp((from - 15) / 20, 0, 1); }
  T.BANK = B;
  // Smoothed bend (1/radius, + toward +N), used to stop wide strips folding
  // over themselves on the inside of tight bends (that made jagged edges).
  let K = raw.map((_, i) => { const a = (i - 1 + n) % n, b = (i + 1) % n;
    return ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg); });
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    for (let i = 0; i < n; i++) { let t = 0, w = 0; for (let k = -3; k <= 3; k++) { t += K[(i + k + n) % n]; w++; } out.push(t / w); }
    K = out;
  }
  T.K = K;
  T.RW = new Float32Array(n).fill(def.road);    // road half-width at each sample (varies on rally stages)
  if (def.rally) rallyShape(def, T);
  if (T.lake && T.lake.shore) plankNarrow(def, T, 9);
  if (T.viaduct) plankNarrow(def, T, 8);            // the rail viaduct is 10% narrower too
  return T;
}
// Lakeside plank bridges (Joshua 12-11): the road over the lake is 10% narrower (PLANK_NARROW),
// easing in on the land over PLANK_EASE m before each bridge and back out after it.
// The same goes for a rail viaduct (bridge id 8, Joshua 12-11).
// The barriers follow (useTrackData scales the bridge barriers by RW), so do the rivals' lines.
const PLANK_NARROW = 0.9, PLANK_EASE = 40;
function plankNarrow(def, T, id) {
  const n = T.n, gap = new Float32Array(n).fill(1e9);
  for (let i = 0; i < n; i++) if (T.BR[i] === id) gap[i] = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
    const a = i % n, b = (i + n - 1) % n, c = n - 1 - (i % n), d = (c + 1) % n;
    gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
  }
  const ease = PLANK_EASE / T.seg;
  for (let i = 0; i < n; i++) T.RW[i] = Math.min(T.RW[i], def.road * lerp(1, PLANK_NARROW, 1 - smooth01(gap[i] / ease)));
  return T;
}
// Rally stages (Joshua 12-04). Width: the road holds a random width (80-120% of def.road) for
// 150-250 m, then blends to the next over 40-60 m; the start straight stays at 100%.
// Jumps: def.rally.jumps kickers (one medium at most, the rest small), only on straights with
// at least 200 m of straight after the lip, so you land with time to set up for the next bend.
function rallyShape(def, T) {
  const n = T.n, seg = T.seg, R = seededRng(def.rally.seed * 7 + 3), wr = i => ((i % n) + n) % n;
  const factor = new Float32Array(n);
  let i = 0, f = 1, first = true;
  while (i < n) {
    const hold = Math.round((first ? 120 : 150 + R() * 100) / seg), blend = Math.round((40 + R() * 20) / seg);
    let next = f;
    while (Math.abs(next - f) < 0.08) next = 0.8 + R() * 0.4;
    if (i + hold + blend >= n - Math.round(100 / seg)) next = 1;         // come back to 100% before the start line
    for (let k = 0; k < hold && i < n; k++, i++) factor[i] = f;
    for (let k = 0; k < blend && i < n; k++, i++) factor[i] = lerp(f, next, smooth01(k / blend));
    f = next; first = false;
  }
  for (let k = 0; k < n; k++) T.RW[k] = def.road * factor[k];
  // jumps
  const straight = k => Math.abs(T.K[wr(k)]) < 1 / 400;
  const cands = [];
  for (let k = Math.round(160 / seg); k < n - Math.round(220 / seg); k++) {
    let ok = true;
    for (let s = -Math.round(25 / seg); s <= Math.round(150 / seg) && ok; s++) ok = straight(k + s);
    if (ok) cands.push(k);
  }
  const lips = [], want = def.rally.jumps || 0;
  for (let tries = 0; tries < 400 && lips.length < want && cands.length; tries++) {
    const k = cands[Math.floor(R() * cands.length)];
    if (lips.every(l => Math.min(Math.abs(l - k), n - Math.abs(l - k)) * seg > 220)) lips.push(k);
  }
  T.jumps = [];
  lips.forEach((lip, j) => {
    const h = j === 0 && lips.length > 1 ? 0.8 : 0.5, up = 20, down = 30;   // lip slope 2h/up: 8% medium, 5% small
    for (let s = -Math.round(up / seg); s <= Math.round(down / seg); s++) {
      const d = s * seg;
      T.H[wr(lip + s)] += d <= 0 ? h * (1 + d / up) ** 2 : h * (1 - d / down) ** 2;
    }
    T.jumps.push({ i: lip, h });
  });
  T.climb = Math.max(...T.H) - Math.min(...T.H);
}
// Over and under (12-01). A track that crosses itself (def.cross) finds where, then lifts
// the later pass and lowers the earlier one with smooth ramps until there is
// `clear` metres between them; the lifted samples near the crossing are the
// bridge span. A tunnel (def.tunnel) runs between the samples nearest two
// points, and the road dips `dip` metres into the ground through it.
function shapeLevels(def, T) {
  const n = T.n, wr = i => ((i % n) + n) % n, apart = i => { i = wr(i); return Math.min(i, n - i); };
  const bump = (c, amount, reach) => {
    const L = reach / T.seg;
    for (let k = -Math.ceil(L); k <= Math.ceil(L); k++) { const t = Math.abs(k) / L; if (t < 1) T.H[wr(c + k)] += amount * 0.5 * (1 + Math.cos(Math.PI * t)); }
  };
  // a volcano (12-05): the road inside the crater runs level, just above the lava, so you can see it
  // all round; it eases back to the hills over 90 m outside (before the crossings get their clearance)
  if (def.volcano) {
    const sc = def.scale || 1, v = def.volcano, inside = new Uint8Array(n);
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) if (Math.hypot(T.PX[i] - v.at[0] * sc, T.PZ[i] - v.at[1] * sc) < v.r * sc + 10) { inside[i] = 1; sum += T.H[i]; cnt++; }
    if (cnt) {
      const target = sum / cnt, gap = new Float32Array(n).fill(1e9);
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
        const k = i % n, a = (k + n - 1) % n;
        gap[k] = inside[k] ? 0 : Math.min(gap[k], gap[a] + 1);
        const r = (n - 1 - k + n) % n, b = (r + 1) % n;
        gap[r] = inside[r] ? 0 : Math.min(gap[r], gap[b] + 1);
      }
      const ramp = 90 / T.seg;
      for (let i = 0; i < n; i++) { const f = smooth01(1 - gap[i] / ramp); T.H[i] = lerp(T.H[i], target, f); }
    }
  }
  // crossings (12-05: a track may cross itself more than once). Each one gets its own bridge id in T.BR
  // (1, 2, ...). With `at` (a point near the crossing, before scale) only samples within 60 m of it count.
  const crossList = def.crosses || (def.cross ? [def.cross] : []);
  T.crosses = [];
  crossList.forEach((cx, ci) => {
    const sc = def.scale || 1, near = i => !cx.at || (T.PX[i] - cx.at[0] * sc) ** 2 + (T.PZ[i] - cx.at[1] * sc) ** 2 < 3600;
    let best = 1e18, bi = 0, bj = 0;
    for (let i = 0; i < n; i++) { if (!near(i)) continue; for (let j = i + 1; j < n; j++) {
      if (!near(j) || apart(j - i) < (cx.gap ? cx.gap / T.seg : n / 6)) continue;
      if (T.crosses.some(e => (apart(i - e.lo) < 40 && apart(j - e.up) < 40) || (apart(i - e.up) < 40 && apart(j - e.lo) < 40))) continue;   // already found
      const d = (T.PX[i] - T.PX[j]) ** 2 + (T.PZ[i] - T.PZ[j]) ** 2;
      if (d < best) { best = d; bi = i; bj = j; }
    } }
    const up = cx.over === 'first' ? bi : bj, lo = up === bi ? bj : bi;
    const extra = (cx.clear || 10) - (T.H[up] - T.H[lo]);
    if (extra > 0) { bump(up, extra * 0.6, cx.ramp || 150); bump(lo, -extra * 0.4, cx.ramp || 150); }
    // a span that runs into another crossing's span joins it: one long bridge (a viaduct) over both roads
    const span = Math.round((cx.span || 50) / T.seg);
    let id = ci + 1;
    for (let k = -span; k <= span; k++) { const b = T.BR[wr(up + k)]; if (b && b !== 9) id = b; }
    for (let k = -span; k <= span; k++) T.BR[wr(up + k)] = id;
    T.crosses.push({ up, lo, id });
  });
  T.cross = T.crosses[0];
  // A rail viaduct (Joshua 12-11, Desert Easy): the road between two points runs up on a railway
  // viaduct (bridge id 8) over the roads it crosses. Between those crossings the deck stays up
  // (smooth from one crossing's height to the next) instead of dipping back to the ground.
  if (def.viaduct) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(def.viaduct.from), len = wr(near(def.viaduct.to) - t0), off = i => wr(i - t0);
    const ups = T.crosses.filter(c => off(c.up) <= len).sort((a, b) => off(a.up) - off(b.up));
    for (let a = 0; a + 1 < ups.length; a++) {
      const A = ups[a].up, L = wr(ups[a + 1].up - A), hA = T.H[A], hB = T.H[ups[a + 1].up];
      for (let s = 1; s < L; s++) T.H[wr(A + s)] = Math.max(T.H[wr(A + s)], lerp(hA, hB, smooth01(s / L)));
    }
    for (let s = 0; s <= len; s++) T.BR[wr(t0 + s)] = 8;
    ups.forEach(c => { c.id = 8; });
    T.viaduct = { t0, len };
  }
  if (def.tunnel) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(def.tunnel.from), len = wr(near(def.tunnel.to) - t0);
    for (let s = 0; s <= len; s++) T.TUN[wr(t0 + s)] = 1;
    const dip = def.tunnel.dip || 0, ramp = Math.round(110 / T.seg);
    for (let s = -ramp; s <= len + ramp; s++) {
      const f = s < 0 ? 1 + s / ramp : s > len ? 1 - (s - len) / ramp : 1;
      T.H[wr(t0 + s)] -= dip * (0.5 - 0.5 * Math.cos(Math.PI * f));
    }
    T.tun = { t0, len };
  }
  const low = Math.min(...T.H), lift = def.lake ? 9 : 0;      // a lake needs room below the road for the water
  for (let i = 0; i < n; i++) T.H[i] += 0.5 + lift - low;
  // the volcano (12-08): its size and heights, and the road is a tunnel wherever the cone stands more
  // than 11 m over it (runs shorter than 6 samples are dropped)
  if (def.volcano) {
    const sc = def.scale || 1, v = def.volcano, x = v.at[0] * sc, z = v.at[1] * sc;
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) if (Math.hypot(T.PX[i] - x, T.PZ[i] - z) < v.r * sc) { sum += T.H[i]; cnt++; }
    const road = sum / Math.max(1, cnt);
    const V = T.volc = { x, z, r: v.r * sc, rim: v.rim * sc, R: v.R * sc, lava: road - 2, top: road + v.top, base: road - 16 };
    for (let i = 0; i < n; i++) {
      const q = Math.hypot(T.PX[i] - x, T.PZ[i] - z);
      if (q > V.r - 6 && q < V.R && !T.BR[i] && volcanoY(V, T.PX[i], T.PZ[i]) - T.H[i] > 11) T.TUN[i] = 1;
    }
    for (let i = 0; i < n; i++) if (T.TUN[i] && !T.TUN[wr(i - 1)]) {
      let L = 0; while (L < n && T.TUN[wr(i + L)]) L++;
      if (L < 6) for (let k = 0; k < L; k++) T.TUN[wr(i + k)] = 0;
    }
  }
  // A lake (12-05, Frostpeak): the road between two points crosses it on a bridge (bridge id 9);
  // the water sits 6 m under the lowest bit of that deck.
  if (def.lake && def.lake.shore) {
    // shoreline lake: every sample over the water (or within 6 m of it) is bridge, and the road is
    // flattened down to the lowest of those samples (cosine ramps over 120 m) so it runs low over the water
    const sc = def.scale || 1, shore = def.lake.shore.map(([x, z]) => [x * sc, z * sc]);
    const inside = new Uint8Array(n); let target = 1e9;
    for (let i = 0; i < n; i++) if (polyDist(shore, T.PX[i], T.PZ[i]) > -6) { inside[i] = 1; target = Math.min(target, T.H[i]); }
    const gap = new Float32Array(n).fill(1e9);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
      const k = i % n, a = (k + n - 1) % n;
      gap[k] = inside[k] ? 0 : Math.min(gap[k], gap[a] + 1);
      const r = (n - 1 - k + n) % n, b = (r + 1) % n;
      gap[r] = inside[r] ? 0 : Math.min(gap[r], gap[b] + 1);
    }
    const ramp = Math.round(120 / T.seg);
    for (let i = 0; i < n; i++) {
      const w = gap[i] >= ramp ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * gap[i] / ramp);
      T.H[i] = lerp(T.H[i], target, w);
      if (inside[i]) T.BR[i] = 9;
    }
    T.lake = { shore, y: target - 2.6, ice: !!def.lake.ice };   // water just under the deck (was 5 m down; Joshua 12-11: see the lake from the bridges)
  } else if (def.lake) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(def.lake.from), len = wr(near(def.lake.to) - t0);
    let lowDeck = 1e9;
    for (let s = 0; s <= len; s++) { T.BR[wr(t0 + s)] = 9; lowDeck = Math.min(lowDeck, T.H[wr(t0 + s)]); }
    T.lake = { t0, len, y: lowDeck - 6, ice: !!def.lake.ice };
  }
}
// Night and day versions of a theme for the reverse tracks (Joshua 12-11). Each biome gets its own
// night sky; the ground, far hills and fog all go dark and the sun becomes a small pale moon.
const NIGHT_SKIES = {
  pines:     { sky: [['#03030c', 0], ['#0a0b26', 0.35], ['#1a1b46', 0.5], ['#26244f', 0.56], ['#26244f', 1]], fog: 0x1c1c3c, farColour: 0x2a2048 },
  cactus:    { sky: [['#04040e', 0], ['#141236', 0.35], ['#33244a', 0.5], ['#3c2a4c', 0.56], ['#3c2a4c', 1]], fog: 0x2e2240, farColour: 0x3a2234 },
  snowpines: { sky: [['#020614', 0], ['#0a1838', 0.35], ['#1c3260', 0.5], ['#263c68', 0.56], ['#263c68', 1]], fog: 0x223258, farColour: 0x26305a, dim: 0.62 },
  beach:     { sky: [['#02081a', 0], ['#06204a', 0.35], ['#12406a', 0.5], ['#1a4870', 0.56], ['#1a4870', 1]], fog: 0x163250, farColour: 0x0f2c3c },
  jungle:    { sky: [['#02080a', 0], ['#082226', 0.35], ['#123a38', 0.5], ['#18423e', 0.56], ['#18423e', 1]], fog: 0x12302c, farColour: 0x0c2418, near: 70, far: 760 }
};
function nightTheme(th) {
  const N = NIGHT_SKIES[th.scenery] || NIGHT_SKIES.pines;
  const ground = new THREE.Color(th.ground[0]).multiplyScalar(N.dim || 0.5).lerp(new THREE.Color(0x101830), 0.15);
  return Object.assign({}, th, { night: true, sky: N.sky,
    fog: [N.fog, N.near || 90, N.far || 950], hemi: [0x9aa2e0, 0x2a2440, 0.75], light: [0xb4c2ff, 0.45],
    sun: [0xeef1ff, 40, th.sun[2], 230, th.sun[4]],
    ground: ['#' + ground.getHexString(), th.ground[1], 'rgba(120,150,200,0.08)'], farColour: N.farColour });
}
function dayTheme(th) {
  return Object.assign({}, th, { day: true,
    sky: [['#3f7fc4', 0], ['#86b9e4', 0.3], ['#cfe0ec', 0.5], ['#d9e3ea', 0.56], ['#d9e3ea', 1]],
    fog: [0xc9d6e2, 130, 1250], hemi: [0xffffff, 0x5e5a6a, 1.0], light: [0xfff2dc, 0.95],
    sun: [0xfffbe6, 90, th.sun[2], 520, th.sun[4]], ground: ['#55535c', 'rgba(0,0,0,0.18)', 'rgba(255,255,255,0.08)'],
    farColour: 0x6c7488 });
}
// city neon (glowing barriers, signs, lit towers) only when the docks are at night
const NEON = th => th.scenery === 'city' && !th.day;
// a small seeded random generator (same numbers every load)
const seededRng = seed => { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
TRACKS.forEach(def => {
  if (def.rally && !def.hills) {                 // rally: random rolling hills, a different set per stage
    const R = seededRng(def.rally.seed);
    def.hills = [];
    for (let w = 0; w < 6; w++) def.hills.push([1 + Math.floor(R() * (w < 2 ? 3 : 5)), R() * 6.28, w < 2 ? 0.7 + R() * 0.5 : 0.15 + R() * 0.35]);
  }
  def.data = computeTrack(def);
});
