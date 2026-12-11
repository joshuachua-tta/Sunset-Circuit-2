// Turn a corner list into points: each corner becomes a circular arc.
function roundCorners(def) {
  const k = def.scale || 1;          // resize a whole layout (corner radii too)
  const C = def.corners.map(([x, z, r]) => [x * k, z * k, r * k]), n = C.length, out = [[def.start[0] * k, def.start[1] * k]];
  for (let k = 0; k < n; k++) {
    const A = C[(k + n - 1) % n], P = C[k], B = C[(k + 1) % n];
    const d1 = norm2(P[0] - A[0], P[1] - A[1]), d2 = norm2(B[0] - P[0], B[1] - P[1]);
    const theta = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1));
    const len1 = Math.hypot(P[0] - A[0], P[1] - A[1]), len2 = Math.hypot(B[0] - P[0], B[1] - P[1]);
    let r = P[2];
    const t = Math.min(r * Math.tan(theta / 2), len1 * 0.48, len2 * 0.48);
    r = t / Math.tan(theta / 2);
    const bis = norm2(d2[0] - d1[0], d2[1] - d1[1]);
    const cx = P[0] + bis[0] * r / Math.cos(theta / 2), cz = P[1] + bis[1] * r / Math.cos(theta / 2);
    const t1 = [P[0] - d1[0] * t, P[1] - d1[1] * t], t2 = [P[0] + d2[0] * t, P[1] + d2[1] * t];
    let a0 = Math.atan2(t1[1] - cz, t1[0] - cx), a1 = Math.atan2(t2[1] - cz, t2[0] - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const steps = Math.max(4, Math.ceil(Math.abs(da) / (Math.PI / 36)));   // dense, so the spline stays a true arc (no wobbly edges)
    for (let s = 0; s <= steps; s++) {
      const a = a0 + da * s / steps;
      out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
    }
  }
  // fill long straights so the spline stays straight
  const filled = [];
  for (let i = 0; i < out.length; i++) {
    const a = out[i], b = out[(i + 1) % out.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    filled.push(a);
    const parts = Math.floor(L / 50);
    for (let s = 1; s < parts; s++) filled.push([lerp(a[0], b[0], s / parts), lerp(a[1], b[1], s / parts)]);
  }
  return filled;
}
function norm2(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }

// Sample a track into evenly spaced points with tangents and side vectors.
function computeTrack(def) {
  const pts = def.points || roundCorners(def);
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
  curve.arcLengthDivisions = Math.max(4000, pts.length * 40);   // fine arc-length table, so samples stay evenly spaced
  const len = curve.getLength(), n = def.n || Math.round(len / 3);   // def.n keeps baked rival lines lined up
  const T = { len, n, seg: len / n, PX: [], PZ: [], TX: [], TZ: [], NX: [], NZ: [], H: [] };
  for (let i = 0; i < n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n), l = Math.hypot(t.x, t.z);
    T.PX.push(p.x); T.PZ.push(p.z); T.TX.push(t.x / l); T.TZ.push(t.z / l);
    T.NX.push(t.z / l); T.NZ.push(-t.x / l);
  }
  // Hills: a few gentle waves along the lap, scaled so the steepest bit is
  // def.grade (a 5% grade climbs 5 m every 100 m), then lifted so the lowest point is 0.
  for (let i = 0; i < n; i++) {
    let h = 0;
    for (const [waves, phase, weight] of def.hills) h += weight * Math.sin(Math.PI * 2 * waves * i / n + phase);
    T.H.push(h);
  }
  let steepest = 0;
  for (let i = 0; i < n; i++) steepest = Math.max(steepest, Math.abs(T.H[(i + 1) % n] - T.H[i]) / T.seg);
  const k = def.grade / steepest, low = Math.min(...T.H) * k;
  for (let i = 0; i < n; i++) T.H[i] = T.H[i] * k - low + 0.5;
  T.BR = new Uint8Array(n); T.TUN = new Uint8Array(n);      // samples on a bridge span / inside a tunnel
  if (def.cross || def.crosses || def.tunnel || def.lake || def.volcano) shapeLevels(def, T);
  T.climb = Math.max(...T.H) - Math.min(...T.H);
  // Banking: corners tilt the road a little, outside edge higher. BANK is the
  // rise per metre across the road (+ means the +N side is higher). It follows
  // how tight the bend is (up to about 4 degrees), is smoothed so it rolls
  // in and out, and stays flat around the start line.
  const raw = [];
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n, b = (i + 1) % n;
    const c = ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg);   // 1/radius, + bends toward +N
    raw.push(def.bank === false ? 0 : def.rally ? clamp(-c * 22, -0.4, 0.4) : clamp(-c * 3, -0.08, 0.08));   // rally: up to about 20 deg
  }
  let B = raw;
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    for (let i = 0; i < n; i++) { let t = 0; for (let k = -8; k <= 8; k++) t += B[(i + k + n) % n]; out.push(t / 17); }
    B = out;
  }
  for (let i = 0; i < n; i++) { const from = Math.min(i, n - i); B[i] *= clamp((from - 15) / 20, 0, 1); }
  T.BANK = B;
  // Smoothed bend (1/radius, + toward +N), used to stop wide strips folding
  // over themselves on the inside of tight bends (that made jagged edges).
  let K = raw.map((_, i) => { const a = (i - 1 + n) % n, b = (i + 1) % n;
    return ((T.TX[b] - T.TX[a]) * T.NX[i] + (T.TZ[b] - T.TZ[a]) * T.NZ[i]) / (2 * T.seg); });
  for (let pass = 0; pass < 2; pass++) {
    const out = [];
    for (let i = 0; i < n; i++) { let t = 0, w = 0; for (let k = -3; k <= 3; k++) { t += K[(i + k + n) % n]; w++; } out.push(t / w); }
    K = out;
  }
  T.K = K;
  T.RW = new Float32Array(n).fill(def.road);    // road half-width at each sample (varies on rally stages)
  if (def.rally) rallyShape(def, T);
  if (T.lake && T.lake.shore) plankNarrow(def, T);
  return T;
}
// Lakeside plank bridges (Joshua 12-11): the road over the lake is 10% narrower (PLANK_NARROW),
// easing in on the land over PLANK_EASE m before each bridge and back out after it.
// The barriers follow (useTrackData scales the bridge barriers by RW), so do the rivals' lines.
const PLANK_NARROW = 0.9, PLANK_EASE = 40;
function plankNarrow(def, T) {
  const n = T.n, gap = new Float32Array(n).fill(1e9);
  for (let i = 0; i < n; i++) if (T.BR[i] === 9) gap[i] = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
    const a = i % n, b = (i + n - 1) % n, c = n - 1 - (i % n), d = (c + 1) % n;
    gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
  }
  const ease = PLANK_EASE / T.seg;
  for (let i = 0; i < n; i++) T.RW[i] = def.road * lerp(1, PLANK_NARROW, 1 - smooth01(gap[i] / ease));
  return T;
}
// Rally stages (Joshua 12-04). Width: the road holds a random width (80-120% of def.road) for
// 150-250 m, then blends to the next over 40-60 m; the start straight stays at 100%.
// Jumps: def.rally.jumps kickers (one medium at most, the rest small), only on straights with
// at least 200 m of straight after the lip, so you land with time to set up for the next bend.
function rallyShape(def, T) {
  const n = T.n, seg = T.seg, R = seededRng(def.rally.seed * 7 + 3), wr = i => ((i % n) + n) % n;
  const factor = new Float32Array(n);
  let i = 0, f = 1, first = true;
  while (i < n) {
    const hold = Math.round((first ? 120 : 150 + R() * 100) / seg), blend = Math.round((40 + R() * 20) / seg);
    let next = f;
    while (Math.abs(next - f) < 0.08) next = 0.8 + R() * 0.4;
    if (i + hold + blend >= n - Math.round(100 / seg)) next = 1;         // come back to 100% before the start line
    for (let k = 0; k < hold && i < n; k++, i++) factor[i] = f;
    for (let k = 0; k < blend && i < n; k++, i++) factor[i] = lerp(f, next, smooth01(k / blend));
    f = next; first = false;
  }
  for (let k = 0; k < n; k++) T.RW[k] = def.road * factor[k];
  // jumps
  const straight = k => Math.abs(T.K[wr(k)]) < 1 / 400;
  const cands = [];
  for (let k = Math.round(160 / seg); k < n - Math.round(220 / seg); k++) {
    let ok = true;
    for (let s = -Math.round(25 / seg); s <= Math.round(150 / seg) && ok; s++) ok = straight(k + s);
    if (ok) cands.push(k);
  }
  const lips = [], want = def.rally.jumps || 0;
  for (let tries = 0; tries < 400 && lips.length < want && cands.length; tries++) {
    const k = cands[Math.floor(R() * cands.length)];
    if (lips.every(l => Math.min(Math.abs(l - k), n - Math.abs(l - k)) * seg > 220)) lips.push(k);
  }
  T.jumps = [];
  lips.forEach((lip, j) => {
    const h = j === 0 && lips.length > 1 ? 0.8 : 0.5, up = 20, down = 30;   // lip slope 2h/up: 8% medium, 5% small
    for (let s = -Math.round(up / seg); s <= Math.round(down / seg); s++) {
      const d = s * seg;
      T.H[wr(lip + s)] += d <= 0 ? h * (1 + d / up) ** 2 : h * (1 - d / down) ** 2;
    }
    T.jumps.push({ i: lip, h });
  });
  T.climb = Math.max(...T.H) - Math.min(...T.H);
}
// Over and under (12-01). A track that crosses itself (def.cross) finds where, then lifts
// the later pass and lowers the earlier one with smooth ramps until there is
// `clear` metres between them; the lifted samples near the crossing are the
// bridge span. A tunnel (def.tunnel) runs between the samples nearest two
// points, and the road dips `dip` metres into the ground through it.
function shapeLevels(def, T) {
  const n = T.n, wr = i => ((i % n) + n) % n, apart = i => { i = wr(i); return Math.min(i, n - i); };
  const bump = (c, amount, reach) => {
    const L = reach / T.seg;
    for (let k = -Math.ceil(L); k <= Math.ceil(L); k++) { const t = Math.abs(k) / L; if (t < 1) T.H[wr(c + k)] += amount * 0.5 * (1 + Math.cos(Math.PI * t)); }
  };
  // a volcano (12-05): the road inside the crater runs level, just above the lava, so you can see it
  // all round; it eases back to the hills over 90 m outside (before the crossings get their clearance)
  if (def.volcano) {
    const sc = def.scale || 1, v = def.volcano, inside = new Uint8Array(n);
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) if (Math.hypot(T.PX[i] - v.at[0] * sc, T.PZ[i] - v.at[1] * sc) < v.r * sc + 10) { inside[i] = 1; sum += T.H[i]; cnt++; }
    if (cnt) {
      const target = sum / cnt, gap = new Float32Array(n).fill(1e9);
      for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
        const k = i % n, a = (k + n - 1) % n;
        gap[k] = inside[k] ? 0 : Math.min(gap[k], gap[a] + 1);
        const r = (n - 1 - k + n) % n, b = (r + 1) % n;
        gap[r] = inside[r] ? 0 : Math.min(gap[r], gap[b] + 1);
      }
      const ramp = 90 / T.seg;
      for (let i = 0; i < n; i++) { const f = smooth01(1 - gap[i] / ramp); T.H[i] = lerp(T.H[i], target, f); }
    }
  }
  // crossings (12-05: a track may cross itself more than once). Each one gets its own bridge id in T.BR
  // (1, 2, ...). With `at` (a point near the crossing, before scale) only samples within 60 m of it count.
  const crossList = def.crosses || (def.cross ? [def.cross] : []);
  T.crosses = [];
  crossList.forEach((cx, ci) => {
    const sc = def.scale || 1, near = i => !cx.at || (T.PX[i] - cx.at[0] * sc) ** 2 + (T.PZ[i] - cx.at[1] * sc) ** 2 < 3600;
    let best = 1e18, bi = 0, bj = 0;
    for (let i = 0; i < n; i++) { if (!near(i)) continue; for (let j = i + 1; j < n; j++) {
      if (!near(j) || apart(j - i) < (cx.gap ? cx.gap / T.seg : n / 6)) continue;
      if (T.crosses.some(e => (apart(i - e.lo) < 40 && apart(j - e.up) < 40) || (apart(i - e.up) < 40 && apart(j - e.lo) < 40))) continue;   // already found
      const d = (T.PX[i] - T.PX[j]) ** 2 + (T.PZ[i] - T.PZ[j]) ** 2;
      if (d < best) { best = d; bi = i; bj = j; }
    } }
    const up = cx.over === 'first' ? bi : bj, lo = up === bi ? bj : bi;
    const extra = (cx.clear || 10) - (T.H[up] - T.H[lo]);
    if (extra > 0) { bump(up, extra * 0.6, cx.ramp || 150); bump(lo, -extra * 0.4, cx.ramp || 150); }
    // a span that runs into another crossing's span joins it: one long bridge (a viaduct) over both roads
    const span = Math.round((cx.span || 50) / T.seg);
    let id = ci + 1;
    for (let k = -span; k <= span; k++) { const b = T.BR[wr(up + k)]; if (b && b !== 9) id = b; }
    for (let k = -span; k <= span; k++) T.BR[wr(up + k)] = id;
    T.crosses.push({ up, lo, id });
  });
  T.cross = T.crosses[0];
  if (def.tunnel) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(def.tunnel.from), len = wr(near(def.tunnel.to) - t0);
    for (let s = 0; s <= len; s++) T.TUN[wr(t0 + s)] = 1;
    const dip = def.tunnel.dip || 0, ramp = Math.round(110 / T.seg);
    for (let s = -ramp; s <= len + ramp; s++) {
      const f = s < 0 ? 1 + s / ramp : s > len ? 1 - (s - len) / ramp : 1;
      T.H[wr(t0 + s)] -= dip * (0.5 - 0.5 * Math.cos(Math.PI * f));
    }
    T.tun = { t0, len };
  }
  const low = Math.min(...T.H), lift = def.lake ? 9 : 0;      // a lake needs room below the road for the water
  for (let i = 0; i < n; i++) T.H[i] += 0.5 + lift - low;
  // the volcano (12-08): its size and heights, and the road is a tunnel wherever the cone stands more
  // than 11 m over it (runs shorter than 6 samples are dropped)
  if (def.volcano) {
    const sc = def.scale || 1, v = def.volcano, x = v.at[0] * sc, z = v.at[1] * sc;
    let sum = 0, cnt = 0;
    for (let i = 0; i < n; i++) if (Math.hypot(T.PX[i] - x, T.PZ[i] - z) < v.r * sc) { sum += T.H[i]; cnt++; }
    const road = sum / Math.max(1, cnt);
    const V = T.volc = { x, z, r: v.r * sc, rim: v.rim * sc, R: v.R * sc, lava: road - 2, top: road + v.top, base: road - 16 };
    for (let i = 0; i < n; i++) {
      const q = Math.hypot(T.PX[i] - x, T.PZ[i] - z);
      if (q > V.r - 6 && q < V.R && !T.BR[i] && volcanoY(V, T.PX[i], T.PZ[i]) - T.H[i] > 11) T.TUN[i] = 1;
    }
    for (let i = 0; i < n; i++) if (T.TUN[i] && !T.TUN[wr(i - 1)]) {
      let L = 0; while (L < n && T.TUN[wr(i + L)]) L++;
      if (L < 6) for (let k = 0; k < L; k++) T.TUN[wr(i + k)] = 0;
    }
  }
  // A lake (12-05, Frostpeak): the road between two points crosses it on a bridge (bridge id 9);
  // the water sits 6 m under the lowest bit of that deck.
  if (def.lake && def.lake.shore) {
    // shoreline lake: every sample over the water (or within 6 m of it) is bridge, and the road is
    // flattened down to the lowest of those samples (cosine ramps over 120 m) so it runs low over the water
    const sc = def.scale || 1, shore = def.lake.shore.map(([x, z]) => [x * sc, z * sc]);
    const inside = new Uint8Array(n); let target = 1e9;
    for (let i = 0; i < n; i++) if (polyDist(shore, T.PX[i], T.PZ[i]) > -6) { inside[i] = 1; target = Math.min(target, T.H[i]); }
    const gap = new Float32Array(n).fill(1e9);
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
      const k = i % n, a = (k + n - 1) % n;
      gap[k] = inside[k] ? 0 : Math.min(gap[k], gap[a] + 1);
      const r = (n - 1 - k + n) % n, b = (r + 1) % n;
      gap[r] = inside[r] ? 0 : Math.min(gap[r], gap[b] + 1);
    }
    const ramp = Math.round(120 / T.seg);
    for (let i = 0; i < n; i++) {
      const w = gap[i] >= ramp ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * gap[i] / ramp);
      T.H[i] = lerp(T.H[i], target, w);
      if (inside[i]) T.BR[i] = 9;
    }
    T.lake = { shore, y: target - 2.6, ice: !!def.lake.ice };   // water just under the deck (was 5 m down; Joshua 12-11: see the lake from the bridges)
  } else if (def.lake) {
    const sc = def.scale || 1, near = ([x, z]) => {
      let b = 1e18, bi = 0;
      for (let i = 0; i < n; i++) { const d = (T.PX[i] - x * sc) ** 2 + (T.PZ[i] - z * sc) ** 2; if (d < b) { b = d; bi = i; } }
      return bi;
    };
    const t0 = near(def.lake.from), len = wr(near(def.lake.to) - t0);
    let lowDeck = 1e9;
    for (let s = 0; s <= len; s++) { T.BR[wr(t0 + s)] = 9; lowDeck = Math.min(lowDeck, T.H[wr(t0 + s)]); }
    T.lake = { t0, len, y: lowDeck - 6, ice: !!def.lake.ice };
  }
}
