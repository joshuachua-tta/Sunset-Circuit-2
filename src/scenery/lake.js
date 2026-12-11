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
function lakeReach(s) { return LAKE_W * Math.sqrt(Math.max(0, Math.sin(Math.PI * s))); }   // s: 0..1 along the bridge
// how far inside the lake a point is (metres in from the shore, < 0 outside), and the nearest bridge sample
function lakeIn(x, z) {
  const L = TRACK && TRACK.data.lake;
  if (!L) return -1e9;
  if (L.shore) return polyDist(L.shore, x, z);
  let best = 1e18, bs = 0;
  for (let s = 0; s <= L.len; s += 2) { const k = wrap(L.t0 + s), d = (x - PX[k]) ** 2 + (z - PZ[k]) ** 2; if (d < best) { best = d; bs = s; } }
  return lakeReach(bs / Math.max(1, L.len)) - Math.sqrt(best);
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
  if (!L.shore) for (let s = 0; s <= L.len; s += 2) {
    const k = wrap(L.t0 + s), r = lakeReach(s / L.len) + 14;
    for (const o of [-r, r]) { const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o; pos.push(x, L.y, z); uv.push(x / 14, z / 14); }
    if (s) { const a = pos.length / 3 - 4; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  if (!L.shore) for (const [k, dir] of [[L.t0, -1], [wrap(L.t0 + L.len), 1]]) {        // round caps under the banks
    const c = pos.length / 3; pos.push(PX[k], L.y, PZ[k]); uv.push(PX[k] / 14, PZ[k] / 14);
    for (let a = 0; a <= 12; a++) {
      const t = Math.PI * a / 12, ox = NX[k] * Math.cos(t) + TX[k] * dir * Math.sin(t), oz = NZ[k] * Math.cos(t) + TZ[k] * dir * Math.sin(t);
      const x = PX[k] + ox * 16, z = PZ[k] + oz * 16; pos.push(x, L.y, z); uv.push(x / 14, z / 14);
      if (a) idx.push(c, c + a, c + a + 1);
    }
  }
  if (!L.shore) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const water = new THREE.Mesh(g, new THREE.MeshPhongMaterial(L.ice ? { color: 0x7fc0e0, shininess: 140, specular: 0xffffff, side: THREE.DoubleSide }
    : { color: 0x2a8fb0, shininess: 90, specular: 0x9ff6ff, side: THREE.DoubleSide }));
  world.add(water);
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
  for (const sd of [1, -1]) sweep([[sd * WB, 0.95], [sd * WB, 1.35], [sd * W, 1.35]], span, mat, null, 6);
  }
  // pillars standing in the water / ice, every 12 m or so
  const pillars = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (!(BR[i] === id && BR[wrap(i - 3)] === id && BR[wrap(i + 3)] === id) || loopDelta(i - k0) % 4 !== 0) continue;
    for (const sd of [1, -1]) {
      const x = PX[i] + NX[i] * sd * (WB - 1.5), z = PZ[i] + NZ[i] * sd * (WB - 1.5);
      const top = H[i] + BANK[i] * sd * (WB - 1.5) - 1.8, base = L.y - 2;
      if (top - base > 0.5) pillars.push([x, z, base, top, Math.atan2(TX[i], TZ[i])]);
    }
  }
  if (pillars.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1, 2.6).translate(0, 0.5, 0), mat, pillars.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    pillars.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
    world.add(im);
  }
}
// The volcano (Volcano Ridge, 12-05): a lake of lava in the crater (glowing, slowly drifting crust),
// a warm glow over it and smoke rising out of the crater. The rim and the causeway are terrain.
let lava = null;
