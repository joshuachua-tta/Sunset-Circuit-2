const AD_BIOME = { jungle: 'jungle', snowpines: 'snow', city: 'city', beach: 'island', cactus: 'desert' };
let AD_CANVAS = null, AD_LIVE = null;
// all 16 ads stacked in one 512 x 2048 column; repainted once the ad fonts have loaded
function adAtlas() {
  const paint = () => { const g = AD_CANVAS.getContext('2d'); ADS_LIB.ADS.forEach((ad, k) => { g.save(); g.translate(0, k * 128); ADS_LIB.drawAd(g, ad, 512, 128); g.restore(); }); };
  if (!AD_CANVAS) {
    AD_CANVAS = document.createElement('canvas'); AD_CANVAS.width = 512; AD_CANVAS.height = 2048;
    paint();
    const fonts = ['80px Racing', '80px Bebas', '80px Russo', '800 80px Kanit', '80px Audiowide', '80px Anton', '900 80px Playfair',
                   'italic 700 80px Playfair', '700 20px "Titillium Web"', 'italic 700 20px "Titillium Web"'];
    Promise.all(fonts.map(f => document.fonts.load(f))).then(() => { paint(); if (AD_LIVE) AD_LIVE.needsUpdate = true; }).catch(() => {});
  }
  const t = new THREE.CanvasTexture(AD_CANVAS);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return (AD_LIVE = t);
}
// the ads a track shows: every general ad, plus its biome's own ones twice as often
function adPool(th) {
  const b = AD_BIOME[th.scenery], out = [];
  ADS_LIB.ADS.forEach((ad, k) => { if (ad.biome === 'all') out.push(k); else if (ad.biome === b) out.push(k, k); });
  return out;
}
const adV = k => [1 - (k + 1) / 16, 1 - k / 16];
// Banners along the inside face of the barriers: down the start straight on both
// sides, and on the outside wall of the bigger corners where you brake.
function buildBanners(th, rng, atlas) {
  const pool = adPool(th), pos = [], uv = [], idx = [];
  const LEN = 4.4, GAP = 0.5, Y0 = 0.1, HGT = 1.0, PARTS = 4;
  const df = LEN / SEG, step = (LEN + GAP) / SEG;
  let next = Math.floor(rng() * pool.length);
  const at = (f, side) => {
    const i = Math.floor(f), t = f - i, a = wrap(i), b = wrap(i + 1);
    const oa = side * (wallAt(a) - 0.07), ob = side * (wallAt(b) - 0.07);
    return [lerp(PX[a] + NX[a] * oa, PX[b] + NX[b] * ob, t), lerp(H[a] + BANK[a] * oa, H[b] + BANK[b] * ob, t), lerp(PZ[a] + NZ[a] * oa, PZ[b] + NZ[b] * ob, t)];
  };
  const clear = (f0, f1) => { for (let k = Math.floor(f0); k <= Math.ceil(f1); k++) { const w = wrap(k); if (BR[w] || TUN[w] || WALLS[w] < WALL - 0.01) return false; } return true; };
  const banner = (f0, side) => {
    if (!clear(f0, f0 + df)) return;
    const [v0, v1] = adV(pool[next++ % pool.length]), base = pos.length / 3;
    for (let p = 0; p <= PARTS; p++) {
      const [x, y, z] = at(f0 + df * p / PARTS, side), u = side > 0 ? p / PARTS : 1 - p / PARTS;   // reads left to right from the road
      pos.push(x, y + Y0, z, x, y + Y0 + HGT, z); uv.push(u, v0, u, v1);
    }
    for (let p = 0; p < PARTS; p++) { const q = base + p * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  };
  const run = (f0, f1, side) => { for (let f = f0; f + df <= f1; f += step) banner(f, side); };
  // the start straight, from the back of the grid to just past the line
  for (const side of [-1, 1]) run(-130 / SEG, 50 / SEG, side);
  // the outside of the tighter corners, on the run in
  const apex = [];
  for (let i = 0; i < SAMPLES; i++) {
    const k = Math.abs(BEND[i]);
    if (k < 1 / 110) continue;
    let top = true;
    for (let d = -12; d <= 12 && top; d++) if (Math.abs(BEND[wrap(i + d)]) > k) top = false;
    if (top && !apex.some(a => Math.abs(loopDelta(a - i)) < 30) && Math.min(i, SAMPLES - i) > 200 / SEG) apex.push(i);
  }
  apex.sort((a, b) => Math.abs(BEND[b]) - Math.abs(BEND[a])).slice(0, 8)
    .forEach(i => run(i - 45 / SEG, i + 5 / SEG, -Math.sign(BEND[i])));
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const opts = { map: atlas, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  world.add(new THREE.Mesh(g, NEON(th) ? new THREE.MeshBasicMaterial(opts) : lambert(0xffffff, Object.assign(th.night ? { emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.55 } : { emissive: 0x222222 }, opts))));
}
// Corner chevrons (Joshua 12-05): raised red boards with white arrows on posts just behind the
// outside barrier of every real corner (radius under ~150 m), across the part of the bend that is
// at least 55% as tight as its apex. Arrows point the way the road goes. One draw call for the
// boards and one for the posts; boards glow on night tracks.
function buildChevrons(th) {
  const tex = canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#d8232a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (const x0 of [40, 136]) {                 // two chevrons per board, pointing toward u = 1 (along the road)
      g.beginPath(); g.moveTo(x0, 14); g.lineTo(x0 + 34, 14); g.lineTo(x0 + 84, h / 2); g.lineTo(x0 + 34, h - 14);
      g.lineTo(x0, h - 14); g.lineTo(x0 + 50, h / 2); g.closePath(); g.fill();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  const LEN = 3, GAP = 0.6, Y0 = 1.5, HGT = 1.2, BACK = 0.5;
  const df = LEN / SEG, step = (LEN + GAP) / SEG, pos = [], uv = [], idx = [], posts = [];
  const post = new THREE.BoxGeometry(0.14, Y0 + HGT, 0.14);
  const at = (f, side) => {
    const i = Math.floor(f), t = f - i, a = wrap(i), b = wrap(i + 1);
    const oa = side * (wallAt(a) + BACK), ob = side * (wallAt(b) + BACK);
    return [lerp(PX[a] + NX[a] * oa, PX[b] + NX[b] * ob, t), lerp(H[a] + BANK[a] * side * wallAt(a), H[b] + BANK[b] * side * wallAt(b), t), lerp(PZ[a] + NZ[a] * oa, PZ[b] + NZ[b] * ob, t)];
  };
  const board = (f0, side) => {
    for (let k = Math.floor(f0); k <= Math.ceil(f0 + df); k++) { const w = wrap(k); if (BR[w] || TUN[w]) return; }
    const base = pos.length / 3;
    for (let p = 0; p <= 2; p++) {
      const [x, y, z] = at(f0 + df * p / 2, side), u = p / 2;
      pos.push(x, y + Y0, z, x, y + Y0 + HGT, z); uv.push(u, 0, u, 1);
      if (p !== 1) posts.push([post, x, y + (Y0 + HGT) / 2 - 0.05, z]);
    }
    for (let p = 0; p < 2; p++) { const q = base + p * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  };
  // apexes of real corners
  const apex = [];
  for (let i = 0; i < SAMPLES; i++) {
    const k = Math.abs(BEND[i]);
    if (k < 1 / 150) continue;
    let top = true;
    for (let d = -12; d <= 12 && top; d++) if (Math.abs(BEND[wrap(i + d)]) > k) top = false;
    if (top && !apex.some(a => Math.abs(loopDelta(a - i)) < 25)) apex.push(i);
  }
  // each corner's stretch of boards; a long corner can have two apexes whose stretches overlap,
  // so overlapping stretches on the same side are merged (12-05: they were drawn twice)
  const runs = [];
  for (const i of apex) {
    const k = Math.abs(BEND[i]), side = -Math.sign(BEND[i]);
    let a = i, b = i;
    while (Math.abs(BEND[wrap(a - 1)]) > k * 0.55 && i - a < 80) a--;
    while (Math.abs(BEND[wrap(b + 1)]) > k * 0.55 && b - i < 80) b++;
    runs.push({ a, b, side });
  }
  runs.sort((p, q) => p.a - q.a);
  const merged = [];
  for (const r of runs) {
    const m = merged.find(m => m.side === r.side && r.a <= m.b + 1 && r.b >= m.a - 1);
    if (m) { m.a = Math.min(m.a, r.a); m.b = Math.max(m.b, r.b); } else merged.push(Object.assign({}, r));
  }
  for (const { a, b, side } of merged) for (let f = a; f + df <= b + 1; f += step) board(f, side);
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const glow = NEON(th) || th.night;
  const opts = { map: tex, side: THREE.DoubleSide };
  world.add(new THREE.Mesh(g, glow ? new THREE.MeshBasicMaterial(opts) : lambert(0xffffff, Object.assign({ emissive: 0x331111 }, opts))));
  world.add(new THREE.Mesh(mergeGeos(posts), lambert(0x3a3d44)));
}
// Palm trees: a leaning trunk and a crown of fronds, two draw calls for all of them.
// Each spot is { x, y, z, r } (r: 0..1, sets size and lean).
function palmTrees(palms, instanced, up) {
  if (!palms.length) return;
  const trunk = new THREE.CylinderGeometry(0.28, 0.45, 9, 6).translate(0, 4.5, 0);
  instanced(trunk, lambert(0x7a5a3e), palms,
    (p, s, v, q) => { s.setScalar(0.8 + p.r * 0.5); v.set(p.x, p.y, p.z); q.setFromAxisAngle(new THREE.Vector3(Math.cos(p.r * 6), 0, Math.sin(p.r * 6)), 0.12); });
  const frond = new THREE.BoxGeometry(0.9, 0.12, 4.2).translate(0, 0, 2.1).rotateX(0.35);
  const crown = mergeGeos([0, 1, 2, 3, 4, 5, 6].map(k => [frond.clone().rotateY(k / 7 * Math.PI * 2), 0, 9, 0]));
  instanced(crown, phongFlat(0x2f8f4e, { side: THREE.DoubleSide }), palms,
    (p, s, v, q) => {
      // the crown sits exactly on the leaning trunk's top: tilting about the axis (cos a, 0, sin a)
      // moves the top towards (-sin a, cos a), and drops it a touch
      const k = 0.8 + p.r * 0.5, a = p.r * 6, L = 9 * k;
      s.setScalar(k); v.set(p.x - Math.sin(a) * Math.sin(0.12) * L, p.y - L * (1 - Math.cos(0.12)), p.z + Math.cos(a) * Math.sin(0.12) * L); q.setFromAxisAngle(up, p.r * 9); });
}
// ---------------------------------------------------------------- roadside props
// Rows of props just behind the stands, changing every quarter of the lap so
// each part of the circuit looks different. Every prop type is one instanced
// draw call. Nothing is placed where another stretch of track runs close.
function buildProps(th, rng, instanced, up) {
  const sec = i => Math.floor(i / SAMPLES * 4);
  // spots along the lap at an offset outside the barrier, skipping crowded places
  const along = (every, offMin, offMax, keep, sides = [-1, 1]) => {
    const out = [];
    for (let i = 0; i < SAMPLES; i += every) {
      if (keep && !keep(sec(i), i)) continue;
      if (Math.min(i, SAMPLES - i) < 40) continue;        // leave the start area clear
      for (const side of sides) {
        const off = WALL + offMin + rng() * (offMax - offMin);
        const x = PX[i] + NX[i] * side * off, z = PZ[i] + NZ[i] * side * off;
        if (distToTrack(x, z) < off - 2) continue;
        if (TUN[i] || hillAt(x, z) > -1e8) continue;      // nothing inside the cave hill
        out.push({ x, z, y: groundAt(x, z), i, side, h: Math.atan2(TX[i], TZ[i]), r: rng() });
      }
    }
    return out;
  };
  const tint = (mesh, colours) => {
    const c = new THREE.Color();
    for (let k = 0; k < mesh.count; k++) { c.setHex(colours[k % colours.length]); mesh.setColorAt(k, c); }
    mesh.instanceColor.needsUpdate = true;
  };
  // billboards facing the road, on two legs (used on every track)
  const boards = along(22, 10, 13, (sc, i) => th.scenery === 'city' ? sc % 2 === 1 : sc === 1 || (sc === 3 && i % 44 === 0));
  if (boards.length) {
    const atlas = adAtlas(), pool = adPool(th);
    // (Joshua 12-04: flat boards looked sunk into their legs) each board is now a solid
    // frame between two legs at its ends, with the ad on both faces
    const frameMat = lambert(0x3a3550);
    instanced(new THREE.BoxGeometry(0.4, 7.8, 0.4), frameMat, boards.flatMap(b => [[b, -6.85], [b, 6.85]]),
      ([b, k], s, v, q) => { s.setScalar(1); v.set(b.x + Math.sin(b.h) * k, b.y + 3.9, b.z + Math.cos(b.h) * k); q.identity(); });
    instanced(new THREE.BoxGeometry(0.36, 3.6, 13.3), frameMat, boards,
      (b, s, v, q) => { s.setScalar(1); v.set(b.x, b.y + 5.8, b.z); q.setFromAxisAngle(up, b.h); });
    // the ads themselves: one merged mesh so each can show a different ad
    const pos = [], uv = [], idx = [];
    let n = 0;
    boards.forEach(b => {
      const [v0, v1] = adV(pool[Math.floor(b.r * pool.length)]);
      const tx = Math.sin(b.h), tz = Math.cos(b.h), y0 = b.y + 4.2, y1 = b.y + 7.4, half = 6.4;
      const ox = -NX[b.i] * b.side * 0.19, oz = -NZ[b.i] * b.side * 0.19;   // towards the road
      for (const face of [1, -1]) {
        const L = [b.x - tx * half + ox * face, b.z - tz * half + oz * face], R = [b.x + tx * half + ox * face, b.z + tz * half + oz * face];
        // text reads left to right on both faces
        const [P0, P1] = (b.side > 0) === (face > 0) ? [L, R] : [R, L];
        pos.push(P0[0], y0, P0[1], P1[0], y0, P1[1], P1[0], y1, P1[1], P0[0], y1, P0[1]);
        uv.push(0, v0, 1, v0, 1, v1, 0, v1);
        const a = n++ * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mat = NEON(th) ? new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide })
                         : lambert(0xffffff, Object.assign({ map: atlas, side: THREE.DoubleSide }, th.night ? { emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.55 } : { emissive: 0x222222 }));
    world.add(new THREE.Mesh(g, mat));
  }

  if (th.scenery === 'pines') {
    // Sunset: palm avenues on two quarters, flag poles on another
    palmTrees(along(7, 9, 15, sc => sc === 0 || sc === 2), instanced, up);
    const flags = along(9, 9, 11, sc => sc === 3);
    instanced(new THREE.CylinderGeometry(0.12, 0.12, 10, 5).translate(0, 5, 0), lambert(0xdedede), flags,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    tint(instanced(new THREE.BoxGeometry(0.06, 1.6, 2.6).translate(0, 8.9, 1.3), lambert(0xffffff), flags,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.r * 6.28); }), [0xff4d6d, 0xffb23e, 0x7a3f86, 0xfff0b8]);
  } else if (th.scenery === 'cactus') {
    // Red Rock: boulder piles on two quarters, a row of tall saguaros on another
    const piles = along(7, 12, 20, sc => sc === 0 || sc === 2);
    instanced(new THREE.DodecahedronGeometry(1.6, 0), phongFlat(0xa8613f), piles.flatMap(p => [[p, 0], [p, 1], [p, 2]]),
      ([p, k], s, v, q) => { const sz = (2.6 - k * 0.6) * (0.8 + p.r * 0.6); s.set(sz * 1.3, sz, sz * 1.1);
        v.set(p.x + (k - 1) * 3.6, p.y + sz * 0.7 + (k === 2 ? sz * 0.9 : 0), p.z + (k === 1 ? 2.8 : 0)); q.setFromAxisAngle(up, p.r * 7 + k); });
    const poles = along(5, 9, 9.5, sc => sc === 3);
    instanced(new THREE.CylinderGeometry(0.15, 0.18, 7, 5).translate(0, 3.5, 0), lambert(0x6b4a33), poles,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    instanced(new THREE.BoxGeometry(0.15, 0.15, 2.6).translate(0, 6.6, 0), lambert(0x6b4a33), poles,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.h + Math.PI / 2); });
  } else if (th.scenery === 'city') {
    // Docks: stacks of shipping containers on alternate quarters
    const stacks = along(8, 10, 16, sc => sc % 2 === 0);
    const boxes = stacks.flatMap(p => { const n = 2 + Math.floor(p.r * 3); return Array.from({ length: n }, (_, k) => [p, k]); });
    tint(instanced(new THREE.BoxGeometry(2.6, 2.6, 6.1), lambert(0xffffff), boxes,
      ([p, k], s, v, q) => { s.setScalar(1); v.set(p.x, p.y + 1.3 + k * 2.6, p.z); q.setFromAxisAngle(up, p.h + (k % 2) * 0.12); }),
      [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x7d3c98, 0x839192]);
  } else if (th.scenery === 'beach') {
    // Island: palm avenues, beach umbrellas, surfboard racks, tiki torches
    palmTrees(along(6, 9, 15, sc => sc === 0 || sc === 2), instanced, up);
    const brollies = along(6, 10, 18, sc => sc === 1);
    instanced(new THREE.CylinderGeometry(0.08, 0.08, 3, 5).translate(0, 1.5, 0), lambert(0xf2f2f2), brollies,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    tint(instanced(new THREE.ConeGeometry(2.2, 0.9, 8).translate(0, 3.1, 0), lambert(0xffffff), brollies,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.r * 6); }), [0xff4d6d, 0xffd23e, 0x2ec4b6, 0xff8a1e, 0x8f5bd8]);
    const racks = along(9, 9, 12, sc => sc === 3);
    const boards = racks.flatMap(p => [[p, -1], [p, 0], [p, 1]]);
    tint(instanced(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 8).scale(1, 1, 0.18).translate(0, 1.3, 0), lambert(0xffffff), boards,
      ([p, k], s, v, q) => { s.setScalar(1); v.set(p.x + Math.sin(p.h) * k * 1.1, p.y, p.z + Math.cos(p.h) * k * 1.1); q.setFromAxisAngle(up, p.h + Math.PI / 2 + k * 0.1); }),
      [0xff4d6d, 0x2ec4b6, 0xffd23e, 0xffffff, 0x3a7bd5]);
    const torches = along(8, 0.7, 0.7, sc => sc === 3 || sc === 1);
    instanced(new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5).translate(0, 1.3, 0), lambert(0x7a5a3e), torches,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    instanced(new THREE.ConeGeometry(0.28, 0.7, 6).translate(0, 2.95, 0), new THREE.MeshBasicMaterial({ color: 0xffa23a }), torches,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
  } else if (th.scenery === 'jungle') {
    // Jungle: thick undergrowth everywhere, palms, broken temple columns, and old step pyramids
    const bushes = along(3, 1.5, 9);
    tint(instanced(new THREE.IcosahedronGeometry(1, 0), phongFlat(0xffffff), bushes,
      (p, s, v, q) => { const k = 1.6 + p.r * 2.2; s.set(k * 1.3, k * 0.75, k); v.set(p.x, p.y + k * 0.3, p.z); q.setFromAxisAngle(up, p.r * 9); }),
      [0x2f6b2a, 0x467f2f, 0x2a5c25, 0x5a8f38]);
    palmTrees(along(9, 8, 15, sc => sc === 0 || sc === 2), instanced, up);
    const stoneMat = lambert(0x8d8a78);
    const cols = along(11, 7, 14, sc => sc === 1 || sc === 3);
    instanced(new THREE.CylinderGeometry(0.85, 1, 1, 8).translate(0, 0.5, 0), stoneMat, cols,
      (p, s, v, q) => { s.set(1, 2.5 + p.r * 7, 1); v.set(p.x, p.y - 0.3, p.z); q.setFromAxisAngle(new THREE.Vector3(Math.cos(p.r * 9), 0, Math.sin(p.r * 9)), (p.r - 0.5) * 0.25); });
    instanced(new THREE.BoxGeometry(2.4, 1.3, 1.6), stoneMat, cols,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x + 2.6, p.y + 0.4, p.z - 1.2); q.setFromAxisAngle(up, p.r * 5); });
    // step pyramids out in the trees
    const pyr = [];
    let tries = 0;
    while (pyr.length < 4 && tries++ < 3000) {
      const i = Math.floor(rng() * SAMPLES), side = rng() < 0.5 ? -1 : 1, off = WALL + 70 + rng() * 60;
      const x = PX[i] + NX[i] * side * off, z = PZ[i] + NZ[i] * side * off;
      if (distToTrack(x, z) < WALL + 60 || hillAt(x, z) > -1e8 || pyr.some(p => Math.hypot(p.x - x, p.z - z) < 150)) continue;
      pyr.push({ x, z, y: groundAt(x, z), r: rng() });
    }
    const tiers = pyr.flatMap(p => [0, 1, 2, 3, 4, 5].map(t => [p, t]));
    instanced(new THREE.BoxGeometry(1, 1, 1), lambert(0x8a8a74), tiers,
      ([p, t], s, v, q) => { const w = t === 5 ? 7 : 34 - t * 6.5; s.set(w, t === 5 ? 6 : 5, w); v.set(p.x, p.y - 2 + t * 5 + (t === 5 ? 0.5 : 2.5), p.z); q.setFromAxisAngle(up, p.r * 3); });
    tint(instanced(new THREE.IcosahedronGeometry(1, 0), phongFlat(0xffffff), tiers.filter(([, t]) => t < 4),
      ([p, t], s, v, q) => { const w = 34 - t * 6.5; s.set(w * 0.2, 2.2, w * 0.16); v.set(p.x + Math.cos(p.r * 3 + t) * w * 0.45, p.y + t * 5 + 2.4, p.z - Math.sin(p.r * 3 + t) * w * 0.45); q.setFromAxisAngle(up, p.r * 3); }),
      [0x3d7d2e, 0x2f6b2a]);                                         // moss and creepers on the steps
  } else if (th.scenery === 'snowpines') {
    // Frostpeak: red and white marker poles on two quarters, snow banks on the rest
    const markers = along(5, 0.6, 0.6, sc => sc === 0 || sc === 2);
    tint(instanced(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 5).translate(0, 1.9, 0), lambert(0xffffff), markers,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); }), [0xe03b3b, 0xff8a1e]);
    const banks = along(5, 9, 14, sc => sc === 1 || sc === 3);
    instanced(new THREE.SphereGeometry(2, 7, 5), phongFlat(0xf4f8fb), banks,
      (p, s, v, q) => { const k = 1.4 + p.r * 1.2; s.set(k * 1.6, k * 0.6, k); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.h); });
  }
}

