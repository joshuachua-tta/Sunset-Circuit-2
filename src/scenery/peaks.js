// Mountain peaks (Mountain Hard, Joshua 12-13: "tunnels going through actual mountain tops that are also quite
// tall"). TRACK.data.peaks: [{ x, z, R, top, base }] (see computeTrack). Each peak is its own mesh, a polar grid
// like the volcano's cone: a pointed snowy top with ridges running down, cut down beside any open road (a cutting
// that rises 1.25 : 1 from just past the barrier) and holed over its tunnels (tunnels with peak: the roof is a strip
// following the mountain's surface, see buildOneTunnel). The terrain stays under it.
const peakList = () => (TRACK && TRACK.data.peaks) || [];
let peakNear = null, peakNearFor = null;
// road samples near each peak (worked out once per track and direction)
function peakSamples() {
  if (peakNearFor === TRACK) return peakNear;
  peakNearFor = TRACK;
  peakNear = peakList().map(P => { const near = []; for (let i = 0; i < SAMPLES; i++) if (Math.hypot(PX[i] - P.x, PZ[i] - P.z) < P.R * 1.2 + WALL + 60) near.push(i); return near; });
  return peakNear;
}
// the mountain's own surface (no cuttings), or -1e9 outside it
function peakRaw(P, x, z) {
  const dx = x - P.x, dz = z - P.z, r = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  const R = P.R * (1 + 0.12 * Math.sin(3 * a + P.x * 0.01) + 0.06 * Math.sin(7 * a + P.z * 0.01));
  const t = r / R;
  if (t >= 1) return -1e9;
  const ridge = Math.abs(Math.sin(2.5 * a + 0.8 * Math.sin(r * 0.025) + P.x * 0.013));   // ridges and gullies running down from the top
  return P.base + (P.top - P.base) * Math.pow(1 - t, 1.35) + 11 * (ridge - 0.5) * Math.sin(Math.PI * t) + 1.6 * Math.sin(r * 0.21 + a * 5) * t;
}
// the surface with the cuttings beside open road, and whether the point is over a tunnel (a hole in the mesh)
function peakCut(p, x, z, out) {
  const P = peakList()[p], near = peakSamples()[p];
  let y = peakRaw(P, x, z);
  out.hole = false; out.outside = y < -1e8;
  if (out.outside) y = TER ? Math.min(P.base - 6, groundAt(x, z) - 1) : P.base - 6;   // past the edge: tucked under the ground, and still cut under any road
  // (12-14: the skirt used to sit at base - 6 uncut, poking up through the low road at the bottom of the track)
  // the nearest road sample, and the nearest on another part of the lap (where two roads pass, as at a crossing)
  let b1 = 1e18, k1 = -1, b2 = 1e18, k2 = -1;
  for (const i of near) { const d = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2; if (d < b1) { b1 = d; k1 = i; } }
  if (k1 < 0) return y;
  for (const i of near) { if (Math.abs(loopDelta(i - k1)) < 25) continue; const d = (x - PX[i]) ** 2 + (z - PZ[i]) ** 2; if (d < b2) { b2 = d; k2 = i; } }
  for (const [k, b] of [[k1, b1], [k2, b2]]) {
    if (k < 0 || b > (WALL + 130) ** 2) continue;
    const lat = Math.abs((x - PX[k]) * NX[k] + (z - PZ[k]) * NZ[k]);
    if (TUN[k]) {
      if (lat < wallAt(k) + 2.2 && b < (wallAt(k) + 4) ** 2 + 30) out.hole = true;
      // near a mouth the mountain climbs away from the portal's top instead of standing over it as a cliff
      const tun = tunList().find(t => wrap(k - t.t0) <= t.len);
      if (tun) { const din = Math.min(wrap(k - tun.t0), tun.len - wrap(k - tun.t0)) * SEG; y = Math.min(y, H[k] + 10.5 + 1.1 * din + 1.25 * Math.max(0, lat - wallAt(k) - 3)); }
    }
    else y = Math.min(y, H[k] - 2 + 1.25 * Math.max(0, lat - WALL - 3));
  }
  return y;
}
const peakTmp = { hole: false, outside: false };
// height of the mountains at x, z (cut, ignoring tunnel holes), or -1e9 off them (hillAt uses this)
function peakAt(x, z) {
  let top = -1e9;
  peakList().forEach((P, p) => { if (Math.hypot(x - P.x, z - P.z) < P.R * 1.2) { const y = peakCut(p, x, z, peakTmp); if (!peakTmp.outside) top = Math.max(top, y); } });
  return top;
}
// no trees on the bare rock and snow above the tree line
function peakBlocked(x, z) {
  for (const P of peakList()) {
    const y = peakRaw(P, x, z);
    if (y > -1e8 && y > P.base + 0.42 * (P.top - P.base)) return true;
  }
  return false;
}
// the ice the peaks are made of: the tunnels' ice texture and glow (tunnels.js), tinted per vertex
let peakIce = null;
function peakIceMat() {
  if (!peakIce || peakIce.userData.track !== TRACK) { peakIce = lambert(0xffffff, { map: iceTexture(), vertexColors: true, flatShading: true, emissive: 0x1a3a52, side: THREE.DoubleSide }); peakIce.userData.track = TRACK; }
  return peakIce;
}
// which peak a tunnel runs through (-1 for none)
function tunPeak(tun) { return tun && tun.peak != null && tun.peak >= 0 && peakList()[tun.peak] ? tun.peak : -1; }
function buildPeaks() {
  const out = { hole: false };
  peakList().forEach((P, p) => {
    const rOut = P.R * 1.2, dr = 3, nr = Math.ceil(rOut / dr), na = 240;
    const pos = [], uv = [], hole = [], idx = [];
    for (let j = 0; j < nr; j++) for (let a = 0; a < na; a++) {
      const r = 1 + j * dr, t = a / na * Math.PI * 2, x = P.x + Math.cos(t) * r, z = P.z + Math.sin(t) * r;
      const y = peakCut(p, x, z, out);
      pos.push(x, y, z); uv.push(x / 12, (z + y) / 12); hole.push(out.hole);
    }
    for (let j = 0; j < nr - 1; j++) for (let a = 0; a < na; a++) {
      const i0 = j * na + a, i1 = j * na + (a + 1) % na, i2 = i0 + na, i3 = i1 + na;
      if (hole[i0] || hole[i1] || hole[i2] || hole[i3]) continue;
      idx.push(i0, i2, i1, i1, i2, i3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // ice mountains (Joshua 12-13: blue, matching the ice tunnels): deep blue ice on the steep faces, paler
    // frosted ice on the gentler slopes and the top
    const nrm = g.attributes.normal, col = [];
    for (let v = 0; v < pos.length / 3; v++) {
      const y = pos[v * 3 + 1], ny = nrm.getY(v), x = pos[v * 3], z = pos[v * 3 + 2];
      const frost = Math.max(smooth01((ny - 0.6) / 0.16), smooth01((y - (P.top - 16)) / 8) * smooth01((ny - 0.35) / 0.2));
      const grain = 0.92 + 0.08 * Math.sin(x * 0.37 + z * 0.23) * Math.sin(y * 0.5);
      col.push(lerp(0.62 * grain, 0.9, frost), lerp(0.84 * grain, 0.97, frost), lerp(0.98 * grain, 1.0, frost));
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    world.add(new THREE.Mesh(g, peakIceMat()));
  });
}
