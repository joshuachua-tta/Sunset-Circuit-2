// ---------------------------------------------------------------- bridges and tunnels
// Mossy stone blocks for the jungle bridge and the temple cave.
// Wooden deck planks (Lakeside bridges, Joshua 12-11): boards across the road, dark gaps,
// grain, nail heads, a few worn and weathered boards. One tile = PLANK_TILE m of road.
const PLANK_TILE = 8;
let plankTex = null;
function plankTexture() {
  if (plankTex) return plankTex;
  plankTex = canvasTexture(512, 1024, (g, w, h) => {
    let s = 4711; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#2a1a10'; g.fillRect(0, 0, w, h);
    const boards = 24, bh = h / boards;                 // 8 m / 24 = 33 cm boards
    for (let b = 0; b < boards; b++) {
      const y = b * bh, joins = [0];
      let x = R() * 160 - 160; while (x < w) { x += 220 + R() * 200; joins.push(x); }
      joins.push(w);
      for (let j = 0; j < joins.length - 1; j++) {
        const x0 = Math.max(0, joins[j]) + 1.5, x1 = Math.min(w, joins[j + 1]) - 1.5;
        if (x1 <= x0) continue;
        const hue = 26 + R() * 8, sat = 16 + R() * 14, lit = 34 + R() * 12 - (R() < 0.12 ? 8 : 0);
        g.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + lit + '%)'; g.fillRect(x0, y + 2, x1 - x0, bh - 4);
        for (let k = 0; k < 7; k++) {                   // grain
          g.strokeStyle = R() < 0.5 ? 'rgba(20,10,4,0.14)' : 'rgba(255,230,190,0.06)'; g.lineWidth = 1 + R();
          const gy = y + 4 + R() * (bh - 8); g.beginPath(); g.moveTo(x0, gy);
          for (let xx = x0; xx < x1; xx += 24) g.lineTo(xx, gy + Math.sin(xx * 0.02 + k) * 1.5);
          g.stroke();
        }
        for (const nx of [x0 + 6, x1 - 6]) for (const ny of [y + bh * 0.3, y + bh * 0.7]) {   // nail heads
          g.fillStyle = 'rgba(30,26,24,0.8)'; g.fillRect(nx - 1.5, ny - 1.5, 3, 3);
        }
      }
    }
    for (let i = 0; i < 26; i++) {                     // weathered, sun-bleached patches and tyre wear down the lanes
      const x = R() * w, y = R() * h, rr = 30 + R() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, R() < 0.5 ? 'rgba(200,180,150,0.14)' : 'rgba(10,6,2,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,240,210,0.05)'; g.fillRect(R() * w, R() * h, 2, 2); }
  });
  plankTex.wrapT = THREE.RepeatWrapping;
  plankTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return plankTex;
}
// Rail viaduct deck (Rattlesnake Rails, Joshua 12-11): each lane is a railway track set flush in the
// deck, timber sleepers in grey ballast with two steel rails, steel plate down the middle and edges.
// The texture spans barrier to barrier (half width hw m); lanes are centred lane m either side.
const RAIL_TILE = 8;
let railTex = null;
function railDeckTexture(hw, lane) {
  if (railTex) return railTex;
  railTex = canvasTexture(512, 1024, (g, w, h) => {
    let s = 9127; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const X = off => (hw - off) / (2 * hw) * w, mPx = h / RAIL_TILE;   // sideways offset (m) -> px; px per metre along the road
    // steel deck plate with a faint tread pattern
    g.fillStyle = '#5a5650'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10) for (let x = (y / 10) % 2 * 6; x < w; x += 12) { g.fillStyle = 'rgba(255,255,255,0.05)'; g.fillRect(x, y, 6, 2); }
    for (const c of [-lane, lane]) {
      const x0 = X(c + 1.7), x1 = X(c - 1.7);              // ballast bed, 3.4 m wide
      g.fillStyle = '#7d7062'; g.fillRect(x0, 0, x1 - x0, h);
      for (let i = 0; i < 2600; i++) {                     // stones
        const l = 30 + R() * 35;
        g.fillStyle = 'hsl(30,' + (6 + R() * 10) + '%,' + l + '%)'; g.fillRect(x0 + R() * (x1 - x0), R() * h, 2 + R() * 3, 2 + R() * 3);
      }
      const sl = 12, sh = h / sl;                          // 12 sleepers per 8 m tile
      for (let k = 0; k < sl; k++) {
        const y = k * sh + sh * 0.3, a = X(c + 1.35), b = X(c - 1.35);
        g.fillStyle = 'hsl(' + (22 + R() * 8) + ',' + (22 + R() * 10) + '%,' + (22 + R() * 8) + '%)'; g.fillRect(a, y, b - a, sh * 0.4);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(a, y + sh * 0.36, b - a, sh * 0.06);
        for (let gr = 0; gr < 4; gr++) { g.fillStyle = 'rgba(255,220,180,0.07)'; g.fillRect(a, y + 2 + R() * sh * 0.34, b - a, 1); }
      }
      for (const r of [-0.72, 0.72]) {                     // rails: dark web, shiny head
        const x = X(c + r);
        g.fillStyle = '#2c2a28'; g.fillRect(x - 5, 0, 10, h);
        g.fillStyle = '#9d9991'; g.fillRect(x - 2.5, 0, 5, h);
        g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(x - 1, 0, 2, h);
        for (let k = 0; k < sl; k++) { g.fillStyle = '#1e1c1a'; g.fillRect(x - 7, k * sh + sh * 0.42, 14, sh * 0.16); }   // tie plates
      }
    }
    for (const sd of [-1, 1]) {                            // painted edge line just inside each wall
      const x = X(sd * (hw - 1.0)); g.fillStyle = 'rgba(240,200,80,0.75)'; g.fillRect(x - 3, 0, 6, h);
    }
    for (let y = 0; y < h; y += mPx * 2) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y, w, 2); }   // deck plate joints every 2 m
    for (let i = 0; i < 20; i++) {                         // dust and wear
      const x = R() * w, y = R() * h, rr = 30 + R() * 70, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, R() < 0.6 ? 'rgba(210,160,110,0.16)' : 'rgba(0,0,0,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  });
  railTex.wrapT = THREE.RepeatWrapping;
  railTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return railTex;
}
// riveted rusty steel (girders) and the open lattice of the viaduct railings
function girderTexture() {
  const tex = canvasTexture(256, 128, (g, w, h) => {
    let s = 321; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#6e3b26'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      const x = R() * w, y = R() * h, rr = 10 + R() * 40, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, R() < 0.5 ? 'rgba(150,80,40,0.5)' : 'rgba(40,20,14,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (const x of [0, w / 2]) { g.fillStyle = 'rgba(20,10,6,0.6)'; g.fillRect(x, 0, 6, h); g.fillStyle = 'rgba(255,200,150,0.15)'; g.fillRect(x + 6, 0, 3, h); }   // stiffeners
    for (const y of [8, h - 10]) for (let x = 4; x < w; x += 12) { g.fillStyle = 'rgba(30,14,8,0.8)'; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }   // rivets
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function latticeTexture() {
  const tex = canvasTexture(256, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#fff'; g.lineCap = 'square';
    g.lineWidth = 8; g.beginPath(); g.moveTo(0, 4); g.lineTo(w, 4); g.moveTo(0, h - 4); g.lineTo(w, h - 4); g.stroke();   // chords
    g.lineWidth = 5; g.beginPath();
    for (let x = 0; x < w; x += 64) { g.moveTo(x, 4); g.lineTo(x + 64, h - 4); g.moveTo(x + 64, 4); g.lineTo(x, h - 4); g.moveTo(x, 0); g.lineTo(x, h); }
    g.stroke();
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// desert sandstone blocks (viaduct piers and abutments)
function sandstoneTexture() {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    let s = 555; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#8a5a3a'; g.fillRect(0, 0, w, h);
    const rows = 6, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -40 : 0;
      while (x < w) {
        const bw = 64 + R() * 40;
        g.fillStyle = 'hsl(' + (20 + R() * 10) + ',' + (38 + R() * 14) + '%,' + (48 + R() * 12) + '%)'; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
        x += bw;
      }
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,240,210,0.08)'; g.fillRect(R() * w, R() * h, 2, 2); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// Mountain bridges are frozen instead of overgrown (Joshua 12-23): frost and ice on the blocks,
// snow along the parapets and icicles under the deck (frostDeck).
const icy = () => TRACK.theme.scenery === 'snowpines';
function stoneTexture(th) {
  const ice = th.scenery === 'snowpines';
  const tex = canvasTexture(256, 256, (g, w, h) => {
    let s = 777; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = ice ? '#7f93a6' : '#7d7868'; g.fillRect(0, 0, w, h);
    const rows = 8, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -32 : 0;
      while (x < w) {
        const bw = 48 + R() * 40, l = 38 + R() * 16;
        g.fillStyle = ice ? 'hsl(208,' + (12 + R() * 10) + '%,' + (l + 14) + '%)' : 'hsl(48,' + (8 + R() * 8) + '%,' + l + '%)'; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
        x += bw;
      }
    }
    for (let i = 0; i < 26; i++) {                     // moss, or patches of ice
      const x = R() * w, y = R() * h, rr = 10 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      const tint = ice ? (i % 3 ? '226,243,252' : '140,200,232') : '70,110,40';
      gr.addColorStop(0, 'rgba(' + tint + ',0.75)'); gr.addColorStop(1, 'rgba(' + tint + ',0)');
      g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 4000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.07)'; g.fillRect(R() * w, R() * h, 2, 2); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
// A surface swept along the lap through a cross-section `prof` ([sideways offset,
// height above the road] pairs), on the samples where keep(i) holds. yAt(k, p, x, z)
// can give a vertex its own height instead.
function sweep(prof, keep, material, yAt, uvLen = 8) {
  const pos = [], uv = [], idx = [], vAt = [];
  let acc = 0;
  prof.forEach((pt, p) => { if (p) acc += Math.hypot(pt[0] - prof[p - 1][0], pt[1] - prof[p - 1][1]); vAt.push(acc / uvLen); });
  const vert = (k, p, u) => {
    const [off, y] = prof[p], o = safeOff(k, off), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
    pos.push(x, yAt ? yAt(k, p, x, z) : H[k] + BANK[k] * clamp(o, -WALL, WALL) + y, z); uv.push(u, vAt[p]);
  };
  for (let i = 0; i < SAMPLES; i++) {
    if (!keep(i)) continue;
    const j = wrap(i + 1), base = pos.length / 3;
    for (let p = 0; p < prof.length; p++) { vert(i, p, i * SEG / uvLen); vert(j, p, (i + 1) * SEG / uvLen); }
    for (let p = 0; p < prof.length - 1; p++) { const a = base + p * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  if (!idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  world.add(mesh);
  return mesh;
}
// glowing flame sprites (one draw call): soft additive dots
function glowPoints(list, colour, size, map = softDot) {
  if (!list.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  world.add(new THREE.Points(g, new THREE.PointsMaterial({ map, color: colour, size, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true })));
}
// Elevated highway (Joshua 12-11, Skyway Loop): the whole lap runs on a concrete deck. Tall grey
// concrete walls (HW_WALL_H, a sloped safety-barrier foot, flat top), the deck slab's edge below
// them, a dark underside, and a T-shaped pier (column + crosshead) every 10 samples (~30 m)
// down to the city streets. The walls are the collision barriers (wallAt), as on every track.
// highway at night (Joshua 12-13: much brighter, a cool daylight look on the track): road glow colour, its strength, concrete glow
const HW_GLOW = [0xc4e2ff, 1.1, 0x4c5870];
let concreteTex = null;
function concreteTexture() {
  if (concreteTex) return concreteTex;
  concreteTex = canvasTexture(256, 256, (g, w, h) => {
    let s = 9091; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#a3a5aa'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {                       // soft blotches: weathering
      const x = R() * w, y = R() * h, r = 20 + R() * 60, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R() < 0.6 ? 'rgba(60,60,66,0.12)' : 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.55 ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.08)'; g.fillRect(R() * w, R() * h, 1 + (R() < 0.2), 1); }
    for (let i = 0; i < 6; i++) {                        // rain streaks
      const x = R() * w, gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(40,40,46,0.0)'); gr.addColorStop(1, 'rgba(40,40,46,0.14)');
      g.fillStyle = gr; g.fillRect(x, 0, 3 + R() * 6, h);
    }
    g.fillStyle = 'rgba(30,30,36,0.45)'; g.fillRect(0, 0, 2, h);   // panel joint (one per tile along the road)
  });
  concreteTex.wrapS = concreteTex.wrapT = THREE.RepeatWrapping;
  concreteTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return concreteTex;
}
function buildHighway(th) {
  // (12-13, City Hard: only the highway part of the lap is deck; piers keep off the roads below it)
  let k0 = 0; while (!onHw(k0) && k0 < SAMPLES - 1) k0++;
  const WB = wallAt(k0), W = WB + 0.45, D = 1.6, all = k => onHw(k) && onHw(wrap(k + 1));
  const lowRoads = [];
  for (let k = 0; k < SAMPLES; k += 2) lowRoads.push(k);
  const clearBelow = (i, x, z) => lowRoads.every(k => Math.abs(loopDelta(k - i)) < 25 || H[k] > H[i] - 4 ||
    (x - PX[k]) ** 2 + (z - PZ[k]) ** 2 > (wallAt(k) + 3) ** 2);
  const night = th.night || NEON(th);
  const mat = lambert(0xffffff, Object.assign({ map: concreteTexture(), side: THREE.DoubleSide }, night ? { emissive: HW_GLOW[2] } : {}));
  const under = lambert(0x5a5c63, { side: THREE.DoubleSide });
  for (const sd of [1, -1]) {
    // wall: sloped foot, tall face, flat top, then the outer face runs down past the slab edge
    sweep([[sd * (WB - 0.22), -0.03], [sd * (WB - 0.12), 0.28], [sd * WB, 0.62], [sd * WB, HW_WALL_H], [sd * W, HW_WALL_H], [sd * W, -D]], all, mat, null, 4);
    sweep([[sd * (WB - 0.005), HW_WALL_H - 0.32], [sd * (WB - 0.005), HW_WALL_H - 0.24]], all,
      night ? new THREE.MeshBasicMaterial({ color: 0xffc46a, side: THREE.DoubleSide }) : lambert(0x6b6d74, { side: THREE.DoubleSide }), null, 4);   // a line along the wall (night: a glowing amber light strip)
  }
  sweep([[W, -D], [-W, -D]], all, under, null, 6);       // the deck's underside
  // piers: a column from the street up to a crosshead that tilts with the deck's banking
  const cols = [], heads = [], m = new THREE.Matrix4(), xa = new THREE.Vector3(), ya = new THREE.Vector3(), za = new THREE.Vector3();
  for (let i = 0; i < SAMPLES; i += 10) {
    if (!onHw(i)) continue;
    const top = H[i] - D, yaw = Math.atan2(TX[i], TZ[i]);
    if (top < 1.2) continue;                                  // the low end of a ramp sits on the street
    if (![-W + 1, 0, W - 1].every(o => clearBelow(i, PX[i] + NX[i] * o, PZ[i] + NZ[i] * o))) continue;   // no pier on a road below
    cols.push([PX[i], PZ[i], top - 1.3, yaw]);
    za.set(TX[i], 0, TZ[i]).normalize(); xa.set(NX[i], BANK[i], NZ[i]).normalize(); ya.crossVectors(za, xa).normalize();
    if (ya.y < 0) ya.negate();
    heads.push(new THREE.Matrix4().makeBasis(xa.clone(), ya.clone(), za.clone()).setPosition(PX[i], top - 0.65, PZ[i]));
  }
  const colGeo = new THREE.CylinderGeometry(1, 1, 1, 12).scale(1.3, 1, 0.95).translate(0, 0.5, 0);
  const ci = new THREE.InstancedMesh(colGeo, mat, cols.length), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
  cols.forEach(([x, z, t, yaw], k) => { const b = groundAt(x, z) - 0.3; q.setFromAxisAngle(upv, yaw); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); ci.setMatrixAt(k, m); });
  world.add(ci);
  // the crosshead: wide under the deck, tapering down at both ends
  const hg = new THREE.BoxGeometry(1, 1.3, 2.2, 4, 1, 1), hp = hg.attributes.position;
  for (let k = 0; k < hp.count; k++) { const x = hp.getX(k), y = hp.getY(k); hp.setX(k, x * (W * 2 - 2.4) * (y < 0 ? 1 - 0.5 * Math.abs(x * 2) ** 2 * 0.5 : 1)); }
  hg.computeVertexNormals();
  const hi = new THREE.InstancedMesh(hg, mat, heads.length);
  heads.forEach((M, k) => hi.setMatrixAt(k, M));
  world.add(hi);
}
// Bridges carry their own parapets or railings on the barrier line, so the striped barriers stop at
// their ends (Joshua 12-23: the red and white wall showed through the stone). `k` is the stretch from sample k to k + 1.
const ownWalls = k => (!!BR[k] && BR[wrap(k + 1)] === BR[k]) || onHw(k) || (MINE && TUN[k] === 1);
// the avalanche shed's concrete wall stands on the barrier line too, on side sd
const shedWall = (k, sd) => { const S = TRACK.data.SHED; return !!S && !!S[k] && !!S[wrap(k + 1)] && sd === shedSide(); };
// solid stone parapets from the deck up, with a post at each end where the striped barrier takes over
function stoneParapets(span, WB, mat) {
  const W = WB + 0.9, posts = [];
  for (const sd of [1, -1]) {
    sweep([[sd * WB, -0.1], [sd * WB, 1.35], [sd * W, 1.35]], k => span(k) && !shedWall(k, sd), mat, null, 6);
    for (let i = 0; i < SAMPLES; i++) if (span(i) !== span(wrap(i - 1)) && !shedWall(i, sd) && !shedWall(wrap(i - 1), sd)) {
      const o = sd * (WB + 0.5);
      posts.push([PX[i] + NX[i] * o, H[i] + BANK[i] * o - 1, PZ[i] + NZ[i] * o, Math.atan2(TX[i], TZ[i])]);
    }
  }
  if (!posts.length) return;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
  const box = (w, h, y, material) => {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, w).translate(0, y, 0), material, posts.length);
    posts.forEach(([x, py, z, a], k) => { q.setFromAxisAngle(upv, a); m.compose(v.set(x, py, z), q, one); im.setMatrixAt(k, m); });
    world.add(im);
  };
  box(1.1, 2.7, 1.35, mat);
  box(1.2, 0.18, 2.79, icy() ? lambert(0xf6fbff) : mat);   // cap stone, or snow
}
// snow lying on the parapets and icicles along both edges of the deck
function frostDeck(span, WB) {
  const W = WB + 0.9, list = [], R = seededRng(5113);
  for (const sd of [1, -1]) sweep([[sd * WB, 1.34], [sd * (WB + 0.12), 1.5], [sd * (W - 0.12), 1.52], [sd * W, 1.34]],
    k => span(k) && !shedWall(k, sd), lambert(0xf6fbff, { side: THREE.DoubleSide }), null, 6);
  for (let i = 0; i < SAMPLES; i++) if (span(i)) for (const sd of [1, -1]) for (let n = 0; n < 3; n++) {
    const f = (n + R()) / 3, j = wrap(i + 1), o = sd * (W - 0.1);
    const at = k => [PX[k] + NX[k] * o, H[k] + BANK[k] * o - 1.75, PZ[k] + NZ[k] * o], a = at(i), b = at(j);
    list.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f), 0.4 + R() * R() * 1.9]);
  }
  const im = new THREE.InstancedMesh(new THREE.ConeGeometry(0.17, 1, 5).rotateX(Math.PI).translate(0, -0.5, 0), lambert(0xdff4ff, { emissive: 0x1c4058 }), list.length);
  const m = new THREE.Matrix4();
  list.forEach(([x, y, z, L], k) => { m.makeScale(1, L, 1).setPosition(x, y, z); im.setMatrixAt(k, m); });
  world.add(im);
}
// The stone bridge where the figure eight crosses itself: a deck with parapets,
// pillars standing clear of the road below, solid ends, and a shadow on the road under it.
function buildBridge(stone, c) {
  const { up, lo, id } = c, WB = wallAt(up), W = WB + 0.9;
  const all = (TRACK.data.crosses || []).filter(o => o.id === id);
  if (all[0] !== c) return;                       // a merged viaduct is built once, by its first crossing
  const lows = all.map(o => o.lo);
  const rail = (id === 8 && !!TRACK.data.viaduct) || TRACK.base.id === 'switchyard' || TRACK.base.id === 'nightshift';  // the rail viaduct (Rattlesnake Rails): steel girders, lattice railings, sandstone piers
  const mat = lambert(0xffffff, { map: rail || quarryInfo() || TRACK.base.id === 'meteor' || TRACK.base.id === 'mirage' ? sandstoneTexture() : stone, side: THREE.DoubleSide });   // (the quarry: sandstone too)
  const span = i => BR[i] === id && BR[wrap(i + 1)] === id;
  const wood = !rail && (!!TRACK.woodCross || TRACK.base.id === 'kiln' || TRACK.base.id === 'rainbird');          // timber bridges where the loops cross over (Mountain Hard)
  const timber = wood ? lambert(0x9a6a44, { map: plankTexture(), side: THREE.DoubleSide }) : null, beam = wood ? lambert(0x5e3b22, { side: THREE.DoubleSide }) : null;
  if (rail) {
    const steel = lambert(0xffffff, { map: girderTexture(), side: THREE.DoubleSide }), dark = lambert(0x3a2e28, { side: THREE.DoubleSide });
    sweep([[W, 0.02], [W, -2.6], [-W, -2.6], [-W, 0.02]], span, steel, null, 6);          // box girder under the deck
    const lat = latticeTexture(); lat.repeat.set(1, 4 / 1.25);
    const latMat = lambert(0x5b3424, { map: lat, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide });
    for (const sd of [1, -1]) {
      sweep([[sd * WB, 0], [sd * WB, 1.25]], span, latMat, null, 4);                         // open truss railing on the barrier line
      sweep([[sd * WB, 0], [sd * WB, 0.3], [sd * W, 0.3], [sd * W, 0.02]], span, dark, null, 4);   // kick plate + deck edge
      sweep([[sd * (WB - 0.08), 1.2], [sd * (WB - 0.08), 1.34], [sd * (WB + 0.14), 1.34], [sd * (WB + 0.14), 1.2]], span,
        NEON(TRACK.theme) ? new THREE.MeshBasicMaterial({ color: sd > 0 ? 0x4de1ff : 0xff4d6d, side: THREE.DoubleSide }) : steel, null, 4);   // top rail (city at night: glowing, like the neon barriers)
    }
  } else if (wood) {
    // a timber bridge (Mountain Hard, Joshua 12-13): plank deck (onPlanks), heavy edge beams, open wooden railings
    sweep([[W, 0.02], [W, -1.5], [-W, -1.5], [-W, 0.02]], span, timber, null, 3);
    for (const sd of [1, -1]) {
      sweep([[sd * WB, 0], [sd * WB, 0.3], [sd * (WB + 0.2), 0.3], [sd * (WB + 0.2), 0]], span, beam, null, 4);                  // kick board
      for (const y of [0.55, 1.05]) sweep([[sd * WB, y], [sd * WB, y + 0.16], [sd * (WB + 0.18), y + 0.16], [sd * (WB + 0.18), y]], span, timber, null, 4);   // rails
    }
    const posts = [];
    for (let i = 0; i < SAMPLES; i++) if (span(i) && loopDelta(i - up) % 2 === 0) for (const sd of [1, -1]) {
      const o = sd * (WB + 0.1); posts.push([PX[i] + NX[i] * o, H[i] + BANK[i] * o, PZ[i] + NZ[i] * o, Math.atan2(TX[i], TZ[i])]);
    }
    if (posts.length) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 1.35, 0.28).translate(0, 0.62, 0), beam, posts.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
      posts.forEach(([x, y, z, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, y, z), q, one); im.setMatrixAt(k, m); });
      world.add(im);
    }
  } else {
  sweep([[W, 1.35], [W, -1.8], [-W, -1.8], [-W, 1.35]], span, mat, null, 6);
  stoneParapets(span, WB, mat);
  if (icy()) frostDeck(span, WB);
  }
  // the lower road, to keep pillars off it
  const lowerDist = (x, z) => { let b = 1e9; for (const L of lows) for (let m = -40; m <= 40; m++) { const k = wrap(L + m); b = Math.min(b, Math.hypot(x - PX[k], z - PZ[k])); } return b; };
  const pillars = [];
  if (rail) {
    // a sandstone pier right across the deck every 8 samples (about 24 m), tapering to the girder,
    // skipped wherever it would stand on or next to a road below
    const piers = [];
    for (let i = 0; i < SAMPLES; i++) {
      if (!span(i) || !span(wrap(i - 2)) || !span(wrap(i + 2)) || loopDelta(i - up) % 8 !== 0) continue;
      let clear = true;
      for (let o = -W; o <= W && clear; o += 2) if (lowerDist(PX[i] + NX[i] * o, PZ[i] + NZ[i] * o) < WALL + 3.5) clear = false;
      if (!clear) continue;
      const base = Math.min(groundAt(PX[i] + NX[i] * W, PZ[i] + NZ[i] * W), groundAt(PX[i] - NX[i] * W, PZ[i] - NZ[i] * W), groundAt(PX[i], PZ[i])) - 1;
      const top = H[i] - 2.6 - Math.abs(BANK[i]) * W;
      if (top - base > 0.5) piers.push([PX[i], PZ[i], base, top, Math.atan2(TX[i], TZ[i])]);
    }
    if (piers.length) {
      const pg = new THREE.CylinderGeometry(0.5, 0.5, 1, 4, 1).rotateY(Math.PI / 4);   // a box that tapers: wider at the foot
      pg.translate(0, 0.5, 0);
      const p = pg.attributes.position;
      for (let v = 0; v < p.count; v++) { const f = p.getY(v) > 0.5 ? 1 : 1.18; p.setX(v, p.getX(v) * Math.SQRT2 * (W * 2 - 1.2) * f); p.setZ(v, p.getZ(v) * Math.SQRT2 * 2.4 * f); }
      pg.computeVertexNormals();
      const im = new THREE.InstancedMesh(pg, mat, piers.length);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
      piers.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
      world.add(im);
    }
  }
  for (let i = 0; i < SAMPLES; i++) {
    if (rail) break;
    if (!span(i) || loopDelta(i - up) % 4 !== 0) continue;
    for (const sd of [1, -1]) {
      const x = PX[i] + NX[i] * sd * (WB - 1.5), z = PZ[i] + NZ[i] * sd * (WB - 1.5);
      if (lowerDist(x, z) < WALL + 2.5) continue;
      const base = groundAt(x, z) - 1, top = H[i] + BANK[i] * sd * (WB - 1.5) - (wood ? 1.5 : 1.8);
      if (top - base > 0.5) pillars.push([x, z, base, top, Math.atan2(TX[i], TZ[i])]);
    }
  }
  if (pillars.length) {
    const im = new THREE.InstancedMesh(wood ? new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0) : new THREE.BoxGeometry(2.6, 1, 2.6).translate(0, 0.5, 0), wood ? beam : mat, pillars.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    pillars.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
    world.add(im);
    if (wood) {
      // trestle: a cap beam across under the deck and a tie every 4 m down each pair of legs
      const ties = [];
      for (let a = 0; a < pillars.length - 1; a++) {
        const [x1, z1, b1, t1] = pillars[a], [x2, z2, b2, t2] = pillars[a + 1];
        if (Math.hypot(x1 - x2, z1 - z2) > W * 2 + 1) continue;      // (only the two legs of one row)
        const len = Math.hypot(x1 - x2, z1 - z2) + 0.9, h = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2;
        for (let y = Math.min(t1, t2) - 0.3; y > Math.max(b1, b2) + 1; y -= 4) ties.push([(x1 + x2) / 2, y, (z1 + z2) / 2, h, len]);
      }
      if (ties.length) {
        const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.45, 0.5), beam, ties.length);
        ties.forEach(([x, y, z, h, len], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, y, z), q, sc.set(len, 1, 1)); ti.setMatrixAt(k, m); });
        world.add(ti);
      }
    }
  }
  // solid ends where the deck meets the embankments
  const lowY = Math.min(...lows.map(L => H[L])) - 3;
  for (const end of [-1, 1]) {
    let i = up; while (BR[wrap(i + end)] === id) i = wrap(i + end);
    // no end block standing on or next to the road below (Joshua 12-05: it blocked the lower road)
    let near = false;
    for (let o = -W; o <= W; o += 1) for (const a of [-2, 0, 2]) if (lowerDist(PX[i] + NX[i] * o + TX[i] * a, PZ[i] + NZ[i] * o + TZ[i] * a) < WALL + 2.5) near = true;
    if (near) continue;
    // The top follows the road's slope and banking, 1.6 m under the surface
    // (12-23: a level top came through the low side of banked decks).
    const g = new THREE.BoxGeometry(W * 2 + 0.4, 2, 4, 8, 1, 2), p = g.attributes.position, uv = g.attributes.uv;
    for (let v = 0; v < p.count; v++) {
      const o = -p.getX(v), a = p.getZ(v), k = wrap(i + Math.sign(a)), f = Math.abs(a) / SEG;
      const y = p.getY(v) < 0 ? lowY : lerp(H[i] + BANK[i] * o, H[k] + BANK[k] * o, f) - 1.6;
      p.setXYZ(v, PX[i] + NX[i] * o + TX[i] * a, y, PZ[i] + NZ[i] * o + TZ[i] * a);
      uv.setXY(v, (o + a) / 6, y / 6);
    }
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, mat));
  }
  // shadow on the road below: the deck's outline draped over the lower road
  const pos = [], idx = [], cols = 9;
  const drape = (x, z) => {
    let b = 1e9, bk = lo;
    for (const L of lows) for (let m = -40; m <= 40; m++) { const k = wrap(L + m), d = (x - PX[k]) ** 2 + (z - PZ[k]) ** 2; if (d < b) { b = d; bk = k; } }
    const dl = (x - PX[bk]) * NX[bk] + (z - PZ[bk]) * NZ[bk];
    return Math.abs(dl) > WALL + 0.5 ? null : H[bk] + BANK[bk] * clamp(dl, -WALL, WALL) + 0.12;
  };
  for (let i = 0; i < SAMPLES; i++) {
    if (!span(i)) continue;
    const ring = [i, wrap(i + 1)].map(k => Array.from({ length: cols }, (_, c) => {
      const o = -W + 2 * W * c / (cols - 1), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o, y = drape(x, z);
      return y == null ? null : [x, y, z];
    }));
    for (let c = 0; c < cols - 1; c++) {
      const q4 = [ring[0][c], ring[0][c + 1], ring[1][c], ring[1][c + 1]];
      if (q4.some(p => !p)) continue;
      const a = pos.length / 3; q4.forEach(p => pos.push(...p));
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  if (idx.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    world.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false,
      side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })));
  }
}
// The frozen lake (12-05, Frostpeak): a lens of ice that is widest in the middle of the
// bridge and narrows to the banks at both ends, a stone deck with parapets over it, and
// pillars standing in the ice. LAKE_W is how far the water reaches either side at its widest.
const LAKE_W = 75;
