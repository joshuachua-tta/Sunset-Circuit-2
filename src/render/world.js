// ---------------------------------------------------------------- world (rebuilt per track)
let world = null;

function disposeWorld() {
  if (!world) return;
  scene.remove(world);
  if (world.userData.park) world.add(world.userData.park.shadow);   // dispose with its track
  if (world.userData.lightTex) world.userData.lightTex.dispose();
  world.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      for (const m of [].concat(o.material)) {
        for (const key of ['map', 'emissiveMap', 'alphaMap']) if (m[key]) m[key].dispose();
        m.dispose();
      }
    }
  });
  world = null;
}

// A ribbon that follows the track between two sideways offsets.
// Heights follow the track's hills; worldUV maps a ground texture in metres.
// left edge opaque, fading to clear on the right: used for the ambient-occlusion bands
const aoTex = canvasTexture(64, 4, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, 0);
  gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#777'); gr.addColorStop(1, '#000');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
function ribbon(off0, off1, y0, y1, material, colourFn, uvRepeat, worldUV, keep) {
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (keep && !keep(i)) continue;
    const c = colourFn ? colourFn(i) : [1, 1, 1];
    // Subdivide across dirt so road, deck and checkpoint textures follow
    // the same cross-section as the tyres. Preserve the full texture width.
    const cuts = TRACK.data.apron && (TRACK.data.apron[i] || TRACK.data.apron[wrap(i+1)]) && off0 !== off1 && uvRepeat ? 20 : 1;
    const a = pos.length / 3;
    for (const j of [i, i + 1]) {
      const k = wrap(j), v = uvRepeat ? j / SAMPLES * uvRepeat : 0, o0 = safeOff(k, typeof off0 === 'function' ? off0(k) : off0), o1 = safeOff(k, typeof off1 === 'function' ? off1(k) : off1);
      for (let q = 0; q <= cuts; q++) {
        const u = q / cuts, d = lerp(o0, o1, u);
        const x = PX[k] + NX[k] * d, z = PZ[k] + NZ[k] * d;
        pos.push(x, H[k] + lerp(y0, y1, u) + roadRise(k, d), z);
        if (worldUV) uv.push(x / 14, z / 14); else uv.push(u, v);
        col.push(c[0], c[1], c[2]);
      }
    }
    for (let q = 0; q < cuts; q++) {
      const b = a + q, next = b + cuts + 1;
      idx.push(b, b + 1, next, b + 1, next + 1, next);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  world.add(mesh);
  return mesh;
}

// checkpoint stripes across the road: a cyan and white chequer
let cpTex = null;
function buildCheckpoints() {
  if (!cpTex) {
    cpTex = canvasTexture(128, 16, (g, w, h) => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#4de1ff' : '#fff6e9'; g.fillRect(i * 8, j * 8, 8, 8); }
    });
    cpTex.wrapS = cpTex.wrapT = THREE.RepeatWrapping;
  }
  const mat = new THREE.MeshBasicMaterial({ map: cpTex, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  for (const i of CP_AT) ribbon(k => RW[k], k => -RW[k], 0.09, 0.09, mat, null, SAMPLES, false, k => k === i || k === wrap(i + 1));   // two samples (about 6 m) long
}

