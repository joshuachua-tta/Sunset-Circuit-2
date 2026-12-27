// ---------------------------------------------------------------- terrain
// A height grid around the track. Next to the road it sits just under the
// track's own height; further out it eases into a smooth average of the
// nearby hills, then flattens to 0 at the edges (and before the harbour water).
let TER = null;
function terrainHeight(x, z, waterX) {
  if (HIGHWAY) return 0;                 // an elevated highway: flat city streets under the deck
  if (quarryInfo()) return quarryHeight(x, z);   // the quarry: its own pit, benches and shelves (quarry.js)
  // Extra clearance under banked shoulders where 10 m terrain triangles cut across bends.
  const clearance = TRACK.terrainClearance ?? (RALLY ? 1.1 : TRACK.hybrid ? 0.75 : 0.45);
  let nearest = 1e9, nearH = 0, wsum = 0, hsum = 0, cap = 1e9, gorge = 1e9;
  const vol = TRACK.volcano;
  for (let i = 0; i < SAMPLES; i += 3) {
    if (BR[i]) continue;                 // the ground under a bridge follows the road below it
    const d2 = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2;
    // never above any nearby road: the ground stays under it and banks up at 1:1 beyond its barrier
    // (12-05: by a crossing the higher road's ramp used to push a snow bank onto the road below)
    if (d2 < (WALL + 30) ** 2) cap = Math.min(cap, H[i] - clearance + Math.max(0, Math.sqrt(d2) - WALL - (TRACK.data.apron || TRACK.data.crosses?.length ? 6 : 1))
      + ((STEEP || RALLY || TRACK.hybrid) ? roadRise(i, clamp((x - PX[i]) * NX[i] + (z - PZ[i]) * NZ[i], -WALL, WALL)) : 0));   // steep banks: under the tilted edge
    // the volcano's gorges: a 9 m shelf beside each barrier before the rock rises (the coarse ground grid
    // would otherwise climb over the barrier)
    if (vol && d2 < (WALL + 70) ** 2) gorge = Math.min(gorge, H[i] - 0.45 + 1.3 * Math.max(0, Math.sqrt(d2) - WALL - 9));
    if (d2 < nearest) { nearest = d2; nearH = H[i] + roadRise(i, clamp((x - PX[i]) * NX[i] + (z - PZ[i]) * NZ[i], -WALL - 8, WALL + 8)); }
    const w = 1 / ((d2 + 400) * (d2 + 400));
    wsum += w; hsum += w * H[i];
  }
  const d = Math.sqrt(nearest);
  const blend = clamp((d - WALL - 1) / 40, 0, 1), sm = blend * blend * (3 - 2 * blend);
  let h = Math.min(lerp(nearH - clearance, hsum / wsum, sm), cap);
  // ease down to sea level far away
  const fade = clamp(1 - (d - 220) / 260, 0, 1);
  h *= fade;
  if (waterX != null) h *= clamp((waterX - x) / 80, 0, 1);
  if (TRACK.data.lake) {
    // the lake bed: the ground dips under the water inside the shore line
    const inside = lakeIn(x, z);
    if (inside > -6) { const f = clamp((inside + 6) / (TRACK.data.lake.gorge ? 10 : 18), 0, 1); h = lerp(h, TRACK.data.lake.y - 3, f * f * (3 - 2 * f)); }   // a gorge: steeper sides
  }
  if (TRACK.data.gorge) h = gorgeGround(x, z, h);   // Cascade Gorge: the river gorge (gorge.js)
  if (TRACK.theme.island) {
    // an island: sand runs out from the track, then the beach slopes into the sea
    const shore = clamp(RALLY ? (d - WALL - 12) / 35 : (d - WALL - 45) / 70, 0, 1);
    h = lerp(h, TRACK.base.id === 'manta' ? -8.75 : -5, shore * shore * (3 - 2 * shore));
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
  // Raise the outer rim of the crater and sinkhole, easing to the road at each cut.
  if (RALLY && (TRACK.base.id === 'meteor' || TRACK.base.id === 'orchid')) {
    const jungle = TRACK.base.id === 'orchid', sc = TRACK.scale;
    const r = Math.hypot(x/sc - (jungle ? 535 : 430), z/sc - (jungle ? 216 : 238));
    const rim = smooth01(1 - Math.abs(r - (jungle ? 155 : 210)) / 95);
    h += (jungle ? 22 : 32) * rim * smooth01((d - WALL - 16) / 50);
  }
  if (hybridSites.length) h = hybridGround(x,z,h);
  if (TRACK.ski) h += skiHillHeight(x, z, d);       // Twin Bowls: the ski hills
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
function buildTerrain(minX, maxX, minZ, maxZ, material, waterX) {
  const Q = quarryInfo(), step = Q ? 5 : 10, pad = Q ? 200 : 520;   // (the quarry: a finer grid for the pit walls; the plain round it is flat)
  // End the city grid exactly at the quay. Near-coplanar ground under
  // the harbour used to break through the water in distant aerial views.
  const east = waterX ?? (maxX + pad);
  // Cascade Gorge runs past the normal grid. Carry its riverbed beyond the outlet.
  const gorge = TRACK.data.gorge;
  const south = gorge ? Math.max(maxZ + pad, gorge.river[0][1] + 2 * gorge.w) : maxZ + pad;
  const nx = Math.ceil((east - minX + pad) / step) + 1, nz = Math.ceil((south - minZ + pad) / step) + 1;
  const x0 = waterX == null ? minX - pad : east - (nx - 1) * step, z0 = minZ - pad;
  const hs = new Float32Array(nx * nz), pos = [], uv = [], idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    const h = terrainHeight(x, z, waterX);
    hs[j * nx + i] = h;
    pos.push(x, h, z); uv.push(x / 14, z / 14);
  }
  const cuts = Q && MINE ? minePortalCuts(x0, z0, nx, step) : null;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (cuts && cuts.has(a)) continue;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (Q) {
    // rock strata on the steep pit walls and bench faces, plain sand on the flat
    buildQuarryPlain({ x0, z0, nx, nz, step }, material.clone());
    const col = [], nrm = g.attributes.normal;
    for (let k = 0; k < pos.length; k += 3) col.push(...quarryColour(pos[k + 1], 1 - nrm.getY(k / 3)));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    material.vertexColors = true;
    material.side = THREE.DoubleSide;             // (Joshua 12-13: solid from below too, no see-through gaps)
  }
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
    if (gfx.sceneryLight && th.scenery === 'pines') {
      sky.addColorStop(.41, th.night ? '#191945' : '#cf5380');
      sky.addColorStop(.52, th.night ? '#433264' : '#ffb267');
    }
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
  });
  scene.fog.color.setHex(th.fog[0]); scene.fog.near = th.fog[1]; scene.fog.far = th.fog[2];
  if (gfx.sceneryLight) {
    // Keep the first 85 metres clear.
    scene.fog.near = Math.max(85, th.fog[1] * .74);
    scene.fog.far = th.fog[2] * (th.scenery === 'jungle' ? .73 : .55);
    if (th.scenery === 'pines') scene.fog.color.setHex(th.night ? 0x443763 : 0xf79783);
    else scene.fog.color.lerp(new THREE.Color(th.sky[2][0]), .22);
  }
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
// every solid thing in the world can take a real-time car shadow
function worldReceivesShadows() {
  world.traverse(o => { if (o.isMesh && !(o.material && o.material.transparent)) o.receiveShadow = true; });
}

function buildWorld() {
  buildWorldInner();
  world.userData.trackId = TRACK.id;
  buildCheckpoints();
  worldReceivesShadows();
}
// the tarmac deck of a rally bridge (def.tarmacDecks), from sample k to k + 1
const paved = k => !!TRACK.tarmacDecks && !dirtAt(k);
// Where tarmac meets dirt (Joshua 12-23): loose dirt thins out over the last SEAM_FADE m of tarmac in ragged
// patches and wheel tracks, instead of stopping at a straight line. Same texture position as the dirt, so
// the two run on without a join. Looks only: the grip blend is looseAt.
const SEAM_FADE = 20;
let seamTex = null;
function seamTexture() {
  if (seamTex) return seamTex;
  const w = 256, h = 512, R = seededRng(9203), v = new Float32Array(w * h);
  for (const [nx, ny, amp] of [[7, 9, 0.34], [18, 20, 0.28], [48, 40, 0.22], [128, 128, 0.16]]) {   // coarse to fine, stretched along the road
    const grid = Float32Array.from({ length: nx * ny }, R);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const gx = x / w * (nx - 1), gy = y / h * ny, i = Math.min(nx - 2, Math.floor(gx)), j = Math.floor(gy);
      const a = smooth01(gx - i), b = smooth01(gy - j), at = (p, q) => grid[(q % ny) * nx + p];
      v[y * w + x] += amp * lerp(lerp(at(i, j), at(i + 1, j), a), lerp(at(i, j + 1), at(i + 1, j + 1), a), b);
    }
  }
  seamTex = canvasTexture(w, h, g => {
    const img = g.createImageData(w, h);
    for (let k = 0; k < w * h; k++) {
      const u = (k % w) / w, edge = Math.max(0, 1 - Math.min(u, 1 - u) / 0.12);
      let track = 0; for (const lane of [0.3, 0.42, 0.58, 0.7]) track = Math.max(track, 1 - Math.abs(u - lane) / 0.035);   // dirt carried on by the wheels
      const n = clamp(0.5 + (v[k] - 0.5) * 2.1 + 0.16 * track + 0.2 * edge, 0, 1) * 255;
      img.data[4 * k] = img.data[4 * k + 1] = img.data[4 * k + 2] = n; img.data[4 * k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
  seamTex.wrapT = THREE.RepeatWrapping;
  return seamTex;
}
// Lays the strips and returns a function that finishes their material once the scenery light is set.
function blendSeams(dirtMat, repeat) {
  const reach = Math.ceil(SEAM_FADE / SEG), ends = [];
  for (let i = 0; i < SAMPLES; i++) if (dirtAt(i) !== dirtAt(wrap(i - 1))) ends.push([i, dirtAt(i) ? -1 : 1]);
  const past = j => Math.min(...ends.map(([i, dir]) => { const d = loopDelta(j - i) * dir; return d < -0.01 ? 1e9 : d; }));   // samples of tarmac since the dirt
  const mat = dirtMat.clone();
  Object.assign(mat, { alphaMap: seamTexture(), transparent: true, depthWrite: false, vertexColors: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mesh = ribbon(k => RW[k], k => -RW[k], 0.06, 0.06, mat, null, repeat, false, k => !dirtAt(k) && Math.min(past(k), past(k + 1)) < reach);
  const uv = mesh.geometry.attributes.uv, col = new Float32Array(uv.count * 4).fill(1);
  for (let v = 0; v < uv.count; v++) col[4 * v + 3] = clamp(1 - past(uv.getY(v) / repeat * SAMPLES) / reach, 0, 1);
  mesh.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  mesh.renderOrder = -1;                             // under skid marks, shadows and checkpoint stripes
  return lit => {
    const light = mat.onBeforeCompile;
    mat.onBeforeCompile = shader => {
      light(shader);
      shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>',
        'diffuseColor.a = smoothstep(0.1, 0.5, diffuseColor.a * 1.5 + texture2D(alphaMap, vUv).g - 1.0);');
    };
    mat.customProgramCacheKey = () => 'seam' + lit;
  };
}
function lampHalo() {
  return canvasTexture(64,64,g => {
    const grad = g.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'#ffffff'); grad.addColorStop(.12,'#dadada');
    grad.addColorStop(.3,'#565656'); grad.addColorStop(.65,'#151515');
    grad.addColorStop(1,'#000000'); g.fillStyle = grad; g.fillRect(0,0,64,64);
  });
}

function buildWorldInner() {
  disposeWorld();
  prepareHybridSites();
  soundSpots = [];                                 // places that make a sound (audio/ambience.js)
  gorgeReset();                                    // Cascade Gorge: forget the last build's water and zones (gorge.js)
  world = new THREE.Group();
  scene.add(world);
  const th = TRACK.theme;
  const minX = Math.min(...PX), maxX = Math.max(...PX), minZ = Math.min(...PZ), maxZ = Math.max(...PZ);
  const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
  applyTheme(th, cx, cz);
  const lighting = gfx.sceneryLight ? sceneryLight(th, cx, cz, Math.max(maxX - minX, maxZ - minZ) + 180) : null;   // null, not false: classic.js uses lighting?.
  if (lighting) world.userData.lightTex = lighting.tex;
  if (lighting && !th.night && th.scenery === 'pines') {
    sunLight.color.lerp(new THREE.Color(0xff9845), .48);
    hemi.color.lerp(new THREE.Color(0xbfcfff), .14);
    sunLight.intensity *= 1.08;
  }
  SUN_DIR.set(-300, 180, 500);
  if (lighting) SUN_DIR.set(-SUN_AWAY.x, 1 / lighting.reach, -SUN_AWAY.z);
  SUN_DIR.normalize();
  sunLight.target.position.set(cx, 0, cz);
  sunLight.target.updateMatrixWorld();
  sunLight.position.copy(sunLight.target.position).addScaledVector(SUN_DIR, 200);
  const rng = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  // ground
  const detailedRoad = gfx.surfaces;
  const turfSize = detailedRoad ? 512 : 128;
  const groundTex = canvasTexture(turfSize, turfSize, (g, w, h) => {
    g.fillStyle = th.ground[0]; g.fillRect(0, 0, w, h);
    if (detailedRoad) return groundDetail(g,w,h,th);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = Math.random() < 0.5 ? th.ground[1] : th.ground[2];
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping;
  const farTex = groundTex.clone();
  farTex.needsUpdate = true;
  farTex.repeat.set(500, 500);
  const waterX = th.scenery === 'city' ? maxX + 120 : null;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), lambert(0xffffff, { map: farTex }));
  ground.rotation.x = -Math.PI / 2;
  // Keep the far plain below the lowest riverbed as well as banked shoulders.
  const plainY = TRACK.data.gorge ? Math.min(...TRACK.data.gorge.river.map(p => p[2])) - 5 :
    th.island || TRACK.hybrid || RALLY ? -9 : -0.15;
  ground.position.set(waterX == null ? cx : waterX - 3500, plainY, cz);
  if (!quarryInfo()) world.add(ground);           // (the quarry: the plain is at rim height, see buildQuarryPlain)
  const brightSnow = TRACK.base.id === 'cloudbreak' && !th.night;
  const snowTint = brightSnow ? 0xc0d1e1 : 0xffffff;
  const groundMat = lambert(snowTint, { map: groundTex });
  buildTerrain(minX, maxX, minZ, maxZ, groundMat, waterX);
  planClassicSites();
  buildClassicLandmarks(lighting);
  // the strip between kerb and barrier, laid exactly on the track's height
  for (const side of [-1, 1]) ribbon((RALLY || TRACK.hybrid) ? k => side * RW[k] : k => side * (RW[k] + KERB), k => side * (wallAt(k) + 0.6), 0.03, 0.03,
    lambert(snowTint, { map: groundTex, side: THREE.DoubleSide }), null, 0, true, k => !onPlanks(k) && !paved(k));

  // road surface with painted edge lines and a dashed centre line
  // One tile covers the full road width and 48 m of length, so repeats are
  // hard to spot: fine aggregate, tar seams, patch repairs, darker worn tyre
  // lanes, slightly worn paint, and (island tracks) sand blown over the edges.
  const ROAD_TILE = 48;
  const roadTex = canvasTexture(512, 1024, (g, w, h) => {
    const R = rng;                                              // seeded, same look every load
    g.fillStyle = th.road; g.fillRect(0, 0, w, h);
    // big soft tone variation
    for (let i = 0; i < 40; i++) {
      const x = R() * w, y = R() * h, r = 40 + R() * 120, gr = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = R() < 0.5;
      gr.addColorStop(0, dark ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // worn tyre lanes: two darker, slightly polished bands each side of centre
    for (const lx of [0.3, 0.42, 0.58, 0.7]) {
      const gr = g.createLinearGradient(w * (lx - 0.06), 0, w * (lx + 0.06), 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(10,8,14,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(w * (lx - 0.06), 0, w * 0.12, h);
    }
    // aggregate: lots of tiny light and dark stones
    for (let i = 0; i < 26000; i++) {
      const v = R();
      g.fillStyle = v < 0.45 ? 'rgba(0,0,0,0.2)' : v < 0.88 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.11)';
      const sz = R() < 0.9 ? 1 : 2;
      g.fillRect(R() * w, R() * h, sz, sz);
    }
    if (detailedRoad) g.globalAlpha = .55;
    // patch repairs (slightly darker rectangles with a crisp edge)
    for (let i = 0; i < 3; i++) {
      const pw = 50 + R() * 90, ph = 60 + R() * 160, x = 40 + R() * (w - 80 - pw), y = R() * (h - ph);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x, y, pw, ph);
      g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 1.5; g.strokeRect(x, y, pw, ph);
    }
    // tar-sealed cracks: thin wandering dark lines
    g.strokeStyle = 'rgba(8,6,10,0.35)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let x = 30 + R() * (w - 60), y = R() * h, a = R() * Math.PI * 2;
      g.lineWidth = 1 + R() * 1.5; g.beginPath(); g.moveTo(x, y);
      for (let s = 0; s < 14; s++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); }
      g.stroke();
    }
    // a seam across the road where two lays of asphalt meet
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, h * 0.62, w, 2);
    g.globalAlpha = 1;
    // painted lines, a little worn
    if (gfx.surfaces && (!RALLY || TRACK.tarmacDecks)) roadDetail(g, w, h, th.scenery);
    const paint = (x, y, pw, ph) => {
      g.fillStyle = '#f2ead9'; g.fillRect(x, y, pw, ph);
      for (let i = 0; i < pw * ph / 40; i++) {
        g.fillStyle = R() < 0.6 ? 'rgba(60,56,66,0.25)' : 'rgba(255,255,255,0.3)';
        g.fillRect(x + R() * pw, y + R() * ph, 1 + R() * 2, 1 + R() * 2);
      }
    };
    paint(12, 0, 12, h); paint(w - 24, 0, 12, h);
    for (let d = 0; d < 4; d++) paint(w / 2 - 6, d * h / 4, 12, h / 4 * 0.45);
    if (th.island || th.dirt) {
      // sand (jungle: mud): drifts spilling in from both edges, and a light dusting everywhere
      const dc = th.dirt ? th.dirt.join(',') : '226,203,148';
      const sand = (x, y, rx, ry, a) => {
        g.save(); g.translate(x, y); g.scale(rx / 100, ry / 100);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, 100);
        gr.addColorStop(0, 'rgba(' + dc + ',' + a + ')'); gr.addColorStop(0.6, 'rgba(' + dc + ',' + a * 0.5 + ')'); gr.addColorStop(1, 'rgba(' + dc + ',0)');
        g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 100, 0, Math.PI * 2); g.fill(); g.restore();
      };
      for (const edge of [0, w]) {
        sand(edge, h / 2, 40, h * 0.7, 0.55);                         // continuous sandy shoulder
        for (let i = 0; i < 9; i++) sand(edge, R() * h, 50 + R() * 90, 40 + R() * 110, 0.45 + R() * 0.3);
      }
      for (let i = 0; i < 7; i++) sand(60 + R() * (w - 120), R() * h, 25 + R() * 50, 50 + R() * 120, 0.14 + R() * 0.12);
      for (let i = 0; i < 9000; i++) {                            // loose grains
        const x = R() * w, edgeBias = Math.min(x, w - x) / (w / 2);
        if (R() < edgeBias * 0.8) continue;
        g.fillStyle = th.grains ? th.grains[R() < 0.7 ? 0 : 1] : R() < 0.7 ? 'rgba(236,214,160,0.55)' : 'rgba(250,236,200,0.6)';
        g.fillRect(x, R() * h, 1 + (R() < 0.3 ? 1 : 0), 1);
      }
    }
  });
  const mixed = !!TRACK.data.dirt;                 // tarmac and dirt on one lap: hybrids, and rally stages with tarmac bridges
  const dirtTex = mixed ? canvasTexture(512, 1024, () => {}) : roadTex;
  if (RALLY || TRACK.hybrid) {
    // Rally dirt (Joshua 12-04): packed earth, loose gravel, two worn wheel ruts each way,
    // no paint; darker damp edges with grass tufts creeping in
    const rt = th.rally, g = dirtTex.image.getContext('2d'), w = 512, h = 1024, R = rng;
    g.fillStyle = rt.dirt; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = R() * w, y = R() * h, r = 30 + R() * 110, gr = g.createRadialGradient(x, y, 0, x, y, r), dark = R() < 0.55;
      gr.addColorStop(0, dark ? 'rgba(40,22,12,0.18)' : rt.light); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const lx of [0.27, 0.4, 0.6, 0.73]) {                 // wheel ruts
      const gr = g.createLinearGradient(w * (lx - 0.05), 0, w * (lx + 0.05), 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, rt.rut); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(w * (lx - 0.05), 0, w * 0.1, h);
    }
    for (let i = 0; i < 30000; i++) {                          // gravel
      const v = R(), x = R() * w, edge = Math.min(x, w - x) / (w / 2);
      g.fillStyle = v < 0.5 ? 'rgba(30,16,8,0.28)' : v < 0.9 ? 'rgba(255,230,200,0.12)' : 'rgba(255,240,220,0.22)';
      const sz = R() < 0.8 ? 1 : R() < 0.8 ? 2 : 3;
      g.fillRect(x, R() * h, sz, sz * (0.6 + edge * 0.6));
    }
    for (let i = 0; i < 14; i++) {                             // small potholes
      const x = 60 + R() * (w - 120), y = R() * h, rx = 5 + R() * 12, ry = rx * (0.6 + R() * 0.6);
      g.fillStyle = 'rgba(30,16,8,0.35)'; g.beginPath(); g.ellipse(x, y, rx, ry, R() * 3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,230,200,0.12)'; g.beginPath(); g.ellipse(x - 1, y - 1, rx * 0.7, ry * 0.5, 0, 0, Math.PI * 2); g.fill();
    }
    for (const side of [0, 1]) {                               // damp edges + grass tufts
      const x0 = side ? w : 0, gr = g.createLinearGradient(x0, 0, side ? w - 50 : 50, 0);
      gr.addColorStop(0, 'rgba(36,26,14,0.55)'); gr.addColorStop(1, 'rgba(36,26,14,0)');
      g.fillStyle = gr; g.fillRect(side ? w - 50 : 0, 0, 50, h);
      if (th.scenery !== 'pines' && th.scenery !== 'jungle') {
        // Pale snow, sand or loose ballast along the shoulder.
        g.fillStyle = th.scenery === 'snowpines' ? 'rgba(245,251,255,0.8)' : rt.light;
        for (let i = 0; i < 700; i++) {
          const d = R() ** 2 * 34;
          g.fillRect(side ? w - d : d, R() * h, 1 + R() * 4, 1 + R() * 5);
        }
        continue;
      }
      for (let i = 0; i < 260; i++) {
        const y = R() * h, d = Math.pow(R(), 2.2) * 34, x = side ? w - d : d;
        g.strokeStyle = R() < 0.5 ? 'rgba(70,104,40,0.85)' : 'rgba(96,130,52,0.8)'; g.lineWidth = 1.5;
        for (let b = 0; b < 4; b++) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 8, y - 4 - R() * 8); g.stroke(); }
      }
    }
    dirtTex.needsUpdate = true;
  }
  if (detailedRoad) {
    if (!RALLY || mixed) finishRoadTexture(roadTex, false);
    if (RALLY || TRACK.hybrid) finishRoadTexture(dirtTex, true);
  }
  dirtTex.wrapT = roadTex.wrapT = THREE.RepeatWrapping;
  dirtTex.anisotropy = roadTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());   // keeps the detail sharp at low angles
  const flat = { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  // Veil Falls: use the same asphalt UVs through both portals, lit by the blue cave lamps.
  const vault = TRACK.data.tun && TRACK.data.tun.style === 'vault';
  const vaultRoad = k => vault && TUN[k] && TUN[wrap(k + 1)];
  let blueRoad;
  if (vault) {
    blueRoad = lambert(0x91cfee, { ...flat, map: roadTex, emissiveMap: roadTex, emissive: 0x60caff, emissiveIntensity: 1.45 });
    ribbon(k => RW[k], k => -RW[k], 0.06, 0.06, blueRoad, null, Math.round(TRACK_LEN / ROAD_TILE), false, vaultRoad);
  }
  ribbon(k => RW[k], k => -RW[k], 0.06, 0.06, lambert(0xffffff, Object.assign({ map: roadTex }, th.night ? { emissive: 0xffe2b8, emissiveMap: roadTex, emissiveIntensity: 0.55 } : {}, flat)),
         null, Math.round(TRACK_LEN / ROAD_TILE), false, k => !onPlanks(k) && !vaultRoad(k) && !(mixed && dirtAt(k)) && !paved(k));
  if (TRACK.tarmacDecks) ribbon(k => wallAt(k), k => -wallAt(k), 0.06, 0.06, lambert(0xffffff, Object.assign({ map: roadTex }, th.night ? { emissive: 0xffe2b8, emissiveMap: roadTex, emissiveIntensity: 0.55 } : {}, flat)),
         null, Math.round(TRACK_LEN / ROAD_TILE), false, paved);   // tarmac from railing to railing
  let seams = null;
  if (mixed) {
    const dirtMat = lambert(brightSnow ? 0xdce7f2 : 0xffffff, { ...flat, map: dirtTex, ...(th.night ? { emissive: 0xffe2b8, emissiveMap: dirtTex, emissiveIntensity: 0.55 } : {}) });
    ribbon(k => RW[k], k => -RW[k], 0.06, 0.06, dirtMat, null, Math.round(TRACK_LEN / ROAD_TILE), false, dirtAt);
    seams = blendSeams(dirtMat, Math.round(TRACK_LEN / ROAD_TILE));
  }
  // (Joshua 12-13: the highway deck at night is lit up almost like daytime, in a cool white: HW_GLOW)
  if (HIGHWAY) ribbon(k => wallAt(k), k => -wallAt(k), 0.06, 0.06, lambert(0xffffff, Object.assign({ map: roadTex }, th.night || NEON(th) ? { emissive: HW_GLOW[0], emissiveMap: roadTex, emissiveIntensity: HW_GLOW[1] } : {}, flat)),
         null, Math.round(TRACK_LEN / ROAD_TILE), false, onHw);   // highway: tarmac wall to wall, the edge lines just inside the walls
  const plankMap = PLANKS || TRACK.woodCross || TRACK.gorge ? plankTexture() : null;   // (Cascade Gorge: the rope bridges' plank decks)
  if (plankMap) ribbon(k => wallAt(k), k => -wallAt(k), 0.06, 0.06, lambert(0xffffff, Object.assign({ map: plankMap }, th.night ? { emissive: 0xffe2b8, emissiveMap: plankMap, emissiveIntensity: 0.55 } : {}, flat)),
         null, Math.round(TRACK_LEN / PLANK_TILE), false, k => onPlanks(k) && (BR[k] === 9 || woodX(k)));   // wooden deck, barrier to barrier (and Mountain Hard's timber crossings)
  if (VIADUCT) {                                   // rail viaduct deck (Joshua 12-11): sleepers and rails, barrier to barrier
    const vk = TRACK.data.viaduct.t0 + 5, railMap = railDeckTexture(wallAt(wrap(vk)), RW[wrap(vk)] / 2);
    ribbon(k => wallAt(k), k => -wallAt(k), 0.06, 0.06, lambert(0xffffff, Object.assign({ map: railMap }, th.night ? { emissive: 0xffe2b8, emissiveMap: railMap, emissiveIntensity: 0.55 } : {}, flat)),
           null, Math.round(TRACK_LEN / RAIL_TILE), false, k => onPlanks(k) && (BR[k] === 8 || (MINE && TUN[k])));   // (and the mine shaft's rail track)
  }

  // kerbs, then the barriers
  const stripes = (every, a, b) => i => (Math.floor(i / every) % 2 ? b : a);
  const kerbMat = lambert(0xffffff, Object.assign({ vertexColors: true }, flat));
  const kerbRepeat = detailedRoad ? Math.round(TRACK_LEN / 12) : 0;
  if (detailedRoad && !RALLY) {
    kerbMat.map = wornKerb();
    cornerRubber();
  }
  const kerbCols = stripes(2, [0.85, 0.16, 0.2], [0.95, 0.93, 0.88]);
  if (!RALLY) {                                    // no kerbs on dirt
    ribbon(k => RW[k] + KERB, k => RW[k], 0.08, 0.08, kerbMat, kerbCols, kerbRepeat, false, k => !onPlanks(k) && !dirtAt(k));
    ribbon(k => -RW[k], k => -RW[k] - KERB, 0.08, 0.08, kerbMat, kerbCols, kerbRepeat, false, k => !onPlanks(k) && !dirtAt(k));
  }
  if (lighting) world.children.forEach(o => {
    const mat = o.material;
    if (mat && (mat.map === groundTex || mat === kerbMat || ((mat.map === roadTex || mat.map === dirtTex) && mat !== blueRoad))) lighting.apply(mat);
  });
  if (seams) seams(!!lighting);
  const wallMat = NEON(th)
    ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })   // glowing neon barriers
    : lambert(0xffffff, { vertexColors: true, side: THREE.DoubleSide });
  const wallCols = stripes(5, th.walls[0], th.walls[1]);
  ribbon(wallAt, wallAt, -0.8, 1.1, wallMat, wallCols, 0, false, k => !ownWalls(k) && !shedWall(k, 1));      // (bridges and sheds have their own walls)
  ribbon(k => -wallAt(k), k => -wallAt(k), -0.8, 1.1, wallMat, wallCols, 0, false, k => !ownWalls(k) && !shedWall(k, -1));
  if (gfx.ao && th.scenery !== 'city') {
    // fake ambient occlusion: soft dark bands on the ground either side of
    // each barrier, and a darker foot on the barrier itself
    const ao = new THREE.MeshBasicMaterial({ color: 0x140a20, alphaMap: aoTex, transparent: true, opacity: 0.5, depthWrite: false,
                                             side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    for (const sd of [1, -1]) {
      const w = k => sd * wallAt(k);
      ribbon(w, k => w(k) - sd * 3, 0.05, 0.05, ao);
      ribbon(w, k => w(k) + sd * 3, 0.06, 0.06, ao, null, 0, false, k => !BR[k]);   // (nothing to shade beside a bridge)
      ribbon(k => w(k) - sd * 0.04, k => w(k) - sd * 0.04, 0.02, 0.75, ao, null, 0, false, k => !ownWalls(k));
      ribbon(k => w(k) + sd * 0.04, k => w(k) + sd * 0.04, 0.02, 0.75, ao, null, 0, false, k => !ownWalls(k));
    }
  }

  if (HIGHWAY) buildHighway(th);
  trains.length = 0;
  if (TRACK.rail) buildRailway(TRACK.rail);
  if (TRACK.data.cross || TRACK.data.tun || TRACK.data.lake) {
    const stone = stoneTexture(th);
    for (const c of TRACK.data.crosses || []) buildBridge(stone, c);
    if (TRACK.data.lake) buildLake(stone);
    if (TRACK.data.tun) buildTunnel(stone, groundTex);
    if (TRACK.shed) buildShed(stone);
    if (TRACK.data.gorge) buildGorge(stone, th);   // Cascade Gorge (gorge.js)
  }
  if (RALLY) buildRallyLandmarks();
  if (TRACK.hybrid) buildHybridLandmarks();
  if (TRACK.data.peaks) buildPeaks();             // Mountain Hard's tall peaks over the tunnels (peaks.js)
  if (TRACK.lighthouse) buildLighthouse(TRACK.lighthouse);
  if (TRACK.ski) buildSkiResort(th);
  lava = null;
  if (TRACK.volcano) buildVolcano();
  NIGHT = NEON(th) || !!th.night;
  HOT = th.scenery === 'cactus' || th.scenery === 'beach';
  DUST = new THREE.Color((RALLY || TRACK.hybrid) ? th.rally.dirt : th.ground[0]).lerp(new THREE.Color(0xffffff), 0.25).getHex();

  // start line and gantry
  const chequer = canvasTexture(128, 32, (g) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) {
      g.fillStyle = (x + y) % 2 ? '#111' : '#f4ecdc';
      g.fillRect(x * 16, y * 16, 16, 16);
    }
  });
  const start = trackPoint(0, 0);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(RW[0] * 2, 2.4),
    new THREE.MeshBasicMaterial({ map: chequer, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  line.rotation.x = -Math.PI / 2;
  if (TRACK.timingLine) line.rotation.x -= Math.atan2(H[1] - H[SAMPLES - 1], 2 * SEG);
  const startGroup = new THREE.Group();
  startGroup.position.set(start.x, H[0] + 0.07, start.z);
  startGroup.rotation.y = start.heading;
  startGroup.add(line);
  const postMat = lambert(0x2a2238);
  const lowGantry = TUN[0] || TRACK.base.id === 'serpent';
  const postHeight = lowGantry ? 4.3 : 8;
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, postHeight, 0.7), postMat);
    post.position.set(side * (onHw(0) ? wallAt(0) + 0.22 : RW[0] + 2.2), postHeight / 2, 0);   // (highway: on the walls)
    startGroup.add(post);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(RW[0] * 2 + 5.1, lowGantry ? .8 : 1.6, 0.8),
    NEON(th) ? new THREE.MeshBasicMaterial({ color: 0xff4d6d }) : lambert(th.day ? 0xff4d6d : 0xffb23e));
  beam.position.y = postHeight - .4;
  startGroup.add(beam);
  world.add(startGroup);

  // grandstand beside the start straight: four rising tiers that follow the
  // track, cut into level 12 m blocks (each at its highest road point, with
  // walls under it) so it sits right on hills and curves round bends
  {
    const tierMats = [lambert(0x5a2f6e), lambert(0x7a3f86)].map(mt => { mt.side = THREE.DoubleSide; return mt; });
    const geo = [[], []];   // positions per material
    const quad = (k, a, b, c, d) => geo[k].push(...a, ...b, ...c, ...a, ...c, ...d);
    const at = (j, d, y) => { const k = wrap(j); return [PX[k] + NX[k] * d, y, PZ[k] + NZ[k] * d]; };
    const reach = WALL + 8 + 3 * 5 + 2.5;
    const room = j => {
      const k0 = wrap(j);
      if (BEND[k0] > 0 && reach * BEND[k0] > 0.85) return false;       // don't fold up inside a tight bend
      if (TRACK.base.id === 'serpent' && Math.abs(loopDelta(k0 - TRACK.data.crosses[0].lo)) * SEG < 40) return false;
      if (BR[k0] || TUN[k0] || onHw(k0)) return false;                             // nor on a bridge or a highway
      const x = PX[k0] + NX[k0] * reach, z = PZ[k0] + NZ[k0] * reach;
      const V = volcanoInfo();
      if (V && Math.hypot(x - V.x, z - V.z) < V.R + 15) return false;  // nor in the volcano
      for (let k = 0; k < SAMPLES; k += 2) {
        if (Math.abs(loopDelta(k - k0)) < 25) continue;
        if ((x - PX[k]) ** 2 + (z - PZ[k]) ** 2 < (WALL + 4) ** 2) return false;
        if ((BR[k] || onHw(k)) && (x - PX[k]) ** 2 + (z - PZ[k]) ** 2 < (WALL + 30) ** 2) return false;   // keep clear of a bridge overhead
      }
      return true;
    };
    const SECT = 4, first = SAMPLES - 45, last = SAMPLES - 15;
    for (let i0 = first; i0 < last; i0 += SECT) {
      const i1 = Math.min(last, i0 + SECT);
      let fine = true;
      for (let j = i0; j <= i1 && fine; j++) fine = room(j);
      if (!fine) continue;
      let base = -1e9;
      for (let j = i0; j <= i1; j++) { const k = wrap(j); base = Math.max(base, H[k] + roadRise(k, WALL + 8)); }
      const low = base - 5;
      for (let step = 0; step < 4; step++) {
        const dIn = WALL + 8 + step * 5 - 2.5, dOut = dIn + 5, top = base - 0.3 + 1.6 + step * 1.5, k = step % 2;
        for (let j = i0; j < i1; j++) {
          quad(k, at(j, dIn, top), at(j + 1, dIn, top), at(j + 1, dOut, top), at(j, dOut, top));          // seat deck
          quad(k, at(j, dIn, top), at(j + 1, dIn, top), at(j + 1, dIn, low), at(j, dIn, low));            // front wall
          if (step === 3) quad(k, at(j, dOut, top), at(j + 1, dOut, top), at(j + 1, dOut, low), at(j, dOut, low));
        }
        for (const j of [i0, i1]) quad(k, at(j, dIn, top), at(j, dOut, top), at(j, dOut, low), at(j, dIn, low));   // ends
      }
    }
    geo.forEach((arr, k) => {
      if (!arr.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      g.computeVertexNormals();
      world.add(new THREE.Mesh(g, tierMats[k]));
    });
  }

  // scenery: placed at random, kept clear of the track
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const x0 = minX - 260, x1 = maxX + 260, z0 = minZ - 260, z1 = maxZ + 260;
  function scatter(count, clearance, nearBias) {
    const spots = [];
    let tries = 0;
    while (spots.length < count && tries++ < count * 15) {
      const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0), size = 0.8 + rng() * 0.9;
      const nearest = distToTrack(x, z);
      if (!classicReserved(x,z,7) && nearest > WALL + clearance(size) && (nearest < nearBias || rng() < 0.35) && !(TRACK.base.id === 'ridge' && Math.hypot(x-535*TRACK.scale,z-215*TRACK.scale)<13) && !skiBlocked(x, z) && !peakBlocked(x, z)) spots.push([x, z, size, rng() * 6.28]);
    }
    return spots;
  }
  function instanced(geo, mat, spots, place, shadowKind) {
    if (lighting && shadowKind === 'palm') {
      for (const p of spots) lighting.shadow('palm', p.x, p.z, 4.4, 9 * (0.8 + p.r * 0.5));
    }
    const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
    spots.forEach((spot, i) => { place(spot, s, v, q); m.compose(v, q, s); mesh.setMatrixAt(i, m); });
    world.add(mesh);
    return mesh;
  }

  if (gfx.trees && th.scenery !== 'city') roadsideVerge(lighting,th.scenery);
  if (th.scenery === 'pines' || th.scenery === 'snowpines') {
    const snowy = th.scenery === 'snowpines';
    const spots = scatter(420, () => 7, 150);
    addClassicGroves(spots);
    if (TRACK.base.id === 'kiln') {
      // Small roadside groves, with openings at the mills and pond.
      for (let i = 0; i < SAMPLES; i += 8) {
        const side = rng() < 0.5 ? -1 : 1;
        for (let j = 0; j < 3; j++) {
          const k = wrap(i + 3*j), offset = side * (WALL + 12 + rng()*28);
          const x = PX[k] + NX[k]*offset, z = PZ[k] + NZ[k]*offset;
          if (distToTrack(x,z) > WALL + 9) spots.push([x,z,0.9+rng()*0.65,rng()*6.28]);
        }
      }
    }
    instanced(new THREE.CylinderGeometry(0.4, 0.55, 3, 6), gfx.trees ? lambert(0xffffff, {map:pineBark()}) : lambert(0x5a3b2e), spots,
      ([x, z, k], s, v, q) => { s.setScalar(k); v.set(x, Math.max(groundAt(x, z), hillAt(x, z)) + 1.5 * k, z); q.identity(); });
    if (lighting) for (const [x,z,k,r] of spots) lighting.shadow('pine',x,z,3.4*k,11.5*k*(gfx.trees ? .78+.075*r : 1));
    if (gfx.trees) {
      const crowns = instanced(pineCrown(snowy), phongFlat(0xffffff, { vertexColors: true }), spots,
        ([x,z,k,r], s,v,q) => { s.set(k, k*(.78+.075*r), k); v.set(x,Math.max(groundAt(x,z),hillAt(x,z)),z); q.setFromAxisAngle(up,r); });
      {
        const palette = snowy ? [0xe6efff,0xffffff,0xd5e6ef] : [0xb8e3dc,0xe5ffa9,0xffffff,0xc3e7ac,0xaec6ca];
        const tint = new THREE.Color();
        spots.forEach((spot,i) => crowns.setColorAt(i,tint.setHex(palette[i%palette.length])));
      }
    } else instanced(new THREE.ConeGeometry(3.2, 9, 7), phongFlat(snowy ? 0x2d5e57 : 0x1f6b57), spots,
      ([x, z, k], s, v, q) => { s.setScalar(k); v.set(x, Math.max(groundAt(x, z), hillAt(x, z)) + 7 * k, z); q.identity(); });
    if (snowy && !gfx.trees) {
      // snow on the top third of each tree
      instanced(new THREE.ConeGeometry(3.2 * 0.42, 9 * 0.42, 7), phongFlat(0xf4f8fb), spots,
        ([x, z, k], s, v, q) => { s.setScalar(k * 1.04); v.set(x, Math.max(groundAt(x, z), hillAt(x, z)) + (2.5 + 9 * 0.79) * k, z); q.identity(); });
    }
  } else if (th.scenery === 'beach') {
    // palms all over the island (only on land: close enough to the track)
    const palms = [];
    let tries = 0;
    while (palms.length < 340 && tries++ < 8000) {
      const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0), d = distToTrack(x, z);
      if (!classicReserved(x,z,5) && d > WALL + 8 && d < WALL + (RALLY ? 23 : 60)) palms.push({ x, z, y: groundAt(x, z), r: rng() });
    }
    palmTrees(palms, instanced, up);
    // the sea: see-through turquoise over the sand, so the shallows look lighter
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000),
      new THREE.MeshPhongMaterial({ color: 0x18a8c0, shininess: 90, specular: 0x9ff6ff, transparent: true, opacity: 0.82 }));
    sea.rotation.x = -Math.PI / 2;
    sea.position.set(cx, islandSeaLevel(), cz);
    sea.renderOrder = -4;
    world.add(sea);
  } else if (th.scenery === 'cactus') {
    const arm = new THREE.CylinderGeometry(0.32, 0.32, 1.6, 6);
    const cactusGeo = mergeGeos([
      [new THREE.CylinderGeometry(0.5, 0.55, 5.5, 7), 0, 2.75, 0],
      [new THREE.CylinderGeometry(0.3, 0.3, 1.3, 6).rotateZ(Math.PI / 2), 0.9, 2.2, 0],
      [arm, 1.45, 2.95, 0],
      [new THREE.CylinderGeometry(0.3, 0.3, 1.0, 6).rotateZ(Math.PI / 2), -0.8, 3.0, 0],
      [arm, -1.25, 3.65, 0]
    ]);
    const spots = scatter(260, () => 5, 140);
    if (lighting) for (const [x,z,k] of spots) lighting.shadow('cactus',x,z,1.6*k,5.5*k);
    instanced(cactusGeo, phongFlat(0x4f7d3a), spots,
      ([x, z, k, r], s, v, q) => { s.setScalar(k); v.set(x, groundAt(x, z) - 0.2, z); q.setFromAxisAngle(up, r); });
    const rocks = scatter(160, k => 4 + k * 3, 220);
    if (lighting) for (const [x,z,k] of rocks) lighting.shadow('rock',x,z,2*k,1.8*k);
    instanced(new THREE.DodecahedronGeometry(2.2, 0), phongFlat(0x9c5a3c), rocks,
      ([x, z, k, r], s, v, q) => { s.set(k * 1.4, k * 0.8, k * 1.1); v.set(x, groundAt(x, z) + 0.6 * k, z); q.setFromAxisAngle(up, r); });
  } else if (th.scenery === 'jungle') {
    // rainforest: tall trees with layered canopies (they grow on the cave hill too)
    const spots = scatter(620, k => 5 + k * 3, 100);
    addClassicGroves(spots);
    const lift = (x, z) => Math.max(groundAt(x, z), hillAt(x, z));
    instanced(new THREE.CylinderGeometry(0.45, 0.85, 17, 6).translate(0, 8.5, 0), gfx.trees ? lambert(0xffffff,{map:pineBark()}) : lambert(0x5b4632), spots,
      ([x, z, k, r], s, v, q) => { s.set(k, k * (0.85 + r * 0.05), k); v.set(x, lift(x, z) - 0.5, z); q.setFromAxisAngle(up, r); });
    const blob = new THREE.IcosahedronGeometry(1, 0);      // low poly: 20 faces per blob (perf)
    if (lighting) for (const [x,z,k] of spots) lighting.shadow('jungle',x,z,6*k,20*k);
    const canopy = gfx.trees ? foliage([
      [blob.clone().scale(5.3,2.5,5.6),0,14.7,0,0x82999a],
      [blob.clone().scale(6.1,3.1,5.3),1.3,17,0,0xc0d5a6],
      [blob.clone().scale(3.6,2.4,3.9),-3.1,16.6,2.1,0xafd18a],
      [blob.clone().scale(4,2.7,4.2),-1,19,0,0xf7ffb9],
      [blob.clone().scale(3.5,2.1,3.7),2.5,18.5,-2.6,0xe0f68d]
    ]) : mergeGeos([[blob.clone().scale(6.5, 2.6, 6.5), 0, 16.5, 0], [blob.clone().scale(4.6, 2.3, 4.6), 1.8, 19, -1.2],
                              [blob.clone().scale(3.8, 2, 3.8), -2.4, 14.6, 2]]);
    const trees = instanced(canopy, phongFlat(0xffffff, { vertexColors: gfx.trees }), spots,
      ([x, z, k, r], s, v, q) => { s.setScalar(k); v.set(x, lift(x, z) - 0.5, z); q.setFromAxisAngle(up, r * 3); });
    const c = new THREE.Color(), greens = [0x2f6b2a, 0x3d7d2e, 0x255a26, 0x4a8a34, 0x356f2c];
    for (let k = 0; k < trees.count; k++) { c.setHex(greens[k % greens.length]); trees.setColorAt(k, c); }
    trees.instanceColor.needsUpdate = true;
  } else if (th.scenery === 'city') {
    // tower blocks with lit windows
    const windows = canvasTexture(64, 128, (g, w, h) => {
      g.fillStyle = th.day ? '#a7a9b2' : '#0d0a18'; g.fillRect(0, 0, w, h);
      const lit = th.day ? ['#33465e', '#4a6584', '#6f8fb0', '#2a3446'] : ['#ffd36e', '#ffe9b0', '#7fe9ff', '#ff86a8'];
      for (let y = 4; y < h - 4; y += 8) for (let x = 4; x < w - 4; x += 10) {
        if (th.day || Math.random() < 0.45) { g.fillStyle = lit[Math.floor(Math.random() * 4)]; g.fillRect(x, y, 6, 4); }
      }
    });
    const blocks = [];
    let tries = 0;
    // (Joshua 12-01: too laggy) towers mostly close to the track; only a few far ones for the skyline
    let far = 0;
    while (blocks.length < 105 && tries++ < 6000) {
      const x = x0 + rng() * (x1 - x0), z = z0 + rng() * (z1 - z0);
      const w = 14 + rng() * 22, d = 14 + rng() * 22, h = 12 + rng() * rng() * 90, dist = distToTrack(x, z);
      if (x + w / 2 > waterX - 3) continue;
      if (hybridReserved(x,z,Math.hypot(w,d)/2+10) || classicReserved(x,z,Math.hypot(w,d)/2+4)) continue;
      if (TRACK.base.id === 'switchyard' && ((z > -35 && z < 20) || Math.hypot(x-225*TRACK.scale,z-145*TRACK.scale)<38)) continue;
      if (dist <= WALL + 6 + Math.hypot(w, d) / 2) continue;
      if (dist > WALL + 90) { if (far >= 12) continue; far++; }
      blocks.push([x, z, w, d, h]);
    }
    if (lighting) for (const [x,z,w,d,h] of blocks) lighting.shadow('tower',x,z,w/2,h,d/2);
    const towers = instanced(new THREE.BoxGeometry(1, 1, 1), th.day ? lambert(0xffffff, { map: windows }) : lambert(0x2a2540, { emissive: 0xffffff, emissiveMap: windows }), blocks,
      ([x, z, w, d, h], s, v, q) => { s.set(w, h + 6, d); v.set(x, groundAt(x, z) + h / 2 - 3, z); q.identity(); });
    if (!th.day) towers.material.emissiveIntensity = 0.9;
    // street lamps along both barriers
    const lamps = [], underDeck = new Uint8Array(SAMPLES);
    for (const o of TRACK.data.overs || []) for (let m = -10; m <= 10; m++) underDeck[wrap(o.lo + m)] = 1;
    for (let i = 0; i < SAMPLES; i += 14) for (const side of [-1, 1]) {
      if (onHw(i) && !th.day) break;                          // (highway at night: the overhead lights below instead)
      if (underDeck[i]) break;                                // (none under a highway passing over the street)
      const off = onHw(i) ? wallAt(i) + 0.22 : WALL + 1.5;   // (highway: standing on the walls, from the wall top)
      if ((i / 14) % 2 === (side > 0 ? 0 : 1)) lamps.push([PX[i] + NX[i] * side * off, PZ[i] + NZ[i] * side * off, H[i] + (onHw(i) ? BANK[i] * side * wallAt(i) + HW_WALL_H : 0)]);
    }
    instanced(new THREE.BoxGeometry(0.3, 7, 0.3), lambert(0x3a3550), lamps,
      ([x, z, y], s, v, q) => { s.setScalar(1); v.set(x, y + 3.2, z); q.identity(); });
    instanced(new THREE.SphereGeometry(0.55, 8, 6), th.day ? lambert(0xe8e4d8) : new THREE.MeshBasicMaterial({ color: 0xffe2a8 }), lamps,
      ([x, z, y], s, v, q) => { s.setScalar(1); v.set(x, y + 6.9, z); q.identity(); });
    if (lighting && !HIGHWAY) for (const [x,z] of lamps) lighting.pool(x,z,true);
    if (lighting && !th.day && lamps.length) glowPoints(lamps.map(([x,z,y]) => [x,y+6.9,z]),0xb9dcff,6,lampHalo());
    // A vertical quay joins both ground layers to the lower water surface.
    const quay = new THREE.Mesh(new THREE.BoxGeometry(2, 10, 7000), lambert(th.day ? 0x565f70 : 0x252638));
    quay.position.set(waterX - 1, -4.5, cz);
    world.add(quay);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000),
      th.day ? new THREE.MeshPhongMaterial({ color: 0x2c6c96, shininess: 80, specular: 0xbfe4ff })
             : new THREE.MeshPhongMaterial({ color: 0x15183a, shininess: 80, specular: 0x6a5acd }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(waterX + 3500, -1.5, cz);
    world.add(water);
  }

  // the far horizon: layered backdrops (see buildBackdrop)
  buildBackdrop(th, rng);
  // roadside props, different from one part of the lap to the next
  buildProps(th, rng, instanced, up);
  buildBanners(th, rng, adAtlas());
  buildSkyLife(th);                               // clouds, blimps, balloons, birds (sky-life.js), after the adverts are painted
  buildChevrons(th);
  buildSpeedMarkers(th);
  // night lights (reverse at night, Joshua 12-04): lamp posts every ~24 m, alternating sides, each
  // with an arm over the road, a glowing head and a warm pool of light on the road under it
  // (Joshua 12-11: the highway at night gets them too, closer together, so the deck is well lit)
  if (th.night || (HIGHWAY && !th.day)) {
    const lamps = [], tunLights = [], STEP = HIGHWAY ? 5 : 8;
    // (12-11, every reverse at night) bridges get lamps too, standing on the parapet line; none on a
    // road that runs under a bridge (they would poke through the deck)
    const under = new Uint8Array(SAMPLES);
    for (const c of (TRACK.data.crosses || []).concat(TRACK.data.overs || [])) for (let m = -12; m <= 12; m++) under[wrap(c.lo + m)] = 1;
    for (let i = 0; i < SAMPLES; i += STEP) {
      const side = (i / STEP) % 2 ? 1 : -1;
      if (TUN[i]) {                                     // tunnels without torches (the volcano): small lamps on the walls
        if (!TRACK.data.tun) tunLights.push([PX[i] + NX[i] * side * (wallAt(i) - 0.3), H[i] + 3.6, PZ[i] + NZ[i] * side * (wallAt(i) - 0.3)]);
        continue;
      }
      if (under[i]) continue;
      if (TRACK.data.SHED && TRACK.data.SHED[i]) continue;   // under an avalanche shed: it has its own lights
      if (HIGHWAY && !th.night && !onHw(i)) continue;   // (City Hard at night: the street keeps its own lamps)
      const off = onHw(i) ? wallAt(i) + 0.22 : BR[i] ? wallAt(i) + 0.45 : wallAt(i) + 0.8 + (WALL - wallAt(i) > 0 && !RALLY ? WALL - wallAt(i) : 0);
      lamps.push({ i, side, x: PX[i] + NX[i] * side * off, z: PZ[i] + NZ[i] * side * off, y: H[i] + roadRise(i, side * Math.min(off, WALL)), yaw: Math.atan2(TX[i], TZ[i]), off });
    }
    glowPoints(tunLights, 0xffc070, 2.6);
    const post = lambert(0x2c2a36), e = new THREE.Euler();
    instanced(new THREE.BoxGeometry(0.28, 8, 0.28), post, lamps, (L, s, v, q) => { s.setScalar(1); v.set(L.x, L.y + 4, L.z); q.identity(); });
    const armOf = L => L.off - RW[L.i] + 3.2;
    const head = L => [L.x - NX[L.i] * L.side * armOf(L), L.y + 7.8, L.z - NZ[L.i] * L.side * armOf(L)];
    instanced(new THREE.BoxGeometry(0.18, 0.18, 1), post, lamps, (L, s, v, q) => {
      const [hx, , hz] = head(L); s.set(1, 1, armOf(L)); v.set((L.x + hx) / 2, L.y + 7.95, (L.z + hz) / 2);
      q.setFromEuler(e.set(0, Math.atan2(NX[L.i], NZ[L.i]), 0)); });
    instanced(new THREE.BoxGeometry(1.1, 0.14, 0.5), new THREE.MeshBasicMaterial({ color: 0xfff0c8 }), lamps, (L, s, v, q) => {
      const [hx, hy, hz] = head(L); s.setScalar(1); v.set(hx, hy - 0.05, hz); q.setFromEuler(e.set(0, L.yaw, 0)); });
    if (lighting) for (const L of lamps) {
      const [x, , z] = head(L);
      lighting.pool(x,z,th.scenery === 'snowpines' || th.scenery === 'city');
    }
    if (gfx.sceneryLight) {
      glowPoints(lamps.map(L => head(L)), th.scenery === 'city' || th.scenery === 'snowpines' ? 0xb9dcff : 0xffce91, 6, lampHalo());
    } else glowPoints(lamps.map(L => head(L)), 0xffd79a, 3.5);
  }
  if (lighting) lighting.soften();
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
