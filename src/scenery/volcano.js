function buildVolcano() {
  const V = volcanoInfo();
  const crust = canvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#ff7a1a'; g.fillRect(0, 0, w, h);
    let s = 9137; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 70; i++) {          // dark crust plates with glowing seams between them
      const x = R() * w, y = R() * h, r = 10 + R() * 26;
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        g.fillStyle = `rgba(${40 + R() * 40},${12 + R() * 14},${8},${0.75 + R() * 0.25})`;
        g.beginPath();
        for (let a = 0; a < 7; a++) { const t = a / 7 * Math.PI * 2, q = r * (0.7 + R() * 0.4); g.lineTo(x + dx + Math.cos(t) * q, y + dy + Math.sin(t) * q); }
        g.fill();
      }
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,200,60,0.25)'; g.beginPath(); g.arc(R() * w, R() * h, 2 + R() * 6, 0, 7); g.fill(); }
  });
  crust.wrapS = crust.wrapT = THREE.RepeatWrapping;
  crust.repeat.set(V.r / 22, V.r / 22);
  const mat = new THREE.MeshBasicMaterial({ map: crust, color: 0xffffff, fog: true });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(V.r + 6, 48), mat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(V.x, V.lava, V.z);
  world.add(pool);
  // a hot haze over the lava and glowing spots along its edge
  const halo = new THREE.Mesh(new THREE.CircleGeometry(V.r, 40), new THREE.MeshBasicMaterial({ map: softDot, color: 0xff5a10,
    transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(V.x, V.lava + 0.25, V.z);
  world.add(halo);
  const spots = [];
  for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2, q = V.r * (0.5 + 0.42 * ((a * 7) % 5) / 5); spots.push([V.x + Math.cos(t) * q, V.lava + 0.5, V.z + Math.sin(t) * q]); }
  glowPoints(spots, 0xffa040, 9);
  // smoke: soft grey puffs that rise out of the crater and fade
  const puffs = [], smokeMat = new THREE.SpriteMaterial({ alphaMap: softDot, color: 0x5a5250, transparent: true, opacity: 0.35, depthWrite: false });
  for (let k = 0; k < 14; k++) {
    const sp = new THREE.Sprite(smokeMat.clone());
    sp.userData = { a: k / 14 * Math.PI * 2, q: V.r * 0.5 * ((k * 5) % 7) / 7, t: k / 14 };
    world.add(sp); puffs.push(sp);
  }
  lava = { tex: crust, V, puffs };
  updateLava(0);
  soundSpot('lava', Array.from({ length: 16 }, (_, k) => [V.x + Math.cos(k * Math.PI / 8) * V.r * 0.8, V.lava, V.z + Math.sin(k * Math.PI / 8) * V.r * 0.8]).concat([[V.x, V.lava, V.z]]), 1.8, 30);
  buildCone(V);
}
// dark volcanic rock: speckled basalt with a few rusty streaks
function rockTexture() {
  const tex = canvasTexture(128, 128, (g, w, h) => {
    let s = 5151; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#6b5f5a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { const c = 60 + R() * 70; g.fillStyle = `rgba(${c},${c * 0.88},${c * 0.82},0.6)`; g.fillRect(R() * w, R() * h, 1 + R() * 3, 1 + R() * 3); }
    for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(140,70,40,0.18)'; g.fillRect(R() * w, 0, 2 + R() * 5, h); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// The cone (Joshua 12-08): a polar mesh from inside the crater out to the foot. Next to the road it is cut
// down into a cutting (by the nearest stretch of road), and where the road is a tunnel it is left open
// over the tunnel, which gets its own rock roof, portal faces, lava-lit walls and floor.
function buildCone(V) {
  const near = [];
  for (let i = 0; i < SAMPLES; i++) if (Math.hypot(PX[i] - V.x, PZ[i] - V.z) < V.R + WALL + 60) near.push(i);
  const rIn = V.r - 4, rOut = V.R + 4, dr = 2.5, nr = Math.ceil((rOut - rIn) / dr) + 1, na = 300;
  const pos = [], uv = [], col = [], hole = [], idx = [];
  for (let j = 0; j < nr; j++) for (let a = 0; a < na; a++) {
    const r = rIn + j * dr, t = a / na * Math.PI * 2, x = V.x + Math.cos(t) * r, z = V.z + Math.sin(t) * r;
    let y = volcanoY(V, x, z), best = 1e18, k = -1;
    for (const i of near) { const d = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2; if (d < best) { best = d; k = i; } }
    let out = false;
    if (k >= 0 && !BR[k]) {
      const lat = Math.abs((x - PX[k]) * NX[k] + (z - PZ[k]) * NZ[k]);
      if (TUN[k]) out = lat < wallAt(k) + 2.2;
      else if (best < (WALL + 90) ** 2) y = Math.min(y, H[k] - 2 + 1.25 * Math.max(0, lat - WALL - 3));
    }
    if (r > V.rim + 4) y = Math.max(y, Math.min(groundAt(x, z) - 1.5, volcanoY(V, x, z)));
    pos.push(x, y, z); uv.push(x / 12, (z + y) / 12); hole.push(out);
    const hot = smooth01(1 - (y - V.lava) / 14) * smooth01((V.rim - r) / 8), ash = 0.85 + 0.15 * Math.sin(t * 17 + r * 0.3);
    col.push(lerp(0.62 * ash, 1.0, hot), lerp(0.55 * ash, 0.45, hot), lerp(0.52 * ash, 0.25, hot));
  }
  for (let j = 0; j < nr - 1; j++) for (let a = 0; a < na; a++) {
    const p = j * na + a, q = j * na + (a + 1) % na, p2 = p + na, q2 = q + na;
    if (hole[p] || hole[q] || hole[p2] || hole[q2]) continue;
    idx.push(p, p2, q, q, p2, q2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const rock = rockTexture(), rockMat = lambert(0xffffff, { map: rock, vertexColors: true, side: THREE.DoubleSide });
  world.add(new THREE.Mesh(g, rockMat));
  // the tunnels: each run of TUN samples
  for (let i = 0; i < SAMPLES; i++) if (TUN[i] && !TUN[wrap(i - 1)]) {
    let len = 0; while (TUN[wrap(i + len + 1)] && len < SAMPLES) len++;
    buildLavaTunnel(V, i, len, rock);
  }
}
function buildLavaTunnel(V, t0, len, rock) {
  const t1 = wrap(t0 + len), W = wallAt(t0) + 0.7, inRun = i => wrap(i - t0) <= len, inT = i => inRun(i) && inRun(wrap(i + 1)) && i !== t1;
  const inner = [[W, -1], [W, 4.6], [W * 0.75, 7.0], [W * 0.4, 8.2], [0, 8.6], [-W * 0.4, 8.2], [-W * 0.75, 7.0], [-W, 4.6], [-W, -1]];
  sweep(inner, inT, lambert(0x8a7268, { map: rock, side: THREE.DoubleSide, emissive: 0x3a1206 }), null, 6);
  const floor = lambert(0x5a4c46, { map: rock, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (const sd of [1, -1]) sweep([[sd * (ROAD_HALF + KERB), 0.04], [sd * W, 0.04]], inT, floor, null, 6);
  // the mountain over the tunnel, following the cone's surface
  const roof = [], RW = W + 8;
  for (let o = RW; o >= -RW - 0.01; o -= RW / 7) roof.push([o, 0]);
  const roofY = (k, x, z) => Math.max(volcanoY(V, x, z) + 0.3, H[k] + 9.6);
  const roofMat = lambert(0x9e9088, { map: rock, side: THREE.DoubleSide });
  sweep(roof, inT, roofMat, (k, p, x, z) => roofY(k, x, z), 12);
  // portal faces: the roof's outline down below the road, with the arch cut out, and a glowing lip
  const glows = [];
  for (const [k, out] of [[t0, -1], [t1, 1]]) {
    const outer = roof.map(([o]) => { const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o; return new THREE.Vector2(o, roofY(k, x, z) - H[k]); });
    outer.push(new THREE.Vector2(-RW, -3), new THREE.Vector2(RW, -3));
    const shape = new THREE.Shape(outer);
    shape.holes.push(new THREE.Path(inner.map(([o, y]) => new THREE.Vector2(o, y))));
    const g = new THREE.ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv;
    for (let v = 0; v < p.count; v++) {
      const o = p.getX(v), y = p.getY(v);
      uv.setXY(v, o / 12, y / 12);
      p.setXYZ(v, PX[k] + NX[k] * o, H[k] + y, PZ[k] + NZ[k] * o);
    }
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, roofMat));
    for (let n = 0; n < 7; n++) { const o = -W * 0.8 + n * W * 1.6 / 6, d = out * 0.4; glows.push([PX[k] + NX[k] * o + TX[k] * d, H[k] + 7.6 + 0.5 * Math.cos(o / W * 1.5), PZ[k] + NZ[k] * o + TZ[k] * d]); }
  }
  // lava seams low along both walls inside
  for (let s = 2; s < len - 1; s += 3) {
    const k = wrap(t0 + s);
    for (const sd of [1, -1]) { const o = safeOff(k, sd * (W - 0.3)); glows.push([PX[k] + NX[k] * o, H[k] + 0.4 + (s % 2) * 0.5, PZ[k] + NZ[k] * o]); }
  }
  glowPoints(glows, 0xff6a1a, 3.2);
}
function updateLava(dt) {
  lava.tex.offset.x += dt * 0.006; lava.tex.offset.y += dt * 0.004;
  const V = lava.V;
  for (const sp of lava.puffs) {
    const u = sp.userData; u.t = (u.t + dt / 16) % 1;
    const sz = 14 + 50 * u.t;
    sp.position.set(V.x + Math.cos(u.a) * u.q, V.lava + 4 + u.t * 70, V.z + Math.sin(u.a) * u.q);
    sp.scale.set(sz, sz, 1);
    sp.material.opacity = 0.32 * Math.sin(Math.PI * u.t);
  }
}
// A lighthouse on the point (Coconut Cove): white and red bands, a gallery and a glowing lamp.
function buildLighthouse(at) {
  const sc = TRACK.scale || 1, x = at[0] * sc, z = at[1] * sc, y0 = groundAt(x, z) - 0.5;
  const grp = new THREE.Group(), white = lambert(0xf4f1ea), red = lambert(0xc8323a), dark = lambert(0x2a2a33);
  const bands = 6, hgt = 24;
  for (let b = 0; b < bands; b++) {
    const r0 = 3.4 - 1.3 * b / bands, r1 = 3.4 - 1.3 * (b + 1) / bands;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, hgt / bands, 16), b % 2 ? red : white);
    m.position.y = hgt * (b + 0.5) / bands; grp.add(m);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 0.5, 16), dark); deck.position.y = hgt + 0.25; grp.add(deck);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 12), new THREE.MeshBasicMaterial({ color: 0xfff1b0 }));
  lamp.position.y = hgt + 1.8; grp.add(lamp);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.2, 12), red); roof.position.y = hgt + 4.2; grp.add(roof);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.5, 2, 16), lambert(0x9a958a)); base.position.y = 0.5; grp.add(base);
  grp.position.set(x, y0, z);
  world.add(grp);
  soundSpot('foghorn', [[x, y0, z]], 1.5, 120);
}
// The temple cave: a vaulted stone tunnel with a jungle hill over it, carved
// portals with torches at both ends, and torches along the walls inside.
const HILL_W = 38;      // how far the hill spreads past the tunnel walls (m)
