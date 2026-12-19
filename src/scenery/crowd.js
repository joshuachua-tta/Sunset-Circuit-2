// ---------------------------------------------------------------- crowd
// A sloped stand behind each barrier, one textured strip per side (two draw
// calls for the whole track). Heads are coloured circles painted into the
// texture. Where another part of the track is too close, that stretch is left out.
// Flash photography is a small pool of glowing sprites popping near the player.
let crowdOn = store.get('crowd') !== '0';
const crowdSpots = [];
const flashes = [];
function buildCrowd(rng) {
  crowdSpots.length = 0;
  const tex = canvasTexture(64, 256, (g, w, h) => {
    g.fillStyle = '#2c2638'; g.fillRect(0, 0, w, h);
    const rows = 4, cols = 16;
    for (let r = 0; r < rows; r++) {
      g.fillStyle = r % 2 ? '#3a3248' : '#332c42';            // tiered steps
      g.fillRect(r * w / rows, 0, w / rows - 2, h);
      for (let c = 0; c < cols; c++) {
        if (rng() < 0.12) continue;                               // a few empty seats
        const x = (r + 0.5) * w / rows + (rng() - 0.5) * 3, y = (c + 0.5) * h / cols + (rng() - 0.5) * 5;
        g.fillStyle = 'hsl(' + Math.floor(rng() * 360) + ',' + (50 + rng() * 40) + '%,' + (35 + rng() * 25) + '%)';
        g.beginPath(); g.ellipse(x - 3, y, 3, 6, 0, 0, Math.PI * 2); g.fill();      // shoulders
        g.fillStyle = ['#f1c9a5', '#d9a77f', '#a8714a', '#6e4630', '#f6dcc0'][Math.floor(rng() * 5)];
        g.beginPath(); g.arc(x + 3, y, 4, 0, Math.PI * 2); g.fill();               // head
      }
    }
  });
  tex.wrapT = THREE.RepeatWrapping;
  const mat = lambert(0xffffff, { map: tex, side: THREE.DoubleSide });
  const in0 = WALL + 1.2, out0 = WALL + 4.1, rise0 = 0.3, rise1 = 1.95;   // (12-01: half the old size)
  const standWall = lambert(0x3a3248, { side: THREE.DoubleSide });
  crowdSpots.y = {};
  for (const side of [-1, 1]) {
    // is there room here? (no other stretch of track within reach of the stand)
    const ok = [];
    for (let i = 0; i < SAMPLES; i++) {
      const x = PX[i] + NX[i] * side * (out0 + 2), z = PZ[i] + NZ[i] * side * (out0 + 2);
      let fine = side * BEND[i] <= 0 || (out0 + 3) * Math.abs(BEND[i]) < 0.85;   // no stand folding inside a hairpin
      if (hybridReserved(x,z,30)) fine = false;
      if (onHw(i) || BR[i] || TUN[wrap(i - 10)] || TUN[wrap(i + 10)] || TUN[i]) fine = false;   // no stands on a bridge or by the cave
      const V = volcanoInfo();
      if (V && Math.hypot(x - V.x, z - V.z) < V.R + 15) fine = false;               // nor in the volcano
      for (let k = 0; k < SAMPLES && fine; k += 2) {
        if (Math.abs(loopDelta(k - i)) < 25) continue;
        if ((x - PX[k]) ** 2 + (z - PZ[k]) ** 2 < (WALL + 3) ** 2) { fine = false; break; }
      }
      // stands only come in blocks (Joshua prefers seeing the backdrop): along the
      // start straight, then about 70 m of stand every 260 m (staggered side to side)
      if (fine) {
        const d = loopDelta(i) * SEG, m = ((i * SEG + (side > 0 ? 0 : 130)) % 260);
        fine = (d > -140 && d < 60) || m < 70;
      }
      ok.push(fine);
    }
    // Real stands are built level: the stand is cut into short sections
    // (4 samples, about 12 m), each one flat at the height of its highest
    // road point, with walls under the front, back and ends so the steps
    // between sections on a slope look like separate blocks, not gaps.
    const pos = [], uv = [], idx = [], wpos = [], widx = [];
    let n = 0, wn = 0;
    const wallQuad = (a, b, c, d) => { wpos.push(...a, ...b, ...c, ...d); widx.push(wn, wn + 1, wn + 2, wn, wn + 2, wn + 3); wn += 4; };
    const SECT = 4;
    for (let i0 = 0; i0 < SAMPLES; i0 += SECT) {
      let i1 = i0;
      while (i1 < i0 + SECT && i1 < SAMPLES && ok[wrap(i1)] && ok[wrap(i1 + 1)]) i1++;
      if (i1 === i0) continue;
      let base = -1e9;
      for (let j = i0; j <= i1; j++) { const k = wrap(j); base = Math.max(base, H[k] + roadRise(k, side * in0), H[k] + roadRise(k, side * WALL)); }
      const at = (j, d, y) => { const k = wrap(j); return [PX[k] + NX[k] * side * d, y, PZ[k] + NZ[k] * side * d]; };
      const low = base - 4;
      for (let j = i0; j < i1; j++) {
        for (const jj of [j, j + 1]) {
          const v = jj / 6;
          pos.push(...at(jj, in0, base + rise0), ...at(jj, out0, base + rise1));
          uv.push(0, v, 1, v);
        }
        idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
        n += 4;
        wallQuad(at(j, in0, base + rise0), at(j + 1, in0, base + rise0), at(j + 1, in0, low), at(j, in0, low));     // front
        wallQuad(at(j, out0, base + rise1), at(j + 1, out0, base + rise1), at(j + 1, out0, low), at(j, out0, low)); // back
        if (j % 3 === 0) { crowdSpots.push([j, side]); crowdSpots.y[j + ':' + side] = base; }
      }
      for (const j of [i0, i1]) wallQuad(at(j, in0, base + rise0), at(j, out0, base + rise1), at(j, out0, low), at(j, in0, low));   // ends
    }
    if (wn) {
      const wg = new THREE.BufferGeometry();
      wg.setAttribute('position', new THREE.Float32BufferAttribute(wpos, 3));
      wg.setIndex(widx);
      wg.computeVertexNormals();
      world.add(new THREE.Mesh(wg, standWall));
    }
    if (!n) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    world.add(new THREE.Mesh(g, mat));
  }
  crowdSpots.byIndex = {};
  for (const sp of crowdSpots) (crowdSpots.byIndex[sp[0]] = crowdSpots.byIndex[sp[0]] || []).push(sp[1]);
}
function updateFlashes(dt) {
  if (!flashes.length) for (let i = 0, flashMat = new THREE.SpriteMaterial({ color: 0xffffff, alphaMap: softDot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); i < 14; i++) {
    const s = new THREE.Sprite(flashMat); s.visible = false; s.life = 0; scene.add(s); flashes.push(s);
  }
  const active = crowdOn && crowdSpots.length && state !== 'menu' && state !== 'loading';
  for (const s of flashes) {
    if (s.life > 0) { s.life -= dt; if (s.life <= 0) s.visible = false; else s.scale.setScalar(1.6 * (0.6 + s.life / 0.12)); }
  }
  if (!active || paused) return;
  // a few flashes a second, mostly in the stands just ahead of you
  if (Math.random() < dt * 9) {
    const s = flashes.find(f => f.life <= 0);
    const i0 = wrap(player.idx + Math.floor(-15 + Math.random() * 75));
    for (let t = 0; t < 6 && s; t++) {
      const i = wrap(i0 + t), sides = crowdSpots.byIndex[i];
      if (!sides) continue;
      const side = sides[Math.floor(Math.random() * sides.length)], d = WALL + 1.6 + Math.random() * 5;
      const by = crowdSpots.y[i + ':' + side], y0 = by != null ? by : H[i] + roadRise(i, side * d);
      s.position.set(PX[i] + NX[i] * side * d, y0 + 0.7 + (d - WALL - 1.2) * 0.57, PZ[i] + NZ[i] * side * d);
      s.life = 0.12; s.visible = true;
      break;
    }
  }
}

function distToTrack(x, z) {
  if (hybridReserved(x,z,16)) return 0;
  if (TRACK.data.lake && lakeIn(x, z) > -8) return 0;    // nothing stands on the lake (trees, props, signs)
  if (TRACK.data.gorge && gorgeBlocked(x, z)) return 0;  // nor in Cascade Gorge's gorge, pyramid or gallery cliff (gorge.js)
  const V = volcanoInfo();
  if (V && Math.hypot(x - V.x, z - V.z) < V.R + 40) return 0;   // nor on the volcano (bare rock)
  const Q = quarryInfo();
  if (Q) { const pd = polyDist(Q.pit, x, z); if (pd > -6 && pd < QUARRY_WALL + 4) return 0; }   // nor on the quarry's steep walls
  let nearest = 1e9;
  for (let i = 0; i < SAMPLES; i += 4) nearest = Math.min(nearest, Math.hypot(x - PX[i], z - PZ[i]));
  return nearest;
}

