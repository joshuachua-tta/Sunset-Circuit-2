// ---------------------------------------------------------------- the quarry (Desert Hard, Joshua 12-13)
// A big open pit (def.quarry): outside the rim outline the ground is flat at T.quarry.rim; inside, the
// pit wall drops in three benches to the floor. Roads in the pit stand on rock benches and causeways
// (the ground rises to meet any raised road and falls away from it), and are cut into the wall where
// they run along it: those cliffside shelves get a vertical rock face (buildQuarryFaces). The mine shaft
// (tunnel style 'mine') runs under the flat ground outside the rim.
const QUARRY_WALL = 34;          // how far the pit wall reaches in from the rim (m)
const quarryInfo = () => (TRACK && TRACK.data.quarry) || null;
// the bare pit, before any road: rim height outside, three benches down the wall, the floor inside
function quarryWallY(Q, x, z) {
  const pd = polyDist(Q.pit, x, z);                      // + inside the pit
  if (pd <= 0) return Q.rim;
  const noise = 1.2 * Math.sin(x * 0.07 + z * 0.05) + 0.8 * Math.sin(x * 0.13 - z * 0.11);
  if (pd >= QUARRY_WALL) return Q.floor - 0.45 + 0.25 * Math.sin(x * 0.05) * Math.sin(z * 0.04);
  const u = (1 - pd / QUARRY_WALL) * 3, n = Math.floor(u), f = u - n;
  const t = (n + smooth01((f - 0.3) / 0.7)) / 3;          // flat bench for the first 30%, then a steep face
  return lerp(Q.floor - 0.45, Q.rim, t) + noise * Math.min(1, pd / 6) * Math.min(1, (QUARRY_WALL - pd) / 6);
}
function quarryHeight(x, z) {
  const Q = quarryInfo();
  let h = quarryWallY(Q, x, z), cap = 1e9, emb = -1e9;
  for (let i = 0; i < SAMPLES; i += 2) {
    if (BR[i] || TUN[i]) continue;                       // ground under a bridge follows the road below; the shaft is underground
    const d2 = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2;
    if (d2 > (WALL + 60) ** 2) continue;
    const out = Math.max(0, Math.sqrt(d2) - WALL - 1);
    cap = Math.min(cap, H[i] - 0.45 + out);              // never above a road; the wall beside it rises 1:1 (the rock face hides it)
    emb = Math.max(emb, H[i] - 0.45 - 1.2 * out);        // a raised road stands on a rock bench that falls away steeply
  }
  return Math.min(Math.max(h, emb), cap);
}
// rock strata for the pit walls: warm bands that follow the height, so benches line up all round
function quarryColour(y, steep) {
  const Q = quarryInfo(), b = (y - Q.floor) / 2.6;
  const band = 0.5 + 0.5 * Math.sin(b * 2.1) * Math.sin(b * 0.7 + 1.3);
  const rock = [lerp(0.98, 0.78, band), lerp(0.78, 0.5, band), lerp(0.62, 0.38, band)];
  const k = smooth01((steep - 0.22) / 0.3), pit = smooth01((Q.rim - 4 - y) / 8);   // the pit floor: dustier, paler grey-tan
  const base = [lerp(1, 0.93, pit), lerp(1, 0.86, pit), lerp(1, 0.8, pit)];
  return [lerp(base[0], rock[0], k), lerp(base[1], rock[1], k), lerp(base[2], rock[2], k)];
}
// layered sandstone for the cut rock faces (v runs with world height)
let quarryRockTex = null;
function quarryRockTexture() {
  if (quarryRockTex) return quarryRockTex;
  quarryRockTex = canvasTexture(256, 256, (g, w, h) => {
    let s = 9137; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let y = 0;
    while (y < h) {                                   // strata: bands of different sandstone
      const bh = 10 + R() * 26, l = 40 + R() * 18;
      g.fillStyle = 'hsl(' + (16 + R() * 14) + ',' + (40 + R() * 18) + '%,' + l + '%)'; g.fillRect(0, y, w, bh + 1);
      y += bh;
    }
    for (let i = 0; i < 40; i++) {                    // vertical cracks and drill marks
      const x = R() * w, y0 = R() * h, L = 20 + R() * 90;
      g.fillStyle = 'rgba(40,18,8,0.35)'; g.fillRect(x, y0, 1 + R() * 1.5, L);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(30,12,4,0.14)' : 'rgba(255,230,200,0.1)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  });
  quarryRockTex.wrapS = quarryRockTex.wrapT = THREE.RepeatWrapping;
  return quarryRockTex;
}
// Cliffside shelves: wherever the pit wall stands higher than the road just past its barrier, a rock
// face rises straight up from behind the barrier to the wall's own height, leaning back a little.
function buildQuarryFaces() {
  const Q = quarryInfo();
  const pos = [], uv = [], idx = [];
  for (const side of [1, -1]) {
    const top = new Float32Array(SAMPLES);
    for (let k = 0; k < SAMPLES; k++) {
      if (BR[k] || TUN[k]) continue;
      const o = side * (wallAt(k) + 10);
      const behind = Math.min(quarryWallY(Q, PX[k] + NX[k] * o, PZ[k] + NZ[k] * o), H[k] + 26);
      top[k] = behind - H[k];
    }
    // smooth the top edge, and only keep faces taller than 3 m
    const sm = Float32Array.from(top, (_, k) => { let t = 0; for (let j = -3; j <= 3; j++) t += top[wrap(k + j)]; return t / 7; });
    for (let k = 0; k < SAMPLES; k++) {
      const j = wrap(k + 1);
      if (sm[k] < 3 || sm[j] < 3 || BR[k] || TUN[k] || TUN[j]) continue;
      const base = pos.length / 3;
      for (const m of [k, j]) {
        const o = safeOff(m, side * (wallAt(m) + 0.9)), lean = side * Math.min(4, sm[m] * 0.12);
        const rough = 0.6 * Math.sin(m * 0.9) + 0.4 * Math.sin(m * 2.3);
        const x0 = PX[m] + NX[m] * o, z0 = PZ[m] + NZ[m] * o, y0 = H[m] + BANK[m] * clamp(o, -WALL, WALL) - 1.5;
        const x1 = PX[m] + NX[m] * (o + lean + side * rough), z1 = PZ[m] + NZ[m] * (o + lean + side * rough), y1 = H[m] + sm[m];
        pos.push(x0, y0, z0, x1, y1, z1);
        uv.push(m * SEG / 14, y0 / 14, m * SEG / 14, y1 / 14);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  world.add(new THREE.Mesh(g, lambert(0xffffff, { map: quarryRockTexture(), side: THREE.DoubleSide })));
}
// The flat desert round the quarry: four big slabs at rim height round the terrain grid (a single
// big plane would put a lid on the pit).
function buildQuarryPlain(T, material) {
  const Q = quarryInfo(), x0 = T.x0, z0 = T.z0, x1 = T.x0 + (T.nx - 1) * T.step, z1 = T.z0 + (T.nz - 1) * T.step, F = 3500;
  const pos = [], uv = [], idx = [];
  const slab = (ax, az, bx, bz) => {
    const b = pos.length / 3;
    for (const [x, z] of [[ax, az], [bx, az], [ax, bz], [bx, bz]]) { pos.push(x, Q.rim - 0.02, z); uv.push(x / 14, z / 14); }
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  };
  slab(x0 - F, z0 - F, x1 + F, z0); slab(x0 - F, z1, x1 + F, z1 + F);
  slab(x0 - F, z0, x0, z1); slab(x1, z0, x1 + F, z1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  world.add(new THREE.Mesh(g, material));
}
// The mine shaft (tunnel style 'mine', Joshua 12-13): a traditional rock cave held up by wooden beams,
// with rail track laid wall to wall (onPlanks, the viaduct deck texture) and warm lantern light (the
// hemisphere light turns amber inside, see updateTunnel). Rough rock lumps break up the bore, a timber
// set (two posts, a cap beam and corner braces) stands every ~9 m, log guard rails run along both
// barrier lines, and the mouths in the pit wall have heavy timber frames.
function buildMineShaft(groundTex) {
  const { t0, len } = TRACK.data.tun, W = wallAt(t0) + 1.4, t1 = wrap(t0 + len);
  const inT = i => TUN[i] && TUN[wrap(i + 1)];
  const rock = quarryRockTexture();
  const inner = [[W, -1], [W * 1.04, 2.5], [W, 5.0], [W * 0.8, 7.0], [W * 0.45, 8.1], [0, 8.4], [-W * 0.45, 8.1], [-W * 0.8, 7.0], [-W, 5.0], [-W * 1.04, 2.5], [-W, -1]];
  sweep(inner, inT, lambert(0xa0704c, { map: rock, side: THREE.DoubleSide, emissive: 0x3a1a08 }), null, 7);
  const floor = lambert(0x7a5a3e, { map: groundTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (const sd of [1, -1]) sweep([[sd * (W - 1.5), 0.04], [sd * W, 0.04]], inT, floor, null, 6);
  // the rock over the shaft, up to the ground (so nothing shows through from the pit)
  const roof = [], RW2 = W + 6;
  for (let o = RW2; o >= -RW2 - 0.01; o -= RW2 / 6) roof.push([o, 0]);
  const roofY = (k, x, z) => Math.max(groundAt(x, z) - 0.3, H[k] + 9.5);
  sweep(roof, inT, lambert(0xb08a6a, { map: rock, side: THREE.DoubleSide }), (k, p, x, z) => roofY(k, x, z), 12);
  const wood = lambert(0x5a3820, { emissive: 0x1a0c04 }), dark = lambert(0x2e241e);
  // log guard rails on the barrier lines
  for (const sd of [1, -1]) {
    const b = k => sd * wallAt(k);
    sweep([[sd * (wallAt(t0)), 0.0], [sd * wallAt(t0), 0.7], [sd * (wallAt(t0) + 0.45), 0.7], [sd * (wallAt(t0) + 0.45), 0.0]], inT, wood, null, 3);
  }
  const posts = [], beams = [], braces = [], lamps = [], glows = [], lumps = [];
  const e = new THREE.Euler(), yawAt = k => Math.atan2(TX[k], TZ[k]);
  let R = 4242; const rnd = () => (R = (R * 16807) % 2147483647) / 2147483647;
  for (let s = 2; s < len - 1; s += 3) {
    const k = wrap(t0 + s), yaw = yawAt(k);
    for (const sd of [1, -1]) {
      const o = safeOff(k, sd * (W - 0.5)), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
      posts.push([x, H[k] + 3.4, z, yaw]);
      const ob = safeOff(k, sd * (W - 1.3));
      braces.push([PX[k] + NX[k] * ob, H[k] + 6.3, PZ[k] + NZ[k] * ob, yaw, sd]);
    }
    beams.push([PX[k], H[k] + 6.95, PZ[k], yaw, W * 2 - 0.2]);
    if ((s / 3) % 2 === 0) {                           // an oil lantern hanging from every other cap beam
      const sd = (s / 6) % 2 < 1 ? 1 : -1, o = safeOff(k, sd * W * 0.5), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
      lamps.push([x, H[k] + 6.1, z, yaw]); glows.push([x, H[k] + 6.1, z]);
    }
  }
  for (let s = 1; s < len; s++) {                      // rock lumps on the walls and roof, so it reads as a cave
    const k = wrap(t0 + s);
    for (let n = 0; n < 2; n++) {
      const a = rnd() * Math.PI, o = Math.cos(a) * W * 1.12, y = 0.6 + Math.sin(a) * 8.6;
      const oo = safeOff(k, o);
      lumps.push([PX[k] + NX[k] * oo, H[k] + y, PZ[k] + NZ[k] * oo, 0.7 + rnd() * 0.9, rnd() * 6]);
    }
  }
  // the two mouths: a rock face filling the gap up to the ground, with the bore cut out, and a heavy timber frame
  for (const [k, out] of [[t0, -1], [t1, 1]]) {
    const outer = roof.map(([o]) => { const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o; return new THREE.Vector2(o, roofY(k, x, z) - H[k] + 2); });
    outer.push(new THREE.Vector2(-RW2, -3), new THREE.Vector2(RW2, -3));
    const shape = new THREE.Shape(outer);
    shape.holes.push(new THREE.Path(inner.map(([o, y]) => new THREE.Vector2(o, y))));
    const g = new THREE.ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv;
    for (let v = 0; v < p.count; v++) {
      const o = p.getX(v), y = p.getY(v);
      uv.setXY(v, o / 14, (H[k] + y) / 14);
      p.setXYZ(v, PX[k] + NX[k] * o, H[k] + y, PZ[k] + NZ[k] * o);
    }
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, lambert(0xffffff, { map: rock, side: THREE.DoubleSide })));
    const frame = new THREE.Group();
    frame.position.set(PX[k] + TX[k] * out * 0.8, H[k], PZ[k] + TZ[k] * out * 0.8);
    frame.rotation.y = yawAt(k);
    const box = (w, h, d, x, y, mt) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt); b.position.set(x, y, 0); frame.add(b); };
    for (const sd of [1, -1]) { box(1.2, 9.4, 1.2, sd * (W + 0.1), 4.2, wood); box(0.5, 2.4, 0.5, sd * (W - 1.3), 7.7, wood); }
    box(W * 2 + 2.8, 1.3, 1.4, 0, 8.9, wood);
    box(W * 1.1, 1.4, 0.3, 0, 10.3, dark);            // a dark sign board over the mouth
    world.add(frame);
    for (const sd of [1, -1]) { const o = sd * (W + 1.3), d = out * 1.4; glows.push([PX[k] + NX[k] * o + TX[k] * d, H[k] + 6, PZ[k] + NZ[k] * o + TZ[k] * d]); }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  const place = (geo, mat, list, fit) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((it, n) => { fit(it); m.compose(v, q, sc); im.setMatrixAt(n, m); });
    world.add(im);
  };
  place(new THREE.BoxGeometry(0.6, 6.8, 0.6), wood, posts, ([x, y, z, yaw]) => { v.set(x, y, z); q.setFromEuler(e.set(0, yaw, 0)); sc.set(1, 1, 1); });
  place(new THREE.BoxGeometry(1, 0.65, 0.65), wood, beams, ([x, y, z, yaw, L]) => { v.set(x, y, z); q.setFromEuler(e.set(0, yaw, 0)); sc.set(L, 1, 1); });
  place(new THREE.BoxGeometry(0.3, 1.9, 0.3), wood, braces, ([x, y, z, yaw, sd]) => { v.set(x, y, z); q.setFromEuler(e.set(0, yaw, sd * 0.75, 'YXZ')); sc.set(1, 1, 1); });
  place(new THREE.DodecahedronGeometry(1, 0), lambert(0x9a6a48, { map: rock }), lumps, ([x, y, z, r, a]) => { v.set(x, y, z); q.setFromEuler(e.set(a, a * 1.7, 0)); sc.set(r, r * 0.8, r); });
  place(new THREE.BoxGeometry(0.4, 0.55, 0.4), new THREE.MeshBasicMaterial({ color: 0xffc070 }), lamps, ([x, y, z]) => { v.set(x, y, z); q.identity(); sc.set(1, 1, 1); });
  glowPoints(glows, 0xffa040, 5);
}
