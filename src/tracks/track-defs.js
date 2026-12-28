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
  { id: 'sunset', name: 'Sunset Circuit', biome: 'Forest', level: 'Easy', music: 'upbeatFunky', laps: 3, road: 11, grip: 1, grade: 0.06, hills: [[2, 0.4, 1], [3, 2.1, 0.6], [5, 0.9, 0.25]],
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
  { id: 'lakeside', startMove: 621, name: 'Lakeside Sprint', biome: 'Forest', level: 'Medium', music: 'dreamyDriving', laps: 3, road: 12, grip: 1, grade: 0.06,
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
  // Hillzone drift layout (Joshua picked it 12-22): six sharp turns to drift (the 29s below, about 24 m radius
  // on the road), at least 340 m apart, with open bends between them so the rivals can hold their line.
  // The downhill return bridges the grid straight.
  { id: 'hillzone', startMove: -189, name: 'Hillzone Scramble', biome: 'Forest', level: 'Hard', music: 'pineCircuit', laps: 3, road: 11, grip: 1, grade: 0.08,
    hills: [[1, -0.2, 1], [2, 1, 0.4]],
    blurb: 'Six sharp turns to drift, with fast sweepers between them. Up through the pines, then down over the bridge.',
    terrainClearance: 1.15, // Keep terrain below the descending bridge deck.
    start: [0, 0], scale: 0.82, cross: { at: [-190, 0], clear: 10, ramp: 185, span: 50, over: 'first' },
    corners: [[180, 0, 88], [300, -95, 105], [565, -35, 29], [530, -300, 90], [400, -330, 95],
              [255, -480, 29], [150, -290, 85], [-45, -185, 86], [-185, -395, 29], [-385, -255, 80],
              [-385, -62, 29], [-190, -85, 62], [-190, 140, 92], [-55, 225, 92], [-60, 425, 29],
              [-290, 325, 95], [-370, 190, 85], [-500, 230, 80], [-630, 0, 29]],
    // golden hour like the other Forest tracks (Joshua 12-11)
    theme: {
      sky: [['#2b1b5e', 0], ['#7a3f86', 0.3], ['#ff8a6a', 0.47], ['#ffb38a', 0.56], ['#ffb38a', 1]],
      fog: [0xffb38a, 115, 1150], hemi: [0xffd9c2, 0x4a3a5e, 0.95], light: [0xffc58a, 0.9],
      sun: [0xfff0b8, 110, -1200, 230, 2000], ground: ['#4c8a55', 'rgba(30,70,40,0.22)', 'rgba(150,200,120,0.16)'],
      road: '#3a3742', walls: [[0.85, 0.16, 0.2], [0.95, 0.93, 0.88]], scenery: 'pines', far: 'mountains', farColour: 0x8b4f8c
    } },
  { id: 'canyon', startMove: 48, n: 870, name: 'Red Rock Canyon', biome: 'Desert', level: 'Medium', rail: { at: [555, -190] }, music: 'redRockCanyon', laps: 3, road: 12.5, grip: 1, grade: 0.06, hills: [[3, 1.3, 1], [4, 0.2, 0.5], [7, 2.5, 0.2]],
    blurb: 'Brake for the canyon dogleg and save nitro for the long run home.',
    start: [0, 0],
    corners: [[0, 330, 65], [175, 450, 52], [295, 320, 34], [440, 410, 35], [475, 230, 49],
              [340, 130, 32], [570, -40, 65], [540, -330, 65], [270, -400, 40], [150, -200, 36], [0, -330, 50]],
    theme: DESERT },
  // Rattlesnake Rails (Joshua's own layout + name, 12-11; Desert, Easy): three loops strung on one long
  // north-south straight that runs up on a railway viaduct (def.viaduct: bridge id 8, 10% narrower,
  // a sleepers-and-rails deck) over both roads that cross it.
  { id: 'rattlesnake', name: 'Rattlesnake Rails', biome: 'Desert', level: 'Easy', music: 'rattlesnakeRails', laps: 3, road: 12, grip: 1, grade: 0.035,
    hills: [[1, 1.57, 1], [3, 0.5, 0.3]],
    blurb: 'Up the old railway viaduct, round three desert loops and back underneath it twice.',
    start: [2, 8], viaduct: { from: [28, -210], to: [49, 169] },
    crosses: [{ at: [15, 108], over: 'first', clear: 9, ramp: 140 }, { at: [1, -103], over: 'second', clear: 9, ramp: 140 }],
    corners: [[8, 83, 225], [64, 206, 68], [65, 306, 53], [-137, 303, 60], [-134, 108, 45], [176, 105, 71], [176, -111, 64], [79, -118, 113],
              [-64, -87, 113], [-172, -90, 45], [-169, -298, 56], [46, -298, 28], [-2, -105, 195]],
    theme: DESERT },
  // Quarry Climb (Joshua's own layout + name, 12-13; Desert, Hard): a quarry. The lap runs through a big
  // open pit (def.quarry.pit: the rim's outline; the ground outside it is depth m higher). The diagonal start
  // straight is on the pit floor and goes UNDER the loop twice. Two cliffside shelves are cut into the pit
  // wall (def.quarry.shelves: the left one, and the lower-right one that climbs into the mine); the mine shaft
  // runs underground below the quarry's edge (def.tunnel style 'mine'); every other raised stretch hangs on
  // a suspended rail viaduct (bridge id 8, as on Rattlesnake Rails; Joshua 12-13). def.levels sets the heights.
  { id: 'quarry', name: 'Quarry Climb', biome: 'Desert', level: 'Hard', music: 'quarryClimb', laps: 3, road: 11, grip: 1, grade: 0.04,
    hills: [[1, 0, 1]],
    blurb: 'Under the rail viaducts, up the cliffside shelves and through the old mine shaft. 20 m of climb.',
    start: [15, 4],
    quarry: { depth: 35, pit: [[245, 0], [243, -25], [238, -50], [237, -75], [232, -101], [226, -126], [211, -147], [184, -160], [155, -167], [132, -177],
      [117, -192], [105, -214], [110, -269], [84, -275], [54, -269], [27, -267], [3, -267], [-21, -269], [-44, -271], [-68, -272], [-92, -273],
      [-118, -272], [-142, -269], [-167, -263], [-192, -257], [-219, -249], [-244, -238], [-262, -218], [-275, -194], [-292, -173], [-307, -152],
      [-311, -124], [-313, -98], [-316, -73], [-323, -49], [-325, -24], [-324, 0], [-318, 24], [-309, 47], [-303, 70], [-302, 94], [-305, 121],
      [-314, 155], [-322, 195], [-325, 235], [-306, 262], [-278, 278], [-242, 282], [-209, 284], [-179, 289], [-150, 292], [-123, 292], [-96, 292],
      [-70, 290], [-44, 289], [-19, 289], [7, 289], [32, 285], [56, 274], [77, 260], [101, 251], [124, 240], [149, 230], [166, 210], [178, 186],
      [190, 164], [204, 144], [219, 123], [229, 99], [235, 75], [242, 50], [246, 25]],
      shelves: [{ from: [222, -26], to: [96, -272] }, { from: [-292, -18], to: [-243, 268] }] },
    tunnel: { from: [99, -272], to: [-268, -203], dip: 0, style: 'mine' },
    crosses: [{ at: [-48, -74], over: 'second', clear: 9, gap: 100 }, { at: [63, 63], over: 'first', clear: 9, gap: 100 }],
    levels: [[15, 4, 0], [-48, -74, 0], [-48, -74, 10], [63, 63, 10], [222, -37, 10], [96, -274, 12], [-104, -351, 8], [-274, -196, 12],
             [-292, -37, 5], [-192, 266, 18], [63, 63, 0]],
    corners: [[-126, -197, 22], [0, -198, 24], [1, -117, 22], [-75, -40, 22], [-142, -40, 22], [-154, 22, 30], [-166, 124, 22], [-46, 149, 41],
              [27, 68, 30], [139, 67, 37], [225, 16, 27], [221, -144, 30], [104, -166, 22], [101, -380, 33], [-104, -351, 59], [-318, -345, 33],
              [-317, -215, 22], [-215, -173, 22], [-213, -86, 30], [-295, -40, 22], [-280, 74, 59], [-314, 268, 30], [-192, 268, 22], [-173, 228, 22],
              [-86, 209, 22], [-27, 240, 22], [13, 237, 22], [31, 186, 22], [129, 203, 22], [132, 154, 22]],
    theme: DESERT },
  { id: 'docks', startMove: 982, n: 780, name: 'Midnight Docks', biome: 'City', level: 'Medium', bank: false, aiBoost: 1.24, music: 'midnightDocks', laps: 3, road: 10.5, grip: 1, grade: 0.04, hills: [[2, 1.0, 1], [5, 0.3, 0.3]],
    blurb: 'A night street circuit of square corners and hairpins. Brake early.',
    start: [0, -50],
    corners: [[0, 180, 26], [150, 180, 26], [150, 330, 26], [360, 330, 30], [360, -330, 30],
              [170, -330, 28], [170, -70, 28], [60, -70, 28], [60, -280, 28], [0, -280, 28]],
    theme: CITY },
  // Skyway Loop (Joshua's own layout, 12-11; City, Easy): the whole lap is an elevated highway (def.highway):
  // the road sits on a concrete deck on piers with the city below, widened 0.5 m per side,
  // no grass or kerbs (the road runs to the walls, so the walls are the track limits), tall grey
  // concrete walls and the usual slight banking in the bends.
  { id: 'skyway', name: 'Skyway Loop', biome: 'City', level: 'Easy', music: 'skywayLoop', laps: 3, road: 10.4, grip: 1, grade: 0.025,
    hills: [[1, 0.5, 1], [2, 1.3, 0.4]], highway: { lift: 10 },
    blurb: 'A night run on the elevated highway, high above the city lights.',
    start: [-59, -181],
    corners: [[113, -181, 102], [350, -19, 43], [330, 85, 47], [128, -9, 77], [49, -10, 30], [48, 47, 34], [92, 194, 47],
              [-81, 191, 47], [-85, 60, 34], [-353, 49, 38], [-357, -183, 43]],
    theme: CITY },
  // Neon Spiral (Joshua's own layout, 12-13): a street circuit that climbs onto an elevated
  // highway for half the lap. def.levels sets the road height (keyframes in lap order, eased between them):
  // streets at ground level, the highway about 10 m up, the two flyovers about 18 m up. def.highway.from/to
  // marks the highway part (concrete deck on piers, tall walls, widened 0.5 m per side, banked); the rest is street
  // with semicircular hairpins. Crossings: the highway over the start straight, the bottom
  // loop's exit over its entry, and the spiral's exit over both roads below it.
  { id: 'cityhard', startMove: 114, name: 'Neon Spiral', biome: 'City', level: 'Hard', music: 'neonSpiral', laps: 3, road: 11, grip: 1, grade: 0.04,
    hills: [[1, 0, 1]], highway: { from: [-25, -8], to: [238, -45] },
    levels: [[-25, -8, 0.5], [-309, -102, 9.5], [-168, -219, 9.5], [-168, -219, 18.5], [-7, -8, 9.5], [-7, 89, 9.5], [-40, 89, 9.5],
             [-40, 89, 18.5], [-7, 89, 18.5], [238, -45, 0.5]],
    blurb: 'Off the streets, up onto the highway, round the climbing spiral and back down into the hairpins.',
    points: neonSpiralPoints(),
    theme: CITY },
  // Frostpeak Pass v2 (Joshua's own layout, 12-05): the start straight crosses a frozen lake on a long,
  // gently rising bridge (def.lake, the lowest part of the lap), the two spiky hairpins at the top are the
  // peaks (the highest part), and the little loop on the right comes back over the climbing road (cross).
  { id: 'frostpeak', startMove: -114, name: 'Frostpeak Pass', biome: 'Mountain', level: 'Medium', scale: 0.985, cross: { at: [154, 270], gap: 80, clear: 10, ramp: 150, span: 50 }, lake: { from: [-320, 8], to: [-150, 4], ice: true },
    aiBoost: 1.2, music: 'jetSetHoliday', laps: 3, road: 11, grip: 0.8, grade: 0.08, hills: [[1, -1.5, 1], [2, 0.6, 0.35], [4, 1.5, 0.12]],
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
  // Tundra Trails (Mountain Easy, 12-13; Joshua's pick: option C 'Twin Bowls'): a sunny ski resort. Two huge
  // 30 deg bowls you can take flat out like a bobsled run, a kink through an ice cave, one tight hairpin.
  // def.steep: each corner's 4th number is its bank in degrees (Joshua 12-13: "banks as high as 30"; later 12-13: every bank halved, max 15).
  { id: 'skibowls', name: 'Tundra Trails', biome: 'Mountain', level: 'Easy', steep: true, music: 'tundraTwinkle', laps: 3, road: 12, grip: 1, grade: 0.05,
    hills: [[1, 2.2, 1], [2, 0.4, 0.3]],
    blurb: 'A sunny ski resort: two giant 30 degree bowls, the ice cave and one tight hairpin under the gondola.',
    start: [0, 0], scale: 1.249,
    corners: [[240, 0, 110, 15], [310, 200, 110, 15], [170, 300, 60, 6], [60, 250, 70, 6], [-40, 330, 50, 5], [-290, 390, 26, 15],
              [-180, 250, 60, 7.5], [-190, 40, 110, 15]],
    tunnel: { from: [192, 284], to: [92, 265], dip: 3, style: 'ice' },
    ski: { gondola: [[-130, 470], [90, -230]], hills: [[88, -264, 184, 110], [-430, 330, 140, 60]] },
    theme: {
      sky: [['#2f74c8', 0], ['#6aa8e6', 0.32], ['#cfe4f6', 0.5], ['#e8f1fa', 0.56], ['#e8f1fa', 1]],
      fog: [0xe8f1fa, 140, 1300], hemi: [0xffffff, 0x8496b8, 1.05], light: [0xfff6e6, 0.95],
      sun: [0xfffbea, 95, -900, 420, 1700], ground: ['#eef3f8', 'rgba(120,140,180,0.14)', 'rgba(255,255,255,0.55)'],
      road: '#3d3b46', walls: [[0.12, 0.45, 0.85], [0.95, 0.95, 0.97]], scenery: 'snowpines', far: 'peaks', farColour: 0x7f93bf
    } },
  // Frozen Divide (Joshua's own sketch, 12-13): a summit pass. The start/finish is in the middle of
  // a long bridge high over a ~100 m deep canyon (def.lake with depth + canyon: a frozen river at the bottom), an
  // avalanche shed over the road on the bridge (def.shed, kept clear of the grid), smooth balloon hairpins at both
  // ends of it, an ice tunnel through a tall peak at the S-bend, and two loops that spiral DOWN inside their own
  // peaks (def.peaks; tunnels with peak: the road runs round inside the mountain) and come out under the road
  // they went in on, which crosses over on a wooden bridge (def.woodCross). def.bankDeg: 5 deg on most bends
  // (Joshua 12-13). def.levels: summit 62 m over the lowest point; 12 m clear at the loops.
  { id: 'summit', terrainClearance: 1.45, name: 'Frozen Divide', biome: 'Mountain', level: 'Hard', music: 'frozenDivide', laps: 3, road: 11, grip: 0.9, grade: 0.05,
    hills: [[1, 0, 1]],
    blurb: 'Over the gorge, through the ice, and twice round the spiral loops on the way down.',
    start: [-292, 3],
    lake: {from: [-292, -188], to: [-292, 189], ice: true, depth: 100, canyon: 150},
    bankDeg: 5, woodCross: true,
    peaks: [{at: [-60, 296], R: 190, top: 175}, {at: [227, 89], R: 180, top: 165}, {at: [11, -85], R: 175, top: 150}],
    tunnels: [{from: [-136, 277], to: [10, 334], style: 'ice', peak: 0}, {from: [236, 39], to: [177, 66], style: 'ice', peak: 1}, {from: [24, -121], to: [72, -80], style: 'ice', peak: 2}],
    shed: [[[-292, -179], [-292, -140]], [[-292, 43], [-292, 179]]],
    crosses: [{at: [177, 39], over: 'first', clear: 12, gap: 100}, {at: [91, -107], over: 'first', clear: 12, gap: 100}],
    levels: [[-292, 3, 38], [-292, 183, 40], [-304, 361, 51], [-73, 280, 65], [155, 320, 79], [26, 156, 69], [104, 41, 63], [232, 148, 56], [177, 39, 50], [173, -68, 48], [-4, -130, 46], [1, -39, 41], [87, -113, 35], [-60, -309, 17], [-226, -272, 20], [-287, -354, 25], [-292, -195, 35]],
    corners: [[-292, 221, 26], [-351, 286, 59], [-312, 377, 59], [-221, 345, 52], [-195, 276, 20], [-71, 278, 52], [0, 330, 39], [156, 341, 18], [153, 299, 18], [29, 221, 39], [23, 91, 46], [104, 39, 39], [286, 39, 55], [286, 148, 55], [177, 148, 55], [177, -71, 20], [-52, -146, 52], [-52, -39, 52], [52, -39, 52], [127, -195, 20], [127, -231, 26], [-62, -315, 26], [-130, -238, 33], [-231, -270, 20], [-229, -354, 46], [-338, -354, 46], [-338, -263, 39], [-292, -211, 23]],
    theme: {
      sky: [['#1d4f9e', 0], ['#4d86cf', 0.32], ['#bcd6f0', 0.5], ['#dfe8f4', 0.56], ['#dfe8f4', 1]],
      fog: [0xdfe8f4, 120, 1200], hemi: [0xffffff, 0x6f7fa6, 1.0], light: [0xfff4e8, 0.9],
      sun: [0xfff9ee, 90, -800, 380, 1700], ground: ['#e9eef5', 'rgba(110,130,170,0.16)', 'rgba(255,255,255,0.5)'],
      road: '#3b3944', walls: [[0.2, 0.3, 0.5], [0.95, 0.95, 0.97]], scenery: 'snowpines', far: 'peaks', farColour: 0x6d7aa3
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
  { id: 'lagoon2', startMove: 66, name: 'Lagoon Loop', biome: 'Island', level: 'Medium', music: 'islandSteel', laps: 3, road: 12, grip: 1, grade: 0.08,
    hills: [[1, 2.2, 1], [2, 0.4, 0.6], [5, 1.1, 0.2]],
    blurb: 'Two bridges and a long diagonal across the lagoon: under one, over the other, round the loop.',
    start: [0, -4], crosses: [{ at: [44, -40], over: 'first' }, { at: [-164, 118], over: 'first' }],
    corners: [[-268, 184, 28], [-264, 276, 36], [-120, 272, 36], [-124, 176, 32], [-308, -16, 32], [-306, -208, 40], [32, -202, 32],
              [38, 216, 36], [260, 192, 22], [320, 16, 18], [168, -126, 32]],
    theme: ISLAND },
  // Volcano Ridge: one round loop exits across its entry on a diagonal bridge,
  // then into the volcano (def.volcano: centre, crater radius, rim radius, base radius, peak height over
  // the crater road) through a tunnel in its side (Joshua 12-08: a tall cone, in and out by tunnels),
  // a horseshoe above the lava in the crater, out by a second tunnel, and a teardrop loop under its own bridge.
  { id: 'volcano2', startMove: -108, name: 'Volcano Ridge', biome: 'Island', level: 'Hard', music: 'islandSteel', laps: 3, road: 11, grip: 1, grade: 0.08,
    hills: [[1, 2.6, 1], [3, 0.5, 0.25]],
    blurb: 'Sweep around the loop, fly out over the bridge, then right through the crater above the lava.',
    start: [-39, 212], volcano: { chicane: [-287, 2], at: [111, 70], r: 80, rim: 95, R: 185, top: 88 },
    crosses: [{ at: [-72, -103], gap: 60 }, { at: [111, -129], gap: 60, ramp: 80, span: 30 }],
    corners: [[-101, 212, 31], [-164, 164, 31], [-312, 158, 27], [-320, 44, 32], [-287, 2, 30], [-320, -40, 32], [-316, -97, 31], [-222, -218, 35],
              [-72, -218, 66], [-72, -33, 75], [-116, 11, 75], [-178, 11, 75], [-222, -33, 75], [-222, -94, 75], [-179, -139, 75], [-117, -139, 75],
              [75, 48, 31], [76, 95, 50], [105, 124, 50], [147, 124, 50], [176, 95, 50], [176, 53, 50], [111, -12, 62], [111, -201, 25],
              [48, -193, 25], [55, -129, 25], [300, -125, 74], [310, 212, 82]],
    theme: ISLAND },
  // ---- Jungle biome: a figure eight. The second diagonal crosses OVER the first on an old
  // stone bridge (cross), and the road dips into a cave through a temple hill (tunnel).
  { id: 'serpent', name: 'Serpent Knot', biome: 'Jungle', level: 'Easy', music: 'serpentKnot', laps: 3, road: 12, grip: 1, grade: 0.06,
    hills: [[1, 0.9, 1], [3, 2.3, 0.35]],
    blurb: 'A jungle figure eight: under the old stone bridge, back over it, and through a torch-lit cave in the temple hill.',
    start: [520, 0], scale: 0.65, timingLine: [4, -3.15], n: 706,
    corners: [[520, -170, 70], [330, -260, 60], [-330, 260, 60], [-560, 160, 55], [-480, -40, 40], [-600, -200, 55],
              [-330, -260, 60], [330, 260, 60], [520, 170, 70]],
    cross: { clear: 10, ramp: 150, span: 50 }, tunnel: { from: [-540, 110], to: [-552, -130], dip: 5 },
    theme: JUNGLE },
  // Cascade Gorge (Jungle Medium, Joshua 12-14: "as hard as a Hard track", picked option B): a river gorge the
  // lap crosses twice on rope suspension bridges (def.gorge: the river line, its half width at the rim and how far
  // the water is under the bridge decks; samples over it are bridge id 6, a plank deck), a big waterfall at the head
  // of the gorge, the three-hairpin ladder, a rock gallery where the road runs behind a waterfall (def.gallery),
  // a tunnel through a step pyramid (tunnel style 'pyramid') and a slalom home. Scenery in gorge.js.
  { id: 'cascade', name: 'Cascade Gorge', biome: 'Jungle', level: 'Medium', music: 'cascadeGorge', laps: 3, road: 11, grip: 1, grade: 0.07,
    hills: [[1, 2.4, 1], [2, 0.3, 0.4]],
    blurb: 'Twice over the gorge on rope bridges, down the hairpin ladder, behind the waterfall and through the pyramid.',
    start: [-300, 250], scale: 1.12, timingLine: [10, 250], n: 861,
    gorge: { river: [[0, 900], [0, 420], [0, 250], [-10, 0], [0, -200], [0, -330]], w: 28, depth: 26 },
    gallery: { from: [60, -55], to: [60, -145] },
    tunnels: [{ from: [-128, -200], to: [-196, -200], style: 'pyramid' }],
    // Move the approach chicane upstream by 50 m (50 / 1.12 map units).
    corners: [[-274.642857, 250, 16], [-249.642857, 222, 16], [-204.642857, 222, 16], [-179.642857, 250, 16], [220, 250, 30], [220, 150, 18], [90, 150, 18], [90, 90, 18],
              [230, 90, 18], [230, 30, 18], [60, 30, 22], [60, -200, 35], [-210, -200, 30], [-260, -100, 18], [-200, -40, 18], [-260, 30, 18],
              [-205, 100, 18], [-260, 170, 18], [-340, 170, 24], [-400, 250, 30]],
    theme: JUNGLE },
  // Veil Falls. Coordinates follow the concept map. The waterfall straight crosses the lower vault.
  { id: 'veil', startMove: -57, name: 'Veil Falls', biome: 'Jungle', level: 'Hard', music: 'veilFalls', laps: 4, road: 9, grip: 1, grade: 0.08,
    blurb: 'Climb the Root Steps, drive through the waterfall and spiral down through Echo Vault before the sweep back to the grid.',
    hills: [[1, 0, 1]], scale: 0.965, points: veilRoute(0.965),
    levels: [[230,429,22], [57,317,25], [341,299,57], [99,190,67], [383,114,75], [548,114,74],
             [548,114,47], [650,244,21], [610,403,0], [440,429,17]],
    crosses: [{ at: [548,114], over: 'first', clear: 23, gap: 170, span: 40 }],
    tunnel: { from: [450,114], to: [650,244], style: 'vault' },
    theme: Object.assign({}, JUNGLE, { light: [0xffd597, 1.05], sun: [0xffe4ac, 85, 1200, 340, -650] }) },
  // Rally: grounded dirt stages. Heights follow the selected upper and lower passes.
  { id: 'orchid', startMove: 60, name: 'Orchid Basin', biome: 'Jungle', level: 'Rally', music: 'orchidBasin', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4217, dirt: '#905538', theme: 'serpent' },
    blurb: 'Climb the limestone arch and spiral down past hanging orchids into the sinkhole.',
    start: [102.33675,490], scale: 0.8411,
    corners: [[220,490,55],[390,415,55],[580,480,55],[750,355,55],[750,130,55],[435,130,55],[465,300,55],[580,325,50.05758],[610,5,55],[405,-65,55],[215,45,55],[310,220,55],[110,290,55],[35,150,53.83028],[-115,315,55],[-40,490,55]],
    levels: [[102.33675,490,13],[485,447.5,21],[598.28125,130,18],[598.28125,130,3],[310,-10,12],[210,255,5],[-40,232.5,10]],
    crosses: [{ at: [598.28125,130], over: 'first', gap: 140, span: 48 }] },
  { id: 'ridge', startMove: -666, name: 'Corkscrew Ridge', biome: 'Forest', level: 'Rally', music: 'breakbeatRock', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4101, dirt: '#996641', theme: 'sunset' }, woodCross: true, tarmacDecks: true, flatDecks: 60,   // no banking on the bridges (Joshua 12-22), easing over 60 m
    blurb: 'Climb to the fire lookout, spiral down and pass under both timber trestles.',
    start: [114.64419,510], scale: 0.67112,
    corners: [[340,510,55],[285,105,55],[580,15,55],[790,120,55],[740,345,55],[485,440,55],[430,185,55],[610,130,55],[635,310,55],[20,310,55],[-85,105,49.39282],[-185,210,55],[-40,355,55],[-135,510,48.865]],
    levels: [[114.64419,510,12],[312.83951,310,25],[685,67.5,39],[456.96078,310,17],[456.96078,310,3],[312.83951,310,3],[-135,157.5,10]],
    crosses: [{ at: [312.83951,310], over: 'first', gap: 140, span: 43 }, { at: [456.96078,310], over: 'first', gap: 140, span: 43 }] },
  { id: 'threepeaks', startMove: 576, name: 'Three Peaks', biome: 'Mountain', level: 'Rally', music: 'summitSleigh', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4130, dirt: '#b3c8d7', theme: 'frostpeak' }, shed: [[[145,250],[320,250]], [[370,250],[540,250]], [[600,250],[770,250]]], peaks: [{ at: [120,50], R: 155, top: 85 }, { at: [565,50], R: 135, top: 100 }, { at: [920,450], R: 195, top: 115 }],
    blurb: 'Cross the snowy ridge, then weave back below all three bridges.',
    start: [93.70941,580], scale: 0.73527,
    corners: [[-55,580,55],[-55,250,55],[865,250,55],[870,45,55],[685,0,55],[685,435,55],[455,460,55],[455,70,55],[235,30,55],[235,375,55],[60,405,31.72583],[350,580,45.25405]],
    levels: [[93.70941,580,17],[235,250,27],[455,250,28],[685,250,27],[685,250,11],[570,447.5,4],[455,250,11],[345,50,6],[235,250,11]],
    crosses: [{ at: [685,250], over: 'first', gap: 140, span: 62 }, { at: [455,250], over: 'first', gap: 140, span: 62 }, { at: [235,250], over: 'first', gap: 140, span: 62 }] },
  { id: 'manta', startMove: -1164, name: 'Manta Ray', biome: 'Island', level: 'Rally', music: 'islandSteel', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4159, dirt: '#d5ac72', theme: 'cove2' }, woodCross: true, tarmacDecks: true,
    blurb: 'Skim two sand spits and climb the timber causeway above the reef.',
    start: [144.73069,505], scale: 0.72057,
    corners: [[265,505,55],[420,440,55],[420,60,55],[550,-45,55],[795,10,55],[850,225,51.05518],[660,155,55],[540,260,55],[75,260,55],[-70,385,55],[-195,210,55],[-100,40,55],[145,15,55],[250,145,55],[120,360,55],[-85,505,38.31722]],
    levels: [[144.73069,505,6],[420,260,5],[672.5,-17.5,10],[755,190,6],[420,260,18],[180.46512,260,18],[-147.5,125,10],[180.46512,260,5]],
    crosses: [{ at: [420,260], over: 'second', gap: 140, span: 52 }, { at: [180.46512,260], over: 'first', gap: 140, span: 52 }] },
  { id: 'meteor', startMove: -741, name: 'Meteor Bowl', biome: 'Desert', level: 'Rally', music: 'meteorBowl', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4188, dirt: '#c47842', theme: 'canyon' },
    blurb: 'Trace the crater rim, curl into the bowl and race beneath the sandstone arch.',
    start: [191.31922,505], scale: 0.72891,
    corners: [[365,505,55],[630,455,55],[810,265,55],[685,40,55],[320,0,55],[320,365,55],[545,300,55],[505,160,55],[0,160,55],[-100,40,41.76717],[-165,235,55],[75,295,45.73199],[-90,415,52.20447],[0,505,55]],
    levels: [[191.31922,505,12],[497.5,480,18],[747.5,152.5,32],[320,160,23],[320,160,4],[-132.5,137.5,10],[-7.5,355,6]],
    crosses: [{ at: [320,160], over: 'first', gap: 140, span: 48 }] },
  { id: 'switchyard', startMove: -696, name: 'Switchyard', biome: 'City', level: 'Rally', music: 'switchyard', laps: 3, road: 11, grip: 0.7,
    rally: { seed: 4246, dirt: '#6e6870', theme: 'docks' },
    blurb: 'Take the high freight viaduct, then double back under its girders past the signal box.',
    start: [213.92279,650], scale: 0.55285,
    corners: [[370,650,55],[545,505,55],[790,545,55],[790,230,55],[110,230,55],[110,60,55],[340,55,55],[340,470,55],[660,65,55],[815,65,42.62728],[730,-80,55],[-55,-80,55],[-55,350,55],[135,350,55],[-10,650,55]],
    levels: [[213.92279,650,5],[667.5,525,7],[529.62963,230,16],[340,230,16],[340,230,3],[529.62963,230,3],[337.5,-80,8],[40,350,4]],
    crosses: [{ at: [340,230], over: 'first', gap: 140, span: 48 }, { at: [529.62963,230], over: 'first', gap: 140, span: 48 }] },
  // Hybrid distances are measured from the grid. The first and last stretches share the same asphalt.
  { id: 'nightshift', startMove: 963, name: 'Night Shift', biome: 'City', level: 'Hybrid', music: 'nightShift', laps: 2, road: 11, grip: 1,
    blurb: 'Link the depot to the expressway on a sweeping 270-degree ramp.',
    hybrid: { base: 'switchyard', length: 4411, grid: 342, changes: [900,1740,2869,3808],
      heights: [[0,16],[1095,2],[2141,25],[2681,9],[3539,37]] },
    start: [-80,237.4413159], scale: 0.8956717,
    corners: [[-80,30,34], [6,-38,55], [106,78,55], [183,55,48], [222,94,50], [70,249,72], [70,355,55],
              [710,355,39], [746,424,46], [735,520,36], [843,543,51], [945,490,58], [972,220,65], [945,85,46],
              [640,85,90], [640,265,90], [820,265,90], [820,-60,55], [440,-164,110], [440,530,35.8533439],
              [330,471,34], [241,592,48.0348258], [160,530,39], [140,455,31.777228], [71,482,36], [-18,438,51], [-80,460,22.3019937]],
    crosses: [{ at: [440,355], over: 'second', gap: 150, span: 42, clear: 13 }, { at: [820,85], over: 'first', gap: 150, span: 42, clear: 13 }] },
  { id: 'mirage', name: 'Mirage Mile', biome: 'Desert', level: 'Hybrid', music: 'mirageMile', laps: 2, road: 11, grip: 1,
    blurb: 'Three crossings and a long loose run through the salt flats.',
    hybrid: { base: 'meteor', length: 4470, grid: 360, gridSample: 460, widen: [81,135,32],   // the asphalt hairpin, rounded from a 14 m radius (Joshua 12-23)
      changes: [445.91,1952.91,2824.91,3910.91],
      heights: [[0,30],[860,4],[1468,5],[2156,37],[2641,55],[3080,69]] },
    start: [590.1826215,171.5527034], scale: 0.9810411,
    corners: [[575,280,46], [610,367,36], [715,360,51], [755,430,18.3725778], [365,365,34], [220,585,55], [127,640,39], [40,625,43.0775828], [110,175,36], [205,156,51], [275,75,20.6603094], [298,149,34], [355,190,18.9099433], [-60,365,36], [160,510,51], [375,470,41], [500,600,34], [565,511,55], [665,495,39], [723,560,46], [825,581,36], [910,540,51], [895,458,41], [975,380,34], [960,265,48.973265], [856,282,39], [790,180,46], [863,99,36], [880,0,51], [787,-50,25.3744923], [770,15,34], [708,60,55], [610,30,39]],
    crosses: [{ at: [67.3843335,448.9578562], over: 'second', gap: 150, span: 42, clear: 13 }, { at: [284.7259036,486.7951807], over: 'second', gap: 150, span: 42, clear: 13 }, { at: [90.3037249,301.6189112], over: 'second', gap: 150, span: 42, clear: 13 }] },
  { id: 'cloudbreak', startMove: 744, name: 'Cloudbreak', biome: 'Mountain', level: 'Hybrid', music: 'cloudbreak', laps: 2, road: 11, grip: 1,
    blurb: 'Climb above the pass, then descend through rapid changes of direction.',
    hybrid: { base: 'threepeaks', length: 4970, grid: 283, changes: [501.58,1910.58,3329.58,4424.58],
      heights: [[0,50],[830,4],[1672,41],[3000,144]] },
    start: [461.7308853,434.1489652], scale: 1.0017734,
    corners: [[495,610,39], [372,638,46], [320,730,28.9782232], [264,664,51], [162,710,41], [95,650,34], [200,255,55], [45,205,35.8315413], [18,267,46], [-80,298,36], [-110,370,35.5839879], [225,490,55], [370,335,39], [287,135,46], [110,95,36], [40,0,51], [104,-71,41], [228,-18,34], [285,-70,43.3365113], [365,-6,39], [344,96,46], [410,155,26.8967513], [436,67,50.6581165], [577,88,41], [620,5,34], [732,-36,55], [796,59,39], [885,45,19.1766535], [790,190,36], [820,278,51], [937,269,41], [985,360,34], [907,388,55], [877,485,39], [810,510,46], [697,450,36], [700,335,36.2150981], [607,354,41], [542,235,34], [425,240,48.6350159]],
    crosses: [{ at: [145.1362774,461.3920994], over: 'second', gap: 150, span: 42, clear: 13 }] },
  { id: 'rainbird', startMove: 732, name: 'Rainbird Run', biome: 'Jungle', level: 'Hybrid', music: 'rainbirdRun', laps: 2, road: 11, grip: 1,
    blurb: 'A fast diagonal across a tight sequence of red clay bends.',
    hybrid: { base: 'orchid', length: 4210, grid: 186, changes: [816.62,1828.62,2664.62,4034.62],
      heights: [[0,25],[740,4],[1700,59],[2420,35],[3300,8]] },
    start: [152.3114429,9.9650876], scale: 1.1467792,
    corners: [[280,-40,46], [303,83,36], [405,125,19.2839066], [329,165,41], [300,265,34], [580,465,55], [700,479,39], [780,425,24.3067103], [718,383,36], [710,300,38.6743499], [807,294,41], [885,205,34], [815,132,55], [830,10,21.5170138], [744,79,46], [645,65,36], [566,142,51], [511,205,41], [500,305,34], [310,465,55], [206,446,39], [120,525,46], [40,507,36], [5,435,26.1150337], [124,426,41], [180,325,34], [190,180,34.1262482], [75,245,39], [26,316,46], [-65,300,51], [-76,181,27.4832148], [-6,189,34], [56,152,55], [50,50,39]],
    crosses: [{ at: [433.9130435,360.6521739], over: 'second', gap: 150, span: 42, clear: 13 }] },
  { id: 'kiln', startMove: -360, name: 'Kiln Creek', biome: 'Forest', level: 'Hybrid', music: 'kilnDrive', laps: 2, road: 11, grip: 1,
    blurb: 'Find the two timber crossings in a winding downhill gravel run.',
    hybrid: { base: 'ridge', length: 4620, grid: 224, changes: [310.27,1735.27,2965.27,4022.27],
      heights: [[0,62],[1350,88],[2415,30],[2623,31],[3442,3],[4316,48]] },
    start: [268.3065577,541.9242296], scale: 0.984397,
    corners: [[145,500,34], [114,416,34.1271461], [45,446,39], [-29,400,46], [-40,295,36], [62,215,51], [50,100,36], [139,28,51], [209,12,41], [278,42,34], [365,-30,55], [453,-30,39], [520,50,32.2108982], [570,-23,36], [675,25,49.0679049], [725,-35,41], [799,13,34], [845,115,55], [750,240,39], [900,350,21.613122], [816,377,36], [849,453,51], [804,516,41], [680,545,34], [450,450,55], [440,105,39], [349,99,46], [279,192,36], [190,180,29.5181504], [215,284,41], [310,350,34], [615,310,55], [642,221,39], [585,165,29.0275599], [690,105,36], [745,360,51], [395,585,41]],
    crosses: [{ at: [544.3676471,488.9779412], over: 'second', gap: 150, span: 42, clear: 13 }, { at: [446.5822485,332.087574], over: 'first', gap: 150, span: 42, clear: 13 }] },
  { id: 'breakwater', name: 'Breakwater Bay', biome: 'Island', level: 'Hybrid', music: 'islandSteel', laps: 2, road: 11, grip: 1,
    blurb: 'A long launch straight leads to sand and two overlapping coastal loops.',
    hybrid: { base: 'manta', length: 4340, grid: 363, changes: [917,1821,3253,4101],
      heights: [[0,12],[1100,44],[1744,32],[2027,25],[2481,5],[2932,4]] },
    start: [274.9493224,30], scale: 0.9806763,
    corners: [[480,30,51], [635,170,30.0845495], [662,72,34], [785,90,49.5914116], [805,-5,39], [895,23,46], [896,114,36], [965,140,37.0205721], [934,235,41], [855,270,26.8736204], [925,333,55], [940,425,29.9872081], [841,402,46], [780,462,36], [797,541,28.1739833], [690,530,41], [612,505,34], [570,455,55], [310,420,39], [265,175,46], [130,205,36], [140,330,48.578433], [555,205,41], [420,575,34], [289,615,55], [217,513,39], [100,545,46], [34,524,36], [-26,464,51], [-50,385,41], [-35,314,34], [-129,220,55], [-100,145,39], [1,136,46], [70,30,36]],
    crosses: [{ at: [468.7565024,441.3710676], over: 'first', gap: 150, span: 42, clear: 13 }, { at: [285.4240447,286.1975769], over: 'first', gap: 150, span: 42, clear: 13 }] }
];

// Cubic control points in map order. Sample before fitting the game's closed road spline.
function veilRoute(scale) {
  const pts = [];
  let x = 230, z = 429;
  for (const [a,b,c,d,e,f] of [
    [160,429,90,429,20,429], [-1,429,-18,412,-18,391], [-18,369,12,362,57,317],
    [83.3,290.7,108.3,265.8,133.3,240.8], [142.5,231.6,157.3,231.6,166.5,240.8], [175.7,249.9,175.7,264.8,166.5,274],
    [150.5,290,134.5,306.1,118.4,322.1], [109.3,331.3,109.3,346.1,118.4,355.3], [127.6,364.5,142.5,364.5,151.7,355.3],
    [177.1,329.9,202.6,304.4,228,279], [237.2,269.8,252.1,269.8,261.3,279], [270.5,288.1,270.5,303,261.3,312.2],
    [250.4,323,239.6,333.9,228.7,344.7], [219.6,353.9,219.6,368.8,228.7,377.9], [237.9,387.1,252.8,387.1,262,377.9],
    [288,352,315,325,341,299], [392,247,350,190,294,190],
    [229,190,164,190,99,190], [25,190,22,104,71,78],
    [125,49,193,114,383,114], [454,114,524,114,595,114], [687,114,686,28,622,28],
    [576,28,548,60,548,114], [548,140,548,167,548,193], [548,226,586,229,598,200],
    [602,191,607,183,611,174], [631,140,682,159,678,201], [675,216,666,230,650,244],
    [627,264,604,283,581,303], [570,313,569,329,579,340], [589,351,605,352,616,342], [626,333,636,324,646,315],
    [666,297,687,301,695,318], [704,337,688,352,663,372],
    [608,416,520,429,440,429], [370,429,300,429,230,429]
  ]) {
    const steps = Math.ceil((Math.hypot(a-x,b-z) + Math.hypot(c-a,d-b) + Math.hypot(e-c,f-d)) / 12);
    for (let i = 0; i < steps; i++) {
      const t = i / steps, u = 1 - t;
      const bez = (p,q,r,s) => scale * (u*u*u*p + 3*u*u*t*q + 3*u*t*t*r + t*t*t*s);
      pts.push([bez(x,a,c,e), bez(z,b,d,f)]);
    }
    x = e; z = f;
  }
  return pts;
}

// Neon Spiral uses tangent arcs so there are no straight seams within a loop.
function neonSpiralPoints() {
  const pts = [[77, -8]];
  function line(x, z) {
    const [u, v] = pts[pts.length - 1];
    const steps = Math.ceil(Math.hypot(x - u, z - v) / 5);
    for (let i = 1; i <= steps; i++) pts.push([lerp(u, x, i / steps), lerp(v, z, i / steps)]);
  }
  function arc(cx, cz, radius, start, sweep, endRadius = radius) {
    const steps = Math.ceil(Math.abs(sweep) / 5);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, angle = (start + sweep * t) * Math.PI / 180;
      // Ease the radial change over the first and last 10% for tangent entry and exit.
      const f = t < 0.1 ? 5*t*t : t > 0.9 ? 0.9 - 5*(1-t)*(1-t) : t - 0.05;
      const r = lerp(radius, endRadius, f / 0.9);
      const x = cx + r * Math.cos(angle), z = cz + r * Math.sin(angle);
      if (!i) line(x, z);
      else pts.push([x, z]);
    }
  }
  arc(-224, -93, 85, 90, 90);
  arc(-254, -164, 55, 180, 90);
  arc(-125, -262, 43, 90, -270); // flyover returns across the approach
  arc(-124, -142, 44, 180, -90);
  arc(-54, -51, 47, -90, 90);
  arc(-83, 121, 76, 0, 630, 32); // climbing spiral, 1¾ turns
  arc(193, 44, 45, 90, -90);
  arc(193, -211, 45, 0, -90);
  arc(82, -225, 31, -90, -180);
  arc(156, -163, 31, -90, 180);
  arc(82, -101, 31, -90, -180);
  arc(156, -39, 31, -90, 180);
  line(77, -8);
  pts.pop(); // closed spline already joins the grid
  return pts;
}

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
    // Hybrid radii were fitted in the layout editor. Adjacent arcs may meet tangentially.
    const limit = def.hybrid ? 0.5 : 0.48;
    const t = Math.min(r * Math.tan(theta / 2), len1 * limit, len2 * limit);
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
    if (def.hybrid && L < 0.0001) continue;
    filled.push(a);
    const parts = Math.floor(L / 50);
    for (let s = 1; s < parts; s++) filled.push([lerp(a[0], b[0], s / parts), lerp(a[1], b[1], s / parts)]);
  }
  return filled;
}
function norm2(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }

// Arc-length elevation keys and two loose sections per lap, all in metres.
// Grip blends over 14 m. Width changes ease over the first and last 45 m of dirt.
function hybridProfile(def, T) {
  const { length, changes, heights } = def.hybrid;
  const keys = heights.concat([[length, heights[0][1]]]);
  T.loose = new Float32Array(T.n);
  T.widthMix = new Float32Array(T.n);
  T.dirt = new Uint8Array(T.n);
  const edge = s => Math.max(Math.min(s - changes[0], changes[1] - s), Math.min(s - changes[2], changes[3] - s));
  let j = 0;
  for (let i = 0; i < T.n; i++) {
    const s = length * i / T.n, d = edge(s);
    while (keys[j + 1][0] < s) j++;
    const [a, low] = keys[j], [b, high] = keys[j + 1];
    T.H[i] = lerp(low, high, 0.5 - 0.5 * Math.cos(Math.PI * (s - a) / (b - a)));
    T.loose[i] = smooth01((d + 7) / 14);
    T.widthMix[i] = smooth01(d / 45);
    T.dirt[i] = edge(s + length / (2 * T.n)) >= 0 ? 1 : 0;
  }
}

function buildHills(def, T) {
  const n = T.n;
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
}

// Sample a track into evenly spaced points with tangents and side vectors.
// Intervals refer to the original forward spline, after timingLine but before
// moving the hybrid grid. A pair replaces the bend. A third value of 0
// keeps the bend and smooths its entry and exit instead.
const BEND_EDITS = {
  sunset: [[187,209,0],[224,271],[564,593,0]],
  lakeside: [[106,148,0],[268,304,0],[304,339,0],[539,569,0],[603,634,0]],
  canyon: [[641,692],[692,745]],
  rattlesnake: [[350,402],[467,507,0],[527,572,0],[591,637]],
  quarry: [[53,93],[94,126,0],[224,264],[268,299,0],[339,371],[374,403,0],[424,456,0],[459,497],[526,563,0],[662,697,0],[736,769],[770,803],[891,934],[935,969],[976,1036],[1037,1059,0],[1060,1108]],
  docks: [[53,96],[100,143],[151,184,0],[569,607],[608,645],[667,697],[697,727]],
  skyway: [[129,164],[164,206],[252,307],[308,361],[363,404,0],[405,440,0],[489,526,0],[554,604]],
  cityhard: [[89,156],[227,262],[262,286],[286,321],[339,379,0],[383,432],[464,501],[501,526],[526,551],[551,577],[577,602],[602,627],[627,652],[652,689],[758,799,0],[862,912],[922,953],[953,981],[981,1010],[1010,1038],[1038,1067],[1067,1095],[1095,1124],[1124,1153]],
  frostpeak: [[144,182],[183,214],[214,254],[378,414,0],[439,491],[519,581],[706,765]],
  skibowls: [[140,205,0],[213,260],[261,312],[398,453]],
  summit: [[76,145],[146,178],[280,331],[464,520],[520,575],[603,631,0],[666,719],[719,771],[788,835],[950,988],[989,1029]],
  cove2: [[251,320],[336,394,0],[404,446,0]],
  lagoon2: [[113,158],[161,198,0]],
  volcano2: [[248,307]],
  serpent: [[120,166],[168,201],[202,244,0]],
  cascade: [[53,94],[94,130],[135,165],[165,195],[204,234],[234,264],[283,325],[504,569],[570,634],[636,662,0],[664,690],[690,732]],
  veil: [[59,104],[146,168],[168,190],[192,214],[214,235],[250,272],[272,291],[292,311],[311,332],[352,416,0],[465,506],[506,547],[689,740],[740,791],[804,841],[841,869],[869,901],[915,938],[938,958],[959,981],[981,1006]],
  orchid: [[66,104],[119,161],[177,219],[232,283],[310,360],[361,433],[468,515],[530,570],[583,631],[631,683],[684,772],[776,820],[827,872]],
  ridge: [[22,71],[110,156],[186,214,0],[229,273],[280,320],[333,381],[387,427],[427,462],[463,503],[597,628,0],[633,670],[670,704],[705,782]],
  threepeaks: [[11,58],[84,133],[304,352],[352,392],[393,440],[490,537],[539,590],[631,678],[678,729],[758,796],[796,832],[833,884]],
  manta: [[47,90],[138,177],[178,217],[235,274],[274,356],[356,392],[471,498,0],[503,552],[553,596],[600,640],[657,696],[696,738],[759,792],[792,843]],
  meteor: [[95,121,0],[148,192],[210,251],[290,340],[369,420],[421,460],[460,497],[576,645],[646,687],[687,761],[762,791]],
  switchyard: [[16,42,0],[56,84,0],[89,136],[143,187],[264,299],[300,332],[332,374],[382,436],[468,524],[524,549,0],[654,699],[729,803],[803,851]],
  nightshift: [[65,144],[144,189],[210,284],[425,458],[458,512],[512,540],[541,580],[998,1079],[1200,1273],[1273,1312],[1312,1340],[1387,1428]],
  mirage: [[75,107],[107,139],[219,260],[312,337,0],[342,410],[509,547],[547,603],[603,618],[618,651],[736,789],[941,1013],[1013,1074],[1074,1133],[1134,1162],[1162,1193],[1193,1260],[1261,1326],[1327,1361,0],[1361,1392,0]],
  cloudbreak: [[33,79],[79,138],[138,198],[199,232],[318,370],[371,430],[431,493],[561,608],[796,835],[836,871],[891,931],[932,962],[963,1024],[1086,1112,0],[1114,1182],[1182,1216],[1225,1256],[1256,1323],[1323,1380],[1380,1406],[1407,1438],[1439,1518],[1542,1576],[1576,1623]],
  rainbird: [[23,70],[72,104],[104,136],[137,162],[303,328,0],[348,375],[375,407],[407,428],[429,464],[465,493],[503,539],[540,573],[574,612],[890,921],[933,965],[966,989],[990,1024],[1028,1061],[1076,1099,0],[1110,1156],[1162,1185],[1187,1219],[1220,1257],[1258,1291],[1291,1310],[1310,1345],[1345,1380,0]],
  kiln: [[76,103,0],[104,134],[136,166,0],[171,211],[212,249],[249,277],[277,331],[335,363,0],[363,419],[420,475],[476,503],[503,528],[528,571],[630,658,0],[658,680,0],[681,708,0],[924,961],[962,990,0],[993,1052],[1053,1079,0],[1089,1116,0],[1179,1217],[1217,1266],[1267,1308]],
  breakwater: [[104,171],[171,203],[204,256],[256,306],[307,357],[358,378],[378,435],[435,490],[490,512],[513,568],[689,730,0],[731,763],[764,810],[879,936],[1047,1086,0],[1087,1125],[1126,1154],[1154,1178],[1179,1206],[1206,1230],[1230,1257,0],[1262,1324],[1325,1360],[1366,1395,0]],
};

function reviseBends(def, T) {
  const {n, seg, PX, PZ, TX, TZ} = T;
  const x = PX.slice(), z = PZ.slice();
  const wrap = i => (i + n) % n;
  const spans = BEND_EDITS[def.id] || [];
  for (const [a,b,replace = 1] of spans) {
    const size = b - a;
    const length = size * seg;
    const chord = Math.hypot(PX[b]-PX[a], PZ[b]-PZ[a]);
    // Tangent-matched cubic connectors. Keep a longer handle for turns
    // doubling back on themselves and a short handle across a slalom.
    const dot = TX[a]*TX[b] + TZ[a]*TZ[b];
    const handle = Math.min(length * .435, 2 * chord / (3 * (1 + Math.sqrt(Math.max(0, (1+dot)/2)))));
    for (let i = a+1; i < b; i++) {
      const u = (i-a)/size, v = 1-u;
      if (replace) {
        const join = (p,t) => lerp(p[a], p[b], u*u*(3-2*u)) +
          3*u*v*handle*(v*t[a]-u*t[b]);
        x[i] = join(PX,TX);
        z[i] = join(PZ,TZ);
      } else {
        const smooth = p => {
          let sum = 0;
          for (let j = -10; j <= 10; j++) sum += p[wrap(i+j)] * (11-Math.abs(j));
          return lerp(p[i], sum/121, Math.sin(Math.PI*u)**2);
        };
        x[i] = smooth(PX);
        z[i] = smooth(PZ);
      }
    }
  }
  // Blend joins before sampling the new road at equal distances. Keep
  // elevations and surface transitions attached to their original places.
  const edited = new Float32Array(n);
  for (const [a,b] of spans) for (let i=a; i<=b; i++) edited[i]=1;
  const fair = (p,i) => {
    if (!edited[i]) return p[i];
    let sum = 0;
    for (let j=-6;j<=6;j++) sum += (7-Math.abs(j))*p[wrap(i+j)];
    return lerp(p[i],sum/49,(edited[wrap(i-3)]+edited[wrap(i+3)])*.5);
  };
  const points = x.map((_,i)=>new THREE.Vector3(fair(x,i),0,fair(z,i)));
  const route = new THREE.CatmullRomCurve3(points,true,'centripetal');
  route.arcLengthDivisions = n*4;
  const len = route.getLength();
  // A different sample count prevents loading traces from the old layout.
  const count = Math.round(len/3) === n ? n+1 : Math.round(len/3);
  const next = {len, n:count, seg:len/count, PX:[], PZ:[], TX:[], TZ:[], NX:[], NZ:[], H:[]};
  if (def.hybrid) {
    next.loose = new Float32Array(count);
    next.widthMix = new Float32Array(count);
    next.dirt = new Uint8Array(count);
    const lengths = route.getLengths();
    next.siteIndex = metres => Math.round(lengths[4*(Math.round(metres/seg)%n)]/next.seg);
    next.grid = def.hybrid.gridSample ? Math.round(lengths[4*def.hybrid.gridSample]/next.seg) : 0;
  }
  for (let i=0; i<count; i++) {
    const u = route.getUtoTmapping(i/count);
    const p = route.getPoint(u), t = route.getTangent(u);
    next.PX.push(p.x); next.PZ.push(p.z);
    next.TX.push(t.x); next.TZ.push(t.z);
    next.NX.push(t.z); next.NZ.push(-t.x);
    const j = Math.floor(u*n), f = u*n-j;
    const sample = a => lerp(a[j],a[wrap(j+1)],f);
    next.H.push(sample(T.H));
    if (def.hybrid) {
      next.loose[i] = sample(T.loose);
      next.widthMix[i] = sample(T.widthMix);
      next.dirt[i] = T.dirt[j];
    }
  }
  return next;
}

// def.hybrid.widen = [a, b, r]: swap the hairpin between two samples (after BEND_EDITS, before
// the grid moves) for one round arc of r metres, running on along the straights either side.
// T.was keeps each sample's place on the old road, so heights, surfaces, widths and landmarks
// everywhere else stay exactly where they were.
function widenTurn(T, [a, b, r]) {
  const {n, seg, PX, PZ, TX, TZ} = T;
  const turn = Math.sign((PX[b]-PX[a])*-TZ[a] + (PZ[b]-PZ[a])*TX[a]);   // + turns from T toward (-TZ, TX)
  // The centre sits r metres inside both straights.
  const ax = PX[a] - TZ[a]*r*turn, az = PZ[a] + TX[a]*r*turn, bx = PX[b] - TZ[b]*r*turn, bz = PZ[b] + TX[b]*r*turn;
  const cross = TX[a]*TZ[b] - TZ[a]*TX[b];
  const run = ((bx-ax)*TZ[b] - (bz-az)*TX[b]) / cross, out = (bx-ax-TX[a]*run)*TX[b] + (bz-az-TZ[a]*run)*TZ[b];
  const cx = ax + TX[a]*run, cz = az + TZ[a]*run;
  let sweep = Math.atan2(cross, TX[a]*TX[b] + TZ[a]*TZ[b]);
  if (sweep*turn < 0) sweep += Math.PI*2*turn;
  const arc = Math.abs(sweep)*r, total = run + arc + out;
  if (run < 0 || out < 0) throw new Error('def.hybrid.widen: the arc does not fit');
  const place = s => {
    if (s < run) return [PX[a] + TX[a]*s, PZ[a] + TZ[a]*s];
    if (s > run + arc) return [PX[b] - TX[b]*(total-s), PZ[b] - TZ[b]*(total-s)];
    const t = (s-run)/r*turn, c = Math.cos(t), k = Math.sin(t), ux = TZ[a]*r*turn, uz = -TX[a]*r*turn;
    return [cx + ux*c - uz*k, cz + ux*k + uz*c];
  };
  const old = (b-a)*seg, keep = old/3, parts = Math.round(total/seg);
  const pts = [], at = [];
  for (let i = 0; i <= a; i++) { pts.push([PX[i], PZ[i]]); at.push(i); }
  for (let k = 1; k < parts; k++) {
    // Average over 24 m so the bend eases in and out instead of starting at once.
    const s = total*k/parts, w = Math.min(12, s, total-s);
    let x = 0, z = 0;
    for (let j = -4; j <= 4; j++) { const p = place(s + w*j/4); x += p[0]/9; z += p[1]/9; }
    pts.push([x, z]);
    const m = s < keep ? s : s > total-keep ? old-(total-s) : keep + (s-keep)*(old-2*keep)/(total-2*keep);
    at.push(a + m/seg);
  }
  for (let i = b; i < n; i++) { pts.push([PX[i], PZ[i]]); at.push(i); }
  const route = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  route.arcLengthDivisions = pts.length*4;
  const len = route.getLength(), count = Math.round(len/seg);
  const next = {len, n:count, seg:len/count, PX:[], PZ:[], TX:[], TZ:[], NX:[], NZ:[], H:[],
    loose:new Float32Array(count), widthMix:new Float32Array(count), dirt:new Uint8Array(count), was:{n, seg, at:[]}};
  for (let i = 0; i < count; i++) {
    const u = route.getUtoTmapping(i/count), p = route.getPoint(u), t = route.getTangent(u);
    const j = Math.floor(u*pts.length), o = lerp(at[j], at[j+1] ?? n, u*pts.length-j), k = Math.floor(o);
    const sample = v => lerp(v[k], v[(k+1)%n], o-k);
    next.PX.push(p.x); next.PZ.push(p.z);
    next.TX.push(t.x); next.TZ.push(t.z);
    next.NX.push(t.z); next.NZ.push(-t.x);
    next.H.push(sample(T.H));
    next.loose[i] = sample(T.loose); next.widthMix[i] = sample(T.widthMix); next.dirt[i] = T.dirt[k];
    next.was.at.push(o);
  }
  const moved = i => { let k = 0; while (k+1 < count && next.was.at[k+1] <= i + .5) k++; return k; };
  next.grid = moved(T.grid);
  next.siteIndex = metres => moved(T.siteIndex(metres) % n);
  return next;
}

function computeTrack(def) {
  const pts = def.points || roundCorners(def);
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  curve.arcLengthDivisions = Math.max(4000, pts.length * 40);   // fine arc-length table, so samples stay evenly spaced
  const len = curve.getLength();
  let n = def.n || Math.round(len / 3);   // Original indices for BEND_EDITS.
  let T = { len, n, seg: len / n, PX: [], PZ: [], TX: [], TZ: [], NX: [], NZ: [], H: [] };
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), l = Math.hypot(t.x, t.z);
    T.PX.push(p.x); T.PZ.push(p.z); T.TX.push(t.x / l); T.TZ.push(t.z / l);
    T.NX.push(t.z / l); T.NZ.push(-t.x / l);
  }
  if (def.hybrid) hybridProfile(def, T);
  else if (def.levels) applyLevels(def, T);
  else buildHills(def, T);
  // Keep the spline and hill origins fixed. Rebase before finding crossings,
  // tunnels and checkpoints. New sample counts reject old, misaligned lines.
  if (def.timingLine) {
    const shift = nearSample(def, T, def.timingLine);
    for (const key of ['PX','PZ','TX','TZ','NX','NZ','H']) {
      const a = T[key];
      T[key] = a.slice(shift).concat(a.slice(0, shift));
    }
  }
  T = reviseBends(def, T);
  if (def.hybrid?.widen) T = widenTurn(T, def.hybrid.widen);
  n = T.n;
  // an elevated highway (Joshua 12-11, Skyway Loop): the whole lap is lifted onto a deck, the city ground stays at 0.
  // Part of a lap (12-13, Neon Spiral): def.levels sets the heights and highway.from/to says which part is deck.
  T.HW = new Uint8Array(n);                                   // samples on the highway deck
  if (def.highway) {
    if (def.highway.from) {
      const t0 = nearSample(def, T, def.highway.from), t1 = nearSample(def, T, def.highway.to);
      for (let s = 0; s <= ((t1 - t0) % n + n) % n; s++) T.HW[(t0 + s) % n] = 1;
      T.highway = { part: true };
    } else {
      for (let i = 0; i < n; i++) T.H[i] += def.highway.lift;
      T.HW.fill(1); T.highway = { lift: def.highway.lift };
    }
  }
  T.BR = new Uint8Array(n); T.TUN = new Uint8Array(n);      // samples on a bridge span / inside a tunnel
  if (def.cross || def.crosses || def.tunnel || def.tunnels || def.lake || def.volcano || def.viaduct) shapeLevels(def, T);
  T.climb = Math.max(...T.H) - Math.min(...T.H);
  if (def.gorge) gorgeShape(def, T);                         // Cascade Gorge: rope bridges over the river (bridge id 6)
  if (def.quarry) {                                          // the pit's rim outline, and the floor and rim heights
    const sc = def.scale || 1, floor = Math.min(...T.H);
    T.quarry = { pit: def.quarry.pit.map(([x, z]) => [x * sc, z * sc]), floor, rim: floor + def.quarry.depth };
    // every raised stretch that is not a cliffside shelf or the mine shaft hangs on the rail viaduct (bridge id 8)
    const shelf = new Uint8Array(n), wr = i => ((i % n) + n) % n;
    for (const s of def.quarry.shelves || []) {
      const a = nearSample(def, T, s.from), L = wr(nearSample(def, T, s.to) - a);
      for (let k = 0; k <= L; k++) shelf[wr(a + k)] = 1;
    }
    for (let i = 0; i < n; i++) if (!T.TUN[i] && !shelf[i] && T.H[i] - floor > 2.5) T.BR[i] = 8;
    for (const c of T.crosses || []) if (T.BR[c.up] === 8) c.id = 8;
    const first = (T.crosses && T.crosses[0] && T.crosses[0].up) || T.BR.indexOf(8);
    if (first >= 0 && T.BR[first] === 8) {
      let t0 = first, len = 0;
      while (T.BR[wr(t0 - 1)] === 8 && len < n) { t0 = wr(t0 - 1); len++; }
      len = 0; while (T.BR[wr(t0 + len + 1)] === 8 && len < n) len++;
      T.viaduct = { t0, len };
    }
  }
  // Banking: corners tilt the road a little, outside edge higher. BANK is the
  // rise per metre across the road (+ means the +N side is higher). It follows
  // how tight the bend is (up to about 4 degrees), is smoothed so it rolls
  // in and out, and stays flat around the start line.
  const raw = [];
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const c = ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg);   // 1/radius, + bends toward +N
    raw.push(def.hybrid ? lerp(clamp(-c * 3, -0.08, 0.08), clamp(-c * 22, -0.4, 0.4), T.loose[i])
      : def.bank === false ? 0 : def.rally ? clamp(-c * 22, -0.4, 0.4)   // rally: atan(0.4) = 21.8 degrees before smoothing
      : def.bankDeg ? -Math.sign(c) * 1.8 * Math.tan(def.bankDeg * Math.PI / 180) * smooth01((Math.abs(c) - 1 / 450) / (1 / 160 - 1 / 450))   // bankDeg: that bank on most bends, gentle to sharp
      : clamp(-c * 3, -0.08, 0.08));
  }
  let B = def.steep ? steepBanks(def, T) : raw;
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    for (let i = 0; i < n; i++) { let t = 0; for (let k = -8; k <= 8; k++) t += B[(i + k + n) % n]; out.push(t / 17); }
    B = out;
  }
  if (def.bankDeg) { const mx = Math.tan(def.bankDeg * Math.PI / 180); for (let i = 0; i < n; i++) B[i] = clamp(B[i], -mx, mx); }   // (raw x1.8 so short bends still reach it after smoothing)
  for (let i = 0; i < n; i++) { const from = Math.min(i, n - i); B[i] *= clamp((from - 15) / 20, 0, 1); }
  if (def.steep) {                                            // the ice cave stays flat, easing in over 12 samples either side
    const gap = new Float32Array(n).fill(1e9);
    for (let i = 0; i < n; i++) if (T.TUN[i]) gap[i] = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
      const a = i % n, b = (i + n - 1) % n, c = n - 1 - (i % n), d = (c + 1) % n;
      gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
    }
    for (let i = 0; i < n; i++) B[i] *= smooth01(gap[i] / 12);
    T.steep = true;
  }
  if (T.highway && T.highway.part) { const f = hwEase(T); for (let i = 0; i < n; i++) B[i] *= f[i]; }   // streets stay flat, the highway banks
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
  if (T.lake && T.lake.shore) plankNarrow(def, T, 9);
  if (T.viaduct) plankNarrow(def, T, 8);            // the rail viaduct is 10% narrower too
  if (T.highway && T.highway.part) {
    const f = hwEase(T), deck = def.road * PLANK_NARROW + 0.5;
    for (let i = 0; i < n; i++) T.RW[i] = lerp(def.road, deck, f[i]);
  }
  if (def.levels || def.hybrid) findOvers(T);
  if (def.shed) {                                   // avalanche sheds (Frozen Divide, 12-13): [from, to] spans in lap order
    T.SHED = new Uint8Array(n);
    for (const [a, b] of def.shed) { const t0 = nearSample(def, T, a), L = ((nearSample(def, T, b) - t0) % n + n) % n; for (let s = 0; s <= L; s++) T.SHED[(t0 + s) % n] = 1; }
  }
  if (def.rally || def.hybrid) rallyShape(def, T);
  if (def.flatDecks) levelDecks(def, T);
  if (def.tarmacDecks) paveDecks(T);
  if (def.peaks) {                                  // mountain peaks (Frozen Divide, 12-13): top = metres over the roads near the middle
    const sc = def.scale || 1;
    T.peaks = def.peaks.map(p => {
      const x = p.at[0] * sc, z = p.at[1] * sc, R = p.R * sc; let sum = 0, cnt = 0;
      for (let i = 0; i < n; i++) if (Math.hypot(T.PX[i] - x, T.PZ[i] - z) < R * 0.5) { sum += T.H[i]; cnt++; }
      const road = cnt ? sum / cnt : T.H[0];
      return { x, z, R, top: road + p.top, base: road - 18 };
    });
  }
  // def.startMove: metres to move the start line along the lap, to the middle of the longest straight
  // (Joshua 12-23). The road itself, its heights, banks and widths stay exactly where they were.
  // Move the lap origin only after generating the surfaces, widths and bridges.
  // Mirage Mile's dirt straight passes under two decks, at samples 441 and 489.
  if (def.startMove) T.grid = ((T.grid || 0) + Math.round(def.startMove / T.seg) + n) % n;
  const grid = T.grid;
  if (grid) {
    for (const a of Object.values(T)) {
      if ((Array.isArray(a) || ArrayBuffer.isView(a)) && a.length === n) {
        const original = a.slice();
        for (let i = 0; i < n; i++) a[i] = original[(i + grid) % n];
      }
    }
    // T.cross aliases the first crossing, and T.tun the first tunnel.
    for (const c of [...(T.crosses || []), ...(T.overs || [])]) {
      c.up = (c.up + n - grid) % n;
      c.lo = (c.lo + n - grid) % n;
    }
    for (const span of [T.lake, T.viaduct, ...(T.tuns || [])]) if (span?.t0 != null) span.t0 = (span.t0 + n - grid) % n;
  }
  return T;
}
// Cascade Gorge (12-14): every sample within the gorge's half width (+8 m) of the river line is rope bridge
// (BR 6). The river runs downhill from the head of the gorge: depth m under each bridge's lowest deck sample,
// sloping evenly between the bridges and on past the last one. T.gorge = { river (scaled, with y), w }.
function gorgeShape(def, T) {
  const n = T.n, sc = def.scale || 1, G = def.gorge, pts = G.river.map(([x, z]) => [x * sc, z * sc]), w = G.w * sc;
  const at = [0];                                             // distance along the river line at each point
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const nearR = (x, z) => {                                   // distance to the river line, and how far along it
    let best = 1e18, s = 0;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez;
      const t = clamp(((x - ax) * ex + (z - az) * ez) / L2, 0, 1), d = (x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2;
      if (d < best) { best = d; s = at[i] + t * Math.sqrt(L2); }
    }
    return [Math.sqrt(best), s];
  };
  const keys = [];
  for (let i = 0; i < n; i++) {
    const [d, s] = nearR(T.PX[i], T.PZ[i]);
    if (d > w + 8) continue;
    T.BR[i] = 6;
    const near = keys.find(k => Math.abs(k.s - s) < 60);
    if (near) near.y = Math.min(near.y, T.H[i]); else keys.push({ s, y: T.H[i] });
  }
  keys.sort((a, b) => a.s - b.s);
  const yAt = s => {
    if (keys.length < 2) return (keys[0] ? keys[0].y : 0) - G.depth;
    let a = keys[0], b = keys[1];
    if (s > b.s) for (let k = 1; k < keys.length; k++) { a = keys[k - 1]; b = keys[k]; if (s <= b.s) break; }
    const slope = (b.y - a.y) / (b.s - a.s);
    return a.y + slope * (s - a.s) - G.depth;
  };
  T.gorge = { river: pts.map((p, i) => [p[0], p[1], yAt(at[i])]), at, w };
}
// Steep banks (Twin Bowls, 12-13): every sample in a bend takes the bank (degrees, the corner's 4th number) of the
// nearest corner, outside edge up, so a bowl holds its full angle the whole way round. Smoothed below like the rest.
function steepBanks(def, T) {
  const n = T.n, sc = def.scale || 1, out = [];
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const c = ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg);
    if (Math.abs(c) < 1 / 300) { out.push(0); continue; }
    let best = 1e18, deg = 0;
    for (const C of def.corners) { const d = (T.PX[i] - C[0] * sc) ** 2 + (T.PZ[i] - C[1] * sc) ** 2; if (d < best) { best = d; deg = C[3] || 0; } }
    out.push(-Math.sign(c) * Math.tan(deg * Math.PI / 180));
  }
  return out;
}
// Road heights from keyframes (Neon Spiral, 12-13): def.levels = [[x, z, height], ...] in lap order from the start
// line. Each keyframe is the first sample (after the one before) that passes within 12 m of its point, so a
// point the road passes twice (a crossing) can be listed twice with two heights. Heights ease between keyframes.
function applyLevels(def, T) {
  const n = T.n, sc = def.scale || 1, keys = [];
  let from = 0;
  for (const [x, z, h] of def.levels) {
    const d2 = i => (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2;
    let k = -1;
    for (let s = 0; s < n && k < 0; s++) {
      const i = (from + s) % n;
      if (d2(i) < 144) { k = i; for (let t = 1; t < 20; t++) if (d2((i + t) % n) < d2(k)) k = (i + t) % n; }
    }
    if (k < 0) throw new Error('def.levels point is not on the road: ' + x + ', ' + z);
    keys.push([k, h]); from = (k + 5) % n;
  }
  for (let a = 0; a < keys.length; a++) {
    const [k0, h0] = keys[a], [k1, h1] = keys[(a + 1) % keys.length], L = ((k1 - k0) % n + n) % n || n;
    for (let s = 0; s < L; s++) T.H[(k0 + s) % n] = h0 + (h1 - h0) * (0.5 - 0.5 * Math.cos(Math.PI * s / L));
  }
}
function nearSample(def, T, [x, z]) {
  const sc = def.scale || 1; let b = 1e18, bi = 0;
  for (let i = 0; i < T.n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
  return bi;
}
// 1 on the highway, easing to 0 over PLANK_EASE m of street either side (width and banking follow it)
function hwEase(T) {
  const n = T.n, gap = new Float32Array(n).fill(1e9);
  for (let i = 0; i < n; i++) if (T.HW[i]) gap[i] = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
    const a = i % n, b = (i + n - 1) % n, c = n - 1 - (i % n), d = (c + 1) % n;
    gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
  }
  return Float32Array.from(gap, g => 1 - smooth01(g * T.seg / PLANK_EASE));
}
// Where a road on levels passes over another (12-13): T.overs = [{ up, lo }] (the higher and the lower sample),
// and T.TOP marks 50 m of the upper road either side, so the minimaps can draw it on top.
function findOvers(T) {
  const n = T.n, apart = d => Math.min(((d % n) + n) % n, n - ((d % n) + n) % n);
  T.overs = []; T.TOP = new Uint8Array(n);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (apart(j - i) < 60 / T.seg || Math.abs(T.H[i] - T.H[j]) < 4) continue;
    if ((T.PX[i] - T.PX[j]) ** 2 + (T.PZ[i] - T.PZ[j]) ** 2 > 36) continue;
    const up = T.H[i] > T.H[j] ? i : j, lo = up === i ? j : i;
    if (T.overs.some(o => apart(o.up - up) < 30 && apart(o.lo - lo) < 30)) continue;
    T.overs.push({ up, lo });
  }
  const span = Math.round(50 / T.seg);
  for (const o of T.overs) for (let k = -span; k <= span; k++) T.TOP[(o.up + k + n) % n] = 1;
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
// Rally and hybrid dirt sections hold a random width for
// 150-250 m, then blends to the next over 40-60 m; the start straight stays at 100%.
function rallyShape(def, T) {
  const n = T.n, {n: laid, seg} = T.was || T, R = seededRng((def.rally ? def.rally.seed : def.hybrid.length) * 7 + 3);
  let factor = new Float32Array(laid);
  let i = 0, f = 1, first = true;
  while (i < laid) {
    const hold = Math.round((first ? 120 : 150 + R() * 100) / seg), blend = Math.round((40 + R() * 20) / seg);
    let next = f;
    while (Math.abs(next - f) < 0.08) next = 0.8 + R() * 0.4;
    if (i + hold + blend >= laid - Math.round(100 / seg)) next = 1;         // come back to 100% before the start line
    for (let k = 0; k < hold && i < laid; k++, i++) factor[i] = f;
    for (let k = 0; k < blend && i < laid; k++, i++) factor[i] = lerp(f, next, smooth01(k / blend));
    f = next; first = false;
  }
  if (T.was) factor = Float32Array.from(T.was.at, o => lerp(factor[Math.floor(o)], factor[Math.ceil(o) % laid], o % 1));
  const blend = new Float32Array(n).fill(1);
  // Bridge parapets and gallery walls are built at a fixed width.
  for (let j = 0; j < n; j++) if (T.BR[j] || (T.SHED && T.SHED[j])) {
    for (let d = -14; d <= 14; d++) {
      const k = (j + d + n) % n;
      blend[k] = Math.min(blend[k], Math.abs(d) / 14);
    }
  }
  // Fade the apron out at fixed decks and asphalt. Soften rapid left/right
  // reversals without changing centreline elevations or sustained banks.
  T.apron = new Float32Array(n);
  const bank = T.BANK.slice();
  for (let k = 0; k < n; k++) {
    const dirt = T.widthMix ? T.widthMix[k] : 1;
    const mix = smooth01(blend[k]) * dirt;
    T.apron[k] = mix;
    let mean = 0;
    for (let j = -10; j <= 10; j++) mean += bank[(k + n + j) % n] / 21;
    T.BANK[k] = lerp(bank[k], mean, mix * .65);
    // Add 2 m per side, including fixed-width dirt decks. Taper inside hybrid dirt only.
    T.RW[k] = def.road * lerp(1, factor[k], mix) + 2 * dirt;
  }
}
// def.tarmacDecks (Corkscrew Ridge and Manta Ray, Joshua 12-23): the bridges of a rally stage are tarmac.
// The same T.dirt and T.loose as a hybrid: grip blends over 14 m around each end of the deck.
function paveDecks(T) {
  const n = T.n;
  T.loose = new Float32Array(n).fill(1);
  T.dirt = Uint8Array.from(T.BR, (b, i) => b && T.BR[(i + 1) % n] ? 0 : 1);
  for (let a = 0; a < n; a++) if (T.BR[a] && !T.BR[(a + n - 1) % n]) {
    let len = 0; while (T.BR[(a + len + 1) % n]) len++;
    for (let s = -5; s <= len + 5; s++) {
      const k = (a + s + n) % n;
      T.loose[k] = Math.min(T.loose[k], smooth01((Math.max(-s, s - len) * T.seg + 7) / 14));
    }
  }
}
// def.flatDecks: no banking on any bridge. The bank eases out and back in over that many metres
// of road either side. Runs after rallyShape, whose smoothing would tilt the deck ends again.
function levelDecks(def, T) {
  const n = T.n, reach = Math.ceil(def.flatDecks / T.seg), keep = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) if (T.BR[i]) for (let d = -reach; d <= reach; d++) {
    const k = (i + d + n) % n;
    keep[k] = Math.min(keep[k], smooth01(Math.abs(d) * T.seg / def.flatDecks));
  }
  for (let i = 0; i < n; i++) T.BANK[i] *= keep[i];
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
    // Ease the descent where the inside edges have much less distance to drop.
    const mid = nearSample(def, T, v.chicane);
    for (let i = 0; i < n; i++) {
      const distance = Math.abs(i - mid) * T.seg;
      if (distance < 220) T.H[i] = lerp(T.H[i], T.H[mid], 0.75 * smooth01(1 - distance / 220));
    }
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
  // def.tunnels (12-13, Frozen Divide): several tunnels, each { from, to, dip, style, hill } (hill = the
  // height of a small mound over a short underpass, e.g. where a loop's upper road crosses over the ice)
  const tunDefs = def.tunnels || (def.tunnel ? [def.tunnel] : []);
  if (tunDefs.length) T.tuns = [];
  for (const td of tunDefs) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(td.from), len = wr(near(td.to) - t0);
    for (let s = 0; s <= len; s++) T.TUN[wr(t0 + s)] = 1;
    const dip = td.dip || 0, ramp = Math.round(110 / T.seg);
    for (let s = -ramp; s <= len + ramp; s++) {
      const f = s < 0 ? 1 + s / ramp : s > len ? 1 - (s - len) / ramp : 1;
      T.H[wr(t0 + s)] -= dip * (0.5 - 0.5 * Math.cos(Math.PI * f));
    }
    T.tuns.push({ t0, len, style: td.style || '', hill: td.hill || 0, peak: td.peak != null ? td.peak : -1 });
  }
  if (tunDefs.length) T.tun = T.tuns[0];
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
    T.lake = { t0, len, y: lowDeck - (def.lake.depth || 6), ice: !!def.lake.ice, w: def.lake.w || 0, gorge: !!def.lake.depth, canyon: def.lake.canyon || 0 };   // depth: a deep icy gorge (Frozen Divide)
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
  if (def.rally) {
    const theme = TRACKS.find(t => t.id === def.rally.theme).theme;
    def.theme = { ...theme, rally: { dirt: def.rally.dirt, rut: 'rgba(43,30,23,0.3)', light: 'rgba(255,220,174,0.16)' } };
  }
  if (def.hybrid) def.theme = TRACKS.find(t => t.id === def.hybrid.base).theme;
  def.data = computeTrack(def);
});
