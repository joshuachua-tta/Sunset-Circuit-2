// ---------------------------------------------------------------- fitting parts to the car (12-24)
// Door lines, vents, handles, lamps and scoops are written a little proud of the real bodywork. These
// functions sit each of them in the skin (car-shell.js), and cut the number decals out of it.

// Where a straight line along one axis meets a shape: the outermost point on the `sign` side, or null.
// axis 0 looks from the side (u = z, v = y), 1 from above (u = x, v = z), 2 from the front (u = x, v = y).
const HIT_UV = [[2, 1], [0, 2], [0, 1]];
function skinHit(geos, axis, sign, u, v) {
  const [iu, iv] = HIT_UV[axis];
  let best = null;
  for (const geo of geos) {
    const p = geo.attributes.position.array, ix = geo.index && geo.index.array, n = ix ? ix.length : p.length / 3;
    for (let k = 0; k < n; k += 3) {
      const a = (ix ? ix[k] : k) * 3, b = (ix ? ix[k + 1] : k + 1) * 3, c = (ix ? ix[k + 2] : k + 2) * 3;
      const au = p[a + iu] - u, bu = p[b + iu] - u, cu = p[c + iu] - u;
      if ((au < 0 && bu < 0 && cu < 0) || (au > 0 && bu > 0 && cu > 0)) continue;          // most of them, quickly
      const av = p[a + iv] - v, bv = p[b + iv] - v, cv = p[c + iv] - v;
      const w0 = bu * cv - bv * cu, w1 = cu * av - cv * au, w2 = au * bv - av * bu;
      if ((w0 < 0 || w1 < 0 || w2 < 0) && (w0 > 0 || w1 > 0 || w2 > 0)) continue;
      const s = w0 + w1 + w2;
      if (Math.abs(s) < 1e-12) continue;
      const at = (w0 * p[a + axis] + w1 * p[b + axis] + w2 * p[c + axis]) / s;
      if (best === null || at * sign > best * sign) best = at;
    }
  }
  return best;
}
// points of a part's own outline seen from the side (a small grid over it, only where the part really is)
function sideSpots(geo, s, n = 5) {
  const b = geo.boundingBox, out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const z = b.min.z + (b.max.z - b.min.z) * (i + 0.5) / n, y = b.min.y + (b.max.y - b.min.y) * (j + 0.5) / n;
    if (skinHit([geo], 0, s, z, y) !== null) out.push([z, y]);
  }
  return out;
}
// Make a part narrower along the car: stops are [z, width factor], nose first. Triangles are cut at the
// stops, so a long flat side can bend there.
function taperWidth(geo, stops) {
  let tris = [], pos = (geo.index ? geo.toNonIndexed() : geo).attributes.position.array;
  for (let i = 0; i < pos.length; i += 9) tris.push([0, 3, 6].map(k => [pos[i + k], pos[i + k + 1], pos[i + k + 2]]));
  for (const [z] of stops) {
    const next = [];
    for (const t of tris) for (const s of [1, -1]) {
      const poly = [];
      t.forEach((p, i) => {
        const q = t[(i + 1) % 3], a = (p[2] - z) * s, b = (q[2] - z) * s;
        if (a > 0 || (a === 0 && s > 0)) poly.push(p);
        if (a * b < 0) { const u = a / (a - b); poly.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, z]); } else if (a === 0 && s < 0 && b !== 0) poly.push(p);
      });
      for (let k = 1; k + 1 < poly.length; k++) next.push([poly[0], poly[k], poly[k + 1]]);
    }
    tris = next;
  }
  const at = z => { if (z >= stops[0][0]) return stops[0][1]; for (let i = 0; i + 1 < stops.length; i++) { const [a, u] = stops[i], [b, v] = stops[i + 1]; if (z >= b) return u + (v - u) * (a - z) / (a - b); } return stops[stops.length - 1][1]; };
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2).map((v, i, l) => i % 3 ? v : v * at(l[i + 2])), 3));
  out.computeVertexNormals();
  return out;
}
const SEAT = 0.003;                       // parts sit this deep in what they lie on
// Side parts: each is pulled in until it sits in the bodywork. A part that lies on another one (slats on a
// vent) moves with it, and so does a part with a `mate` (a mirror and its glass), so nothing comes apart.
// Door gaps end up nearly flush, sills stand out 4 cm at most. Parts marked `seated` stay where they are.
function seatSides(P) {
  if (!P.shell) return;
  const shell = P.shell.concat(P.glass), list = [];
  const add = geo => {
    if (geo.skin || geo.seated) return;
    geo.computeBoundingBox();
    const b = geo.boundingBox, cx = (b.min.x + b.max.x) / 2, s = Math.sign(cx);
    if (Math.abs(cx) > 0.55) list.push({ geo, s, b, lo: s > 0 ? b.min.x : -b.max.x, hi: s > 0 ? b.max.x : -b.min.x, move: 0 });
  };
  P.paint.forEach(add); P.detail.forEach(([g]) => add(g)); P.light.forEach(([g]) => add(g));
  list.sort((a, b) => a.lo - b.lo);
  const done = [];
  for (const a of list) if (!a.geo.mate) {
    const deep = a.b.max.z - a.b.min.z, tall = a.b.max.y - a.b.min.y, spots = sideSpots(a.geo, a.s);
    let base = null;
    a.sill = deep > 0.8 && tall < 0.21 && a.b.max.y < 0.55;
    if (a.sill) base = done.find(c => c.sill && c.s === a.s && c.b.min.y < a.b.max.y + 0.01 && c.b.max.y > a.b.min.y - 0.01) || null;   // a strip along a sill
    else for (const c of done) {          // what it was drawn on top of
      if (c.s !== a.s || c.hi < a.lo - 0.006 || c.lo > a.lo - 0.002 || c.b.min.y > a.b.max.y || c.b.max.y < a.b.min.y || c.b.min.z > a.b.max.z || c.b.max.z < a.b.min.z) continue;
      const on = spots.filter(([z, y]) => { const x = skinHit([c.geo], 0, a.s, z, y); return x !== null && x * a.s > a.lo - 0.006; }).length;
      if (on >= spots.length * 0.6 && (!base || c.hi > base.hi)) base = c;
    }
    if (base) a.move = base.move;
    else {
      let surf = null;
      for (const [z, y] of spots) { const x = skinHit(shell, 0, a.s, z, y); if (x !== null) surf = Math.max(surf === null ? -9 : surf, x * a.s); }
      const gap = a.lo - surf;
      if (surf !== null && gap < 0.09) {
        if (gap > -0.002) a.move = gap + SEAT;
        if (a.sill) a.move = Math.max(a.move, a.hi - surf - 0.04);
        else if (deep < 0.02 && tall > 0.12) a.move = Math.max(a.move, a.hi - surf - 0.005);
      }
    }
    done.push(a);
  }
  for (const a of list) if (a.geo.mate) { const c = done.find(q => q.geo === a.geo.mate); if (c) a.move = c.move; }
  for (const a of list) if (a.move) { a.geo.translate(-a.s * a.move, 0, 0); a.geo.computeBoundingBox(); }
}
// A panel on the side of the car: a closed side-view outline (nose up, over the top, down the tail) from
// inside the bodywork (x0) out to a flat face at x1 with a small bevel round it.
function sidePanel(pts, s, x0, x1, bevel = 0.012) {
  const skin = skinMaker(), inner = growLine(pts, -bevel), at = ([z, y], x) => [s * x, y, z];
  skin.face(inner, [], (z, y) => [s * x1, y, z], [s, 0, 0]);
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length, q = pts[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ny = (p[0] - q[0]) / l, nz = (q[1] - p[1]) / l;
    skin.quad('paint', at(inner[i], x1), at(p, x1 - bevel), at(q, x1 - bevel), at(inner[j], x1), [s, ny, nz]);
    skin.quad('paint', at(p, x1 - bevel), at(p, x0), at(q, x0), at(q, x1 - bevel), [0, ny, nz]);
  });
  const geo = skin.geo('paint');
  geo.seated = true;
  return geo;
}
// A flat-faced flare round a wheel arch, broadest over the top of the wheel.
function archFlare(P, s, wz, band, x1, x0 = P.sideX - 0.02) {
  const { R, r, floor } = P.wells, pts = [], a0 = Math.asin(clamp((floor + 0.012 - R) / r, -1, 1));
  for (const out of [true, false]) for (let i = 0; i <= 14; i++) {
    const a = a0 + (Math.PI - 2 * a0) * (out ? i : 14 - i) / 14, q = out ? r + band * (0.55 + 0.45 * Math.max(0, Math.sin(a))) : r - 0.004;
    pts.push([wz + Math.cos(a) * q * ARCH_KZ, Math.max(floor + 0.012, R + Math.sin(a) * q)]);
  }
  return sidePanel(tidyLine(pts, true), s, x0, x1);
}
// round bolt heads along a flare
function flareBolts(P, s, wz, band, x1, colour) {
  const q = P.wells.r + band * 0.48;
  for (const a of [0.38, 0.979, 1.571, 2.163, 2.762]) {
    const g = cylGeo(0.017, 0.02, s * (x1 + 0.003), P.wells.R + q * Math.sin(a), wz + q * Math.cos(a) * ARCH_KZ, 'x', 6);
    g.seated = true;
    P.detail.push([g, colour]);
  }
}
// A panel let into the bonnet or deck between two points along the car. It follows the bodywork's own line,
// `lift` above it, with chamfered edges.
function deckPanel(P, front, back, width, x = 0, lift = 0.007) {
  const skin = skinMaker(), c = lift + 0.004, hw = width / 2;
  const zs = [front, front - c, ...P.line.map(p => p[0]).filter((z, i, l) => z < front - c - 0.01 && z > back + c + 0.01 && (!i || z < l[i - 1])), back + c, back];
  const foot = zs.map(z => [z, P.deck(z) - 0.004]), top = zs.slice(1, -1).map(z => [z, P.deck(z) + lift]), up = [0, 1, 0];
  for (let i = 0; i + 1 < top.length; i++) {
    const [za, ya] = top[i], [zb, yb] = top[i + 1], [fa, ga] = foot[i ? i + 1 : 0], [fb, gb] = foot[i + 2 < top.length ? i + 2 : top.length + 1];
    skin.quad('paint', [x - hw + c, ya, za], [x + hw - c, ya, za], [x + hw - c, yb, zb], [x - hw + c, yb, zb], up);
    for (const s of [-1, 1]) skin.quad('paint', [x + s * (hw - c), ya, za], [x + s * hw, ga, fa], [x + s * hw, gb, fb], [x + s * (hw - c), yb, zb], [s, 1, 0]);
  }
  for (const [t, f, d] of [[top[0], foot[0], 1], [top[top.length - 1], foot[foot.length - 1], -1]])
    skin.quad('paint', [x - hw + c, t[1], t[0]], [x + hw - c, t[1], t[0]], [x + hw, f[1], f[0]], [x - hw, f[1], f[0]], [0, 1, d]);
  return skin.geo('paint');
}
// Lay each door gap on the finished panel. Sample both edges together, so a
// crease in the door cannot hide half a straight trim strip. Both sides share
// the same cross section. Coordinates along the car are pre-squeeze.
function doorSeams(P, paths, squeeze = 1) {
  const seam = skinMaker();
  function edge(z, y, dz, dy) {
    const x = skinHit(P.shell, 0, 1, z, y);
    if (x === null) return null;
    return [[x + .003, y - dy, z + dz], [x + .003, y + dy, z - dz]];
  }
  for (const path of paths) for (let i = 1; i < path.length; i++) {
    const [az, ay] = path[i - 1], [bz, by] = path[i];
    const dz = (bz - az) * squeeze, dy = by - ay, len = Math.hypot(dz, dy);
    const count = Math.ceil(len / .027);
    let prev;
    for (let j = 0; j <= count; j++) {
      const t = j / count;
      const next = edge(az * squeeze + dz * t, ay + dy * t, .004 * dy / len, .004 * dz / len);
      if (prev && next) for (const s of [-1, 1]) {
        const at = ([x, y, z]) => [s * x, y, z];
        seam.quad('dark', at(prev[0]), at(prev[1]), at(next[1]), at(next[0]), [s, 0, 0]);
      }
      prev = next;
    }
  }
  P.detail.push([seam.geo('dark'), COL.trim]);
}
// ---- number decals
// Where each car wears its numbers, clear of door lines, handles and vents:
//   side: [z, y, size] on both sides;  roof: [z, size], reads from behind;  bonnet: [z, size], reads from the front
// z is the design's own (before a long car is squeezed). A design that isn't listed gets them on its doors and roof.
const NUMBERS = {
  dyna: { side: [0.17, 0.66, 0.5], roof: [0.1, 0.6] },
  watta: { side: [0.27, 0.615, 0.46], roof: [-0.39, 0.6] },
  ampera: { side: [0.16, 0.6, 0.42], roof: [-0.17, 0.6] },
  omega: { side: [0.385, 0.522, 0.259], roof: [-0.11, 0.5] },
  raijin: { side: [0.12, 0.61, 0.4], bonnet: [1.4, 0.36] },
  volta: { side: [0.79, 0.53, 0.29], roof: [0.33, 0.5] },
  scorpion: { side: [0.2, 0.82, 0.54], bonnet: [1.45, 0.6] },
  rocket: { side: [0.182, 0.535, 0.324], roof: [-0.013, 0.446] },
  drifter: { side: [0.205, 0.555, 0.355], bonnet: [1.518, 0.39] },
  minos: { side: [0.06, 0.667, 0.28], roof: [-0.36, 0.6] },
  kuruma: { side: [-0.075, 0.574, 0.352], roof: [-0.451, 0.422] },
  mallardo: { side: [0.36, 0.605, 0.36], roof: [-0.1, 0.6] },
  zeno: { side: [-2.06, 0.68, 0.36], roof: [-0.13, 0.6] },
  donza: { side: [0.7, 0.57, 0.35], bonnet: [1.6, 0.5] },
  oasis: { side: [0.43, 0.594, 0.21], bonnet: [1.4, 0.56] },
  dune: { side: [0, 0.79, 0.52], bonnet: [1.33, 0.6] },
  buck: { side: [0.02, 0.645, 0.42], roof: [-0.23, 0.56] },
  eagle: { side: [-0.176, 0.608, 0.346], bonnet: [1.192, 0.38] },
  rally: { side: [0.06, 0.68, 0.54], roof: [-0.98, 0.6] },
  gt: { side: [-0.056, 0.61, 0.397], roof: [-0.395, 0.58] }
};
// Each number as a square on the bodywork: its middle p, the way it faces n, its own right and up, and its size.
function decalSpots(design) {
  const g = designGeo[design];
  if (g.decals) return g.decals;
  g.paint.computeBoundingBox(); g.glass.computeBoundingBox();
  const b = g.paint.boundingBox, gb = g.glass.boundingBox.isEmpty() ? b : g.glass.boundingBox, mid = (gb.min.z + gb.max.z) / 2 / g.squeeze;
  const at = NUMBERS[design] || { side: [mid, b.min.y + (b.max.y - b.min.y) * 0.3, 0.4], roof: [mid, 0.5] }, out = [], v = (...p) => new THREE.Vector3(...p);
  if (at.side) for (const s of [-1, 1]) {
    const [z, y, size] = at.side, x = skinHit([g.paint, g.glass], 0, s, z * g.squeeze, y);
    if (x !== null) out.push({ p: v(x, y, z * g.squeeze), n: v(s, 0, 0), right: v(0, 0, -s), up: v(0, 1, 0), size });
  }
  for (const [where, way] of [['roof', 1], ['bonnet', -1]]) if (at[where]) {
    const [z0, size] = at[where], z = z0 * g.squeeze, top = [g.paint, g.glass, g.detail], y = [z, z - size * 0.3, z + size * 0.3].map(q => skinHit(top, 1, 1, 0, q));
    if (y.includes(null)) continue;
    const slope = Math.atan2(y[2] - y[1], size * 0.6), c = Math.cos(slope), s = Math.sin(slope);      // it lies on the slope
    out.push({ p: v(0, y[0], z), n: v(0, c, -s), right: v(-way, 0, 0), up: v(0, way * s, way * c), size, top });
  }
  return (g.decals = out);
}
// the part of a shape's faces inside a number's square: triangles of [x, y, z, u, v], at most `deep` off its plane
function insideSquare(geo, { p, n, right, up, size }, deep = 0.08) {
  const a = geo.attributes.position.array, ix = geo.index && geo.index.array, count = ix ? ix.length : a.length / 3, out = [];
  const dot = (x, y, z, v) => x * v.x + y * v.y + z * v.z, mid = [p.x, p.y, p.z], reach = size * 0.71;
  for (let i = 0; i < count; i += 3) {
    const [A0, B0, C0] = ix ? [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3] : [i * 3, i * 3 + 3, i * 3 + 6];
    if (mid.some((m, k) => Math.min(a[A0 + k], a[B0 + k], a[C0 + k]) > m + reach || Math.max(a[A0 + k], a[B0 + k], a[C0 + k]) < m - reach)) continue;   // nowhere near
    let poly = [A0, B0, C0].map(q => {
      const x = a[q] - p.x, y = a[q + 1] - p.y, z = a[q + 2] - p.z;
      return [a[q], a[q + 1], a[q + 2], dot(x, y, z, right) / size + 0.5, dot(x, y, z, up) / size + 0.5, dot(x, y, z, n)];
    });
    if ([3, 4].some(k => poly.every(c => c[k] <= 0) || poly.every(c => c[k] >= 1))) continue;
    const [A, B, C] = poly, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (dot(nx, ny, nz, n) < 0.35 * Math.hypot(nx, ny, nz)) continue;                // faces another way
    for (const [k, sign, off] of [[3, 1, 0], [3, -1, 1], [4, 1, 0], [4, -1, 1]]) {
      const d = c => c[k] * sign + off, next = [];
      poly.forEach((c, j) => {
        const e = poly[(j + 1) % poly.length], dc = d(c), de = d(e);
        if (dc >= 0) next.push(c);
        if ((dc >= 0) !== (de >= 0)) { const t = dc / (dc - de); next.push(c.map((w, m) => w + (e[m] - w) * t)); }
      });
      poly = next;
    }
    if (poly.length > 2 && poly.every(c => Math.abs(c[5]) < deep)) for (let k = 1; k + 1 < poly.length; k++) out.push(poly[0], poly[k], poly[k + 1]);
  }
  return out;
}
// All of a car's numbers as one shape, cut out of the bodywork itself (Joshua 12-24: the plates used to float
// over it, sink into it or lie at another angle).
function numberGeo(design) {
  const g = designGeo[design];
  if (g.number) return g.number;
  const pos = [], uv = [];
  for (const spot of decalSpots(design)) for (const geo of spot.top || [g.paint, g.glass])
    for (const c of insideSquare(geo, spot)) { pos.push(c[0], c[1], c[2]); uv.push(c[3], c[4]); }
  g.number = new THREE.BufferGeometry();
  g.number.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.number.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g.number;
}
