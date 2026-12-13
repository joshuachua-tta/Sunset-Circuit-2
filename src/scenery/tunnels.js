function hillProfile() {
  const W = wallAt(TRACK.data.tun.t0) + 0.7;
  return [[W + HILL_W, null], [W + 24, 9], [W + 12, 17], [W + 2, 21], [0, 22], [-(W + 2), 21], [-(W + 12), 17], [-(W + 24), 9], [-(W + HILL_W), null]];
}
function hillY(k, off, y, x, z) {
  if (y == null) return groundAt(x, z) - 2;                   // the hill's foot, buried in the ground
  const tun = TRACK.data.tun, s = wrap(k - tun.t0) / Math.max(1, tun.len);
  const hf = 0.8 + 0.4 * Math.sin(Math.PI * s), noise = 2.2 * Math.sin(k * 0.13 + off * 0.05) + 1.3 * Math.sin(k * 0.31 - off * 0.11);
  return H[k] + y * hf + noise * y / 15;
}
// height of the hill's surface at x, z (or -1e9 when not over the hill)
function hillAt(x, z) {
  const tun = TRACK && TRACK.data.tun;
  if (!tun || (TRACK.tunnel && TRACK.tunnel.style === 'mine')) return -1e9;   // (the quarry's mine shaft has no hill over it)
  let best = 1e18, bk = -1;
  for (let s = 0; s <= tun.len; s++) { const k = wrap(tun.t0 + s), d = (x - PX[k]) ** 2 + (z - PZ[k]) ** 2; if (d < best) { best = d; bk = k; } }
  const along = (x - PX[bk]) * TX[bk] + (z - PZ[bk]) * TZ[bk];
  if ((bk === tun.t0 && along < 0) || (bk === wrap(tun.t0 + tun.len) && along > 0)) return -1e9;
  const d = Math.abs((x - PX[bk]) * NX[bk] + (z - PZ[bk]) * NZ[bk]), prof = hillProfile().slice(0, 5).reverse();   // centre outwards
  for (let p = 0; p < prof.length - 1; p++) {
    const [o0, y0] = prof[p], [o1, y1] = prof[p + 1];
    if (d >= Math.abs(o0) && d <= Math.abs(o1)) {
      const t = (d - Math.abs(o0)) / (Math.abs(o1) - Math.abs(o0));
      return lerp(hillY(bk, o0, y0, x, z), hillY(bk, o1, y1, x, z), t);
    }
  }
  return -1e9;
}
// Ice for the snowy cave: pale blue with streaks, cracks and sparkles.
function iceTexture() {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    let s = 4242; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#bfe2f2'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {                     // soft vertical streaks
      const x = R() * w, wd = 4 + R() * 18;
      g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(90,160,210,0.16)'; g.fillRect(x, 0, wd, h);
    }
    g.strokeStyle = 'rgba(40,90,140,0.35)'; g.lineWidth = 1.2;
    for (let i = 0; i < 14; i++) {                     // cracks
      let x = R() * w, y = R() * h, a = R() * 6.28; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 9; y += Math.sin(a) * 9; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + R() * 0.6) + ')'; g.fillRect(R() * w, R() * h, 1, 1); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function buildTunnel(stone, groundTex) {
  if (TRACK.tunnel && TRACK.tunnel.style === 'mine') return buildMineShaft(groundTex);   // the quarry (quarry.js)
  const { t0, len } = TRACK.data.tun, W = wallAt(t0) + 0.7, t1 = wrap(t0 + len);
  const ice = (TRACK.tunnel && TRACK.tunnel.style) === 'ice', wallTex = ice ? iceTexture() : stone;
  const inT = i => TUN[i] && TUN[wrap(i + 1)];
  const inner = [[W, -1], [W, 4.6], [W * 0.75, 7.0], [W * 0.4, 8.2], [0, 8.6], [-W * 0.4, 8.2], [-W * 0.75, 7.0], [-W, 4.6], [-W, -1]];
  const archY = o => { o = Math.abs(o); for (let p = 4; p > 1; p--) { const [a, ya] = inner[p], [b, yb] = inner[p - 1]; if (o >= a && o <= b) return lerp(ya, yb, (o - a) / (b - a)); } return 4.6; };
  sweep(inner, inT, lambert(ice ? 0xd6f2ff : 0xb9ad98, { map: wallTex, side: THREE.DoubleSide, emissive: ice ? 0x1a3a52 : 0x2a1406 }), null, 6);
  // packed earth (or ice) instead of grass between the kerbs and the walls
  const floor = lambert(ice ? 0xe4f3fa : 0x9a8466, { map: wallTex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (const sd of [1, -1]) sweep([[sd * (ROAD_HALF + KERB), 0.04], [sd * W, 0.04]], inT, floor, null, 6);
  const hill = hillProfile();
  const grass = lambert(ice ? 0xffffff : 0xcfe6bf, { map: groundTex, side: THREE.DoubleSide });
  sweep(hill, inT, grass, (k, p, x, z) => hillY(k, hill[p][0], hill[p][1], x, z), 14);
  const stoneMat = lambert(ice ? 0xd2efff : 0xffffff, { map: wallTex, side: THREE.DoubleSide });
  const flames = [], brackets = [], glows = [], icicles = [], crystals = [];
  // the two portals: a face filling the hill's end, with the arch cut out
  for (const [k, out] of [[t0, -1], [t1, 1]]) {
    const outer = hill.map(([o, y]) => { const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o; return new THREE.Vector2(o, hillY(k, o, y, x, z) - H[k]); });
    outer.push(new THREE.Vector2(-(W + 1), -3), new THREE.Vector2(W + 1, -3));
    const shape = new THREE.Shape(outer);
    shape.holes.push(new THREE.Path(inner.map(([o, y]) => new THREE.Vector2(o, y))));
    const g = new THREE.ShapeGeometry(shape), p = g.attributes.position, uv = g.attributes.uv;
    for (let v = 0; v < p.count; v++) {
      const o = p.getX(v), y = p.getY(v);
      uv.setXY(v, o / 6, y / 6);
      p.setXYZ(v, PX[k] + NX[k] * o, H[k] + y, PZ[k] + NZ[k] * o);
    }
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, stoneMat));
    if (ice) {
      // icicles hanging round the mouth of the cave
      for (let n = 0; n < 18; n++) {
        const o = -W * 0.95 + (n + 0.5) * W * 1.9 / 18, L = 0.8 + ((n * 5) % 7) * 0.35, d = out * 0.3;
        icicles.push([PX[k] + NX[k] * o + TX[k] * d, H[k] + archY(o) + 0.1, PZ[k] + NZ[k] * o + TZ[k] * d, L]);
      }
      continue;
    }
    // temple frame: two columns, a lintel, a stepped crown, creepers and two torches
    const frame = new THREE.Group();
    frame.position.set(PX[k], H[k], PZ[k]);
    frame.rotation.y = Math.atan2(TX[k], TZ[k]);
    const box = (w, h, d, x, y, z, mt) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mt || stoneMat); b.position.set(x, y, z * out); frame.add(b); };
    for (const sd of [1, -1]) box(2.6, 11, 2.6, sd * (W + 1.4), 4.5, 0.9);
    box(W * 2 + 6.6, 1.9, 3, 0, 10.6, 1);
    box(W * 2 + 1.5, 1.4, 2.4, 0, 12.2, 0.8);
    box(W * 1.1, 1.2, 2, 0, 13.4, 0.6);
    const vine = lambert(0x2f6b2a);
    for (let n = 0; n < 12; n++) { const L = 1.5 + ((n * 7) % 5) * 0.8, x = -W - 2 + (n + 0.5) * (2 * W + 4) / 12; box(0.22, L, 0.22, x, 9.65 - L / 2, 2.6, vine); }
    world.add(frame);
    for (const sd of [1, -1]) {
      const o = sd * (W + 1.4), d = out * 2.6;
      const x = PX[k] + NX[k] * o + TX[k] * d, z = PZ[k] + NZ[k] * o + TZ[k] * d;
      flames.push([x, H[k] + 6.9, z]); brackets.push([x, H[k] + 6.2, z]); glows.push([x, H[k] + 7.1, z]);
    }
  }
  // along the walls inside: torches (temple) or glowing ice crystals, alternating sides
  for (let s = 4; s < len - 2; s += 6) {
    const k = wrap(t0 + s), sd = (s / 6) % 2 < 1 ? 1 : -1, o = safeOff(k, sd * (W - 0.4));
    const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
    if (ice) {
      crystals.push([x, H[k] + 0.9, z, 1 + (s % 4) * 0.2], [x + TX[k] * 1.3, H[k] + 0.6, z + TZ[k] * 1.3, 0.7]);
      glows.push([x, H[k] + 1.3, z]);
      for (let n = 0; n < 4; n++) {
        const oo = safeOff(k, ((n * 37 + s * 13) % 100 / 100 - 0.5) * W * 1.2), kk = wrap(k + n);
        icicles.push([PX[kk] + NX[kk] * oo, H[kk] + archY(oo) + 0.05, PZ[kk] + NZ[kk] * oo, 0.6 + ((n + s) % 5) * 0.3]);
      }
    } else { flames.push([x, H[k] + 3.6, z]); brackets.push([x, H[k] + 2.9, z]); glows.push([x, H[k] + 3.8, z]); }
  }
  const m = new THREE.Matrix4(), place = (geo, mat, list) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z], n) => { m.makeTranslation(x, y, z); im.setMatrixAt(n, m); });
    world.add(im);
  };
  if (ice) {
    const q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    const scaled = (geo, mat, list, fit) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((it, n) => { fit(it, v, sc, q); m.compose(v, q, sc); im.setMatrixAt(n, m); });
      world.add(im);
    };
    scaled(new THREE.ConeGeometry(0.22, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0), lambert(0xe8f8ff, { emissive: 0x24506a }), icicles,
      ([x, y, z, L], v, sc, q) => { v.set(x, y, z); sc.set(1, L, 1); q.identity(); });
    scaled(new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ color: 0x8fe8ff }), crystals,
      ([x, y, z, k], v, sc, q) => { v.set(x, y, z); sc.set(0.7 * k, 1.8 * k, 0.7 * k); q.setFromAxisAngle(upv, x); });
    glowPoints(glows, 0x4fb8ff, 4.5);
  } else {
    place(new THREE.ConeGeometry(0.32, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xffa23a }), flames);
    place(new THREE.CylinderGeometry(0.12, 0.2, 1.1, 5), lambert(0x3a2a1e), brackets);
    glowPoints(glows, 0xff8a2a, 4);
  }
}

// A railway viaduct across the road (def.rail: { at: [x, z] }): it runs straight out
// both ways from the road, high over it on steel girders and stone piers, eases down
// onto an embankment, and stops where another stretch of road gets in the way.
// A freight train rolls across every so often, and honks when you're close.
const trains = [];
