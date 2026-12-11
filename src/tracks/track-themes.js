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
