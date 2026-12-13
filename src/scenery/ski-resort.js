// ---------------------------------------------------------------- ski resort (Twin Bowls, 12-13)
// def.ski = { gondola: [valley, top], hills: [[x, z, radius, height], ...] } (before scale). The first hill
// is the ski hill: groomed pistes with marker poles and skiers sliding down them, and the gondola's top
// station. A ski village of chalets lines both sides of the start straight. skiBlocked keeps trees off it all.
let SKI = null;
const skiSkiers = [], skiCabins = [];
function skiInfo() {
  if (!TRACK || !TRACK.ski) return null;
  if (SKI && SKI.def === TRACK.ski && SKI.n === SAMPLES && SKI.p0 === PX[1]) return SKI;
  const sc = TRACK.scale || 1, d = TRACK.ski;
  const hills = (d.hills || []).map(([x, z, R, h]) => ({ x: x * sc, z: z * sc, R: R * sc, h }));
  let cx = 0, cz = 0;
  for (let i = 0; i < SAMPLES; i++) { cx += PX[i]; cz += PZ[i]; }
  cx /= SAMPLES; cz /= SAMPLES;
  // pistes: three lanes down the ski hill's face towards the track
  const pistes = [];
  if (hills[0]) {
    const H0 = hills[0], base = Math.atan2(cz - H0.z, cx - H0.x);
    for (const da of [-0.55, 0, 0.55]) {
      const a = base + da, ux = Math.cos(a), uz = Math.sin(a);
      pistes.push({ x0: H0.x + ux * H0.R * 0.12, z0: H0.z + uz * H0.R * 0.12, x1: H0.x + ux * H0.R * 0.92, z1: H0.z + uz * H0.R * 0.92, ux, uz, w: 11 });
    }
  }
  // the village: chalets in two staggered rows each side of the start straight, behind the stands
  const chalets = [];
  for (let k = -26; k <= 30; k += 4) for (const side of [1, -1]) for (const row of [0, 1]) {
    if ((((k + 26) / 4 + row + (side > 0 ? 0 : 1)) % 2) !== 0) continue;
    const i = wrap(k), off = side * (WALL + 15 + row * 15 + ((k * 7 + row * 3) % 5));
    chalets.push({ x: PX[i] + NX[i] * off, z: PZ[i] + NZ[i] * off, yaw: Math.atan2(TX[i], TZ[i]) + (side > 0 ? Math.PI / 2 : -Math.PI / 2), big: (k + row) % 3 === 0 });
  }
  const g = d.gondola ? d.gondola.map(([x, z]) => [x * sc, z * sc]) : null;
  SKI = { def: d, n: SAMPLES, p0: PX[1], hills, pistes, chalets, gondola: g };
  return SKI;
}
// extra ground height from the ski hills (added on top of the terrain, never near the road)
function skiHillHeight(x, z, roadDist) {
  const S = skiInfo();
  if (!S) return 0;
  let h = 0;
  for (const hl of S.hills) {
    const r = Math.hypot(x - hl.x, z - hl.z) / hl.R;
    if (r < 1) h += hl.h * (0.5 + 0.5 * Math.cos(Math.PI * r));
  }
  return h * clamp((roadDist - WALL - 30) / 90, 0, 1);
}
const segDist = (x, z, ax, az, bx, bz) => {
  const ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1), 0, 1);
  return Math.hypot(x - ax - ex * t, z - az - ez * t);
};
// true where a tree would stand in the way: on a piste, in the village, by a gondola station or tower
function skiBlocked(x, z) {
  const S = skiInfo();
  if (!S) return false;
  for (const p of S.pistes) if (segDist(x, z, p.x0, p.z0, p.x1, p.z1) < p.w + 6) return true;
  for (const c of S.chalets) if (Math.hypot(x - c.x, z - c.z) < 13) return true;
  if (S.towers) for (const t of S.towers) if (Math.hypot(x - t[0], z - t[1]) < (t[3] ? 16 : 6)) return true;
  return false;
}
function buildSkiResort(th) {
  const S = skiInfo();
  if (!S) return;
  const night = !!th.night, R = seededRng(4711);
  skiSkiers.length = 0; skiCabins.length = 0;
  // ---- chalets: timber walls, a stone base, a steep snowy roof, warm windows (lit at night)
  const wood = lambert(0x7a4a2c), woodDark = lambert(0x4e2e1c), stoneM = lambert(0x9a948a), snow = phongFlat(0xf6f9fc);
  const glass = night ? new THREE.MeshBasicMaterial({ color: 0xffc46a }) : lambert(0x2c3e55, { emissive: 0x101820 });
  for (const c of S.chalets) {
    const w = c.big ? 12 : 9, dp = c.big ? 9 : 7, wallH = c.big ? 6 : 4.2, roofH = c.big ? 4.6 : 3.6;
    const grp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.2, dp + 0.4), stoneM); base.position.y = 0.2; grp.add(base);
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, dp), wood); body.position.y = 0.8 + wallH / 2; grp.add(body);
    // gable roof: two slabs meeting at the ridge, overhanging the walls
    const slope = Math.hypot(dp / 2 + 0.9, roofH), ang = Math.atan2(roofH, dp / 2 + 0.9);
    for (const sd of [1, -1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.45, slope), snow);
      slab.position.set(0, 0.8 + wallH + roofH / 2, sd * (dp / 2 + 0.9) / 2);
      slab.rotation.x = sd * ang; grp.add(slab);
      const eave = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.3, slope), woodDark);
      eave.position.copy(slab.position); eave.position.y -= 0.35; eave.rotation.x = sd * ang; grp.add(eave);
    }
    // the gable ends (triangles)
    const tri = new THREE.Shape([new THREE.Vector2(-dp / 2, 0), new THREE.Vector2(dp / 2, 0), new THREE.Vector2(0, roofH)]);
    for (const sd of [1, -1]) {
      const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), new THREE.MeshLambertMaterial({ color: 0x6a3f25, side: THREE.DoubleSide }));
      m.rotation.y = Math.PI / 2; m.position.set(sd * w / 2, 0.8 + wallH, 0); grp.add(m);
    }
    // windows on the long sides, a balcony on the big ones
    const nw = c.big ? 3 : 2;
    for (const sd of [1, -1]) for (let k = 0; k < nw; k++) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.4), glass);
      win.position.set((k - (nw - 1) / 2) * (w / nw), 0.8 + wallH * 0.55, sd * (dp / 2 + 0.03));
      if (sd < 0) win.rotation.y = Math.PI; grp.add(win);
      if (c.big) { const w2 = win.clone(); w2.position.y += 2.6; grp.add(w2); }
    }
    if (c.big) {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(w * 0.8, 0.9, 1.4), woodDark);
      bal.position.set(0, 0.8 + wallH * 0.5 + 1.6, dp / 2 + 0.7); grp.add(bal);
    }
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1, 2.4, 1), stoneM); chim.position.set(w * 0.28, 0.8 + wallH + roofH * 0.7, -dp * 0.15); grp.add(chim);
    grp.position.set(c.x, groundAt(c.x, c.z) - 0.4, c.z); grp.rotation.y = c.yaw;
    world.add(grp);
  }
  // ---- pistes: a groomed ribbon down each lane with orange marker poles on both edges, and skiers
  const cord = canvasTexture(64, 64, (g2, w, h) => {
    g2.fillStyle = '#dbe7f5'; g2.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g2.fillStyle = 'rgba(80,115,170,0.45)'; g2.fillRect(0, y, w, 1.5); }
  });
  cord.wrapS = cord.wrapT = THREE.RepeatWrapping;
  const pisteMat = lambert(0xaec6e6, { map: cord, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.2, 5).translate(0, 1.1, 0), poleMats = [lambert(0xff7a1a), lambert(0x1f5fd6)];
  for (const p of S.pistes) {
    const L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), steps = Math.ceil(L / 4), nx = -p.uz, nz = p.ux, pos = [], uv = [], idx = [];
    for (let s = 0; s <= steps; s++) for (let k = 0; k <= 4; k++) {
      const t = s / steps, o = (k / 4 - 0.5) * 2 * p.w, x = lerp(p.x0, p.x1, t) + nx * o, z = lerp(p.z0, p.z1, t) + nz * o;
      pos.push(x, groundAt(x, z) + 0.5, z); uv.push(o / 8, t * L / 8);
    }
    for (let s = 0; s < steps; s++) for (let k = 0; k < 4; k++) { const a = s * 5 + k, b = a + 1, c = a + 5, e = c + 1; idx.push(a, c, b, b, c, e); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    world.add(new THREE.Mesh(geo, pisteMat));
    for (let s = 0; s <= L; s += 18) for (const sd of [1, -1]) {
      const t = s / L, x = lerp(p.x0, p.x1, t) + nx * sd * (p.w + 1), z = lerp(p.z0, p.z1, t) + nz * sd * (p.w + 1);
      const m = new THREE.Mesh(poleGeo, poleMats[sd > 0 ? 0 : 1]); m.position.set(x, groundAt(x, z), z); world.add(m);
    }
    for (let k = 0; k < 3; k++) skiSkiers.push(makeSkier(p, R() * L, R));
  }
  // ---- gondola: valley station, towers, two cables, cabins going round
  if (S.gondola) {
    const [A, B] = S.gondola, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, nx = -uz, nz = ux;
    const yaw = Math.atan2(ux, uz), at = s => [A[0] + ux * s, A[1] + uz * s];
    // the cable rides 22 m over whatever is under it (ground or road), towers where the ground is clear
    const below = s => { const [x, z] = at(s); return Math.max(groundAt(x, z), roadBelow(x, z)); };
    const towers = [[0, 0, 0, 1]], nT = Math.max(3, Math.round(L / 120));
    for (let k = 1; k < nT; k++) {
      let s = L * k / nT;
      for (let tries = 0; tries < 30 && distToTrack(...at(s)) < WALL + 8; tries++) s += (tries % 2 ? -1 : 1) * 6 * (tries + 1);
      towers.push([s, 0, 0, 0]);
    }
    towers.push([L, 0, 0, 1]);
    for (const t of towers) {
      let hi = below(t[0]);
      for (let ds = -40; ds <= 40; ds += 5) if (t[0] + ds >= 0 && t[0] + ds <= L) hi = Math.max(hi, below(t[0] + ds) - Math.abs(ds) * 0.15);
      t[1] = groundAt(...at(t[0])); t[2] = Math.max(hi + 20, t[1] + (t[3] ? 9 : 16));
    }
    S.towers = towers.map(t => { const [x, z] = at(t[0]); return [x, z, t[2], t[3]]; });
    const steel = lambert(0x6b7380), cableMat = new THREE.LineBasicMaterial({ color: 0x2a2a30 });
    for (const t of towers) {
      const [x, z] = at(t[0]);
      if (t[3]) {                                   // a station: a timber hall with a glass front and a snowy roof
        const st = new THREE.Group();
        const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 8, 12), wood); hall.position.y = 4; st.add(hall);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.8, 14), snow); roof.position.y = 8.4; st.add(roof);
        const front = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), glass); front.position.set(0, 4.5, 6.05); st.add(front);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.6, 16), steel); wheel.position.y = t[2] - t[1]; st.add(wheel);
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, t[2] - t[1] - 8, 1.2), steel); post.position.y = 8 + (t[2] - t[1] - 8) / 2; st.add(post);
        st.position.set(x, t[1] - 0.5, z); st.rotation.y = yaw; world.add(st);
      } else {                                      // a tapered steel tower with a cross arm
        const hgt = t[2] - t[1] + 1;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.3, hgt, 6), steel); col.position.set(x, t[1] + hgt / 2 - 1, z); world.add(col);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(8, 0.6, 0.8), steel); arm.position.set(x, t[2] + 0.4, z); arm.rotation.y = yaw + Math.PI / 2; world.add(arm);
      }
    }
    const pts = [[], []];
    for (const t of towers) { const [x, z] = at(t[0]); for (const k of [0, 1]) pts[k].push(new THREE.Vector3(x + nx * (k ? 3.5 : -3.5), t[2], z + nz * (k ? 3.5 : -3.5))); }
    for (const k of [0, 1]) world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts[k]), cableMat));
    // cabins: 7 per cable, up on one side and down on the other
    const cabinCols = [0xe53935, 0xffffff, 0xfbc02d], winM = new THREE.MeshBasicMaterial({ color: night ? 0xffe0a0 : 0x9fc7e8 });
    const cablePos = (k, s) => {                    // a point s m along cable k (between towers, straight)
      let a = 0;
      while (a < towers.length - 2 && towers[a + 1][0] < s) a++;
      const t0 = towers[a], t1 = towers[a + 1], f = clamp((s - t0[0]) / Math.max(1, t1[0] - t0[0]), 0, 1), [x, z] = at(s);
      return [x + nx * (k ? 3.5 : -3.5), lerp(t0[2], t1[2], f), z + nz * (k ? 3.5 : -3.5)];
    };
    for (const k of [0, 1]) for (let c = 0; c < 7; c++) {
      const grp = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), lambert(cabinCols[c % 3])); box.position.y = -3.4; grp.add(box);
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.9, 2.46), winM); band.position.y = -3.1; grp.add(band);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), steel); rod.position.y = -1.1; grp.add(rod);
      grp.rotation.y = yaw; world.add(grp);
      skiCabins.push({ grp, k, s: (c + 0.5) * L / 7, L, at: cablePos });
    }
  }
}
// the highest road surface within reach of x, z (or -1e9)
function roadBelow(x, z) {
  let h = -1e9;
  for (let i = 0; i < SAMPLES; i += 2) {
    const d2 = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2;
    if (d2 < (WALL + 4) ** 2) h = Math.max(h, H[i] + Math.abs(BANK[i]) * WALL);
  }
  return h;
}
function makeSkier(p, s, R) {
  const grp = new THREE.Group(), jackets = [0xe53935, 0x1e88e5, 0xfdd835, 0x8e24aa, 0x43a047, 0xff7043];
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.8, 0.4), lambert(jackets[Math.floor(R() * jackets.length)])); body.position.y = 1.25; grp.add(body);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.75, 0.35), lambert(0x263238)); legs.position.set(0, 0.5, 0.05); legs.rotation.x = 0.25; grp.add(legs);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), lambert(0xf0c8a0)); head.position.y = 1.85; grp.add(head);
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.21, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), lambert(jackets[Math.floor(R() * jackets.length)])); hat.position.y = 1.88; grp.add(hat);
  for (const sd of [1, -1]) { const ski = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 1.7), lambert(0x111111)); ski.position.set(sd * 0.14, 0.05, 0.1); grp.add(ski); }
  grp.scale.setScalar(1.3);
  world.add(grp);
  return { grp, p, s, v: 7 + R() * 4, ph: R() * 6.28, amp: 4 + R() * 4 };
}
// skiers slalom down their piste and start again at the top; gondola cabins go round
function updateSki(dt) {
  for (const k of skiSkiers) {
    const p = k.p, L = Math.hypot(p.x1 - p.x0, p.z1 - p.z0);
    k.s += k.v * dt; if (k.s > L) k.s = 0;
    const t = k.s / L, w = 1.1, lat = Math.sin(k.s / 14 * w + k.ph) * k.amp, dlat = Math.cos(k.s / 14 * w + k.ph) * k.amp * w / 14;
    const x = lerp(p.x0, p.x1, t) - p.uz * lat, z = lerp(p.z0, p.z1, t) + p.ux * lat;
    k.grp.position.set(x, groundAt(x, z) + 0.2, z);
    k.grp.rotation.set(0, Math.atan2(p.ux - p.uz * dlat, p.uz + p.ux * dlat), -dlat * 0.8, 'YXZ');
  }
  for (const c of skiCabins) {
    c.s += 5 * dt * (c.k ? 1 : -1);
    if (c.s > c.L) c.s -= c.L; if (c.s < 0) c.s += c.L;
    const [x, y, z] = c.at(c.k, c.s); c.grp.position.set(x, y, z);
  }
}
