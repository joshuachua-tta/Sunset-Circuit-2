// signed distance from a point to a polygon's edge: + inside, - outside (metres)
function polyDist(poly, x, z) {
  let d = 1e18, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
    const ex = ax - bx, ez = az - bz, t = clamp(((x - bx) * ex + (z - bz) * ez) / (ex * ex + ez * ez || 1), 0, 1);
    d = Math.min(d, (x - bx - ex * t) ** 2 + (z - bz - ez * t) ** 2);
  }
  return (inside ? 1 : -1) * Math.sqrt(d);
}
function lakeReach(s) { const L = TRACK && TRACK.data.lake; return ((L && L.w) || LAKE_W) * Math.sqrt(Math.max(0, Math.sin(Math.PI * s))); }   // s: 0..1 along the bridge
// how far inside the lake a point is (metres in from the shore, < 0 outside), and the nearest bridge sample
function lakeIn(x, z) {
  const L = TRACK && TRACK.data.lake;
  if (!L) return -1e9;
  if (L.shore) return polyDist(L.shore, x, z);
  const C = canyonInfo();
  if (C) return canyonIn(C, x, z);
  let best = 1e18, bs = 0;
  for (let s = 0; s <= L.len; s += 2) { const k = wrap(L.t0 + s), d = (x - PX[k]) ** 2 + (z - PZ[k]) ** 2; if (d < best) { best = d; bs = s; } }
  return lakeReach(bs / Math.max(1, L.len)) - Math.sqrt(best);
}
// The canyon under Mountain Hard's start bridge (Joshua 12-13: "the bridge to hang over a huge gorge, about 100m
// deep"): def.lake.canyon = its half width. It runs straight out under the middle of the bridge, away from the
// rest of the track, winding a little once clear of it, with a rounded end at both ends (the inner one just past
// the bridge). The ground drops to a frozen river 100 m down (terrainHeight); buildCanyon adds the rock walls.
// Worked out on the forward track, so the reverse has the same canyon.
let canyonFor = null, canyonC = null;
function canyonInfo() {
  const L = TRACK && TRACK.data.lake;
  if (!L || !L.canyon) return null;
  if (canyonFor === TRACK) return canyonC;
  const B = (TRACK.base || TRACK).data, BL = B.lake, k = (BL.t0 + Math.round(BL.len / 2)) % B.n;
  let cx = 0, cz = 0; for (let i = 0; i < B.n; i++) { cx += B.PX[i]; cz += B.PZ[i]; }
  cx /= B.n; cz /= B.n;
  let ox = B.NX[k], oz = B.NZ[k];
  if ((B.PX[k] - cx) * ox + (B.PZ[k] - cz) * oz < 0) { ox = -ox; oz = -oz; }     // outward, away from the rest of the track
  canyonFor = TRACK;
  canyonC = { x: B.PX[k], z: B.PZ[k], ux: oz, uz: -ox, ox, oz, w: L.canyon, y: L.y, end: -40, far: 430, cap: 60 };
  return canyonC;
}
// the canyon's centre line (sideways offset) and half width at distance v out from the bridge
function canyonAt(C, v) {
  const wig = smooth01((v - 60) / 120);
  return [32 * Math.sin(v / 150 + 0.7) * wig, C.w * (1 + 0.1 * Math.sin(v / 85 + 1.3) * wig)];
}
// metres inside the canyon's edge (< 0 outside); the rounded ends count steeper
function canyonIn(C, x, z) {
  const dx = x - C.x, dz = z - C.z, u = dx * C.ux + dz * C.uz, v = dx * C.ox + dz * C.oz;
  const vv = clamp(v, C.end, C.far), [uc, w] = canyonAt(C, vv);
  if (v === vv) return w - Math.abs(u - uc);
  return w * (1 - Math.hypot((u - uc) / w, (v - vv) / C.cap));
}
function buildCanyon(L, C) {
  // the edge, all the way round: out along one side, round the far end, back along the other, round the inner end
  const ring = [];
  const pt = (v, side) => { const [uc, w] = canyonAt(C, v); return [uc + side * w, v]; };
  for (let v = C.end; v <= C.far; v += 6) ring.push(pt(v, 1));
  for (let a = 1; a < 12; a++) { const t = a / 12 * Math.PI, [uc, w] = canyonAt(C, C.far); ring.push([uc + w * Math.cos(t), C.far + C.cap * Math.sin(t)]); }
  for (let v = C.far; v >= C.end; v -= 6) ring.push(pt(v, -1));
  for (let a = 1; a < 12; a++) { const t = a / 12 * Math.PI, [uc, w] = canyonAt(C, C.end); ring.push([uc - w * Math.cos(t), C.end - C.cap * Math.sin(t)]); }
  const world2 = ([u, v]) => [C.x + C.ux * u + C.ox * v, C.z + C.uz * u + C.oz * v];
  const pts = ring.map(world2), N = pts.length, ROWS = 8, floor = L.y - 3;
  const pos = [], col = [], idx = [];
  for (let i = 0; i < N; i++) {
    const [x, z] = pts[i], [xa, za] = pts[(i + N - 1) % N], [xb, zb] = pts[(i + 1) % N];
    let tx = xb - xa, tz = zb - za; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    let nx = tz, nz = -tx;                                             // outward (away from the canyon's middle)
    if (canyonIn(C, x + nx * 4, z + nz * 4) > canyonIn(C, x, z)) { nx = -nx; nz = -nz; }
    const rim = terrainHeight(x + nx * 5, z + nz * 5);
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS, io = lerp(-5, 13, t) + (r && r < ROWS ? 2.6 * Math.sin(i * 1.7 + r * 2.3) + 1.4 * Math.sin(i * 0.43 + r) : 0);
      const y = r === 0 ? rim + 0.3 : lerp(rim, floor - 1, Math.pow(t, 0.9)) + (r < ROWS ? 1.5 * Math.sin(i * 0.9 + r * 4.1) : 0);
      pos.push(x - nx * io, y, z - nz * io);
      // strata: bands of grey and brown-grey, a little snow caught on the top
      const band = 0.5 + 0.5 * Math.sin(y * 0.45 + Math.sin(i * 0.2) * 1.5), shade = 0.82 + 0.12 * band, snow = r === 0 ? 1 : r === 1 ? 0.45 : 0;
      col.push(lerp(0.4 * shade, 0.95, snow), lerp(0.4 * shade * 0.96, 0.96, snow), lerp(0.43 * shade * 0.92, 0.99, snow));
    }
  }
  for (let i = 0; i < N; i++) for (let r = 0; r < ROWS; r++) {
    const a = i * (ROWS + 1) + r, b = ((i + 1) % N) * (ROWS + 1) + r;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  world.add(new THREE.Mesh(g, lambert(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide })));
  // the frozen river winding down the bottom
  const rp = [], ri = [];
  for (let v = C.end - 20, n = 0; v <= C.far + 30; v += 8, n++) {
    const [uc, w] = canyonAt(C, clamp(v, C.end, C.far)), half = w * 0.28 * (1 + 0.25 * Math.sin(v / 37));
    for (const sd of [-1, 1]) { const [x, z] = world2([uc + sd * half, v]); rp.push(x, L.y, z); }
    if (n) { const a = rp.length / 3 - 4; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setIndex(ri); rg.computeVertexNormals();
  world.add(new THREE.Mesh(rg, new THREE.MeshPhongMaterial({ color: 0x7fc0e0, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide })));
}
// Things on an open-water lake (Joshua 12-05): sailboats, a few rowing boats, buoys in lines, a
// wooden jetty with a moored boat, and lily pads near the banks. All static, all kept clear of the road.
function lakeProps(L) {
  let seed = 4242; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clearOfRoad = (x, z, m) => { for (let i = 0; i < SAMPLES; i += 2) if ((x - PX[i]) ** 2 + (z - PZ[i]) ** 2 < (WALL + m) ** 2) return false; return true; };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const [x, z] of L.shore) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const spot = (inMin, inMax, road, tries = 400) => {
    for (let t = 0; t < tries; t++) {
      const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), d = polyDist(L.shore, x, z);
      if (d >= inMin && d <= inMax && clearOfRoad(x, z, road)) return [x, z];
    }
    return null;
  };
  const y = L.y, white = lambert(0xf4f1ea), wood = lambert(0x8a5a36), dark = lambert(0x3b2a20);
  const add = (geo, mat, x, yy, z, ry) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); m.rotation.y = ry || 0; world.add(m); return m; };
  // sailboats: a hull, a mast and two triangular sails, in a few colours
  const sailCols = [0xffffff, 0xff5a4e, 0xffc93e, 0x4fb3ff, 0xffffff];
  const hullGeo = new THREE.BoxGeometry(2.2, 0.9, 6.4); hullGeo.translate(0, 0.25, 0);
  const tri = (w, h) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, h, 0, 0, 0, w], 3)); g.computeVertexNormals(); return g; };
  for (let b = 0; b < 7; b++) {
    const at = spot(14, 1e9, 14); if (!at) continue;
    const grp = new THREE.Group(), hullMat = lambert([0xf4f1ea, 0x1f4f7a, 0xb8322c][b % 3]);
    grp.add(new THREE.Mesh(hullGeo, hullMat));
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 5.6), wood); deck.position.y = 0.72; grp.add(deck);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 9, 6), white); mast.position.set(0, 5.2, 0.6); grp.add(mast);
    const sailMat = lambert(sailCols[b % sailCols.length], { side: THREE.DoubleSide });
    const main = new THREE.Mesh(tri(3.6, 8), sailMat); main.position.set(0, 1.2, 0.7); main.rotation.y = 0.45; grp.add(main);      // main sail, behind the mast
    const jib = new THREE.Mesh(tri(-2.6, 7), sailMat); jib.position.set(0, 1.4, 0.5); jib.rotation.y = 0.35; grp.add(jib);        // jib, in front
    grp.position.set(at[0], y, at[1]); grp.rotation.y = R() * Math.PI * 2; grp.rotation.z = (R() - 0.5) * 0.12;
    world.add(grp);
  }
  // rowing boats, near the banks
  const rowGeo = new THREE.BoxGeometry(1.4, 0.5, 3.6); rowGeo.translate(0, 0.1, 0);
  for (let b = 0; b < 4; b++) {
    const at = spot(3, 14, 10); if (!at) continue;
    add(rowGeo, lambert([0x2f8f6a, 0xd8572a, 0xe8d6a8, 0x3a6fb0][b]), at[0], y, at[1], R() * 6.28);
  }
  // buoys: red and white floats with a little cap, scattered in loose lines
  const buoyGeo = new THREE.SphereGeometry(0.55, 10, 8), capGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6);
  const red = lambert(0xe0322c), wht = lambert(0xfafafa);
  for (let line = 0; line < 4; line++) {
    const a = spot(10, 1e9, 9); if (!a) continue;
    const ang = R() * Math.PI * 2;
    for (let k = 0; k < 6; k++) {
      const x = a[0] + Math.cos(ang) * k * 7, z = a[1] + Math.sin(ang) * k * 7;
      if (polyDist(L.shore, x, z) < 4 || !clearOfRoad(x, z, 8)) continue;
      add(buoyGeo, k % 2 ? wht : red, x, y + 0.15, z);
      add(capGeo, k % 2 ? red : wht, x, y + 0.9, z);
    }
  }
  // a wooden jetty from the bank with a boat tied up
  const shore = spot(-3, 2, 18, 800);
  if (shore) {
    let ins = null; for (let t = 0; t < 36 && !ins; t++) { const a = t / 36 * Math.PI * 2, x = shore[0] + Math.cos(a) * 20, z = shore[1] + Math.sin(a) * 20;
      if (polyDist(L.shore, x, z) > 10 && clearOfRoad(x, z, 14)) ins = [x, z, a]; }
    if (ins) {
      const len = 22, ry = -ins[2] + Math.PI / 2, cx = shore[0] + Math.cos(ins[2]) * len / 2, cz = shore[1] + Math.sin(ins[2]) * len / 2;
      const deck = add(new THREE.BoxGeometry(2.6, 0.3, len), wood, cx, y + 1.1, cz, ry);
      for (let k = 0; k <= 5; k++) for (const sd of [-1, 1]) {
        const t = k / 5 - 0.5, px = cx + Math.cos(ins[2]) * t * len + Math.cos(ins[2] + Math.PI / 2) * sd * 1.2, pz = cz + Math.sin(ins[2]) * t * len + Math.sin(ins[2] + Math.PI / 2) * sd * 1.2;
        add(new THREE.CylinderGeometry(0.16, 0.16, 3, 6), dark, px, y, pz);
      }
      const bx = shore[0] + Math.cos(ins[2]) * len * 0.8 + Math.cos(ins[2] + Math.PI / 2) * 2.8, bz = shore[1] + Math.sin(ins[2]) * len * 0.8 + Math.sin(ins[2] + Math.PI / 2) * 2.8;
      add(rowGeo, lambert(0xd8572a), bx, y, bz, ry);
      void deck;
    }
  }
  // lily pads near the banks
  const pads = [];
  for (let k = 0; k < 120; k++) { const at = spot(1, 10, 6, 30); if (at) pads.push(at); }
  if (pads.length) {
    const im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.9, 9, 0.3, Math.PI * 1.8).rotateX(-Math.PI / 2), lambert(0x4f8f3a, { side: THREE.DoubleSide }), pads.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    pads.forEach(([x, z], k) => { q.setFromAxisAngle(upv, R() * 6.28); m.compose(v.set(x, y + 0.04, z), q, sc.setScalar(0.6 + R() * 0.8)); im.setMatrixAt(k, m); });
    world.add(im);
  }
}
// the canyon bridge's deck (Mountain Hard): its stone parapets are the walls, no striped barriers on it (Joshua 12-14)
const canyonDeck = k => BR[k] === 9 && !!(TRACK && TRACK.data.lake && TRACK.data.lake.canyon);
const PARAPET_H = 0.55;   // Lakeside bridge walls: 0.55 m + 0.12 m coping (the barriers elsewhere are 1.1 m)
function buildLake(stone) {
  const L = TRACK.data.lake, id = 9;
  let k0 = L.t0 || 0; if (L.shore) while (BR[k0] !== id) k0 = wrap(k0 + 1);
  const WB = wallAt(k0), W = WB + 0.9;
  // the water / ice: a strip either side of the bridge, a little wider than the lake so the shore hides its edge
  // (a shoreline lake is one flat shape, pushed 10 m out so the sloping bank covers its edge)
  const pos = [], uv = [], idx = [];
  if (L.shore) {
    let cx = 0, cz = 0; L.shore.forEach(([x, z]) => { cx += x; cz += z; }); cx /= L.shore.length; cz /= L.shore.length;
    const shape = new THREE.Shape(L.shore.map(([x, z]) => { const dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz) || 1; return new THREE.Vector2(x + dx / l * 10, -(z + dz / l * 10)); }));
    const sg = new THREE.ShapeGeometry(shape, 8); sg.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(sg, new THREE.MeshPhongMaterial({ color: 0x2a7fa8, shininess: 90, specular: 0xffe6c8, side: THREE.DoubleSide }));
    water.position.y = L.y; world.add(water);
    lakeProps(L);
  }
  const C = canyonInfo();
  if (C) buildCanyon(L, C);
  if (!L.shore && !C) for (let s = 0; s <= L.len; s += 2) {
    const k = wrap(L.t0 + s), r = lakeReach(s / L.len) + 14;
    for (const o of [-r, r]) { const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o; pos.push(x, L.y, z); uv.push(x / 14, z / 14); }
    if (s) { const a = pos.length / 3 - 4; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  if (!L.shore && !C) for (const [k, dir] of [[L.t0, -1], [wrap(L.t0 + L.len), 1]]) {        // round caps under the banks
    const c = pos.length / 3; pos.push(PX[k], L.y, PZ[k]); uv.push(PX[k] / 14, PZ[k] / 14);
    for (let a = 0; a <= 12; a++) {
      const t = Math.PI * a / 12, ox = NX[k] * Math.cos(t) + TX[k] * dir * Math.sin(t), oz = NZ[k] * Math.cos(t) + TZ[k] * dir * Math.sin(t);
      const x = PX[k] + ox * 16, z = PZ[k] + oz * 16; pos.push(x, L.y, z); uv.push(x / 14, z / 14);
      if (a) idx.push(c, c + a, c + a + 1);
    }
  }
  if (!L.shore && !C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const water = new THREE.Mesh(g, new THREE.MeshPhongMaterial(L.ice ? { color: 0x7fc0e0, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide }
    : { color: 0x2a8fb0, shininess: 90, specular: 0x9ff6ff, side: THREE.DoubleSide }));
  world.add(water);
  }
  // a gorge (Mountain Hard, 12-13): grey rock walls from just under the road down to the frozen river,
  // following the lens of the ice either side of the bridge
  if (L.gorge && !C) {
    const rock = lambert(0x80858f, { side: THREE.DoubleSide, flatShading: true });   // plain grey granite (the stone texture is mossy)
    for (const sd of [1, -1]) {
      const gp = [], gu = [], gi = []; let prev = false;
      for (let s = 0; s <= L.len; s += 2) {
        if (lakeReach(s / L.len) < WALL + 2) { prev = false; continue; }   // (not near the bridge's ends, where the lens narrows)
        const k = wrap(L.t0 + s), r = lakeReach(s / L.len) + 3, x = PX[k] + NX[k] * sd * r, z = PZ[k] + NZ[k] * sd * r;
        const top = H[k] - 0.6, jag = 1.5 * Math.sin(s * 0.7 + sd) + 0.8 * Math.sin(s * 1.9);
        gp.push(x + NX[k] * sd * jag, top, z + NZ[k] * sd * jag, x - NX[k] * sd * 2, L.y - 1, z - NZ[k] * sd * 2);
        gu.push(s * SEG / 10, top / 10, s * SEG / 10, (L.y - 1) / 10);
        if (prev) { const a = gp.length / 3 - 4; gi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        prev = true;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2));
      g.setIndex(gi); g.computeVertexNormals();
      world.add(new THREE.Mesh(g, rock));
    }
  }
  // the deck and parapets
  const mat = lambert(0xffffff, { map: stone, side: THREE.DoubleSide });
  const span = i => BR[i] === id && BR[wrap(i + 1)] === id;
  if (L.shore) {
    // Lakeside (Joshua 12-11): low stone walls (PARAPET_H) so the lake shows from the chase cams;
    // they stand on the barrier line, so they are still the solid walls you bounce off
    const PH = PARAPET_H, T = 0.7, Wo = WB + T, cap = lambert(0xd8d0bc, { map: stone, side: THREE.DoubleSide });
    sweep([[Wo, 0], [Wo, -1.8], [-Wo, -1.8], [-Wo, 0]], span, mat, null, 6);
    for (const sd of [1, -1]) {
      sweep([[sd * WB, 0], [sd * WB, PH], [sd * Wo, PH], [sd * Wo, 0]], span, mat, null, 2.4);
      sweep([[sd * (WB - 0.06), PH], [sd * (WB - 0.06), PH + 0.12], [sd * (Wo + 0.06), PH + 0.12], [sd * (Wo + 0.06), PH]], span, cap, null, 2.4);   // coping
    }
    // stone posts where the barriers meet the bridge walls
    const posts = [];
    for (let i = 0; i < SAMPLES; i++) {
      const a = BR[i] === id, b = BR[wrap(i + 1)] === id;
      if (a === b) continue;
      const k = a ? i : wrap(i + 1);
      for (const sd of [1, -1]) {
        const o = sd * (WB + T / 2), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
        posts.push([x, H[k] + BANK[k] * o - 0.8, z, Math.atan2(TX[k], TZ[k])]);
      }
    }
    if (posts.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 2.3, 1.3).translate(0, 1.15, 0), cap, posts.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
      posts.forEach(([x, y, z, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, y, z), q, one); im.setMatrixAt(k, m); });
      world.add(im);
    }
  } else {
  sweep([[W, 1.35], [W, -1.8], [-W, -1.8], [-W, 1.35]], span, mat, null, 6);
  for (const sd of [1, -1]) sweep([[sd * WB, C ? -0.1 : 0.95], [sd * WB, 1.35], [sd * W, 1.35]], span, mat, null, 6);   // (canyon: the parapet's inner face down to the deck)
  }
  // pillars standing in the water / ice, every 12 m or so
  const pillars = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (!(BR[i] === id && BR[wrap(i - 3)] === id && BR[wrap(i + 3)] === id) || loopDelta(i - k0) % (C ? 10 : 4) !== 0) continue;   // (a canyon: tall piers every 30 m)
    for (const sd of [1, -1]) {
      const x = PX[i] + NX[i] * sd * (WB - 1.5), z = PZ[i] + NZ[i] * sd * (WB - 1.5);
      const top = H[i] + BANK[i] * sd * (WB - 1.5) - 1.8, base = C ? Math.min(groundAt(x, z), L.y) - 4 : L.y - 2;
      if (top - base > 0.5) pillars.push([x, z, base, top, Math.atan2(TX[i], TZ[i])]);
    }
  }
  if (pillars.length) {
    const im = new THREE.InstancedMesh(C ? new THREE.CylinderGeometry(2.2, 3.4, 1, 8).translate(0, 0.5, 0) : new THREE.BoxGeometry(2.6, 1, 2.6).translate(0, 0.5, 0), C ? lambert(0xa4a6ab, { flatShading: true }) : mat, pillars.length);   // (canyon piers: plain concrete)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    pillars.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
    world.add(im);
  }
}
// The volcano (Volcano Ridge, 12-05): a lake of lava in the crater (glowing, slowly drifting crust),
// a warm glow over it and smoke rising out of the crater. The rim and the causeway are terrain.
let lava = null;
