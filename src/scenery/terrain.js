// ---------------------------------------------------------------- terrain
// A height grid around the track. Next to the road it sits just under the
// track's own height; further out it eases into a smooth average of the
// nearby hills, then flattens to 0 at the edges (and before the harbour water).
let TER = null;
function terrainHeight(x, z, waterX) {
  let nearest = 1e9, nearH = 0, wsum = 0, hsum = 0, cap = 1e9, gorge = 1e9;
  const vol = TRACK.volcano;
  for (let i = 0; i < SAMPLES; i += 3) {
    if (BR[i]) continue;                 // the ground under a bridge follows the road below it
    const d2 = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2;
    // never above any nearby road: the ground stays under it and banks up at 1:1 beyond its barrier
    // (12-05: by a crossing the higher road's ramp used to push a snow bank onto the road below)
    if (d2 < (WALL + 30) ** 2) cap = Math.min(cap, H[i] - 0.45 + Math.max(0, Math.sqrt(d2) - WALL - 1));
    // the volcano's gorges: a 9 m shelf beside each barrier before the rock rises (the coarse ground grid
    // would otherwise climb over the barrier)
    if (vol && d2 < (WALL + 70) ** 2) gorge = Math.min(gorge, H[i] - 0.45 + 1.3 * Math.max(0, Math.sqrt(d2) - WALL - 9));
    if (d2 < nearest) { nearest = d2; nearH = H[i] + BANK[i] * clamp((x - PX[i]) * NX[i] + (z - PZ[i]) * NZ[i], -WALL - 8, WALL + 8); }
    const w = 1 / ((d2 + 400) * (d2 + 400));
    wsum += w; hsum += w * H[i];
  }
  const d = Math.sqrt(nearest);
  const blend = clamp((d - WALL - 1) / 40, 0, 1), sm = blend * blend * (3 - 2 * blend);
  let h = Math.min(lerp(nearH - 0.45, hsum / wsum, sm), cap);
  // ease down to sea level far away
  const fade = clamp(1 - (d - 220) / 260, 0, 1);
  h *= fade;
  if (waterX != null) h *= clamp((waterX - x) / 80, 0, 1);
  if (TRACK.data.lake) {
    // the lake bed: the ground dips under the water inside the shore line
    const inside = lakeIn(x, z);
    if (inside > -6) { const f = clamp((inside + 6) / 18, 0, 1); h = lerp(h, TRACK.data.lake.y - 3, f * f * (3 - 2 * f)); }
  }
  if (TRACK.theme.island) {
    // an island: sand runs out from the track, then the beach slopes into the sea
    const shore = clamp((d - WALL - 45) / 70, 0, 1);
    h = lerp(h, -5, shore * shore * (3 - 2 * shore));
  }
  const V = volcanoInfo();
  if (V) {
    // the volcano (12-08): the cone is its own mesh (buildVolcano). The ground here only makes the crater
    // floor (a rock causeway under the road falling to the lava) and stays under the crater walls.
    const r = Math.hypot(x - V.x, z - V.z);
    if (r <= V.r) h = Math.max(V.lava - 3, nearH - 0.45 - 4 * Math.max(0, d - WALL - 1));
    else if (r < V.rim) h = Math.min(h, cap, gorge, volcanoY(V, x, z) - 1);
    else if (r < V.R) h = Math.min(h, cap, gorge);
  }
  return h - 0.05 * (1 - fade);
}
// the volcano's centre, radii and heights (worked out with the track, see shapeLevels)
function volcanoInfo() { return (TRACK && TRACK.data.volc) || null; }
// height of the volcano's surface at x, z (no cuttings): a steep inner wall from below the lava up to a
// ragged rim, then a long slope that steepens towards the top, with gullies down it
function volcanoY(V, x, z) {
  const dx = x - V.x, dz = z - V.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  const rr = V.rim + 3 * Math.sin(3 * a) + 2 * Math.sin(7 * a + 1);
  const top = V.top + 5 * Math.sin(2 * a + 0.5) + 3 * Math.sin(5 * a + 2) + 1.5 * Math.sin(13 * a);
  if (r <= V.r) return V.lava - 3;
  if (r < rr) return V.lava - 3 + (top - V.lava + 3) * Math.pow(Math.sin(clamp((r - V.r) / (rr - V.r), 0, 1) * Math.PI / 2), 0.8);
  const t = clamp((V.R - r) / (V.R - rr), 0, 1);
  return V.base + (top - V.base) * Math.pow(t, 1.5) + 1.6 * Math.sin(a * 29 + r * 0.15) * t * (1 - t) * 4;
}
function buildTerrain(minX, maxX, minZ, maxZ, material) {
  const step = 10, pad = 520;
  const x0 = minX - pad, z0 = minZ - pad;
  const nx = Math.ceil((maxX - minX + pad * 2) / step) + 1, nz = Math.ceil((maxZ - minZ + pad * 2) / step) + 1;
  const waterX = TRACK.theme.scenery === 'city' ? maxX + 120 : null;
  const hs = new Float32Array(nx * nz), pos = [], uv = [], idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    const h = terrainHeight(x, z, waterX);
    hs[j * nx + i] = h;
    pos.push(x, h, z); uv.push(x / 14, z / 14);
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const V = volcanoInfo();
  if (V) {
    const col = [];
    for (let k = 0; k < pos.length; k += 3) {
      const r = Math.hypot(pos[k] - V.x, pos[k + 2] - V.z), y = pos[k + 1];
      const rock = smooth01(1 - (r - V.R) / 90), hot = smooth01(1 - (y - V.lava) / 9) * smooth01(1 - (r - V.r) / 30);
      col.push(lerp(lerp(1, 0.3, rock), 1.0, hot), lerp(lerp(1, 0.25, rock), 0.42, hot), lerp(lerp(1, 0.27, rock), 0.2, hot));
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    material.vertexColors = true;
  }
  world.add(new THREE.Mesh(g, material));
  TER = { x0, z0, nx, nz, step, hs };
}
// ground height anywhere (0 outside the terrain grid)
function groundAt(x, z) {
  if (!TER) return 0;
  const fx = (x - TER.x0) / TER.step, fz = (z - TER.z0) / TER.step;
  const i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= TER.nx - 1 || j >= TER.nz - 1) return 0;
  const u = fx - i, v = fz - j, k = j * TER.nx + i, hs = TER.hs;
  return lerp(lerp(hs[k], hs[k + 1], u), lerp(hs[k + TER.nx], hs[k + TER.nx + 1], u), v);
}

function applyTheme(th, cx, cz) {
  if (scene.background) scene.background.dispose();
  scene.background = canvasTexture(4, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    for (const [c, at] of th.sky) sky.addColorStop(at, c);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
  });
  scene.fog.color.setHex(th.fog[0]); scene.fog.near = th.fog[1]; scene.fog.far = th.fog[2];
  hemi.color.setHex(th.hemi[0]); hemi.groundColor.setHex(th.hemi[1]); hemi.intensity = th.hemi[2];
  sunLight.color.setHex(th.light[0]); sunLight.intensity = th.light[1];
  sun.material.color.setHex(th.sun[0]);
  sun.scale.setScalar(th.sun[1]);
  sun.position.set(cx + th.sun[2], th.sun[3], cz + th.sun[4]);
  // shadows fall away from the sun: a ground direction and a length from its height
  const sx = th.sun[2], sz = th.sun[4], flat = Math.hypot(sx, sz) || 1;
  SUN_AWAY.x = -sx / flat; SUN_AWAY.z = -sz / flat;
  SUN_AWAY.len = clamp(0.75 * flat / Math.max(1, th.sun[3]), 0.5, 1.9);
}
const SUN_AWAY = { x: 0, z: 1, len: 1.2 };
let NIGHT = false, HOT = false, DUST = 0xb89a6a;
