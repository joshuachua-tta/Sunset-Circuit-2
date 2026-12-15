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
// Joshua (12-12): wheels 10% smaller across and tyres 20% narrower on every car. A
// design writes its wheel as before; R goes through WHEEL_SIZE and P.wheel through
// wheelSpec(), which keeps the outer tyre face where it was (rims stay nearly flush).
const WHEEL_SIZE = 0.9, TYRE_WIDTH = 0.8;
function wheelSpec(w) { w.x += w.w * (1 - TYRE_WIDTH) / 2; w.w *= TYRE_WIDTH; return w; }
// body outline: the top line (front to back), a flat floor at y0, and round
// cut-outs over each wheel. The cut-outs are stretched along z by ARCH_KZ (see
// bodyShell); capY(z), if given, keeps the cut-out below that height.
let ARCH_KZ = 1;
function bodyOutline(top, y0, wheelZ, archR, wheelR, capY) {
  const pts = [];
  const zs = [-wheelZ, wheelZ];
  pts.push([top[top.length - 1][0], y0]);
  for (const wz of zs) {
    const a0 = Math.asin(clamp((y0 - wheelR) / archR, -1, 1));
    for (let k = 0; k <= 16; k++) {
      const a = (Math.PI - a0) + (a0 - (Math.PI - a0)) * k / 16;
      const z = wz + archR * ARCH_KZ * Math.cos(a);
      let y = wheelR + archR * Math.sin(a);
      if (capY) y = Math.min(y, capY(z));
      pts.push([z, y]);
    }
  }
  pts.push([top[0][0], y0]);
  for (const p of top) pts.push(p);
  return pts;
}
// The main body of a car: its side profile extruded to `width`, with wheel arches.
// Clipping fix (12-12):
// - The extrude bevel grows the whole outline by `bevel`, which used to shrink every
//   arch to about 1 cm over the tyre. Arches are now cut `bevel` bigger, so there is
//   always at least ARCH_GAP of real room round the tyre.
// - Cars squeezed under 4.5 m (designGeo loop) get their arches pre-stretched along z
//   (ARCH_KZ), so the arch is round again after the squeeze instead of narrower than the tyre.
// - Where the bonnet or deck is lower than the arch (low-nosed supercars), the tyre used
//   to poke through it. The body is then built in three pieces: a centre section with the
//   original line (its arch kept under the bonnet) and two side sections whose top line
//   rises over each wheel as a rounded fender, at least ARCH_SKIN over the arch.
const ARCH_GAP = 0.06, ARCH_SKIN = 0.05;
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
function bodyShell(P, top, y0, WZ, archR, R, width, bevel) {
  const b = bevel || 0;
  if (P.smooth) top = smoothLine(top, P.smooth);
  const ra = Math.max(archR, R + ARCH_GAP) + b;              // outline radius; the bevel brings it back to the real gap
  const span = ra * ARCH_KZ;
  const yTop = z => {
    for (let k = 0; k + 1 < top.length; k++) {
      const [z0, y0_] = top[k], [z1, y1] = top[k + 1];
      if (z0 !== z1 && (z - z0) * (z - z1) <= 0) return y0_ + (y1 - y0_) * (z - z0) / (z1 - z0);
    }
    return null;
  };
  // the lowest top line that still covers the arch over each wheel
  const need = z => {
    let n = -9;
    for (const wz of [-WZ, WZ]) {
      const d = (z - wz) / span;
      if (Math.abs(d) < 1) n = Math.max(n, R + (ra - b) * Math.sqrt(1 - d * d) + ARCH_SKIN - b);
    }
    return n;
  };
  let low = false;
  for (const wz of [-WZ, WZ]) for (let z = wz - span; z <= wz + span; z += 0.02) { const y = yTop(z); if (y != null && y < need(z)) low = true; }
  if (!low) { P.paint.push(profileGeo(bodyOutline(top, y0, WZ, ra, R), width, b)); return; }
  // fender line: the top line, raised over the wheels and finely sampled there so it stays round
  const fender = [];
  for (let k = 0; k < top.length; k++) {
    const [z0, ya] = top[k];
    fender.push([z0, Math.max(ya, need(z0))]);
    if (k + 1 === top.length) break;
    const z1 = top[k + 1][0], n = Math.ceil(Math.abs(z1 - z0) / 0.04);
    const near = [-WZ, WZ].some(wz => Math.max(z0, z1) > wz - span - 0.1 && Math.min(z0, z1) < wz + span + 0.1);
    if (!near || Math.abs(z1 - z0) < 0.05) continue;
    for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n, y = yTop(z); fender.push([z, Math.max(y, need(z))]); }
  }
  // the sides start just inside the tyres; the centre reaches under them so no seam shows
  const inner = P.wheel.x - 0.1 - P.wheel.w / 2 - 0.02, half = width / 2;
  const sideW = half - inner + 0.04;
  // Joshua (12-12): the fenders are rounded in the side view only, with crisp edges across
  // (no bevel, which made them look puffy). The outline is grown by `b` by hand instead, so
  // they line up with the bevelled centre section.
  const zEnd = Math.max(...fender.map(p => Math.abs(p[0])));
  const grown = fender.map(([z, y]) => [Math.abs(z) > zEnd - 0.15 ? z + Math.sign(z) * b : z, y + b]);
  for (const s of [-1, 1]) P.paint.push(profileGeo(bodyOutline(grown, y0 - b, WZ, ra - b, R), sideW, 0, s * (half - sideW / 2)));
  // close the inner side of each fender above the bonnet, so you can't see into the
  // arch from the bonnet side (Joshua 12-12): a thin wall between the bonnet line and the fender line
  for (const wz of [-WZ, WZ]) {
    const up = [], dn = [];
    for (let z = wz + span + 0.1; z >= wz - span - 0.1; z -= 0.03) {
      const yt = yTop(z);
      if (yt == null) continue;
      const yf = Math.max(yt, need(z)) + b;
      if (yf - (yt + b) < 0.005) continue;
      up.push([z, yf - 0.004]); dn.push([z, yt + b - 0.06]);
    }
    if (up.length > 2) for (const s of [-1, 1]) P.paint.push(profileGeo(up.concat(dn.reverse()), 0.02, 0, s * (inner - 0.03)));
  }
  const centreTop = top.map(([z, y]) => [z, y - 0.003]);
  P.paint.push(profileGeo(bodyOutline(centreTop, y0, WZ, ra, R, z => { const y = yTop(z); return y == null ? 9 : y + 2 * b - 0.05; }), 2 * inner + 0.02, b));
  (P.humps = P.humps || []).push({ inner, zones: [-WZ, WZ].map(wz => [wz - span, wz + span]) });
}
// a flare over one wheel (side view: len long, from y0 up to y1 over the wheel) with a
// round cut-out ARCH_GAP clear of the tyre, so the tyre never shows through it (12-12).
// Its top is a smooth hump (Joshua 12-12: the old box shape looked blocky), curved in
// the side view only and flat across.
function boxFlareGeo(z, len, y0, y1, R, width, x) {
  const ra = R + ARCH_GAP, a0 = Math.asin(clamp((y0 - R) / ra, -1, 1)), L = len * ARCH_KZ, pts = [[z + L / 2, y0]];
  const top = Math.min(y1, R + ra + 0.1);
  for (let k = 0; k <= 20; k++) { const t = k / 20; pts.push([z + L / 2 - L * t, y0 + (top - y0) * Math.pow(Math.sin(Math.PI * t), 1.2)]); }
  for (let k = 0; k <= 16; k++) { const a = (Math.PI - a0) + (a0 - (Math.PI - a0)) * k / 16; pts.push([z + ra * ARCH_KZ * Math.cos(a), R + ra * Math.sin(a)]); }
  return profileGeo(pts, width, 0, x);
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
  const st = RIM_STYLES[style || 'stock'] || { n: spokes, t: 0.025, h: 0.13 };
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

