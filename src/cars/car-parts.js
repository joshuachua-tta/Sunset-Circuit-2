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
// body outline: the top line (front to back), a flat floor at y0, and round
// cut-outs over each wheel
function bodyOutline(top, y0, wheelZ, archR, wheelR) {
  const pts = [];
  const zs = [-wheelZ, wheelZ];
  pts.push([top[top.length - 1][0], y0]);
  for (const wz of zs) {
    const a0 = Math.asin(clamp((y0 - wheelR) / archR, -1, 1));
    for (let k = 0; k <= 10; k++) {
      const a = (Math.PI - a0) + (a0 - (Math.PI - a0)) * k / 10;
      pts.push([wz + archR * Math.cos(a), wheelR + archR * Math.sin(a)]);
    }
  }
  pts.push([top[0][0], y0]);
  for (const p of top) pts.push(p);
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
// half ring over a wheel (a flare or arch trim), in the car's side plane
function archGeo(r, tube, x, y, z) {
  const g = new THREE.TorusGeometry(r, tube, 5, 16, Math.PI);
  g.rotateY(Math.PI / 2);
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
  lattice: { n: 0 }, rally: { n: 0 }, spiral: { n: 0 }, starmesh: { n: 0 } };
const RIM_NAMES = { stock: 'Stock', split: 'Split Five', six: 'Six Sport', dial: 'Dial', threepiece: 'Three-Piece',
  lattice: 'Lattice', rally: 'Rally Three', spiral: 'Spiral', starmesh: 'Star Mesh' };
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
  };
})();
function wheelGeo(r, w, rimCol, spokes, style) {
  const st = RIM_STYLES[style || 'stock'] || { n: spokes, t: 0.025, h: 0.13 };
  // the rim sits recessed inside the tyre wall, not proud of it
  const inset = Math.min(0.018, w * 0.05);
  // tread + sidewall rings, so you can see into the wheel well where the rim sits
  const tread = new THREE.CylinderGeometry(r, r, w, 20, 1, true).rotateZ(Math.PI / 2);
  const tyre = [[tread, COL.rubber], [new THREE.CylinderGeometry(r * 0.7, r * 0.7, w, 20, 1, true).rotateZ(Math.PI / 2), 0x1d1a22],
                [cylGeo(r * 0.66, w - inset * 2 + 0.005, 0, 0, 0, 'x', 18), 0x2a2630]];
  for (const side of [-1, 1]) tyre.push([new THREE.RingGeometry(r * 0.7, r, 20).rotateY(side * Math.PI / 2).translate(side * w / 2, 0, 0), COL.rubber]);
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

