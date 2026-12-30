// ---------------------------------------------------------------- spoilers (12-24)
// Joshua 12-24: a Garage look called Spoiler. Every car offers Default (its own, exclusive to it), None, or one of
// these. Each is shaped for the car that wears it: where it may stand comes from SPOILER_AT, and its feet are cut
// to the car's own surface, so nothing floats or sinks in. No dorsal fins, and nothing a car already has.
// The parts of a car's own spoiler are marked with P.spoiler(...) in car-designs.js, so they can come off.
// Prices are in CREDIT_LOOKS (career.js). Car space: x across, y up, z forward, in metres.
// zf..zr: the part of the deck or roof a spoiler may stand on; w: half the width there; h: height scale
const SPOILER_AT = {
  minos: { zf: -1.72, zr: -1.94, w: .74 }, kuruma: { zf: -1.69, zr: -1.994, w: .79 }, drifter: { zf: -1.64, zr: -2.02, w: .86 }, raijin: { zf: -1.52, zr: -2.0, w: .86 },
  mallardo: { zf: -1.62, zr: -2.04, w: .88 }, zeno: { zf: -1.6, zr: -2.08, w: .88 }, donza: { zf: -1.72, zr: -2.12, w: .88 }, volta: { zf: -1.6, zr: -2.0, w: .88 },
  oasis: { zf: 0.02, zr: -.63, w: .6, h: .55, kind: 'cage' }, dune: { zf: -1.35, zr: -1.78, w: .84, h: .6, kind: 'roof' }, rally: { zf: -1.02, zr: -1.41, w: .74, h: .7, kind: 'roof' },
  scorpion: { zf: -1.62, zr: -1.79, w: .8, h: .6, kind: 'roof' }, buck: { zf: -1.58, zr: -1.97, w: .8 }, gt: { zf: -1.66, zr: -2.08, w: .84 }, eagle: { zf: -1.74, zr: -2.08, w: .88 },
  rocket: { zf: -1.55, zr: -2.02, w: .88 }, dyna: { zf: -1.45, zr: -1.89, w: .83, kind: 'bed' }, watta: { zf: -.98, zr: -1.29, w: .74, h: .7, kind: 'roof' },
  ampera: { zf: -1.52, zr: -1.88, w: .78 }, omega: { zf: -1.6, zr: -2.06, w: .84, kind: 'pods' }
};
// Retro Fins on the cars that need their own spot: [x, front, back, height]. Scorpion: outside the roof rack;
// Mesa and Watta: on the shoulders beside the rear glass
const SPOILER_FINS = { minos: [.785, -1.3, -1.92, .32], scorpion: [.83, -.95, -1.78, .26], rally: [.875, -1.12, -1.9, .3], watta: [.855, -1.05, -1.76, .28], dune: [.83, -.95, -1.79, .26] };
const spoilerSpots = {};
function spoilerSpot(design) {
  if (spoilerSpots[design]) return spoilerSpots[design];
  const g = carShell(design, true), c = Object.assign({ h: 1, kind: 'deck', id: design, wide: g.body.max.x }, SPOILER_AT[design]);
  const top = [g.paint, g.glass, g.detail, g.parts.trim], seen = {};
  // the car's own surface under a point (Oasis has no deck or roof: its spoilers stand on a flat panel on the cage)
  c.y = (x, z) => {
    if (c.kind === 'cage') return 1.812;
    const k = x.toFixed(3) + z.toFixed(3);
    return k in seen ? seen[k] : (seen[k] = skinHit(top, 1, 1, x, z) || 0);
  };
  c.top = Math.max(...[0, .3, .6].map(x => c.y(x * c.w / .8, c.zr + .06)));
  return spoilerSpots[design] = c;
}
// faces of a closed shape all looking outwards
function outward(geo) {
  const p = geo.attributes.position.array, ix = geo.index.array;
  let v = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  if (v < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  geo.computeVertexNormals();
}
// The tools the designs are made with. A part's colour is 'paint' (the body colour and finish), 'trim' or 'chrome'
// (those Body colours), 'neon' or 'lamp' (they shine at night), or a fixed colour.
function spoilerKit(c) {
  const parts = { paint: [], trim: [], chrome: [], detail: [], light: [] }, glows = [];
  const add = (geo, k) => {
    if (k === 'paint') parts.paint.push([geo]);
    else if (k === 'trim') parts.trim.push([geo, COL.trim]);
    else if (k === 'chrome') parts.chrome.push([geo, COL.chrome]);
    else if (k === 'neon' || k === 'lamp') parts.light.push([geo, k === 'neon' ? 0xa8fbff : 0xff2a3c]);
    else parts.detail.push([geo, k]);
    return geo;
  };
  const glow = (...p) => glows.push(p);           // soft light in the air: x, y, z, width, height
  // a skin through closed outlines ([x, y, z] points), with flat ends
  function loft(rings, k, cap = true) {
    const n = rings[0].length, p = [], ix = []; rings.forEach(r => r.forEach(q => p.push(...q)));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    if (cap) for (const e of [0, rings.length - 1]) { const o = p.length / 3, c = [0, 1, 2].map(d => rings[e].reduce((s, q) => s + q[d], 0) / n); rings[e].forEach(q => p.push(...q)); p.push(...c); for (let j = 0; j < n; j++) e ? ix.push(o + j, o + (j + 1) % n, o + n) : ix.push(o + (j + 1) % n, o + j, o + n); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); outward(geo); add(geo, k); return geo;
  }
  // wing section at x: middle of the chord at (y, z), nose lower than tail by pitch, with a small flick at the back
  const SEC = [[.5, 0], [.44, .32], [.3, .5], [.05, .52], [-.25, .4], [-.42, .42], [-.5, .5], [-.5, .2], [-.4, 0], [-.2, -.1], [.1, -.3], [.35, -.38], [.46, -.25]];
  const sec = (x, y, z, ch, th, pitch = .14) => { const cs = Math.cos(pitch), sn = Math.sin(pitch); return SEC.map(([a, b]) => { const u = a * ch, v = b * th; return [x, y + v * cs - u * sn, z + u * cs + v * sn]; }); };
  const blade = (k, half, f, n = 16) => loft(Array.from({ length: n + 1 }, (_, i) => { const x = half * (2 * i / n - 1); return sec(x, ...f(Math.abs(x) / half, x)); }), k);
  // a plate standing along the car: outline in [z, y], thickness t, at x, leaning out by lean (about y0)
  function plate(k, pts, t, x, lean = 0, y0 = 0, smooth = false) {
    const s = new THREE.Shape(); s.moveTo(...pts[0]); if (smooth) s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new THREE.Vector2(...p))); else pts.slice(1).forEach(p => s.lineTo(...p));
    const b = Math.min(.007, t * .3), geo = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
    geo.translate(0, 0, -(t - 2 * b) / 2); geo.rotateY(-Math.PI / 2); const p = geo.attributes.position;
    if (lean) { for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) - y0) * lean); geo.computeVertexNormals(); }
    geo.translate(x, 0, 0); return add(geo, k);
  }
  // the car's surface along z at x, sunk a little: a flush foot for posts and fins (front to back)
  const foot = (x, z0, z1, n = 6, sink = .02) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [z, Math.min(c.y(x - .02, z), c.y(x + .02, z), c.y(x, z)) - sink]; });
  // raked post from the deck up to (y, z), with its flat foot plate
  function post(x, y, z, k = 'trim', len = .15, t = .034, zb) { if (c.kind === 'bed') { zb = -1.862; len = .085; } if (c.id === 'minos') { zb = -1.932; len = .075; }   // Minos: on the strip behind its big rear glass
    const b = zb === undefined ? Math.max(c.zr + .1, Math.min(z + .06, c.zf - .1)) : zb;
    plate(k, [...foot(x, b + len / 2, b - len / 2), [z - len * .42, y], [z + len * .42, y]], t, x);
    const f = foot(x, b + len / 2 + .025, b - len / 2 - .025, 4, .012); plate('trim', [...f, ...f.slice().reverse().map(([a, h]) => [a, h + .026])], t + .05, x); }
  const ball = (x, y, z, r, k, sz = 1) => { const geo = new THREE.SphereGeometry(r, 16, 12); geo.scale(1, 1, sz); geo.translate(x, y, z); return add(geo, k); };
  // a round bar through the points, with round ends
  const tube = (pts, r, k, seg = 24) => {
    for (const p of [pts[0], pts[pts.length - 1]]) { const end = new THREE.SphereGeometry(r, 8, 6); end.translate(...p); add(end, k); }
    return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8), k);
  };
  return { parts, glows, add, glow, loft, sec, blade, plate, foot, post, tube, ball };
}
const spoilerSpan = c => c.kind === 'cage' ? .84 : Math.min(.94, c.w + .06), spoilerFeet = c => c.kind === 'pods' ? .74 : c.kind === 'cage' ? .5 : .46;
const spoilerZ = c => c.zr + .02;
const SPOILERS = {
  stock: { name: 'Default' }, none: { name: 'None' },
  twin: { name: 'Twin Deck', make: (c, K) => { const w = spoilerSpan(c), z = spoilerZ(c), y = c.top + .25 * c.h, y2 = y + .23 * Math.max(.75, c.h);
    for (const s of [-1, 1]) { K.post(s * spoilerFeet(c), y, z);
      K.plate('paint', [[z + .2, y - .05], [z + .2, y + .06], [z + .1, y2 + .05], [z - .18, y2 + .1], [z - .22, y2 + .04], [z - .16, y - .05]], .03, s * w); }
    K.blade('trim', w, () => [y, z, .3, .036]); K.blade('paint', w, () => [y2, z - .05, .24, .034, .2]); } },
  whale: { name: 'Whale Tail', make: (c, K) => { const roof = c.id === 'dune' ? (x, z) => Math.max(...[-.12, -.06, 0, .06, .12].map(d => c.y(x + d, z))) : c.y, w = c.kind === 'pods' ? .5 : c.kind === 'cage' ? .6 : spoilerSpan(c) - .06, n = 20, rim = [], back = c.kind === 'roof' ? .17 : .16, up = .17 * Math.max(.8, c.h), rings = [];
    for (let i = 0; i <= n; i++) { const t = 2 * i / n - 1, x = w * t, q = Math.pow(Math.abs(t), 3.2), z0 = c.zr + .3 - .06 * q - (c.id === 'minos' || c.kind === 'bed' ? .16 : c.id === 'scorpion' ? .13 : 0), z1 = c.zr - back + (back + .02) * q, y1 = c.y(x, c.zr + .04) + up * (1 - .35 * q);
      const s0 = roof(x, z0), s1 = c.y(x, c.zr + .03), bot = Math.min(s1, c.y(x, c.zr + .1)), top = [], N = 6;
      for (let k = 0; k <= N; k++) { const u = k / N, z = z0 + (z1 - z0) * u, base = s0 + (y1 - s0) * (u * u * .75 + u * .25); top.push([x, z > c.zr + .03 ? Math.max(base, roof(x, z) + .004) : base, z]); }
      rings.push([...top, [x, y1 - .05, z1 + .01], [x, bot - .025, c.zr + .02], [x, (s0 + bot) / 2 - .03, (z0 + c.zr) / 2], [x, c.y(x, z0) - .03, z0 - .02]]); rim.push([x, y1 + .004, z1 + .004]); }
    K.loft(rings, 'paint'); K.tube(rim, .026, 'trim', 60); for (const p of [rim[0], rim[n]]) K.ball(...p, .026, 'trim');
    for (let k = 0; k < 4; k++) { const u = .3 + k * .13, r = [6, 10, 14].map(i => { const R = rings[i], f = u * 6, a = Math.floor(f); return [R[a][0], R[a][1] + (R[a + 1][1] - R[a][1]) * (f - a) + .001, R[a][2] + (R[a + 1][2] - R[a][2]) * (f - a)]; }); K.tube(r, .011, 'trim', 14); } } },
  hoop: { name: 'Hoop Wing', make: (c, K) => { // one body-coloured arch: its legs grow out of the rear corners and flow into a low flat wing
    const F = SPOILER_FINS[c.id] && c.id !== 'rally' && c.id !== 'watta' ? SPOILER_FINS[c.id] : null, r = c.kind === 'roof' || c.kind === 'cage';
    const x0 = F ? F[0] : c.kind === 'cage' ? .6 : c.kind === 'pods' ? .8 : c.kind === 'bed' ? .83 : r ? c.w - .03 : c.w - .05, z0 = F ? F[1] + (r ? .1 : 0) : r ? c.zf + .06 : c.zr + .66, z1 = F ? F[2] : c.zr + .015;
    const y = c.top + .25 * Math.max(.72, c.h), zb = z1 - .1, zf = zb + (r ? .25 : .28), x1 = x0 - .07, R = .075, rings = [], N = 18;
    const M = 14, prof = Array.from({ length: 2 * M }, (_, i) => { const up = i <= M, u = up ? i / M : 2 - i / M; return [u, (up ? 1 : -1) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), 6)), .5)]; });
    // half path: up the leg, round the corner, along the wing. u runs front to back, side is the outer or inner skin
    const leg = 10, half = [];
    for (let i = 0; i <= leg; i++) { const t = i / leg; half.push(prof.map(([u, sd]) => { const g = t, e = Math.pow(1 - t, 1.7), a = z0 * e + zf * (1 - e), b = z1 * (1 - t) + zb * t, z = a + (b - a) * u, base = c.y(x0 - .01, z) - .025, yt = y - R; return [x0 + (x1 - x0) * t + sd * (.034 - .008 * t), base + (yt - base) * g, z]; })); }
    for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI / 2, cx = x1 - R, cy = y - R; half.push(prof.map(([u, sd]) => { const q = R + sd * (.026 - .006 * i / 6); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q + (u - .5) * .035 * i / 6, zf + (zb - zf) * u]; })); }
    for (let i = 1; i <= 6; i++) { const x = (x1 - R) * (1 - i / 6); half.push(prof.map(([u, sd]) => [x, y + sd * .02 + (u - .5) * .035, zf + (zb - zf) * u])); }
    const other = half.slice(0, -1).reverse().map(q => q.map(([x, yy, z]) => [-x, yy, z]));
    K.loft([...half, ...other], 'paint'); } },
  light: { name: 'Light Blade', make: (c, K) => { const w = spoilerSpan(c), z = spoilerZ(c), y = c.top + .24 * c.h, f = a => y + .05 * a * a;
    for (const s of [-1, 1]) K.post(s * spoilerFeet(c), y + .02, z, 'trim', .11, .026);
    K.blade('trim', w, a => [f(a), z, .2 - .06 * a, .03, .1]);
    const at = (dz, dy) => Array.from({ length: 13 }, (_, i) => { const t = i / 6 - 1; return [t * w * .985, f(Math.abs(t)) + dy, z + dz + .03 * Math.abs(t) * Math.sign(-dz)]; });
    K.tube(at(-.105, .018), .021, 'neon', 40); K.tube(at(.1, -.016), .012, 'neon', 40);
    for (const x of [-.6, -.2, .2, .6]) K.glow(x * w, y + .03, z - .13, .7, .35); } },
  bat: { name: 'Bat Wing', make: (c, K) => { const w = spoilerSpan(c), z = spoilerZ(c) + .1, y = (c.kind === 'pods' ? c.y(0, c.zr) + .14 : c.top) + .16 * c.h, n = 72, ribs = [0, .34, .67, 1], rise = a => y + .3 * Math.max(.7, c.h) * Math.pow(a, 1.35);
    const lead = a => z + .08 - .2 * a, trail = a => { const i = Math.min(2, Math.floor(a * 3)), u = a * 3 - i; return z - .27 - .05 * a + (.13 - .02 * i) * Math.sin(Math.PI * u); };
    K.loft(Array.from({ length: n + 1 }, (_, i) => { const x = w * (2 * i / n - 1), a = Math.abs(x) / w, l = lead(a), t = trail(a), h = rise(a), k = [[l, 0], [l - .02, .013], [(l + t) / 2, .02], [t, .012], [t, 0], [(l + t) / 2, -.008]]; return k.map(([zz, d]) => [x, h + d + (l - zz) * .16, zz]); }), 0x3a2a63);
    for (const a of ribs) for (const s of a ? [-1, 1] : [1]) { const l = lead(a), t = trail(a) - .02; K.tube([0, .5, 1].map(u => { const zz = l + (t - l) * u; return [s * a * w * .995, rise(a) + .012 + (l - zz) * .16, zz]; }), .014, 'trim', 10); }
    for (const s of [-1, 1]) { K.tube(Array.from({ length: 9 }, (_, i) => { const a = i / 8; return [s * a * w, rise(a) + .008, lead(a)]; }), .018, 'trim', 24); K.post(s * .3, rise(.3 / w) + .012, z - .06, 'trim', .13); } } },
  gull: { name: 'Gull Wing', make: (c, K) => { const w = spoilerSpan(c), z = spoilerZ(c), y = (c.kind === 'pods' ? c.y(0, c.zr) + .1 : c.top) + (c.kind === 'roof' ? .16 : .13) * c.h + (c.kind === 'roof' ? .02 : 0), f = a => y + .17 * Math.max(.6, c.h) * Math.pow(a, 1.15), q = c.kind === 'cage' ? .3 : .16;
    for (const s of [-1, 1]) K.post(s * q, f(q / w) - .008, z, 'trim', .17, .04);
    K.blade('paint', w, a => [f(a), z - .1 * a, .33 - .13 * a, .042], 32);
    for (const s of [-1, 1]) K.plate('trim', [[z + .02, f(1) - .02], [z - .21, f(1) - .02], [z - .25, f(1) + .13], [z - .15, f(1) + .13]], .024, s * w, s * .25, f(1)); } },
  fins: { name: 'Retro Fins', make: (c, K) => { const F = SPOILER_FINS[c.id] || [], r = c.kind === 'roof' || c.kind === 'cage', x = F[0] || (c.kind === 'cage' ? .56 : c.kind === 'pods' ? .78 : c.kind === 'bed' ? .83 : c.w - .07), z0 = F[1] || (r ? c.zf + .1 : c.id === 'minos' ? -1.3 : c.zr + .72), z1 = F[2] || c.zr + .02, H = F[3] || (r ? .24 : .32);
    for (const s of [-1, 1]) { const f = K.foot(s * x, z0, z1, 22), yb = f[22][1]; const n = 8, top = Array.from({ length: n }, (_, i) => { const u = 1 - i / n, z = z0 + (z1 - z0) * u; return [z - .1 * u, c.y(s * x, z) + H * Math.pow(u, 1.5) - .01]; });
      K.plate('paint', [...f, [z1 - .02, yb + .06], ...top], .07, s * x, s * .16, yb); const lx = s * x + s * .16 * H * .45;
      for (const [d, k] of [[.42, .036], [.62, .03]]) { K.ball(s * x + s * .16 * H * d, yb + H * d, z1 - .02 - .1 * d, k, 'lamp', 1.7); } } } },
  drag: { name: 'Drag Wing', make: (c, K) => { const w = c.kind === 'pods' ? .5 : Math.min(.9, c.w + .02), n = 14, z0 = c.zr + (c.id === 'minos' ? .06 : c.kind === 'bed' ? .14 : c.id === 'scorpion' ? .14 : .2), z1 = c.zr - .24, up = .36 * Math.max(.7, c.h), rings = [], ye = c.y(0, c.zr + .05) + up;
    for (let i = 0; i <= n; i++) { const x = w * (2 * i / n - 1), y0 = c.y(x, z0); rings.push([[x, y0 - .015, z0 + .02], [x, y0 + .022, z0 + .0], [x, (y0 + ye) / 2 + .022, (z0 + z1) / 2 + .02], [x, ye + .012, z1], [x, ye + .06, z1 - .012], [x, ye + .056, z1 - .032], [x, ye - .012, z1 - .024], [x, (y0 + ye) / 2 - .02, (z0 + z1) / 2]]); }
    K.loft(rings, 'paint'); K.blade('trim', w, () => [ye + .058, z1 - .02, .05, .03, .5], 4);
    for (const s of [-1, 1]) { const f = K.foot(s * (w - .01), z0 + .06, c.zr + .01, 6); K.plate('trim', [...f, [z1 + .03, ye - up * .42], [z1 - .07, ye - .02], [z1 - .05, ye + .1], [z1 + .06, ye + .09]], .024, s * (w + .004)); }
    for (const x of [-.3, .3]) if (x < w) K.tube([[x, c.y(x, c.zr + .015) - .015, c.zr + .015], [x, ye - .03, z1 - .0]], .015, 'chrome', 2); } },
  surf: { name: 'Surfboard', make: (c, K) => { const w = c.kind === 'cage' ? .9 : Math.min(.98, c.wide + .05), z = spoilerZ(c) + .02, y = c.top + .27 * c.h, n = 48, half = t => .19 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.5)), .62) * (1 - .12 * t), lift = t => y + .1 * Math.pow(Math.abs(t), 4);
    const ring = (t, k, up) => Array.from({ length: 16 }, (_, j) => { const a = j / 16 * 2 * Math.PI, s = Math.sin(a); return [w * t, lift(t) + up + .026 * Math.min(1, half(t) / .08) * Math.sign(s) * Math.pow(Math.abs(s), .6), z + Math.max(.004, half(t) * k) * Math.cos(a)]; });
    const ts = Array.from({ length: n + 1 }, (_, i) => Math.sin((i / n - .5) * Math.PI)); K.loft(ts.map(t => ring(t, 1, 0)), 0xfff4d8);
    const band = (a, b, k, wd = 1.012) => K.loft(Array.from({ length: 9 }, (_, i) => { const t = a + (b - a) * i / 8; return ring(t, wd, 0).map(([x, yy, zz]) => [x, lift(t) + (yy - lift(t)) * 1.09, zz]); }), k);
    band(-.62, -.42, 0xff5a4a); band(-.4, -.33, 0xffc23a); band(.33, .4, 0xffc23a); band(.42, .62, 0xff5a4a); K.loft(ts.map(t => ring(t * .97, .06, 0).map(([x, yy, zz]) => [x, lift(t) + (yy - lift(t)) * 1.1, zz])), 0x1fa7b8);
    for (const s of [-1, 1]) K.post(s * spoilerFeet(c), y - .004, z, 'trim', .15); K.plate(0x1fa7b8, [[z + .06, y - .02], [z - .05, y - .02], [z - .1, y - .14], [z - .05, y - .13]], .016, -.78); } }
};
// one design's shapes for one car, made the first time they are needed
function spoilerGeo(design, id) {
  const g = designGeo[design], all = g.spoilers || (g.spoilers = {});
  if (all[id]) return all[id];
  const c = spoilerSpot(design), K = spoilerKit(c);
  if (c.kind === 'cage') K.loft([-.66, .66].map(x => [[x, 1.77, .08], [x, 1.812, .08], [x, 1.812, -.68], [x, 1.77, -.68]]), 'trim');
  SPOILERS[id].make(c, K);
  const { paint, ...rest } = K.parts, geo = { glows: K.glows };
  if (paint.length) geo.paint = mergeGeos(paint);
  for (const k in rest) if (rest[k].length) geo[k] = mergeColoured(rest[k]);
  return (all[id] = geo);
}
const spoilerGlow = new THREE.SpriteMaterial({ map: softDot, color: 0x3ff2ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
// does this car come with a spoiler of its own?
const hasStockSpoiler = design => !!designGeo[design].plain;
// the body-coloured part of the spoiler a car wears, for vinyls and stripes to run over
const spoilerPaint = m => { const s = SPOILERS[m.spoilerOn].make && spoilerGeo(m.design, m.spoilerOn); return s && s.paint ? s : null; };
// put a spoiler on a car model: 'stock' (its own), 'none', or one of SPOILERS
function applySpoiler(m, id) {
  if (!SPOILERS[id]) id = 'stock';
  if (m.spoilerOn === id) return;
  const g = carShell(m.design, id !== 'stock');
  m.spoilerOn = id;
  for (const k in m.skin) m.skin[k].geometry = g[k] || g.parts[k];
  if (m.spoiler) { m.chassis.remove(m.spoiler); m.spoiler = null; }
  if (!SPOILERS[id].make) return;
  const s = spoilerGeo(m.design, id), mats = { paint: m.paint, trim: m.parts.trim, chrome: m.parts.chrome, detail: detailMat, light: lightMat };
  m.spoiler = new THREE.Group();
  for (const k in mats) if (s[k]) { const o = new THREE.Mesh(s[k], mats[k]); o.castShadow = true; m.spoiler.add(o); }
  for (const [x, y, z, w, h] of s.glows) { const o = new THREE.Sprite(spoilerGlow); o.position.set(x, y, z); o.scale.set(w, h, 1); m.spoiler.add(o); }
  m.chassis.add(m.spoiler);
}
