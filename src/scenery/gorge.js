// ---------------------------------------------------------------- Cascade Gorge (Jungle Medium, Joshua 12-14)
// A river gorge the lap crosses twice on rope suspension bridges (bridge id 6: plank deck, rope rails, timber
// towers, sagging main ropes), a big waterfall at the head of the gorge, a rock gallery where the road runs
// behind a waterfall (def.gallery), a tunnel through a step pyramid (tunnel style 'pyramid'), a rope footbridge
// over the gorge and, far off in the jungle, rock pillars with rope bridges between them and more waterfalls.
// The gorge line and its heights come from gorgeShape (track-defs.js): TRACK.data.gorge = { river: [[x, z, y]], at, w }.
const gorgeFlow = [];            // running water: textures that scroll every frame, { tex, u, v } (per second)
let gorgeZones = null;           // keep-out areas for trees and props: the pyramid's base and the gallery cliff
function gorgeReset() { gorgeFlow.length = 0; gorgeZones = { pyr: null, cliff: [] }; }
function updateGorge(dt) {
  for (const f of gorgeFlow) { f.tex.offset.x = (f.tex.offset.x + f.u * dt) % 1; f.tex.offset.y = (f.tex.offset.y + f.v * dt) % 1; }
}
// the nearest point on the river line: [distance, metres along the line, water height, upstream x, upstream z]
function gorgeNear(G, x, z) {
  const P = G.river; let best = 1e18, r = null;
  for (let i = 0; i + 1 < P.length; i++) {
    const [ax, az, ay] = P[i], [bx, bz, by] = P[i + 1], ex = bx - ax, ez = bz - az, L = Math.hypot(ex, ez);
    const t = clamp(((x - ax) * ex + (z - az) * ez) / (L * L), 0, 1), d = (x - ax - ex * t) ** 2 + (z - az - ez * t) ** 2;
    if (d < best) { best = d; r = [0, G.at[i] + t * L, lerp(ay, by, t), ex / L, ez / L]; }
  }
  r[0] = Math.sqrt(best);
  return r;
}
// a point on the river line s metres along it: [x, z, water height, upstream x, upstream z]
function gorgeAt(G, s) {
  const P = G.river, A = G.at;
  let i = 0; while (i < P.length - 2 && A[i + 1] < s) i++;
  const L = A[i + 1] - A[i], t = clamp((s - A[i]) / L, 0, 1), ux = (P[i + 1][0] - P[i][0]) / L, uz = (P[i + 1][1] - P[i][1]) / L;
  return [lerp(P[i][0], P[i + 1][0], t), lerp(P[i][1], P[i + 1][1], t), lerp(P[i][2], P[i + 1][2], t), ux, uz];
}
// the gorge's half width at the rim, a little wider and narrower along it
const gorgeW = (G, s) => G.w * (1 + 0.12 * Math.sin(s / 70 + 1.1) + 0.06 * Math.sin(s / 23));
function gorgeIn(x, z) {
  const G = TRACK && TRACK.data.gorge;
  if (!G) return -1e9;
  const r = gorgeNear(G, x, z);
  return gorgeW(G, r[1]) - r[0];
}
// the ground: a flat river bed over the middle 40%, then walls steepening up to the rim
function gorgeGround(x, z, h) {
  const G = TRACK.data.gorge, r = gorgeNear(G, x, z), w = gorgeW(G, r[1]);
  if (r[0] > w + 2) return h;
  const bed = r[2] - 2.5, t = clamp((r[0] - w * 0.4) / (w * 0.6 + 2), 0, 1);
  return Math.min(h, lerp(bed, h, Math.pow(t, 3)));
}
// nothing grows in the gorge, on the pyramid or on the gallery's cliff
function gorgeBlocked(x, z) {
  if (gorgeIn(x, z) > -8) return true;
  const Z = gorgeZones;
  if (!Z) return false;
  if (Z.pyr) {
    const dx = x - Z.pyr.x, dz = z - Z.pyr.z, a = Math.abs(dx * Z.pyr.nx + dz * Z.pyr.nz), b = Math.abs(dx * Z.pyr.tx + dz * Z.pyr.tz);
    if (a < Z.pyr.half + 8 && b < Z.pyr.half + 8) return true;
  }
  for (const [cx, cz] of Z.cliff) if ((x - cx) ** 2 + (z - cz) ** 2 < 30 * 30) return true;
  return false;
}

// ---- textures
let fallTex0 = null, flowTex0 = null, rockTex0 = null, pyrTex0 = null, stairTex0 = null;
// falling water: soft white and pale blue streaks running down, see-through between them
function fallTexture() {
  if (!fallTex0) fallTex0 = canvasTexture(128, 256, (g, w, h) => {
    let s = 3141; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = 'rgba(214,240,250,0.62)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 120; i++) {
      const x = R() * w, wd = 1 + R() * 5, y = R() * h, L = 40 + R() * 160;
      const gr = g.createLinearGradient(0, y, 0, y + L);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + (0.35 + R() * 0.5) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x, y, wd, L); g.fillRect(x, y - h, wd, L);    // (wraps top to bottom)
    }
  });
  const t = fallTex0.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// the river: green-blue water with foam streaks running along it
function flowTexture() {
  if (!flowTex0) flowTex0 = canvasTexture(128, 256, (g, w, h) => {
    let s = 2718; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#2f7f86'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30; i++) {
      const x = R() * w, y = R() * h, r = 20 + R() * 40, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R() < 0.5 ? 'rgba(20,70,70,0.4)' : 'rgba(120,200,190,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 160; i++) {
      const x = R() * w, y = R() * h, L = 10 + R() * 40;
      g.fillStyle = 'rgba(235,250,250,' + (0.2 + R() * 0.5) + ')'; g.fillRect(x, y, 1 + R() * 2, L); g.fillRect(x, y - h, 1 + R() * 2, L);
    }
    for (const x of [0, w]) {                                    // white water along both banks
      const gr = g.createLinearGradient(x, 0, x ? w - 22 : 22, 0);
      gr.addColorStop(0, 'rgba(240,252,250,0.75)'); gr.addColorStop(1, 'rgba(240,252,250,0)');
      g.fillStyle = gr; g.fillRect(x ? w - 22 : 0, 0, 22, h);
    }
  });
  const t = flowTex0.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// wet jungle rock: grey-brown with dark cracks and moss
function rockTexture() {
  if (!rockTex0) {
    rockTex0 = canvasTexture(256, 256, (g, w, h) => {
      let s = 1618; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.fillStyle = '#6f6a5e'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        const x = R() * w, y = R() * h, r = 12 + R() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r), k = R();
        gr.addColorStop(0, k < 0.4 ? 'rgba(40,36,30,0.35)' : k < 0.75 ? 'rgba(150,140,120,0.3)' : 'rgba(64,100,40,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      g.strokeStyle = 'rgba(25,22,18,0.5)';
      for (let i = 0; i < 26; i++) {
        let x = R() * w, y = R() * h, a = R() * 6.28; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 8; k++) { a += (R() - 0.5) * 1.3; x += Math.cos(a) * 10; y += Math.sin(a) * 10; g.lineTo(x, y); }
        g.stroke();
      }
      for (let i = 0; i < 5000; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,240,0.08)'; g.fillRect(R() * w, R() * h, 2, 2); }
    });
    rockTex0.wrapS = rockTex0.wrapT = THREE.RepeatWrapping;
  }
  return rockTex0;
}
// the pyramid's stone: courses of pale limestone blocks, a carved step-fret frieze along the top of each tier
function pyramidTexture() {
  if (!pyrTex0) pyrTex0 = canvasTexture(256, 128, (g, w, h) => {
    let s = 5050; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#8f8164'; g.fillRect(0, 0, w, h);
    const fr = h * 0.3, rows = 3, bh = (h - fr) / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -24 : 0;
      while (x < w) { const bw = 36 + R() * 30; g.fillStyle = 'hsl(' + (40 + R() * 8) + ',' + (18 + R() * 12) + '%,' + (60 + R() * 12) + '%)'; g.fillRect(x + 1.5, fr + r * bh + 1.5, bw - 3, bh - 3); x += bw; }
    }
    g.fillStyle = '#b9a984'; g.fillRect(0, 0, w, fr);                           // frieze band
    g.strokeStyle = '#6d5d42'; g.lineWidth = 3.5; g.beginPath();                // step-fret (greca) pattern
    const u = 32;
    for (let x = 0; x < w; x += u) {
      const y0 = fr - 6, y1 = 6;
      g.moveTo(x, y0); g.lineTo(x, y1); g.lineTo(x + u * 0.75, y1); g.lineTo(x + u * 0.75, y0 - 10); g.lineTo(x + u * 0.35, y0 - 10); g.lineTo(x + u * 0.35, y1 + 10);
    }
    g.stroke();
    g.fillStyle = 'rgba(60,50,34,0.5)'; g.fillRect(0, fr - 2, w, 3);
    for (let i = 0; i < 24; i++) {                                               // moss and water stains
      const x = R() * w, y = R() * h, r = 8 + R() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, R() < 0.6 ? 'rgba(70,110,45,0.55)' : 'rgba(50,44,32,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.1)' : 'rgba(255,250,230,0.08)'; g.fillRect(R() * w, R() * h, 2, 2); }
  });
  const t = pyrTex0.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function stairTexture() {
  if (!stairTex0) stairTex0 = canvasTexture(64, 32, (g, w, h) => {
    g.fillStyle = '#d3c39c'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#8b7a58'; g.fillRect(0, h * 0.7, w, h * 0.3);
    g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, 0, w, 3);
  });
  const t = stairTex0.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// a see-through sheet of falling water: v scrolls down
// (speed: texture tiles per second, + when the texture's v runs bottom to top)
function waterSheetMat(rep, speed) {
  const tex = fallTexture(); tex.repeat.set(rep[0], rep[1]);
  gorgeFlow.push({ tex, u: 0, v: speed });
  return new THREE.MeshLambertMaterial({ map: tex, color: 0xffffff, emissive: 0x5a8a9a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
}
// misty spray: soft white dots (normal blending, so they don't glow at night)
function mistPoints(list, size, opacity) {
  if (!list.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  world.add(new THREE.Points(g, new THREE.PointsMaterial({ alphaMap: softDot, color: 0xf4fbff, size, transparent: true, opacity, depthWrite: false, sizeAttenuation: true })));   // (softDot is white on black: the alpha comes from it)
}
const lineMat = c => new THREE.LineBasicMaterial({ color: c });
function addLines(segs, colour) {             // segs: flat [x, y, z, x, y, z, ...] pairs
  if (!segs.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
  world.add(new THREE.LineSegments(g, lineMat(colour)));
}
// a rough lump of rock: an icosahedron pushed about by seeded noise
function rockLump(seed, sx, sy, sz) {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  let s = seed; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const seen = new Map();
  for (let v = 0; v < p.count; v++) {
    const key = p.getX(v).toFixed(3) + ',' + p.getY(v).toFixed(3) + ',' + p.getZ(v).toFixed(3);
    if (!seen.has(key)) seen.set(key, 0.78 + R() * 0.4);
    const k = seen.get(key);
    p.setXYZ(v, p.getX(v) * sx * k, Math.max(-0.4, p.getY(v)) * sy * k, p.getZ(v) * sz * k);
  }
  g.computeVertexNormals();
  return g;
}

// ---- everything in the gorge
function buildGorge(stone, th) {
  const G = TRACK.data.gorge, Lr = G.at[G.at.length - 1], rock = rockTexture();
  const rockMat = lambert(0xffffff, { map: rock, vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  // the rock walls: a ring of rim points (up one side, round the head, back down the other), each dropping in rows to the river bed
  const ring = [];
  const side = (s, sd) => { const [x, z, y, ux, uz] = gorgeAt(G, s), w = gorgeW(G, s), lx = -uz * sd, lz = ux * sd; return [x + lx * w, z + lz * w, -lx, -lz, y, s]; };
  for (let s = 0; s <= Lr; s += 6) ring.push(side(s, 1));
  { const [x, z, y, ux, uz] = gorgeAt(G, Lr), w = gorgeW(G, Lr);
    for (let a = 1; a < 12; a++) { const t = a / 12 * Math.PI, dx = -uz * Math.cos(t) + ux * Math.sin(t), dz = ux * Math.cos(t) + uz * Math.sin(t); ring.push([x + dx * w, z + dz * w, -dx, -dz, y, Lr]); } }
  for (let s = Lr; s >= 0; s -= 6) ring.push(side(s, -1));
  const ROWS = 7, pos = [], col = [], uv = [], idx = [];
  ring.forEach(([x, z, ix, iz, y, s], i) => {
    const w = gorgeW(G, s), rim = groundAt(x - ix * 4, z - iz * 4), bed = y - 2.5;
    for (let r = 0; r <= ROWS; r++) {
      const t = r / ROWS, jag = r && r < ROWS ? 1.4 * Math.sin(i * 1.7 + r * 2.3) + 0.8 * Math.sin(i * 0.43 + r) : 0;
      const io = lerp(-2, w * 0.6, Math.pow(t, 1.2)) + (r ? 2.5 : 0) + jag, yy = r === 0 ? rim + 0.2 : lerp(rim, bed - 0.5, Math.pow(t, 0.8)) + (r < ROWS ? 1.4 * Math.sin(i * 0.9 + r * 4.1) : 0);
      pos.push(x + ix * io, yy, z + iz * io); uv.push(i * 6 / 14, yy / 14);
      const band = 0.5 + 0.5 * Math.sin(yy * 0.5 + Math.sin(i * 0.2) * 1.5), moss = r <= 1 ? 1 : r === 2 ? 0.45 : (Math.sin(i * 0.7 + r * 1.9) > 0.75 ? 0.6 : 0);
      const sh = 0.85 + 0.15 * band;
      col.push(lerp(sh, 0.55, moss), lerp(sh * 0.97, 0.85, moss), lerp(sh * 0.9, 0.45, moss));
    }
  });
  for (let i = 0; i < ring.length - 1; i++) for (let r = 0; r < ROWS; r++) {
    const a = i * (ROWS + 1) + r, b = (i + 1) * (ROWS + 1) + r;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  wg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  wg.setIndex(idx); wg.computeVertexNormals();
  world.add(new THREE.Mesh(wg, rockMat));
  // the river: a strip down the bed, its water running downstream, and a round plunge pool at the head
  const flow = flowTexture(); flow.repeat.set(1, 1);
  gorgeFlow.push({ tex: flow, u: 0, v: 0.12 });
  const rp = [], ru = [], ri = [];
  for (let s = 0, n = 0; s <= Lr; s += 6, n++) {
    const [x, z, y, ux, uz] = gorgeAt(G, s), hw = gorgeW(G, s) * 0.42;
    rp.push(x - uz * hw, y, z + ux * hw, x + uz * hw, y, z - ux * hw); ru.push(0, s / 24, 1, s / 24);
    if (n) { const a = rp.length / 3 - 4; ri.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  // A shallow cave hides the downstream cutoff. Local +Z faces upriver.
  const [ox, oz, oy, ux0, uz0] = gorgeAt(G, 0), width = gorgeW(G, 0);
  const cave = new THREE.Group();
  cave.position.set(ox, oy, oz);
  cave.rotation.y = Math.atan2(ux0, uz0);
  cave.scale.setScalar(width);
  const cliff = lambert(0x847e69, { map: rock, flatShading: true });
  function outcrop(seed, x, y, z, rx, ry, rz, mat = cliff) {
    const mesh = new THREE.Mesh(rockLump(seed, rx, ry, rz), mat);
    mesh.position.set(x, y, z);
    cave.add(mesh);
  }
  // Recess the dark back wall just inside the last stretch of flowing water.
  outcrop(710, 0, 0, -.16, .94, .69, .32, lambert(0x080c0c, { flatShading: true }));
  for (const sign of [-1, 1]) {
    outcrop(720 + sign, sign * .84, 0, .06, .56, .76, .7);
    outcrop(730 + sign, sign * .62, .26, .23, .32, .43, .32);
  }
  outcrop(740, 0, .49, .03, 1.06, .52, .61);
  outcrop(741, -.21, .59, -.23, .82, .65, .67);
  world.add(cave);
  const waterMat = new THREE.MeshPhongMaterial({ map: flow, color: 0xc8dcd8, shininess: 70, specular: 0x6fb8c0, side: THREE.DoubleSide });
  const rgeo = new THREE.BufferGeometry();
  rgeo.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rgeo.setAttribute('uv', new THREE.Float32BufferAttribute(ru, 2));
  rgeo.setIndex(ri); rgeo.computeVertexNormals();
  world.add(new THREE.Mesh(rgeo, waterMat));
  const [hx, hz, hy, hux, huz] = gorgeAt(G, Lr), hw = gorgeW(G, Lr);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(hw * 0.62, 20).rotateX(-Math.PI / 2), waterMat);
  pool.position.set(hx, hy + 0.02, hz); world.add(pool);
  // the big waterfall at the head of the gorge: a mossy rock crag over the rim, the water falling from its lip
  const rimY = groundAt(hx + hux * (hw + 10), hz + huz * (hw + 10));
  const crag = new THREE.Mesh(rockLump(9001, hw * 1.5, 34, 30), lambert(0x8a8474, { map: rock, flatShading: true }));
  crag.position.set(hx + hux * (hw + 26), rimY - 6, hz + huz * (hw + 26)); crag.rotation.y = Math.atan2(hux, huz);
  world.add(crag);
  for (let k = 0; k < 7; k++) {                                     // trees on top of the crag
    const a = k / 7 * 6.28, d = 8 + (k % 3) * 7, tx = crag.position.x + Math.cos(a) * d, tz = crag.position.z + Math.sin(a) * d;
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0).scale(7, 3.2, 7), phongFlat([0x2f6b2a, 0x3d7d2e, 0x255a26][k % 3]));
    top.position.set(tx, rimY + 30 - (k % 3) * 3, tz); world.add(top);
  }
  const lipY = rimY + 24, fallH = lipY - hy, FW = 22;
  const sheet = new THREE.PlaneGeometry(FW, fallH, 6, 12), sp = sheet.attributes.position;
  for (let v = 0; v < sp.count; v++) {                              // bulge out at the top, fanning wider at the bottom
    const yy = sp.getY(v) / fallH + 0.5, x = sp.getX(v);
    sp.setXYZ(v, x * (1 + 0.35 * (1 - yy)), sp.getY(v), 3 * Math.pow(yy, 3) + 0.6 * Math.sin(x * 0.7 + yy * 5));
  }
  sheet.computeVertexNormals();
  const fall = new THREE.Mesh(sheet, waterSheetMat([2, fallH / 14], 0.5));
  const fd = hw * 0.78;
  fall.position.set(hx + hux * fd, hy + fallH / 2, hz + huz * fd); fall.rotation.y = Math.atan2(-hux, -huz);
  world.add(fall);
  const mist = [];
  for (let k = 0; k < 26; k++) { const a = k * 2.4, d = (k % 5) * 2.2; mist.push([hx + hux * (fd - 4) + Math.cos(a) * d, hy + 1 + (k % 4) * 2.2, hz + huz * (fd - 4) + Math.sin(a) * d]); }
  mistPoints(mist, 16, 0.55);
  soundSpot('waterfall', [[fall.position.x, hy + 6, fall.position.z]], 2.2, 70);                       // (audio/ambience.js)
  soundSpot('river', Array.from({ length: SAMPLES }, (_, i) => i).filter(i => BR[i] === 6).map(i => [PX[i], H[i], PZ[i]]), 1.1, 14);
  // a rope footbridge across the gorge between the two road bridges (scenery, seen from both)
  let sMid = Lr * 0.55; { let lo = 1e9, hi = -1e9; for (let i = 0; i < SAMPLES; i++) if (BR[i] === 6) { const s = gorgeNear(G, PX[i], PZ[i])[1]; lo = Math.min(lo, s); hi = Math.max(hi, s); } if (hi > lo) sMid = (lo + hi) / 2 + 25; }
  { const [x, z, , ux, uz] = gorgeAt(G, sMid), w = gorgeW(G, sMid) + 4, ax = x - uz * w, az = z + ux * w, bx = x + uz * w, bz = z - ux * w;
    ropeBridge([ax, groundAt(ax - uz * 3, az + ux * 3) + 0.4, az], [bx, groundAt(bx + uz * 3, bz - ux * 3) + 0.4, bz], 2.2, 5); }
  buildRopeRoadBridges(stone);
  buildGallery(rock);
  buildFarSetPieces(rock);
}
// a rope footbridge from a to b ([x, y, z]): plank deck on a sag, hand ropes, hangers and a post at each end
function ropeBridge(a, b, width, sag) {
  const [ax, ay, az] = a, [bx, by, bz] = b, L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
  const N = Math.max(8, Math.round(L / 1.2)), at = t => [lerp(ax, bx, t), lerp(ay, by, t) - sag * 4 * t * (1 - t), lerp(az, bz, t)];
  const pos = [], idx = [], ropes = [], hang = [];
  for (let k = 0; k <= N; k++) {
    const [x, y, z] = at(k / N), hw = width / 2;
    pos.push(x + nx * hw, y, z + nz * hw, x - nx * hw, y, z - nz * hw);
    if (k) { const p = pos.length / 3 - 4; idx.push(p, p + 2, p + 1, p + 1, p + 2, p + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  world.add(new THREE.Mesh(g, lambert(0x6b4a2c, { side: THREE.DoubleSide })));
  const slats = []; for (let k = 1; k < N; k += 1) { const [x, y, z] = at(k / N); slats.push([x, y + 0.05, z]); }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(width + 0.3, 0.12, 0.35), lambert(0x8a5f36), slats.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz)), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  slats.forEach(([x, y, z], k) => { m.compose(v.set(x, y, z), q, one); im.setMatrixAt(k, m); }); world.add(im);
  for (const sd of [1, -1]) {
    for (let k = 0; k < N; k++) {
      const [x0, y0, z0] = at(k / N), [x1, y1, z1] = at((k + 1) / N), o = sd * (width / 2 + 0.1);
      ropes.push(x0 + nx * o, y0 + 1.1, z0 + nz * o, x1 + nx * o, y1 + 1.1, z1 + nz * o);
      ropes.push(x0 + nx * o, y0 + 0.55, z0 + nz * o, x1 + nx * o, y1 + 0.55, z1 + nz * o);
      if (k % 2 === 0) hang.push(x0 + nx * o, y0, z0 + nz * o, x0 + nx * o, y0 + 1.1, z0 + nz * o);
    }
  }
  addLines(ropes, 0x3a2a18); addLines(hang, 0x4a3420);
  const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 6), lambert(0x4a3220), 4);
  [[ax, ay, az, 1], [ax, ay, az, -1], [bx, by, bz, 1], [bx, by, bz, -1]].forEach(([x, y, z, sd], k) => { m.makeTranslation(x + nx * sd * (width / 2 + 0.1), y + 1, z + nz * sd * (width / 2 + 0.1)); posts.setMatrixAt(k, m); });
  world.add(posts);
}
// the road's rope suspension bridges (bridge id 6): plank deck (the plank ribbon in buildWorldInner), timber
// sides that are the barriers, rope hand rails, log towers with a beam over the road at each end, two main
// ropes sagging from tower to tower with hangers down to the rails, and back-stays to anchor stones
function buildRopeRoadBridges(stone) {
  const runs = [];
  for (let i = 0; i < SAMPLES; i++) if (BR[i] === 6 && BR[wrap(i - 1)] !== 6) { let L = 0; while (BR[wrap(i + L + 1)] === 6 && L < SAMPLES) L++; runs.push([i, L]); }
  const plank = plankTexture(), wood = lambert(0x8a6038, { map: plank, side: THREE.DoubleSide }), dark = lambert(0x6a4a2e, { map: plank, side: THREE.DoubleSide, emissive: 0x24180e });
  const rope = lambert(0xc9a46a, { side: THREE.DoubleSide }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
  const posts = [], logs = [], beams = [], anchors = [], lines = [], hangers = [];
  for (const [k0, L] of runs) {
    const inRun = i => { const d = wrap(i - k0); return d < L; };
    // under-deck: a thick timber bed, wall to wall
    const WD = wallAt(k0) + 0.35;
    sweep([[WD, 0.02], [WD, -1.2], [-WD, -1.2], [-WD, 0.02]], inRun, dark, null, 6);
    for (const sd of [1, -1]) {
      const W = wallAt(k0);
      sweep([[sd * W, -0.4], [sd * W, 1.0], [sd * (W + 0.24), 1.0], [sd * (W + 0.24), -0.4]], inRun, wood, null, 8);        // side boards (the barrier)
      sweep([[sd * (W + 0.06), 1.52], [sd * (W + 0.06), 1.66]], inRun, rope, null, 4);                                       // hand rope
      for (let s = 0; s <= L; s += 2) { const k = wrap(k0 + s), o = sd * (W + 0.12); posts.push([PX[k] + NX[k] * o, H[k] + BANK[k] * o, PZ[k] + NZ[k] * o, Math.atan2(TX[k], TZ[k])]); }
    }
    // towers at both ends, just off the deck, and the main ropes between them
    const ends = [wrap(k0 - 2), wrap(k0 + L + 2)], TOP = 11.5, LOW = 1.7, span = L + 4, W = wallAt(k0) + 0.9;
    for (const k of ends) {
      for (const sd of [1, -1]) {
        const o = sd * W, x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o, y = H[k] + BANK[k] * o;
        logs.push([x, y - 1, z, TOP + 2.2, 0]);
        const out = k === ends[0] ? -1 : 1, axp = x + TX[k] * out * 12 + NX[k] * sd * 2, azp = z + TZ[k] * out * 12 + NZ[k] * sd * 2, ay = groundAt(axp, azp);
        anchors.push([axp, ay, azp]);
        lines.push(x, y + TOP, z, axp, ay + 0.8, azp);                                                                        // back-stay
      }
      beams.push([PX[k], H[k] + TOP + 0.4, PZ[k], Math.atan2(-NZ[k], NX[k]), W * 2 + 1.4]);
      beams.push([PX[k], H[k] + TOP - 2.6, PZ[k], Math.atan2(-NZ[k], NX[k]), W * 2 + 0.6]);
    }
    for (const sd of [1, -1]) {
      let prev = null; const cab = [];
      for (let s = 0; s <= span; s++) {
        const k = wrap(ends[0] + s), t = s / span, o = sd * (s === 0 || s === span ? W : lerp(W, wallAt(k) + 0.2, smooth01(Math.min(t, 1 - t) * 8)));
        const x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o, y = H[k] + BANK[k] * o + LOW + (TOP - LOW) * (2 * t - 1) ** 2;
        if (prev) { lines.push(...prev, x, y, z); lines.push(prev[0], prev[1] + 0.1, prev[2], x, y + 0.1, z); }
        prev = [x, y, z]; cab.push(new THREE.Vector3(x, y, z));
        if (inRun(k) && y - (H[k] + 1.6) > 0.3) hangers.push(x, y, z, x, H[k] + BANK[k] * o + 1.6, z);
      }
      world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cab), cab.length * 2, 0.16, 5, false), lambert(0x6a4a2a)));   // the main rope
    }
  }
  const inst = (geo, mat, list, fit) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((it, n) => { fit(it); im.setMatrixAt(n, m); }); world.add(im); };
  inst(new THREE.BoxGeometry(0.3, 1.9, 0.3).translate(0, 0.95, 0), dark, posts, ([x, y, z, h]) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, y, z), q, one); });
  inst(new THREE.CylinderGeometry(0.36, 0.5, 1, 7).translate(0, 0.5, 0), lambert(0x5a3e26), logs, ([x, y, z, hgt]) => { q.identity(); m.compose(v.set(x, y, z), q, new THREE.Vector3(1, hgt, 1)); });
  inst(new THREE.BoxGeometry(1, 0.7, 0.7), lambert(0x5a3e26), beams, ([x, y, z, h, len]) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, y, z), q, new THREE.Vector3(len, 1, 1)); });
  inst(new THREE.DodecahedronGeometry(1.3, 0), lambert(0x77736a, { map: stone, flatShading: true }), anchors, ([x, y, z]) => { q.identity(); m.compose(v.set(x, y + 0.3, z), q, one); });
  addLines(lines, 0x3a2614); addLines(hangers, 0x5a4026);
}
// the rock gallery (def.gallery): a cliff on the side away from the gorge leans out over the road and a
// waterfall pours off its lip just past the other barrier, so you drive between the rock and the falling water
function buildGallery(rock) {
  const gd = TRACK.gallery;
  if (!gd) return;
  const sc = TRACK.scale || 1, near = ([x, z]) => { let b = 1e18, bi = 0; for (let i = 0; i < SAMPLES; i++) { const d = (PX[i] - x * sc) ** 2 + (PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } } return bi; };
  let a = near(gd.from), b = near(gd.to);
  if (loopDelta(b - a) < 0) [a, b] = [b, a];
  const len = wrap(b - a), km = wrap(a + (len >> 1)), G = TRACK.data.gorge, r = gorgeNear(G, PX[km], PZ[km]);
  // which side the gorge is on: the curtain goes there, the cliff on the other side
  const [gx, gz] = gorgeAt(G, r[1]), gs = Math.sign((gx - PX[km]) * NX[km] + (gz - PZ[km]) * NZ[km]) || 1, c = -gs;
  const EXT = 9, f = k => { const e = loopDelta(k - a); return smooth01(Math.min(e + EXT, len + EXT - e) / EXT); };
  const keepC = i => { const d = loopDelta(i - a); return d >= -EXT && d < len + EXT; }, keepR = i => wrap(i - a) < len;
  const W = k => wallAt(k);
  const cliffMat = lambert(0x9a9484, { map: rock, flatShading: true, side: THREE.DoubleSide, emissive: 0x2e2c26 });
  const prof = [[0.3, -1], [0.3, 9.5], [3, 12.5], [9, 17], [20, 15], [34, null]];
  const ys = (k, p, x, z) => { const [, y] = prof[p], ff = f(k); if (y == null) return groundAt(x, z) - 1; const jag = p > 1 ? 1.4 * Math.sin(k * 0.9 + p * 2.1) : 0; return H[k] + (y + jag) * ff + (p === 0 ? 0 : -1 * (1 - ff)); };
  sweep(prof.map(([o, y]) => [c * (W(a) + o), y || 0]), keepC, cliffMat, ys, 10);
  // the overhang: from the cliff top over the road to a ragged lip just past the far barrier
  const roof = [[c * (W(a) + 3), 12.5], [0, 11.6], [-c * (W(a) + 1.8), 10.4], [-c * (W(a) + 1.8), 9.2], [0, 9.6], [c * (W(a) + 0.3), 9.5]];
  sweep(roof, keepR, cliffMat, (k, p, x, z) => H[k] + roof[p][1] + (p === 3 ? 0.5 * Math.sin(k * 1.3) : 0), 10);
  // the falling water and the spray at its foot
  const curtain = [[-c * (W(a) + 1.35), 9.4], [-c * (W(a) + 1.5), 4.5], [-c * (W(a) + 1.8), -2.5]];
  sweep(curtain, keepR, waterSheetMat([1, 1], -0.8), null, 8);
  const mist = [];
  for (let s = 0; s < len; s += 2) { const k = wrap(a + s), o = -c * (W(k) + 2.2); mist.push([PX[k] + NX[k] * o, H[k] + 0.6 + (s % 3), PZ[k] + NZ[k] * o]); }
  mistPoints(mist, 7, 0.5);
  soundSpot('waterfall', mist, 2.2, 14);
  for (let s = -EXT; s < len + EXT; s += 3) { const k = wrap(a + s), o = c * (W(k) + 18); gorgeZones.cliff.push([PX[k] + NX[k] * o, PZ[k] + NZ[k] * o]); }
}
// the step pyramid the road tunnels through (tunnel style 'pyramid'): seven stepped tiers on a square base as long
// as the tunnel, the bottom two split either side of the vaulted passage; grand stairs up both faces over the
// mouths, a painted shrine on top, carved serpent heads over each mouth, torches outside and in
function buildPyramidTunnel(tun, stone) {
  const { t0, len } = tun, W = wallAt(t0) + 0.7, t1 = wrap(t0 + len), km = wrap(t0 + Math.round(len / 2));
  let y0 = 1e9, y1 = -1e9; for (let s = 0; s <= len; s++) { y0 = Math.min(y0, H[wrap(t0 + s)]); y1 = Math.max(y1, H[wrap(t0 + s)]); }
  const half = len * SEG / 2 + 1, cw = W + 0.4, TH = (8.6 + (y1 - y0) + 0.5) / 2, TIERS = 7, topHalf = 9, step = (half - topHalf) / TIERS;
  const grp = new THREE.Group(); grp.position.set(PX[km], y0, PZ[km]); grp.rotation.y = Math.atan2(TX[km], TZ[km]);   // local x = across, z = along the road
  gorgeZones.pyr = { x: PX[km], z: PZ[km], nx: NX[km], nz: NZ[km], tx: TX[km], tz: TZ[km], half };
  const shades = [0xcfc2a0, 0xd6c9a6, 0xdccfac, 0xe1d5b2, 0xe6dab8, 0xeadfbe, 0xeee4c4];
  const box = (w, h, d, x, y, z, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); grp.add(b); return b; };
  const tierMat = (i, faceW) => { const t = pyramidTexture(); t.repeat.set(Math.max(1, Math.round(faceW / 8)), 1); return lambert(shades[i], { map: t }); };
  for (let i = 0; i < TIERS; i++) {
    const hw = half - i * step, yb = i * TH - (i ? 0 : 3), h = TH + (i ? 0 : 3);       // (the bottom tier reaches 3 m into the ground)
    if (i < 2) {
      if (hw > cw) for (const sd of [1, -1]) box(hw - cw, h, hw * 2, sd * (cw + (hw - cw) / 2), yb + h / 2, 0, tierMat(i, hw * 2));
    } else box(hw * 2, h, hw * 2, 0, yb + h / 2, 0, tierMat(i, hw * 2));
  }
  const topY = TIERS * TH;
  // the shrine: cream walls, a red band, a dark doorway each way, a flat roof with a crest of blocks
  const cream = lambert(0xe9dcc0, { map: stone }), red = lambert(0xb0402e), darkM = lambert(0x1c130c);
  box(14, 7, 11, 0, topY + 3.5, 0, cream);
  box(14.3, 1.2, 11.3, 0, topY + 5.6, 0, red);
  for (const sd of [1, -1]) box(4, 5, 0.4, 0, topY + 2.5, sd * 5.4, darkM);
  box(16, 1, 13, 0, topY + 7.5, 0, lambert(0xbcae8c, { map: stone }));
  for (let n = 0; n < 7; n++) box(1.4, 2, 1.4, -6.3 + n * 2.1, topY + 9, 0, n % 2 ? red : cream);
  // the grand stairs up both faces, from over the tunnel mouth to the top, with low side walls
  const sb = 2, z0 = half - sb * step, rise = topY - sb * TH, run = z0 - topHalf, sl = Math.hypot(rise, run), ang = Math.atan2(rise, run);
  const stairs = stairTexture(); stairs.repeat.set(1, Math.round(rise / 0.45));
  for (const sd of [1, -1]) {
    const st = box(10, 0.8, sl, 0, sb * TH + rise / 2 + 0.5, sd * (topHalf + run / 2), lambert(0xffffff, { map: stairs }));
    st.rotation.x = sd * ang;
    for (const sx of [1, -1]) { const wl = box(1.2, 1.6, sl, sx * 5.6, sb * TH + rise / 2 + 0.9, sd * (topHalf + run / 2), lambert(0xd8ca9e, { map: stone })); wl.rotation.x = sd * ang; }
  }
  // each mouth: a face filling the passage round the arch, columns, a lintel with two serpent heads, torches
  const inner = [[W, -1], [W, 4.6], [W * 0.75, 7.0], [W * 0.4, 8.2], [0, 8.6], [-W * 0.4, 8.2], [-W * 0.75, 7.0], [-W, 4.6], [-W, -1]];
  const faceMat = lambert(0xd6c9a6, { map: stone, side: THREE.DoubleSide }), green = new THREE.MeshBasicMaterial({ color: 0x2bd18a }), white = lambert(0xf2ead8);
  const flames = [], glows = [], brackets = [];
  for (const [k, out] of [[t0, -1], [t1, 1]]) {
    const top = 2 * TH + y0 - H[k];
    const shape = new THREE.Shape([new THREE.Vector2(-cw, -2), new THREE.Vector2(cw, -2), new THREE.Vector2(cw, top), new THREE.Vector2(-cw, top)]);
    shape.holes.push(new THREE.Path(inner.map(([o, y]) => new THREE.Vector2(o, y))));
    const g = new THREE.ShapeGeometry(shape), p = g.attributes.position;
    for (let v = 0; v < p.count; v++) { const o = p.getX(v), y = p.getY(v); p.setXYZ(v, PX[k] + NX[k] * o, H[k] + y, PZ[k] + NZ[k] * o); }
    g.computeVertexNormals(); world.add(new THREE.Mesh(g, faceMat));
    const fr = new THREE.Group(); fr.position.set(PX[k], H[k], PZ[k]); fr.rotation.y = Math.atan2(TX[k], TZ[k]);
    const fb = (w, h, d, x, y, z, mat) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z * out); fr.add(b); return b; };
    for (const sd of [1, -1]) fb(2.2, 8.4, 1.2, sd * (W + 0.9), 4.0, 0.6, cream);
    fb(cw * 2 + 3, 1.6, 1.4, 0, top - 0.6, 0.7, lambert(0xc9b98f, { map: stone }));
    fb(cw * 2 + 1, 0.5, 1.5, 0, top - 1.6, 0.75, red);
    for (const sd of [1, -1]) {                                      // serpent heads at the lintel's ends, jaws open
      const hx = sd * (cw + 1.2);
      fb(2.6, 2.2, 3.2, hx, top - 0.2, 1.6, lambert(0x8f8a5a, { map: stone }));
      fb(2.4, 0.6, 2.4, hx, top - 1.6, 2.0, lambert(0x8f8a5a, { map: stone }));
      fb(0.5, 0.5, 0.3, hx - 0.7, top + 0.4, 3.25, green); fb(0.5, 0.5, 0.3, hx + 0.7, top + 0.4, 3.25, green);
      for (const fx of [-0.6, 0.6]) fb(0.25, 0.7, 0.25, hx + fx, top - 1.0, 3.0, white);
      const tx = PX[k] + NX[k] * sd * (cw + 3.6) + TX[k] * out * 1.2, tz = PZ[k] + NZ[k] * sd * (cw + 3.6) + TZ[k] * out * 1.2;
      flames.push([tx, H[k] + 5.4, tz]); brackets.push([tx, H[k] + 4.7, tz]); glows.push([tx, H[k] + 5.6, tz]);
    }
    world.add(fr);
  }
  // inside: the vaulted passage, earth floor and torches along both walls
  const inT = i => wrap(i - t0) < len && TUN[i] && TUN[wrap(i + 1)];
  sweep(inner, inT, lambert(0xc4b494, { map: stone, side: THREE.DoubleSide, emissive: 0x2a1406 }), null, 6);
  const floor = lambert(0x9a8466, { map: stone, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  for (const sd of [1, -1]) sweep([[sd * (ROAD_HALF + KERB), 0.04], [sd * W, 0.04]], inT, floor, null, 6);
  for (let s = 4; s < len - 2; s += 6) {
    const k = wrap(t0 + s), sd = (s / 6) % 2 < 1 ? 1 : -1, o = safeOff(k, sd * (W - 0.4)), x = PX[k] + NX[k] * o, z = PZ[k] + NZ[k] * o;
    flames.push([x, H[k] + 3.6, z]); brackets.push([x, H[k] + 2.9, z]); glows.push([x, H[k] + 3.8, z]);
  }
  const mm = new THREE.Matrix4(), place = (geo, mat, list) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z], n) => { mm.makeTranslation(x, y, z); im.setMatrixAt(n, mm); }); world.add(im); };
  place(new THREE.ConeGeometry(0.32, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xffa23a }), flames);
  place(new THREE.CylinderGeometry(0.12, 0.2, 1.1, 5), lambert(0x3a2a1e), brackets);
  glowPoints(glows, 0xff8a2a, 4);
  // moss on the ledges and creepers hanging down the tiers
  let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const moss = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), phongFlat(0x4f7d3a), 60), vines = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 1, 0.25), lambert(0x2f6b2a), 70);
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), sv = new THREE.Vector3();
  for (let n = 0; n < 60; n++) {
    const i = 1 + Math.floor(R() * (TIERS - 1)), hw = half - i * step + step * 0.5, fside = Math.floor(R() * 4), along = (R() * 2 - 1) * hw;
    let lx = [hw, -hw, along, along][fside], lz = [along, along, hw, -hw][fside];
    if (i < 2 && Math.abs(lx) < cw + 2) lx = Math.sign(lx || 1) * (cw + 3);
    v.set(lx, i * TH + 0.3, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), grp.rotation.y).add(grp.position);
    q.identity(); m4(moss, n, v, q, sv.set(1.5 + R() * 2, 0.6 + R() * 0.5, 1.5 + R() * 2));
  }
  for (let n = 0; n < 70; n++) {
    const i = 2 + Math.floor(R() * (TIERS - 2)), hw = half - (i - 1) * step, fside = Math.floor(R() * 4), along = (R() * 2 - 1) * (hw - 2), L = 2 + R() * TH * 1.4;
    const lx = [hw + 0.2, -hw - 0.2, along, along][fside], lz = [along, along, hw + 0.2, -hw - 0.2][fside];
    v.set(lx, i * TH - L / 2, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), grp.rotation.y).add(grp.position);
    q.identity(); m4(vines, n, v, q, sv.set(1, L, 1));
  }
  world.add(moss); world.add(vines); world.add(grp);
  function m4(im, n, pos, rot, scl) { const mt = new THREE.Matrix4(); mt.compose(pos, rot, scl); im.setMatrixAt(n, mt); }
}
// far off in the jungle (Joshua 12-14: "rope bridges in the distance or waterfalls"): tall mossy rock pillars in
// pairs with a rope bridge slung between their tops, waterfalls pouring down their sides, more falls off cliffs
function buildFarSetPieces(rock) {
  let s = 4040; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < SAMPLES; i += 4) { x0 = Math.min(x0, PX[i]); x1 = Math.max(x1, PX[i]); z0 = Math.min(z0, PZ[i]); z1 = Math.max(z1, PZ[i]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rad = Math.max(x1 - x0, z1 - z0) / 2;
  const mat = lambert(0x8c8676, { map: rock, flatShading: true }), canopy = phongFlat(0x2f6b2a), canopy2 = phongFlat(0x3d7d2e);
  const pillar = (x, z, r, h, seed) => {
    const y = groundAt(x, z) - 4, g = rockLump(seed, r, h / 2, r);
    const p = new THREE.Mesh(g, mat); p.position.set(x, y + h * 0.42, z); world.add(p);
    const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0).scale(r * 1.05, 5, r * 1.05), seed % 2 ? canopy : canopy2);
    cap.position.set(x, y + h * 0.42 + h / 2 * 0.86, z); world.add(cap);
    return [x, y + h * 0.42 + h / 2 * 0.86 + 1.5, z];
  };
  const fallDown = (x, z, topY, w, dirX, dirZ) => {
    const gy = groundAt(x, z) - 2, hgt = topY - gy;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), waterSheetMat([1, hgt / 20], 0.35));
    pl.position.set(x, gy + hgt / 2, z); pl.rotation.y = Math.atan2(dirX, dirZ); world.add(pl);
    mistPoints([[x, gy + 3, z], [x + 3, gy + 6, z], [x - 3, gy + 5, z + 2]], 22, 0.5);
  };
  const spot = (dMin, dMax) => {
    for (let t = 0; t < 300; t++) {
      const a = R() * Math.PI * 2, d = rad + dMin + R() * (dMax - dMin), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      if (distToTrack(x, z) > WALL + 200 && gorgeIn(x, z) < -30) return [x, z, a];
    }
    return null;
  };
  for (let n = 0; n < 4; n++) {                                         // pairs of pillars with a rope bridge between the tops
    const p = spot(160, 320); if (!p) continue;
    const [x, z, a] = p, span = 70 + R() * 50, ux = -Math.sin(a), uz = Math.cos(a);
    const h1 = 55 + R() * 30, h2 = 50 + R() * 35, r1 = 16 + R() * 8, r2 = 14 + R() * 8;
    const A = pillar(x - ux * span / 2, z - uz * span / 2, r1, h1, 11 + n * 2), B = pillar(x + ux * span / 2, z + uz * span / 2, r2, h2, 12 + n * 2);
    const ea = [A[0] + ux * r1 * 0.7, A[1], A[2] + uz * r1 * 0.7], eb = [B[0] - ux * r2 * 0.7, B[1], B[2] - uz * r2 * 0.7];
    ropeBridge(ea, eb, 2.6, 7 + R() * 5);
    if (n % 2 === 0) fallDown(A[0] - Math.cos(a) * r1 * 0.95, A[2] - Math.sin(a) * r1 * 0.95, A[1] - 2, 7 + R() * 4, -Math.cos(a), -Math.sin(a));
  }
  for (let n = 0; n < 3; n++) {                                         // lone crags with a waterfall facing the track
    const p = spot(120, 260); if (!p) continue;
    const [x, z, a] = p, r = 22 + R() * 10, h = 45 + R() * 25, top = pillar(x, z, r, h, 31 + n);
    fallDown(x - Math.cos(a) * r * 0.95, z - Math.sin(a) * r * 0.95, top[1] - 3, 9 + R() * 5, -Math.cos(a), -Math.sin(a));
  }
}
