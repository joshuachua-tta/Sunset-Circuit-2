function buildRailway(spec) {
  const sc = TRACK.scale || 1;
  let k = 0, best = 1e18;
  for (let i = 0; i < SAMPLES; i++) { const d = (PX[i] - spec.at[0] * sc) ** 2 + (PZ[i] - spec.at[1] * sc) ** 2; if (d < best) { best = d; k = i; } }
  const cx = PX[k], cz = PZ[k], dx = NX[k], dz = NZ[k], lx = TX[k], lz = TZ[k];    // the line runs across the road (d); l is across the line
  const Y0 = H[k] + 10, R1 = wallAt(k) + 24, reach = spec.reach || 650;
  const half = side => {
    const out = [];
    for (let t = 0; t <= reach; t += 5) {
      const x = cx + dx * t * side, z = cz + dz * t * side;
      if (t > R1 && distToTrack(x, z) < WALL + 8) break;
      const g = groundAt(x, z), f = smooth01((t - R1) / 170);
      out.push({ x, z, g, y: Math.max(g + 1.2, lerp(Y0, g + 1.2, f)), t: t * side });
    }
    return out;
  };
  const pts = half(-1).reverse().concat(half(1).slice(1));
  if (pts.length < 4) return;
  // cumulative distance along the line
  pts.forEach((p, n) => { p.s = n ? pts[n - 1].s + Math.hypot(p.x - pts[n - 1].x, p.z - pts[n - 1].z) : 0; });
  // a solid strip along the line: offsets a..b across it, from top(p) down to bot(p)
  const prism = (a, b, top, bot, mat, keep) => {
    const pos = [], idx = [];
    const v = (p, o, y) => pos.push(p.x + lx * o, y, p.z + lz * o);
    for (let n = 0; n < pts.length - 1; n++) {
      const P = pts[n], Q = pts[n + 1];
      if (keep && !(keep(P) && keep(Q))) continue;
      for (const [o0, o1, y0f, y1f] of [[a, b, top, top], [a, a, top, bot], [b, b, top, bot], [a, b, bot, bot]]) {
        const base = pos.length / 3;
        const o0P = typeof o0 === 'function' ? o0(P) : o0, o1P = typeof o1 === 'function' ? o1(P) : o1;
        const o0Q = typeof o0 === 'function' ? o0(Q) : o0, o1Q = typeof o1 === 'function' ? o1(Q) : o1;
        v(P, o0P, y0f(P)); v(P, o1P, y1f(P)); v(Q, o0Q, y0f(Q)); v(Q, o1Q, y1f(Q));
        idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }
    if (!idx.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    world.add(new THREE.Mesh(g, mat));
  };
  const high = p => p.y - p.g > 4;
  const dbl = { side: THREE.DoubleSide };
  // deck on the viaduct, embankment where it is low
  prism(-2.8, 2.8, p => p.y, p => p.y - 1.4, lambert(0x8a6a52, dbl), high);
  const emb = p => 2.8 + Math.max(0, p.y - p.g + 1) * 1.3;
  prism(p => -emb(p), emb, p => p.y, p => p.g - 1, lambert(0xa57a55, dbl), p => !high(p));
  // a steel truss over the road: bottom girders, a top chord, posts and cross bracing
  const steel = lambert(0x8a3b2a, dbl), onSpan = p => Math.abs(p.t) <= R1 + 5;
  for (const o of [-2.9, 2.6]) {
    prism(o, o + 0.3, p => p.y + 0.9, p => p.y - 1.6, steel, onSpan);
    prism(o, o + 0.3, p => p.y + 5.4, p => p.y + 4.9, steel, onSpan);
  }
  {
    const span = pts.filter(onSpan), dummy = new THREE.Object3D(), bars = [];
    for (let n = 0; n < span.length; n++) for (const o of [-2.75, 2.75]) {
      const P = span[n], Q = span[n + 1];
      bars.push([[P.x + lx * o, P.y + 0.9, P.z + lz * o], [P.x + lx * o, P.y + 5.1, P.z + lz * o]]);
      if (Q) bars.push([[P.x + lx * o, P.y + 0.9, P.z + lz * o], [Q.x + lx * o, Q.y + 5.1, Q.z + lz * o]],
                       [[P.x + lx * o, P.y + 5.1, P.z + lz * o], [Q.x + lx * o, Q.y + 0.9, Q.z + lz * o]]);
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, 1), steel, bars.length);
    bars.forEach(([A, B], n) => {
      dummy.position.set((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2);
      dummy.lookAt(B[0], B[1], B[2]);
      dummy.scale.set(1, 1, Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]));
      dummy.updateMatrix(); im.setMatrixAt(n, dummy.matrix);
    });
    world.add(im);
  }
  // rails
  for (const o of [-0.75, 0.68]) prism(o, o + 0.07, p => p.y + 0.42, p => p.y + 0.2, lambert(0x5d5d66, dbl));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), scv = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
  const yaw = Math.atan2(-lz, lx);
  // sleepers
  const sleep = [];
  for (let n = 0; n < pts.length - 1; n++) for (let f = 0; f < 1; f += 0.3) sleep.push([lerp(pts[n].x, pts[n + 1].x, f), lerp(pts[n].y, pts[n + 1].y, f), lerp(pts[n].z, pts[n + 1].z, f)]);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, 0.2, 0.35), lambert(0x4a3526), sleep.length);
  q.setFromAxisAngle(upv, yaw);
  sleep.forEach(([x, y, z], n) => { m.compose(v.set(x, y + 0.1, z), q, scv.set(1, 1, 1)); sl.setMatrixAt(n, m); });
  world.add(sl);
  // piers: never on the road, every 15 m where the deck is high
  const piers = pts.filter((p, n) => high(p) && n % 3 === 0 && Math.abs(p.t) > wallAt(k) + 3 && distToTrack(p.x, p.z) > WALL);
  if (piers.length) {
    const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 1, 2.4).translate(0, 0.5, 0), lambert(0xa98463), piers.length);
    const qd = new THREE.Quaternion().setFromAxisAngle(upv, yaw);
    piers.forEach((p, n) => { pm.setMatrixAt(n, m.compose(v.set(p.x, p.g - 1, p.z), qd, scv.set(1, p.y - 1.4 - p.g + 1, 1))); });
    world.add(pm);
  }
  if (!spec.train) return;           // (Joshua 12-01: just the bridge, no train)
  // the train: a diesel and six wagons
  const cols = [0xd94f2a, 0x7a3b2a, 0x2f6f7a, 0x8a6a2a, 0x5a5a62, 0x7a3b2a, 0x2f6f7a];
  const cars = cols.map((c, n) => {
    const grp = new THREE.Group(), L = n ? 13 : 16;
    const body = new THREE.Mesh(new THREE.BoxGeometry(3, n ? 3.4 : 3.8, L), lambert(c));
    body.position.y = (n ? 3.4 : 3.8) / 2 + 0.9; grp.add(body);
    const under = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, L - 1.5), lambert(0x222226)); under.position.y = 0.45; grp.add(under);
    if (!n) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.8, 3), lambert(0x1a1a22)); cab.position.set(0, 3.9, L / 2 - 2); grp.add(cab);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.06, 0.4, L), lambert(0xffc23a)); stripe.position.y = 2.1; grp.add(stripe);
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.3, L + 0.1), lambert(0x3a3238)); roof.position.y = 4.45; grp.add(roof);
    }
    grp.visible = false; world.add(grp);
    return { grp, L };
  });
  trains.push({ pts, cars, head: -40, dir: 1, wait: 4 + Math.random() * 6, honked: false, total: pts[pts.length - 1].s });
}
function railAt(tr, s) {
  const P = tr.pts;
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid].s <= s) lo = mid; else hi = mid; }
  const a = P[lo], b = P[hi], f = clamp((s - a.s) / Math.max(1e-6, b.s - a.s), 0, 1);
  return [lerp(a.x, b.x, f), lerp(a.y, b.y, f), lerp(a.z, b.z, f), Math.atan2(b.x - a.x, b.z - a.z)];
}
function updateTrains(dt) {
  for (const tr of trains) {
    if (tr.wait > 0) { tr.wait -= dt; for (const c of tr.cars) c.grp.visible = false; continue; }
    tr.head += 24 * dt;
    let off = 0, any = false;
    tr.cars.forEach((c, n) => {
      const sMid = tr.head - off - c.L / 2;
      off += c.L + 1;
      const inside = sMid > c.L / 2 && sMid < tr.total - c.L / 2;
      c.grp.visible = inside;
      if (!inside) { if (sMid > c.L / 2) return; any = true; return; }
      any = true;
      const s = tr.dir > 0 ? sMid : tr.total - sMid, [x, y, z, h] = railAt(tr, s);
      c.grp.position.set(x, y + 0.4, z);
      c.grp.rotation.y = h + (tr.dir > 0 ? 0 : Math.PI);
      if (!n && !tr.honked && Math.hypot(x - player.x, z - player.z) < 150) { tr.honked = true; trainHorn(); }
    });
    if (!any) { tr.head = -40; tr.dir = -tr.dir; tr.wait = 10 + Math.random() * 10; tr.honked = false; }
  }
}
// a two-tone diesel horn
function trainHorn() {
  if (!audio || muted) return;
  const ctx = audio.ctx, t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1400;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.08);
  g.gain.setValueAtTime(0.05, t + 0.55); g.gain.linearRampToValueAtTime(0, t + 0.7);
  g.gain.linearRampToValueAtTime(0.05, t + 0.85); g.gain.setValueAtTime(0.05, t + 1.9); g.gain.linearRampToValueAtTime(0, t + 2.2);
  for (const hz of [311, 370, 466]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(t); o.stop(t + 2.3); }
  f.connect(g); g.connect(audio.sfx);
}

