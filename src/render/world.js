// ---------------------------------------------------------------- world (rebuilt per track)
let world = null;

function disposeWorld() {
  if (!world) return;
  scene.remove(world);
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
    for (const j of [i, i + 1]) {
      const k = wrap(j), v = uvRepeat ? j / SAMPLES * uvRepeat : 0, o0 = safeOff(k, typeof off0 === 'function' ? off0(k) : off0), o1 = safeOff(k, typeof off1 === 'function' ? off1(k) : off1);
      const x0 = PX[k] + NX[k] * o0, z0 = PZ[k] + NZ[k] * o0, x1 = PX[k] + NX[k] * o1, z1 = PZ[k] + NZ[k] * o1;
      pos.push(x0, H[k] + y0 + BANK[k] * o0, z0, x1, H[k] + y1 + BANK[k] * o1, z1);
      if (worldUV) uv.push(x0 / 14, z0 / 14, x1 / 14, z1 / 14); else uv.push(0, v, 1, v);
      col.push(c[0], c[1], c[2], c[0], c[1], c[2]);
    }
    const a = pos.length / 3 - 4;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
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

