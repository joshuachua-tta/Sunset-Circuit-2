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
function stoneTexture(th) {
  const tex = canvasTexture(256, 256, (g, w, h) => {
    let s = 777; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#7d7868'; g.fillRect(0, 0, w, h);
    const rows = 8, bh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -32 : 0;
      while (x < w) {
        const bw = 48 + R() * 40, l = 38 + R() * 16;
        g.fillStyle = 'hsl(48,' + (8 + R() * 8) + '%,' + l + '%)'; g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
        x += bw;
      }
    }
    for (let i = 0; i < 26; i++) {                     // moss
      const x = R() * w, y = R() * h, rr = 10 + R() * 34, gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, 'rgba(70,110,40,0.75)'); gr.addColorStop(1, 'rgba(70,110,40,0)');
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
function glowPoints(list, colour, size) {
  if (!list.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  world.add(new THREE.Points(g, new THREE.PointsMaterial({ map: softDot, color: colour, size, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true })));
}
// The stone bridge where the figure eight crosses itself: a deck with parapets,
// pillars standing clear of the road below, solid ends, and a shadow on the road under it.
function buildBridge(stone, c) {
  const { up, lo, id } = c, WB = wallAt(up), W = WB + 0.9;
  const all = (TRACK.data.crosses || []).filter(o => o.id === id);
  if (all[0] !== c) return;                       // a merged viaduct is built once, by its first crossing
  const lows = all.map(o => o.lo);
  const mat = lambert(0xffffff, { map: stone, side: THREE.DoubleSide });
  const span = i => BR[i] === id && BR[wrap(i + 1)] === id;
  sweep([[W, 1.35], [W, -1.8], [-W, -1.8], [-W, 1.35]], span, mat, null, 6);
  for (const sd of [1, -1]) sweep([[sd * WB, 0.95], [sd * WB, 1.35], [sd * W, 1.35]], span, mat, null, 6);
  // the lower road, to keep pillars off it
  const lowerDist = (x, z) => { let b = 1e9; for (const L of lows) for (let m = -40; m <= 40; m++) { const k = wrap(L + m); b = Math.min(b, Math.hypot(x - PX[k], z - PZ[k])); } return b; };
  const pillars = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (!span(i) || loopDelta(i - up) % 4 !== 0) continue;
    for (const sd of [1, -1]) {
      const x = PX[i] + NX[i] * sd * (WB - 1.5), z = PZ[i] + NZ[i] * sd * (WB - 1.5);
      if (lowerDist(x, z) < WALL + 2.5) continue;
      const base = groundAt(x, z) - 1, top = H[i] + BANK[i] * sd * (WB - 1.5) - 1.8;
      if (top - base > 0.5) pillars.push([x, z, base, top, Math.atan2(TX[i], TZ[i])]);
    }
  }
  if (pillars.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 1, 2.6).translate(0, 0.5, 0), mat, pillars.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    pillars.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
    world.add(im);
  }
  // solid ends where the deck meets the embankments
  const lowY = Math.min(...lows.map(L => H[L])) - 3;
  for (const end of [-1, 1]) {
    let i = up; while (BR[wrap(i + end)] === id) i = wrap(i + end);
    // no end block standing on or next to the road below (Joshua 12-05: it blocked the lower road)
    let near = false;
    for (let o = -W; o <= W; o += 1) for (const a of [-2, 0, 2]) if (lowerDist(PX[i] + NX[i] * o + TX[i] * a, PZ[i] + NZ[i] * o + TZ[i] * a) < WALL + 2.5) near = true;
    if (near) continue;
    const blk = new THREE.Mesh(new THREE.BoxGeometry(W * 2 + 0.4, H[i] - 1.6 - lowY, 4), mat);
    blk.position.set(PX[i], (H[i] - 1.6 + lowY) / 2, PZ[i]);
    blk.rotation.y = Math.atan2(TX[i], TZ[i]);
    world.add(blk);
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
