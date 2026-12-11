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
  { id: 'canyon', n: 810, name: 'Red Rock Canyon', biome: 'Desert', level: 'Medium', rail: { at: [555, -190] }, music: 'desertRock', laps: 3, road: 12.5, grip: 1, grade: 0.06, hills: [[3, 1.3, 1], [4, 0.2, 0.5], [7, 2.5, 0.2]],
    blurb: 'Huge desert straights and wide, fast bends. Save nitro for the long run home.',
    start: [0, 0],
    corners: [[0, 330, 80], [210, 450, 70], [430, 340, 70], [370, 130, 60], [570, -40, 70],
              [540, -330, 80], [270, -400, 60], [150, -200, 55], [0, -330, 70]],
    theme: {
      sky: [['#3d6fb0', 0], ['#7fb2d9', 0.3], ['#f2c48d', 0.5], ['#eebb93', 0.56], ['#eebb93', 1]],
      fog: [0xeebb93, 150, 1400], hemi: [0xfff1d6, 0x8a5a3a, 1.0], light: [0xfff0d0, 0.95],
      sun: [0xfffbe6, 90, 800, 520, 2100], ground: ['#d3a062', 'rgba(140,80,40,0.2)', 'rgba(255,230,180,0.2)'],
      road: '#46404a', walls: [[0.92, 0.45, 0.15], [0.95, 0.93, 0.88]], scenery: 'cactus', far: 'mesas', farColour: 0xb45a3c
    } },
  { id: 'docks', n: 780, name: 'Midnight Docks', biome: 'City', level: 'Medium', bank: false, aiBoost: 1.24, music: 'darkTechno', laps: 3, road: 10.5, grip: 1, grade: 0.04, hills: [[2, 1.0, 1], [5, 0.3, 0.3]],
    blurb: 'A night street circuit of square corners and hairpins. Brake early.',
    start: [0, -50],
    corners: [[0, 180, 26], [150, 180, 26], [150, 330, 26], [360, 330, 30], [360, -330, 30],
              [170, -330, 28], [170, -70, 28], [60, -70, 28], [60, -280, 28], [0, -280, 28]],
    theme: {
      sky: [['#05040f', 0], ['#130c33', 0.35], ['#3a1650', 0.5], ['#5a1f5e', 0.56], ['#5a1f5e', 1]],
      fog: [0x2a1240, 90, 900], hemi: [0x9b98ff, 0x301a40, 0.8], light: [0xb0c0ff, 0.45],
      sun: [0xe8ecff, 55, 900, 420, 1800], ground: ['#24212c', 'rgba(0,0,0,0.25)', 'rgba(255,255,255,0.05)'],
      road: '#34313c', walls: [[0.3, 0.88, 1.0], [1.0, 0.3, 0.43]], scenery: 'city', far: 'towers', farColour: 0x1b1430
    } },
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

