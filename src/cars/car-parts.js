// Each design is built from side profiles (extruded across the car, with
// rounded edges and cut-out wheel arches) plus small detail parts. Parts are
// merged by material, so a car is still only a handful of draw calls:
// paint, glass, details (vertex coloured), lamps, and four wheels.
const COL = { trim: 0x2a2238, carbon: 0x17151d, chrome: 0xc9ccd6, rubber: 0x141219, grille: 0x0d0b12,
              plate: 0xeeeae0, amber: 0xffa53a, white: 0xf4ecdc, lamp: 0xfff2b0, red: 0xff2a3c, lens: 0x3a3442 };
const glassMat = new THREE.MeshPhongMaterial({ color: 0x1a2030, specular: 0x8899aa, shininess: 90 });
const detailMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tyreMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const shadowGeo = new THREE.PlaneGeometry(4.2, 6.4);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: softDot, opacity: 0.5, transparent: true, depthWrite: false });
// Night headlights: a soft warm pool on the road ahead (additive, so it only
// brightens). Yours is brighter than the rivals'.
const beamTex = canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  for (const cx of [w * 0.38, w * 0.62]) {         // two soft oval pools, brightest a few metres ahead
    g.save(); g.translate(cx, h * 0.62); g.scale(1, 2.4);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.34);
    gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * 0.34, 0, Math.PI * 2); g.fill(); g.restore();
  }
});
// Twin beams widen with distance. Plane UVs put the bumper at the bottom.
let sunsetBeam;
function sunsetHeadlights() {
  if (sunsetBeam) return sunsetBeam;
  return sunsetBeam = canvasTexture(128,256,(g,w,h) => {
    const pixels = g.createImageData(w,h);
    for (let y=0; y<h; y++) {
      const t = 1-y/(h-1), spread = .56+2.15*t;
      const fade = smooth01(Math.min(1,t*8)) * (1-smooth01(t));
      for (let x=0; x<w; x++) {
        const lateral = Math.abs((x/(w-1)-.5)*12);
        const a = (lateral-.78-.42*t)/spread, b = (lateral+.78+.42*t)/spread;
        const light = 205 * fade * (Math.exp(-a*a)+Math.exp(-b*b)) * (1-smooth01(lateral/6));
        const i = (y*w+x)*4;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = light;
        pixels.data[i+3] = 255;
      }
    }
    g.putImageData(pixels,0,0);
  });
}
const beamGeo = new THREE.PlaneGeometry(7, 18);
const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd896, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending,
                                              depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
// sun shadow (offset away from the sun every frame) and dark patches under the tyres
const castMat = new THREE.MeshBasicMaterial({ color: 0x0a0414, alphaMap: softDot, opacity: 0.32, transparent: true, depthWrite: false });
const contactMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: softDot, opacity: 0.7, transparent: true, depthWrite: false });
const contactGeos = {};
function contactGeo(x, z, r) {
  const key = [x, z, r].map(v => v.toFixed(2)).join();
  if (contactGeos[key]) return contactGeos[key];
  const pos = [], uv = [], idx = [], hw = 0.42, hl = Math.max(0.55, r * 1.35);
  for (const zz of [z, -z]) for (const xx of [-x, x]) {
    const a = pos.length / 3;
    pos.push(xx - hw, 0, zz - hl, xx + hw, 0, zz - hl, xx + hw, 0, zz + hl, xx - hw, 0, zz + hl);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(a, a + 2, a + 1, a, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return (contactGeos[key] = g);
}

// a side profile [[z, y], ...] extruded across the car to the given width, centred on x
function profileGeo(pts, width, bevel, x) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  const b = bevel || 0, depth = Math.max(0.005, width - 2 * b);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2 + (x || 0), 0, 0);
  return g;
}
// Joshua (12-12): wheels 10% smaller across and tyres 20% narrower on every car. A
// design writes its wheel as before; R goes through WHEEL_SIZE and P.wheel through
// wheelSpec(), which keeps the outer tyre face where it was (rims stay nearly flush).
const WHEEL_SIZE = 0.9, TYRE_WIDTH = 0.8;
function wheelSpec(w) { w.x += w.w * (1 - TYRE_WIDTH) / 2; w.w *= TYRE_WIDTH; return w; }
// Chaikin corner cutting on an open side-profile line (ends kept): rounds the body in
// the side view only, crisp across the car (Joshua 12-12: two axes, never three)
function smoothLine(pts, n) {
  for (let it = 0; it < n; it++) {
    const out = [pts[0]];
    for (let k = 0; k + 1 < pts.length; k++) {
      const [z0, y0] = pts[k], [z1, y1] = pts[k + 1];
      if (k > 0) out.push([0.75 * z0 + 0.25 * z1, 0.75 * y0 + 0.25 * y1]);
      if (k + 2 < pts.length) out.push([0.25 * z0 + 0.75 * z1, 0.25 * y0 + 0.75 * y1]);
    }
    out.push(pts[pts.length - 1]); pts = out;
  }
  return pts;
}
// a thin panel lying along the line (z1,y1)-(z2,y2) of the side view, pushed
// `out` metres away from the car along that line's normal
function slabGeo(z1, y1, z2, y2, width, thick, out, x) {
  const len = Math.hypot(z2 - z1, y2 - y1), ang = Math.atan2(y2 - y1, z2 - z1);
  const g = new THREE.BoxGeometry(width, thick, len);
  g.rotateX(-ang);
  // normal pointing up/out of the slope
  let nz = -(y2 - y1) / len, ny = (z2 - z1) / len;
  if (ny < 0) { nz = -nz; ny = -ny; }
  g.translate(x || 0, (y1 + y2) / 2 + ny * (out || 0), (z1 + z2) / 2 + nz * (out || 0));
  return g;
}
const boxGeo = (w, h, l, x, y, z, rx) => { const g = new THREE.BoxGeometry(w, h, l); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
// a cylinder along 'x', 'y' or 'z'
function cylGeo(r, len, x, y, z, axis, seg) {
  const g = new THREE.CylinderGeometry(r, r, len, seg || 12);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
}
// a strip that follows a top line (for racing stripes), sitting just above it
function stripGeo(line, lift, thick, width, x) {
  const pts = line.map(([z, y]) => [z, y + lift]).concat(line.slice().reverse().map(([z, y]) => [z, y + lift - thick]));
  return profileGeo(pts, width, 0, x);
}
function mergeColoured(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, hex] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    c.setHex(hex);
    const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
// a wheel: tyre, dark rim barrel, spokes and lip on both faces, centre cap
// A wheel is two meshes: the tyre (fixed colours) and the rim (can be
// recoloured). Rim styles: stock (the car's own spokes) and eight designs Joshua picked
// from the 12-01 mockups (Turbine, Dish and Mesh removed: Turbine's twisted spokes stuck out; Joshua disliked Mesh).
// Every design lies flat on the rim face, inside the tyre wall.
const RIM_STYLES = { stock: null, split: { n: 0 }, six: { n: 0 }, dial: { n: 0 }, threepiece: { n: 0 },
  lattice: { n: 0 }, rally: { n: 0 }, spiral: { n: 0 }, starmesh: { n: 0 },
  tenspoke: { n: 0 }, twinblade: { n: 0 }, yspoke: { n: 0 }, fan: { n: 0 }, monoblock: { n: 0 }, aero: { n: 0 } };   // 12-12: six smooth, tapered designs
const RIM_NAMES = { stock: 'Stock', split: 'Split Five', six: 'Six Sport', dial: 'Dial', threepiece: 'Three-Piece',
  lattice: 'Lattice', rally: 'Rally Three', spiral: 'Spiral', starmesh: 'Star Mesh',
  tenspoke: 'Ten Spoke', twinblade: 'Twin Blade', yspoke: 'Y-Spoke', fan: 'Turbo Fan', monoblock: 'Monoblock', aero: 'Aero Swirl' };
// builders for the new designs: push [geometry, colour] parts onto one face at x = fx (side = -1/+1)
const RIM_BUILD = (() => {
  const TAU = Math.PI * 2, DARK = 0x16131b, BOLT = 0x8f949e;
  const spoke = (fx, a, r0, r1, wd, th = 0.02, off = 0) => {
    const g = new THREE.BoxGeometry(th, r1 - r0, wd); g.translate(0, (r0 + r1) / 2, off); g.rotateX(a); g.translate(fx, 0, 0); return g; };
  const seg = (fx, r0, a0, r1, a1, wd, th = 0.02) => {      // a bar between two polar points, so bent spokes join up
    const y0 = Math.cos(a0) * r0, z0 = Math.sin(a0) * r0, y1 = Math.cos(a1) * r1, z1 = Math.sin(a1) * r1;
    const g = new THREE.BoxGeometry(th, Math.hypot(y1 - y0, z1 - z0) + wd * 0.6, wd);
    g.rotateX(Math.atan2(z1 - z0, y1 - y0)); g.translate(fx, (y0 + y1) / 2, (z0 + z1) / 2); return g; };
  const disc = (fx, rad, th, segs = 28) => new THREE.CylinderGeometry(rad, rad, th, segs).rotateZ(Math.PI / 2).translate(fx, 0, 0);
  // 12-12 (Joshua: stylish, not blocky): a flat part from a polar outline ([fraction of r, angle] points),
  // smoothed with a spline and extruded with soft bevelled edges, lying on the rim face at x = fx
  const blade = (fx, pts, r, th = 0.014) => {
    const v = pts.map(([q, a]) => new THREE.Vector2(-Math.sin(a) * q * r, Math.cos(a) * q * r));
    const sh = new THREE.Shape(); sh.moveTo(v[0].x, v[0].y); sh.splineThru(v.slice(1).concat([v[0]]));
    const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.0025, bevelSegments: 2, curveSegments: 6 });
    g.deleteAttribute('uv'); g.rotateY(Math.PI / 2); g.translate(fx - th / 2, 0, 0); return g; };
  const cap = (fx, side, r, col, out) => out.push([new THREE.CylinderGeometry(r * 0.2, r * 0.24, 0.024, 24).rotateZ(-side * Math.PI / 2).translate(fx + side * 0.006, 0, 0), col]);
  return {
    split(fx, side, r, out, col) { for (let k = 0; k < 5; k++) for (const s of [-1, 1]) out.push([spoke(fx, k * TAU / 5, r * 0.14, r * 0.66, 0.028, 0.02, s * 0.022), col]); },
    six(fx, side, r, out, col) { for (let k = 0; k < 6; k++) { const a = k * TAU / 6; out.push([spoke(fx, a, r * 0.14, r * 0.4, 0.08), col], [spoke(fx, a, r * 0.38, r * 0.66, 0.055), col]); } },
    dial(fx, side, r, out, col) {
      out.push([disc(fx - side * 0.004, r * 0.66, 0.012), col]);
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + 0.2, h = disc(fx + side * 0.004, r * 0.085, 0.006, 14); h.translate(0, Math.cos(a) * r * 0.43, Math.sin(a) * r * 0.43); out.push([h, DARK]); } },
    threepiece(fx, side, r, out, col) {
      out.push([new THREE.RingGeometry(r * 0.5, r * 0.66, 32).rotateY(side * Math.PI / 2).translate(fx + side * 0.005, 0, 0), col]);
      out.push([new THREE.TorusGeometry(r * 0.5, 0.008, 4, 28).rotateY(Math.PI / 2).translate(fx + side * 0.004, 0, 0), BOLT]);
      for (let k = 0; k < 16; k++) { const a = k * TAU / 16; out.push([new THREE.CylinderGeometry(0.009, 0.009, 0.01, 6).rotateZ(Math.PI / 2).translate(fx + side * 0.012, Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56), BOLT]); }
      for (let k = 0; k < 10; k++) out.push([spoke(fx, k * TAU / 10, r * 0.14, r * 0.5, 0.02, 0.018), col]); },
    lattice(fx, side, r, out, col) { for (let k = 0; k < 12; k++) for (const s of [-1, 1]) { const a = k * TAU / 12; out.push([seg(fx + (s > 0 ? side * 0.003 : 0), r * 0.15, a, r * 0.66, a + s * 0.7, 0.011, 0.012), col]); } },
    rally(fx, side, r, out, col) { out.push([disc(fx, r * 0.26, 0.03), col]); for (let k = 0; k < 3; k++) out.push([spoke(fx, k * TAU / 3 + 0.5, r * 0.2, r * 0.66, 0.11, 0.024), col]); },
    spiral(fx, side, r, out, col) {
      const pts = [[0.14, 0], [0.3, 0.12], [0.44, 0.32], [0.56, 0.58], [0.66, 0.86]];
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5; for (let i = 0; i < pts.length - 1; i++) out.push([seg(fx, r * pts[i][0], a + side * pts[i][1], r * pts[i + 1][0], a + side * pts[i + 1][1], 0.042 - i * 0.004), col]); } },
    starmesh(fx, side, r, out, col) {
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5, b = a + TAU / 5; out.push([spoke(fx, a, r * 0.14, r * 0.66, 0.05), col]);
        out.push([seg(fx, r * 0.4, a, r * 0.6, (a + b) / 2, 0.014, 0.014), col], [seg(fx, r * 0.4, b, r * 0.6, (a + b) / 2, 0.014, 0.014), col]); } },
    // 12-12: six smooth designs built from tapered, bevelled outlines
    tenspoke(fx, side, r, out, col) {
      cap(fx, side, r, col, out);
      for (let k = 0; k < 10; k++) { const a = k * TAU / 10; out.push([blade(fx, [[0.17, a - 0.2], [0.42, a - 0.075], [0.66, a - 0.045], [0.66, a + 0.045], [0.42, a + 0.075], [0.17, a + 0.2]], r), col]); } },
    twinblade(fx, side, r, out, col) {
      cap(fx, side, r, col, out);
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5; for (const s of [-1, 1])
        out.push([blade(fx, [[0.17, a + s * 0.04], [0.42, a + s * 0.15], [0.66, a + s * 0.24], [0.66, a + s * 0.36], [0.42, a + s * 0.25], [0.17, a + s * 0.15]], r), col]); } },
    yspoke(fx, side, r, out, col) {
      cap(fx, side, r, col, out);
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5;
        out.push([blade(fx, [[0.17, a - 0.12], [0.4, a - 0.08], [0.66, a - 0.36], [0.66, a - 0.22], [0.5, a - 0.03], [0.5, a + 0.03], [0.66, a + 0.22], [0.66, a + 0.36], [0.4, a + 0.08], [0.17, a + 0.12]], r), col]); } },
    fan(fx, side, r, out, col) {
      out.push([disc(fx, r * 0.27, 0.026), col]);
      for (let k = 0; k < 12; k++) { const a = k * TAU / 12, d = side;
        out.push([blade(fx, [[0.24, a], [0.45, a + d * 0.26], [0.66, a + d * 0.55], [0.66, a + d * 0.72], [0.45, a + d * 0.4], [0.24, a + d * 0.16]], r, 0.012), col]); } },
    monoblock(fx, side, r, out, col) {
      out.push([disc(fx - side * 0.004, r * 0.66, 0.012, 40), col]);
      cap(fx, side, r, col, out);
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + TAU / 10;
        out.push([blade(fx + side * 0.004, [[0.3, a], [0.4, a - 0.2], [0.56, a - 0.3], [0.62, a], [0.56, a + 0.3], [0.4, a + 0.2]], r, 0.008), DARK]); }
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5, h = disc(fx + side * 0.01, r * 0.035, 0.008, 10); h.translate(0, Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17); out.push([h, BOLT]); } },
    aero(fx, side, r, out, col) {
      cap(fx, side, r, col, out);
      for (let k = 0; k < 7; k++) { const a = k * TAU / 7, d = side;
        out.push([blade(fx, [[0.17, a - 0.11], [0.42, a + d * 0.3 - 0.05], [0.66, a + d * 0.78 - 0.035], [0.66, a + d * 0.78 + 0.035], [0.42, a + d * 0.3 + 0.05], [0.17, a + 0.11]], r), col]); } },
  };
})();
function wheelGeo(r, w, rimCol, spokes, style, trail) {
  const st = RIM_STYLES[style || 'stock'] || { n: spokes, t: 0.025, h: Math.min(0.13, 0.72 / spokes) };   // many spokes are thin ones, so they stay apart
  // the rim sits recessed inside the tyre wall, not proud of it
  const inset = Math.min(0.018, w * 0.05);
  // tread + sidewall rings, so you can see into the wheel well where the rim sits
  const treadR = trail ? r * 0.964 : r;
  const tread = new THREE.CylinderGeometry(treadR, treadR, w, 20, 1, true).rotateZ(Math.PI / 2);
  const tyre = [[tread, COL.rubber], [new THREE.CylinderGeometry(r * 0.7, r * 0.7, w, 20, 1, true).rotateZ(Math.PI / 2), 0x1d1a22],
                [cylGeo(r * 0.66, w - inset * 2 + 0.005, 0, 0, 0, 'x', 18), 0x2a2630]];
  for (const side of [-1, 1]) tyre.push([new THREE.RingGeometry(r * 0.7, treadR, 20).rotateY(side * Math.PI / 2).translate(side * w / 2, 0, 0), COL.rubber]);
  // Recess the casing so tread blocks retain the stock rolling radius.
  if (trail) for (let k = 0; k < 20; k++) {
    const lug = boxGeo(w * 0.98, r * 0.067, r * 0.197, 0, r * 0.961, 0);
    tyre.push([lug.rotateX(k * Math.PI / 10), 0x24212b]);
  }
  const rim = [[cylGeo(r * 0.16, w - inset * 2 + 0.05, 0, 0, 0, 'x', 10), rimCol]];
  for (const side of [-1, 1]) {
    const fx = side * (w / 2 - inset + 0.012);
    const lip = new THREE.TorusGeometry(r * 0.66, 0.022, 4, 20);
    lip.rotateY(Math.PI / 2); lip.translate(fx, 0, 0);
    rim.push([lip, rimCol]);
    if (RIM_BUILD[style]) RIM_BUILD[style](fx, side, r, rim, rimCol);
    const n = st.n == null ? spokes : st.n;
    for (let k = 0; k < n; k++) {
      const s = new THREE.BoxGeometry(st.t || 0.025, r * (st.h || 0.13), r * 1.3);
      if (st.twist) s.rotateY(st.twist * side);
      s.rotateX(k * Math.PI / n);
      s.translate(fx, 0, 0);
      rim.push([s, rimCol]);
    }
  }
  return { tyre: mergeColoured(tyre), rim: mergeColoured(rim) };
}

