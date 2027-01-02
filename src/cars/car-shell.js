// ---------------------------------------------------------------- car skin (12-24)
// Every car is one closed skin with its windows let into it. Before, the windows were plates and the
// wheel arches were tunnels laid over simple blocks, so glass floated, arches tore open where the
// bonnet was low, and parts flickered through each other. Now:
// - bodyShell: the body with round arches, closed dark wheel wells (deep enough for a turned wheel) and,
//   where a design has them, wings that rise out of the body over the wheels.
// - glazedCabin: the cabin with its panes cut into the paint and a thin rubber seal round each one,
//   so glass is always flush, on every car and from every angle.
// Side-view outlines are lists of [z, y], from the nose up over the roof and down the tail.
const ARCH_GAP = 0.06, ARCH_SKIN = 0.05, ARCH_LIP = 0.02;      // room round the tyre, bodywork over the arch, rounding of the arch edge
const SEAL = 0.018;                                            // width of the rubber round a window
// Cars squeezed under 4.5 m get their arches pre-stretched along z, so they are round again after the squeeze.
let ARCH_KZ = 1;
// ---- side-view lines
// a closed outline grown outwards by d (corners mitred, like the bevel of an extruded shape)
function growLine(pts, d) {
  const n = pts.length, out = pts.map(([z, y], i) => { const [z1, y1] = pts[(i + 1) % n], l = Math.hypot(z1 - z, y1 - y) || 1; return [(y1 - y) / l, (z - z1) / l]; });
  return pts.map(([z, y], i) => {
    const a = out[(i + n - 1) % n], b = out[i], k = d / Math.max(0.01, 1 + a[0] * b[0] + a[1] * b[1]);
    const mz = (a[0] + b[0]) * k, my = (a[1] + b[1]) * k, cut = Math.min(1, Math.abs(d) * Math.SQRT2 / (Math.hypot(mz, my) || 1));
    return [z + mz * cut, y + my * cut];
  });
}
// the same inwards; a corner too tight for it closes to a point instead of turning inside out
function shrinkLine(pts, d) {
  const n = pts.length, q = growLine(pts, -d), at = i => ((i % n) + n) % n;
  const flips = i => { const a = at(i), b = at(i + 1); return (q[b][0] - q[a][0]) * (pts[b][0] - pts[a][0]) + (q[b][1] - q[a][1]) * (pts[b][1] - pts[a][1]) < -1e-10; };
  for (let pass = 0; pass < 12; pass++) {
    let i = 0;
    while (i < n && !flips(i)) i++;
    if (i === n) break;
    let s = i, e = i + 1;
    while (e - s < n - 3 && flips(e)) e++;
    while (e - s < n - 3 && flips(s - 1)) s--;
    for (let grow = 0; grow < 6; grow++) {            // where the edges on both sides of the corner meet
      const a = q[at(s - 1)], b = q[at(e + 1)], uz = pts[at(s)][0] - pts[at(s - 1)][0], uy = pts[at(s)][1] - pts[at(s - 1)][1], vz = pts[at(e)][0] - pts[at(e + 1)][0], vy = pts[at(e)][1] - pts[at(e + 1)][1];
      const den = uz * vy - uy * vz, t = den ? ((b[0] - a[0]) * vy - (b[1] - a[1]) * vz) / den : -1, w = den ? ((b[0] - a[0]) * uy - (b[1] - a[1]) * uz) / den : -1;
      if (t >= 0 && w >= 0) { for (let k = s; k <= e; k++) q[at(k)] = [a[0] + uz * t, a[1] + uy * t]; break; }
      if (t < 0) s--;
      if (w < 0) e++;
      if (e - s >= n - 3) break;
    }
  }
  return q;
}
// leave out points that lie on a straight run, so a flat face stays one face
function tidyLine(pts, closed) {
  const out = [];
  pts.forEach((p, i) => {
    const a = out.length ? out[out.length - 1] : closed ? pts[pts.length - 1] : null, b = pts[i + 1] || (closed ? pts[0] : null);
    if (a && Math.hypot(p[0] - a[0], p[1] - a[1]) < 1e-5) return;
    if (a && b) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, off = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l;
      if (Math.abs(off) < 1e-5 && (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1]) > 0) return;
    }
    out.push(p);
  });
  return out;
}
// round the corners of a closed outline; radius may be a function of the corner's number
function roundLine(pts, radius) {
  const n = pts.length;
  return pts.flatMap((p, i) => {
    const r = typeof radius === 'function' ? radius(i) : radius;
    if (!r) return [p];
    const to = q => { const t = Math.min(0.4, r / Math.hypot(q[0] - p[0], q[1] - p[1])); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
    const a = to(pts[(i + n - 1) % n]), b = to(pts[(i + 1) % n]);
    return [a, [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4], b];
  });
}
const lineArea = pts => pts.reduce((s, [z, y], i) => { const [z1, y1] = pts[(i + 1) % pts.length]; return s + z * y1 - z1 * y; }, 0) / 2;
// the height of an open line at z
function lineAt(pts, z) {
  for (let k = 0; k + 1 < pts.length; k++) {
    const [z0, y0] = pts[k], [z1, y1] = pts[k + 1];
    if (z0 !== z1 && (z - z0) * (z - z1) <= 0) return y0 + (y1 - y0) * (z - z0) / (z1 - z0);
  }
  return null;
}
// A wing on a body line: wherever `wing` rises out of the line, the line climbs over it and back down.
// Points of the body's own line carry their place on it (p.t); points on a wing carry none.
function climb(line, wing) {
  const hits = [];
  for (let j = 0; j + 1 < wing.length; j++) for (let i = 0; i + 1 < line.length; i++) {
    const [az, ay] = line[i], [bz, by] = line[i + 1], [cz, cy] = wing[j], [dz, dy] = wing[j + 1];
    const den = (bz - az) * (dy - cy) - (by - ay) * (dz - cz);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((cz - az) * (dy - cy) - (cy - ay) * (dz - cz)) / den, v = ((cz - az) * (by - ay) - (cy - ay) * (bz - az)) / den;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const p = [az + (bz - az) * u, ay + (by - ay) * u], t0 = line[i].t, t1 = line[i + 1].t;
    if (t0 !== undefined && t1 !== undefined) p.t = t0 + (t1 - t0) * u;
    p.cross = true;
    hits.push({ i, u, j, v, p });
  }
  hits.sort((a, b) => a.j + a.v - b.j - b.v);
  let out = line;
  for (let k = hits.length - hits.length % 2 - 2; k >= 0; k -= 2) {
    const a = hits[k], b = hits[k + 1];
    if (a.i + a.u > b.i + b.u) continue;
    out = out.slice(0, a.i + 1).concat([a.p], wing.slice(a.j + 1, b.j + 1).map(p => p.slice()), [b.p], out.slice(b.i + 1));
  }
  return out;
}
// ease the corner at point k of a line over the length d on both sides
function easeLine(line, k, d) {
  const walk = step => {
    let left = d, i = k;
    for (;;) {
      const p = line[i], q = line[i + step];
      if (!q || !line[i + 2 * step] || q.cross) { const e = p === line[k] && q ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p.slice(); if (e.t === undefined && p.t !== undefined && q && q.t !== undefined) e.t = p === line[k] ? (p.t + q.t) / 2 : p.t; return [i, e]; }
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l >= left) { const u = left / l, e = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; if (p.t !== undefined && q.t !== undefined) e.t = p.t + (q.t - p.t) * u; return [i, e]; }
      left -= l; i += step;
    }
  };
  const [i, a] = walk(-1), [j, b] = walk(1), x = line[k];
  let curve = [a, ...[0.25, 0.5, 0.75].map(s => [0, 1].map(q => a[q] * (1 - s) * (1 - s) + 2 * x[q] * s * (1 - s) + b[q] * s * s)), b];
  const old = line.slice(Math.max(0, i - 1), j + 2);
  if (old.every((p, n) => !n || p[0] < old[n - 1][0] - 1e-6)) {      // it never dips under the line it eases
    for (const p of curve) p[1] = Math.max(p[1], lineAt(old, p[0]) || 0);
    for (const p of old) if (p !== x && p[0] < a[0] && p[0] > b[0] && p[1] > lineAt(curve, p[0]) + 1e-6) curve = curve.concat([[p[0], p[1]]]).sort((p, q) => q[0] - p[0]);
  }
  return line.slice(0, i).concat(curve, line.slice(j + 1));
}
// ---- wheel wells
// The arch over a wheel, as points from the back of the opening over the top to the front.
const ARCH_N = 16;
function archLine(wz, R, r, y) {
  const a0 = Math.asin(clamp((y - R) / r, -1, 1)), out = [];
  for (let k = 0; k <= ARCH_N; k++) { const a = Math.PI - a0 + (2 * a0 - Math.PI) * k / ARCH_N; out.push([wz + r * ARCH_KZ * Math.cos(a), R + r * Math.sin(a)]); }
  return out;
}
// Take away the part of loose triangles that would show inside a wheel well (P.wells, set by bodyShell).
function outsideWells(P, pos) {
  if (!P.wells) return pos;
  const { room = 0 } = P.wells, out = [];      // room: how much higher the bodywork's curves lift the arch
  const zones = P.wells.zones.map(({ x, lines }) => ({ x, lines: room ? lines.map(l => l.map(([z, y]) => [z, y + room])) : lines }));
  const cut = (poly, d) => {                         // split a polygon by the sign of d(point): [outside, inside]
    const a = [], b = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length], dp = d(p), dq = d(q);
      (dp >= 0 ? a : b).push(p);
      if ((dp >= 0) !== (dq >= 0)) { const t = dp / (dp - dq), m = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t); a.push(m); b.push(m); }
    });
    return [a, b];
  };
  const add = poly => { for (let k = 1; k + 1 < poly.length; k++) out.push(...poly[0], ...poly[k], ...poly[k + 1]); };
  for (let i = 0; i < pos.length; i += 9) {
    let polys = [[pos.slice(i, i + 3), pos.slice(i + 3, i + 6), pos.slice(i + 6, i + 9)]];
    for (const { x, lines } of zones) for (const line of lines) for (const s of [-1, 1]) {
      const z0 = line[0][0], z1 = line[ARCH_N][0], y1 = Math.max(...line.map(p => p[1])), next = [];
      for (const poly of polys) {
        if (poly.every(p => p[0] * s <= x) || poly.every(p => p[2] <= z0) || poly.every(p => p[2] >= z1) || poly.every(p => p[1] >= y1)) { next.push(poly); continue; }
        let rest = poly, part;
        [part, rest] = cut(rest, p => x - p[0] * s);
        if (part.length > 2) next.push(part);
        for (let k = 0; k < ARCH_N && rest.length > 2; k++) {
          const [az, ay] = line[k], [bz, by] = line[k + 1], l = Math.hypot(bz - az, by - ay);
          [part, rest] = cut(rest, p => ((bz - az) * (p[1] - ay) - (by - ay) * (p[2] - az)) / l);
          if (part.length > 2) next.push(part);
        }
      }
      polys = next;
    }
    polys.forEach(add);
  }
  return out;
}
// Cut the wheel arches out of a closed outline, `more` further out than the arch (a panel's own bevel).
// The outline must cross an arch twice, or not at all.
function overArch(P, pts, more = 0) {
  if (!P.wells) return pts;
  const { R, r, wz: mid } = P.wells, q = r + more;
  for (const wz of [-mid, mid]) {
    const far = p => Math.hypot((p[0] - wz) / ARCH_KZ, p[1] - R) - q, n = pts.length;
    const start = pts.findIndex((p, i) => far(p) >= 0 && (far(pts[(i + 1) % n]) < 0 || far(pts[(i + n - 1) % n]) < 0));
    if (start < 0) continue;
    const seq = pts.slice(start).concat(pts.slice(0, start)), meet = (a, b) => { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2, p = [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]; if (far(p) >= 0) lo = m; else hi = m; } return [a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo]; };
    const ins = seq.findIndex(p => far(p) < 0), last = seq.length - 1 - seq.slice().reverse().findIndex(p => far(p) < 0);
    const a = meet(seq[(ins + n - 1) % n], seq[ins]), b = meet(seq[(last + 1) % n], seq[last]);
    const ang = p => { const t = Math.atan2(p[1] - R, (p[0] - wz) / ARCH_KZ); return t < -Math.PI / 2 ? t + 2 * Math.PI : t; }, A = ang(a), B = ang(b), steps = Math.max(1, Math.round(Math.abs(B - A) / Math.PI * ARCH_N)), arc = [];
    for (let k = 0; k <= steps; k++) { const t = A + (B - A) * k / steps; arc.push([wz + Math.cos(t) * q * ARCH_KZ, R + Math.sin(t) * q]); }
    pts = seq.slice(0, ins).concat(arc, seq.slice(last + 1));
  }
  return pts;
}
// A window: the outline of its rubber and of the glass inside it. Both keep straight, parallel sides, and every
// corner is an even curve: tight where the outline really turns, long and soft where it only bends a little.
function paneOf(pts, round) {
  const line = lineArea(pts) < 0 ? pts.slice().reverse() : pts, n = line.length;
  const sides = i => {
    const p = line[i], a = line[(i + n - 1) % n], b = line[(i + 1) % n], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]);
    return [[(p[1] - a[1]) / u, (a[0] - p[0]) / u], [(b[1] - p[1]) / v, (p[0] - b[0]) / v]];
  };
  const move = d => line.map((p, i) => {            // where the two sides of a corner meet after both move out by d
    const [m, q] = sides(i), k = d / (1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * k, p[1] + (m[1] + q[1]) * k];
  });
  const soft = l => l.flatMap((p, i) => {
    const [m, q] = sides(i), reach = m[0] * q[0] + m[1] * q[1] > 0.6 ? round * 4 : round;
    const to = c => { const t = Math.min(0.45, reach / Math.hypot(c[0] - p[0], c[1] - p[1])); return [p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t]; };
    const a = to(l[(i + n - 1) % n]), b = to(l[(i + 1) % n]);
    return Array.from({ length: 7 }, (_, k) => { const s = k / 6; return [0, 1].map(d => a[d] * (1 - s) * (1 - s) + 2 * p[d] * s * (1 - s) + b[d] * s * s); });
  });
  return { rim: soft(move(SEAL / 2)), pane: soft(move(-SEAL / 2)) };
}
// ---- the skin itself: loose triangles by material, each turned to face the way `ref` points
function skinMaker() {
  const soup = { paint: [], glass: [], seal: [], dark: [] };
  function tri(kind, a, b, c, ref) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-18) return;            // (thin slivers stay: the shading counts them)
    if (nx * ref[0] + ny * ref[1] + nz * ref[2] < 0) soup[kind].push(...a, ...c, ...b); else soup[kind].push(...a, ...b, ...c);
  }
  // four corners, folded along the shorter diagonal so the shine on a curved strip has no teeth
  const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const quad = (kind, a, b, c, d, ref) => { if (far(b, d) < far(a, c) - 1e-9) [a, b, c, d] = [b, c, d, a]; tri(kind, a, b, c, ref); tri(kind, a, c, d, ref); };
  // a flat face, with windows in it. at(u, v): where a point of the face is on the car
  function face(loop, panes, at, ref, kind = 'paint') {
    const v2 = l => l.map(([u, v]) => new THREE.Vector2(u, v));
    const fill = (k, line, holes) => {
      const all = [].concat(line, ...holes);
      for (const [i, j, l] of THREE.ShapeUtils.triangulateShape(v2(line), holes.map(v2))) tri(k, at(...all[i]), at(...all[j]), at(...all[l]), ref);
    };
    fill(kind, loop, panes.map(p => p.rim));
    for (const { rim, pane } of panes) {
      rim.forEach((a, i) => { const j = (i + 1) % rim.length; quad('seal', at(...a), at(...rim[j]), at(...pane[j]), at(...pane[i]), ref); });
      fill('glass', pane, []);
    }
  }
  // the rounded edge between a side face (line `inside` at x = half) and the skin across the car
  // (line `outside`, `bevel` further in)
  function edge(inside, outside, half, bevel, steps, skip) {
    const ring = k => { const t = k / steps * Math.PI / 2, s = Math.sin(t); return [half - bevel + bevel * Math.cos(t), inside.map(([z, y], i) => [z + (outside[i][0] - z) * s, y + (outside[i][1] - y) * s])]; };
    for (let k = 0; k < steps; k++) {
      const [xa, A] = ring(k), [xb, B] = ring(k + 1);
      for (let i = 0; i < A.length; i++) {
        if (skip && skip(i)) continue;
        const j = (i + 1) % A.length, nz = outside[j][1] - outside[i][1], ny = outside[i][0] - outside[j][0], l = Math.hypot(nz, ny) || 1;
        for (const s of [-1, 1]) quad('paint', [s * xa, A[i][1], A[i][0]], [s * xb, B[i][1], B[i][0]], [s * xb, B[j][1], B[j][0]], [s * xa, A[j][1], A[j][0]], [s, ny / l, nz / l]);
      }
    }
  }
  const make = list => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; };
  function done(P, soften, trimmed) {
    const geo = list => { const g = make(trimmed ? outsideWells(P, list) : list); g.skin = true; g.cabin = !!trimmed; return g; };
    const paint = geo(soup.paint);
    P.paint.push(soften ? soften(paint, true) : paint);
    (P.shell = P.shell || []).push(paint);
    if (soup.glass.length) P.glass.push(geo(soup.glass));
    if (soup.seal.length) P.detail.push([geo(soup.seal), COL.grille]);
    if (soup.dark.length) P.detail.push([geo(soup.dark), COL.grille]);
  }
  return { tri, quad, face, edge, done, geo: kind => make(soup[kind]) };
}
// Windows in the skin that runs across the car (windscreen, rear glass, roof glass). Each is written as
// [z1, y1, z2, y2, width], and goes into the flat part of the line it lies on.
// deck(z): the bodywork in front of or behind the cabin; the glass starts where the two meet.
function overPanes(line, over, hw, deck) {
  const at = new Map();
  for (const [z1, y1, z2, y2, width] of over || []) {
    const mz = (z1 + z2) / 2, my = (y1 + y2) / 2;
    let best = -1, dist = 9;
    for (let i = 0; i < line.length - 1; i++) {
      const [za, ya] = line[i], [zb, yb] = line[i + 1], l = Math.hypot(zb - za, yb - ya);
      if (l < 0.2) continue;
      const t = clamp(((mz - za) * (zb - za) + (my - ya) * (yb - ya)) / (l * l), 0, 1), d = Math.hypot(za + (zb - za) * t - mz, ya + (yb - ya) * t - my);
      if (d < dist) { dist = d; best = i; }
    }
    const [za, ya] = line[best], [zb, yb] = line[best + 1], l = Math.hypot(zb - za, yb - ya), ez = (zb - za) / l, ey = (yb - ya) / l;
    const along = [(z1 - za) * ez + (y1 - ya) * ey, (z2 - za) * ez + (y2 - ya) * ey].sort((p, q) => p - q);
    let lo = Math.max(along[0], SEAL / 2 + 0.004), hi = Math.min(along[1], l - SEAL / 2 - 0.004);
    if (deck) {                                     // the part of the face that shows above the deck
      const shows = v => { const y = deck(za + ez * v); return y == null || ya + ey * v > y; };
      while (lo < hi && !shows(lo)) lo += 0.002;
      while (hi > lo && !shows(hi)) hi -= 0.002;
      if (lo > along[0] + 0.003) lo += SEAL * 0.35;
      if (hi < along[1] - 0.003) hi -= SEAL * 0.35;
    }
    const w = Math.min(width / 2, hw - SEAL / 2 - 0.004);
    if (!at.has(best)) at.set(best, []);
    at.get(best).push(paneOf([[-w, lo], [w, lo], [w, hi], [-w, hi]], 0.035));
  }
  return at;
}
// one strip of skin across the car between two points of the line, from x0 to x1, with its windows
function skinAcross(skin, p, q, x0, x1, panes) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (l < 1e-6) return;
  const ez = (q[0] - p[0]) / l, ey = (q[1] - p[1]) / l, ref = [0, -ez, ey];
  if (panes) skin.face([[x0, 0], [x1, 0], [x1, l], [x0, l]], panes, (u, v) => v === l ? [u, q[1], q[0]] : [u, p[1] + ey * v, p[0] + ez * v], ref);
  else skin.quad('paint', [x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], ref);
}
// The main body: its side view over the full width, with wheel arches. R is the wheel, archR the arch.
// A design can set, before it calls this:
// - P.wings: side-view lines of raised bodywork along both sides (wheel pods, fender ridges, box flares,
//   a lorry's bed), each starting and ending inside the body; P.wingX: how far out from the middle they start.
// - P.edge: the rounding of a winged body's long outer edges; P.archSkin: how high a low car's wings stand
//   over the wheel arch.
// - P.panes = { side, over }: windows cut straight into the body (the Scorpion, whose cabin is part of it).
// Where the bonnet or deck is lower than the arch (low-nosed supercars) a wing rises over each wheel by
// itself. Joshua (12-12): rounded in the side view only, crisp across the car.
function bodyShell(P, top, y0, WZ, archR, R, width, bevel) {
  const b = bevel || 0, half = width / 2, skin = skinMaker(), kz = ARCH_KZ, bend = (l, n = P.smooth) => tidyLine(n ? smoothLine(l, n) : l);
  top = bend(top);
  const hull = [[top[0][0], y0], ...top, [top[top.length - 1][0], y0]], grown = growLine(hull, b), deck = grown.slice(1, -1);
  const arch = (z, r) => Math.max(...[-WZ, WZ].map(wz => { const d = (z - wz) / (r * kz); return Math.abs(d) < 1 ? R + r * Math.sqrt(1 - d * d) : -9; }));
  const overWheels = fn => { let m = 9; for (const wz of [-WZ, WZ]) for (let k = -20; k <= 20; k++) m = Math.min(m, fn(wz + k / 20 * 0.99 * (R + 0.08) * kz)); return m; };
  let lip = Math.max(archR, R + ARCH_GAP);
  P.wings = (P.wings || []).map(l => bend(l, l.length > 8 ? 1 : P.smooth));      // a line written point by point is nearly smooth already
  const low = overWheels(z => lineAt(deck, z) - arch(z, lip)) < ARCH_SKIN, wings = P.wings.slice();
  if (low) for (const wz of [WZ, -WZ]) {
    const r = lip + (P.archSkin || ARCH_SKIN);
    wings.unshift(Array.from({ length: 19 }, (_, k) => { const a = Math.PI * k / 18; return [wz + r * kz * Math.cos(a), R + r * Math.sin(a)]; }));
  }
  let side = grown, sideIn = hull, round = b, steps = 2, archIn = lip + Math.min(b, ARCH_LIP);
  if (wings.length) {
    side = grown.map((p, i) => { const q = p.slice(); q.t = i; return q; });
    for (const w of wings) side = climb(side, w);
    for (let k = side.length - 2; k > 0; k--) if (side[k].cross) side = easeLine(side, k, P.ease || 0.06);
    round = P.edge || 0.01; steps = round > 0.02 ? 2 : 1; archIn = lip + Math.min(round, ARCH_LIP);
    sideIn = shrinkLine(side, round);
  } else {
    // the rounded arch edge must stay under the bonnet line on the side face
    const room = overWheels(z => lineAt(hull.slice(1, -1), z) - arch(z, archIn));
    if (room < 0.006) { lip = Math.max(R + 0.045, lip - (0.006 - room)); archIn = lip + Math.min(b, ARCH_LIP); }
  }
  // a closed side outline: tail, floor, rear arch, floor, front arch, floor, nose, then over the top
  const N = ARCH_N, closed = (h, r) => [h[h.length - 1], ...archLine(-WZ, R, r, h[0][1]), ...archLine(WZ, R, r, h[0][1]), ...h.slice(0, -1)];
  const outside = closed(side, lip), inside = closed(sideIn, archIn);
  const panes = P.panes || {}, sidePanes = (panes.side || []).map(p => paneOf(p, 0.035));
  for (const s of [-1, 1]) skin.face(inside, sidePanes, (z, y) => [s * half, y, z], [s, 0, 0]);
  skin.edge(inside, outside, half, round, steps);
  // across the car: nose, bonnet, deck and tail
  const hw = half - round, first = 2 * (N + 1) + 1, tyreIn = P.wheel.x - 0.1 - P.wheel.w / 2, xi = P.wingX || tyreIn - 0.06;
  if (wings.length) {
    const runs = [];
    for (let k = 0; k < side.length; k++) if (side[k].t !== undefined && side[k + 1] && side[k + 1].t === undefined) {
      let e = k + 1; while (side[e].t === undefined) e++;
      runs.push([k, e]); k = e - 1;
    }
    // the body's own line, across the whole car, or only between the wings where there are any (a touch under
    // their inner edge). Its points are the same with or without wings, so their shading stays off the bonnet.
    const lap = xi + 0.004, beside = i => runs.some(([k, e]) => side[k].t < i + 1 - 1e-9 && side[e].t > i + 1e-9);
    for (let i = 0; i + 1 < grown.length; i++) {
      const p = grown[i], q = grown[i + 1];
      if (beside(i)) { skinAcross(skin, p, q, -lap, lap); continue; }
      const across = next => beside(next) ? [-hw, -lap, -xi, xi, lap, hw] : [-hw, -xi, xi, hw];      // meets the strips of the next stretch point by point
      const A = across(i - 1), B = across(i + 1), ref = [0, p[0] - q[0], q[1] - p[1]], a = x => [x, p[1], p[0]], b = x => [x, q[1], q[0]];
      for (let j = 0, k = 0; j + 1 < A.length || k + 1 < B.length;) {
        if (k + 1 === B.length || (j + 1 < A.length && A[j + 1] - B[k] < B[k + 1] - A[j] - 1e-9)) skin.tri('paint', a(A[j]), a(A[++j]), b(B[k]), ref);
        else skin.tri('paint', a(A[j]), b(B[k + 1]), b(B[k++]), ref);
      }
    }
    // and the flat bits outside a wing's ends
    for (let k = 0; k + 1 < side.length; k++) {
      const p = side[k], q = side[k + 1];
      if (p.t === undefined || q.t === undefined || !beside(Math.floor(p.t + 1e-9))) continue;
      for (const s of [-1, 1]) skinAcross(skin, p, q, s * xi, s * hw);
    }
    for (const [k, e] of runs) {
      // the wing's top, a small rounding along its inner edge, and the wall down to the body
      const run = side.slice(k, e + 1), foot = grown.filter((p, i) => i > run[0].t + 1e-9 && i < run[run.length - 1].t - 1e-9);
      const base = [run[0], ...foot, run[run.length - 1]], off = p => Math.min(...base.slice(1).map((q, i) => {
        const a = base[i], l = (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2 || 1, u = clamp(((p[0] - a[0]) * (q[0] - a[0]) + (p[1] - a[1]) * (q[1] - a[1])) / l, 0, 1);
        return Math.hypot(a[0] + (q[0] - a[0]) * u - p[0], a[1] + (q[1] - a[1]) * u - p[1]);
      }));
      // a low hump swells out of the bonnet in a soft curve; anything taller gets a wall
      const rise = p => { const y = lineAt(base, p[0]); return y == null ? 0 : Math.max(0, p[1] - y); };
      if (Math.max(...run.map(rise)) < 0.062 && run.every((p, i) => !i || p[0] < run[i - 1][0] - 1e-6)) {
        const bow = (p, q) => p && q ? Math.max(0, ...foot.filter(f => f[0] < p[0] && f[0] > q[0]).map(f => f[1] - lineAt([[p[0], p[1] - rise(p)], [q[0], q[1] - rise(q)]], f[0]))) : 0;
        const row = run.map((p, i) => {
          const o = rise(p), w = Math.min(0.11, o * 2.2), y = p[1] - o + Math.min(o, 0.0003 + Math.max(bow(run[i - 1], p), bow(p, run[i + 1])));
          return [[xi - w - Math.min(0.02, o * 2), y], [xi - w, y], ...[1, 2, 3, 4, 5].map(k => { const t = k / 6; return [xi - w * (1 - t), p[1] - o + o * t * t * (3 - 2 * t)]; }), [xi, p[1]], [hw, p[1]]];
        });
        for (let i = 0; i + 1 < run.length; i++) {
          const p = run[i], q = run[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ref = [0, (p[0] - q[0]) / l, (q[1] - p[1]) / l], A = row[i], B = row[i + 1];
          for (const s of [-1, 1]) for (let j = 0; j + 1 < A.length; j++)
            skin.quad('paint', [s * A[j][0], A[j][1], p[0]], [s * A[j + 1][0], A[j + 1][1], p[0]], [s * B[j + 1][0], B[j + 1][1], q[0]], [s * B[j][0], B[j][1], q[0]], ref);
        }
        continue;
      }
      const c = run.map(p => Math.min(0.016, off(p) * 0.4));
      const wall = run.map((p, i) => {
        const a = run[Math.max(0, i - 1)], q = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1;
        return [p[0] - (q[1] - a[1]) / l * c[i], p[1] + (q[0] - a[0]) / l * c[i]];
      });
      for (const s of [-1, 1]) {
        for (let i = 0; i + 1 < run.length; i++) {
          const p = run[i], q = run[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, ref = [0, (p[0] - q[0]) / l, (q[1] - p[1]) / l], X = [xi + c[i], xi + c[i + 1]];
          skin.quad('paint', [s * X[0], p[1], p[0]], [s * hw, p[1], p[0]], [s * hw, q[1], q[0]], [s * X[1], q[1], q[0]], ref);
          skin.quad('paint', [s * xi, wall[i][1], wall[i][0]], [s * X[0], p[1], p[0]], [s * X[1], q[1], q[0]], [s * xi, wall[i + 1][1], wall[i + 1][0]], [-s, ref[1], ref[2]]);
        }
        skin.face(tidyLine(wall.concat(foot.slice().reverse()), true), [], (z, y) => [s * xi, y, z], [-s, 0, 0]);
      }
    }
  } else {
    const ring = outside.slice(first).concat([outside[0]]), over = overPanes(ring, panes.over, hw);
    for (let i = 0; i + 1 < ring.length; i++) skinAcross(skin, ring[i], ring[i + 1], -hw, hw, over.get(i));
  }
  // dark, closed wheel wells and a plain floor between them, so no daylight shows through the car
  const deep = tyreIn + P.wheel.w * 0.043 - R * 0.408 - 0.015, xm = low ? xi + 0.005 : deep, floor = outside[0][1], down = [0, -1, 0];
  const flat = (za, zb, x) => skin.quad('dark', [-x, floor, za], [x, floor, za], [x, floor, zb], [-x, floor, zb], down);
  flat(outside[0][0], outside[1][0], hw); flat(outside[N + 1][0], outside[N + 2][0], hw); flat(outside[2 * N + 2][0], outside[first][0], hw);
  const zones = [{ x: xm, lines: [] }];
  if (low) zones.push({ x: deep, lines: [] });
  P.wells = { wz: WZ, R, r: lip, floor, zones };
  [-WZ, WZ].forEach((wz, w) => {
    const line = outside.slice(1 + w * (N + 1), 1 + (w + 1) * (N + 1));
    flat(line[0][0], line[N][0], deep);
    // under a low bonnet the inner half of the well stays below it
    const under = low ? line.map(([z, y]) => [z, Math.min(y, lineAt(deck, z) - 0.03)]) : line;
    zones[0].lines.push(line);
    if (low) zones[1].lines.push(under);
    for (const s of [-1, 1]) {
      const tube = (l, xa, xb) => { for (let k = 0; k < N; k++) skin.quad('dark', [s * xa, l[k][1], l[k][0]], [s * xb, l[k][1], l[k][0]], [s * xb, l[k + 1][1], l[k + 1][0]], [s * xa, l[k + 1][1], l[k + 1][0]], [0, R - (l[k][1] + l[k + 1][1]) / 2, wz - (l[k][0] + l[k + 1][0]) / 2]); };
      tube(line, hw, xm);
      if (low) {
        for (let k = 0; k < N; k++) skin.quad('dark', [s * xm, line[k][1], line[k][0]], [s * xm, line[k + 1][1], line[k + 1][0]], [s * xm, under[k + 1][1], under[k + 1][0]], [s * xm, under[k][1], under[k][0]], [s, 0, 0]);
        tube(under, xm, deep);
      }
      for (let k = 1; k < N; k++) skin.tri('dark', [s * deep, under[0][1], under[0][0]], [s * deep, under[k][1], under[k][0]], [s * deep, under[k + 1][1], under[k + 1][0]], [s, 0, 0]);
    }
  });
  P.line = deck; P.side = side.map(p => [p[0], p[1]]);
  P.deck = z => lineAt(deck, z);
  P.sideX = half;
  skin.done(P);
}
// A cabin with its windows let into it.
//   roof: its side view, from the foot of the windscreen over the top to the foot of the rear window
//   side: outlines of the side windows; over: windscreen, rear and roof glass (see overPanes)
function glazedCabin(P, roof, width, bevel, round, side, over, soften) {
  const skin = skinMaker(), half = width / 2, hw = half - bevel, n = roof.length;
  let pts = roof.map(p => p.slice());
  // run the windscreen and the rear slope on under the bodywork, so their feet are never seen
  const sink = (from, foot) => {
    const dz = foot[0] - from[0], dy = foot[1] - from[1], l = Math.hypot(dz, dy), nz = Math.abs(dy) / l * Math.sign(dz), ny = Math.abs(dz) / l;
    for (let t = 0; t < 0.45; t += 0.01) {
      const z = foot[0] + dz / l * t, y = foot[1] + dy / l * t, d = P.deck(z + nz * bevel);
      if (d == null) return null;
      if (y + ny * bevel < d - 0.03) return [z, y];
    }
    return null;
  };
  const sunk = new Set();
  if (P.deck) {
    const a = sink(pts[1], pts[0]);
    if (a) { pts[0] = a; sunk.add(0); }
    let k = n - 1;                                  // the last sloping edge; anything after it is the wall under it
    while (k > 1 && !(pts[k - 1][0] - pts[k][0] > 0.15)) k--;
    const c = sink(pts[k - 1], pts[k]);
    if (c) { pts = pts.slice(0, k).concat([c, [c[0], Math.min(c[1] - 0.05, pts[n - 1][1])]]); sunk.add(k); sunk.add(k + 1); }
  }
  const inside = tidyLine(roundLine(pts, i => sunk.has(i) ? 0 : round), true), outside = growLine(inside, bevel);
  const panes = (side || []).map(p => paneOf(p, 0.04)), last = inside.length - 1;
  for (const s of [-1, 1]) skin.face(inside, panes, (z, y) => [s * half, y, z], [s, 0, 0]);
  skin.edge(inside, outside, half, bevel, 2, i => i === last);
  const glass = overPanes(outside, over, hw, P.deck);
  for (let i = 0; i < last; i++) skinAcross(skin, outside[i], outside[i + 1], -hw, hw, glass.get(i));
  skin.done(P, soften, true);
  P.cabinX = half;
}

// Cross sections of the body in metres. Belt height, front and rear flare,
// crest over each axle, door scallop depth, roof taper, corner radius effect
// and skirt drop. The Pegasus has its own loft and the Oasis an open frame.
const BODY_FORM = {
  minos:    [.84, .040, .034, .052, .000, .024, .155, .085, .065],
  kuruma:   [.84, .012, .030, .034, .040, .040, .088, .036, .052],
  raijin:   [.90, .020, .032, .032, .044, .040, .144, .145, .067],
  mallardo: [.80, .014, .030, .044, .046, .050, .054, .124, .058],
  zeno:     [.82, .008, .016, .016, .046, .044, .091, .102, .044],
  donza:    [.83, .000, .006, .060, .046, .055, .076, .125, .052],
  volta:    [.79, .006, .020, .040, .052, .056, .038, .098, .045],
  dune:     [1.2, .026, .032, .018, .012, .016, .078, .067, .012],
  rally:    [1.0, .026, .036, .034, .034, .034, .112, .108, .022],
  scorpion: [1.2, .032, .038, .028, .020, .022, .086, .076, .018],
  buck:     [.92, .020, .030, .020, .050, .042, .142, .078, .059],
  gt:       [.95, .006, .018, .032, .050, .042, .139, .094, .060],
  eagle:    [.84, .004, .014, .022, .032, .050, .101, .067, .012],
  rocket:   [.76, .000, .006, .040, .042, .056, .082, .099, .018],
  dyna:     [1.0, .084, .083, .042, .016, .045, .125, .101, .042],
  watta:    [.94, .026, .034, .026, .018, .030, .161, .125, .028],
  ampera:   [.89, .022, .040, .042, .040, .046, .175, .140, .066],
  omega:    [.79, .000, .018, .026, .041, .054, .066, .056, .032]
};

function coachwork(P, id, ease) {
  const [belt, front, rear, hood, tail, inset, taper, corner, drop] = BODY_FORM[id];
  const axle = P.wheel.z, height = belt > .98 ? .69 : .46;
  const utility = ['dyna', 'dune', 'scorpion'].includes(id);
  const wedge = ['mallardo', 'donza', 'volta', 'zeno', 'omega', 'rocket'].includes(id);
  const rake = utility ? .035 : wedge ? .09 : .055;
  const bell = t => Math.exp(-t * t);
  // a tall windscreen (Joshua 12-31): these fenders only rise ahead of its foot, from this far forward
  const foot = { ampera: .85, rocket: .85, watta: .85, volta: 1.05, kuruma: .75, raijin: .85 }[id], cowl = z => foot ? ease((z - foot) / .35) : 1;
  // full sides (Joshua 01-02): this much wider, and level, from the front door edge to the rear bumper, so they never look caved in
  const full = { watta: .036, ampera: .036, minos: .034, kuruma: .034, raijin: .036, mallardo: .032, zeno: .014, donza: .008, volta: .024,
    buck: .036, gt: .024, eagle: .024, rocket: .018, dune: .034, rally: .038, scorpion: .038 }[id] || 0;
  // softly swelling sides (Joshua 01-02, no hourglass, very subtle): one smooth curve down the whole side, from the shoulder
  // to the sill, that ends this much wider; the nose and tail corners wrap inwards less on the same curve
  // [extra width, less wrap, height of the curve, how early it swells]
  const swell = { watta: [.026, .62, .66, 1.4], ampera: [.04, .8, .8, 1], minos: [.022, .6, .66, 1.4], kuruma: [.055, .8, .8, 1], raijin: [.03, .35, .7, 1.2],
    mallardo: [.06, .7, .8, 1], zeno: [.035, .5, .8, 1], donza: [.02, .1, .8, 1], volta: [.065, .6, .8, 1],
    buck: [.04, .7, .8, 1], gt: [.035, .6, .8, 1], eagle: [.045, .5, .8, 1], rocket: [.04, .4, .8, 1],
    dune: [.022, .5, .8, 1], rally: [.035, .6, .8, 1], scorpion: [.026, .5, .8, 2] }[id];
  // bumpers (Joshua 01-02): the Omega's carry the width of its fenders on to both ends
  // [extra width, less wrap]
  const ends = { omega: [.022, .5] }[id];
  // the Dyna's rear is 80% of the way back to the straight, boxy one it was drawn with (Joshua 01-02), from behind the doors on
  const plain = id === 'dyna' ? z => .8 * ease((-.25 - z) / .45) : null;
  const even = id === 'omega';      // straight fender tops and a flat face behind the headlights (Joshua 01-02)
  // the Minos's boot, above its tail lights, is straight across and up to its full width (Joshua 01-02)
  const boot = id === 'minos' ? (y, z) => .6 * ease((-1.5 - z) / .4) * ease((y - .785) / .03) * ease((1 - y) / .05) : null;
  return (x, y, z) => {
    const u = Math.abs(x), l = Math.abs(z), side = Math.sign(x);
    const low = swell ? 1 - (1 - clamp((belt - y) / swell[2], 0, 1)) ** swell[3] : 0;
    const fill = full && ease((axle - .2 - z) / .5);
    const frontHalf = z > 0, wing = bell((l - axle) / (frontHalf ? .53 : .61));
    const door = ease((axle - l) / (wedge ? .62 : .82));
    // Ease into the pillars without bending the middle of the windows.
    const t = clamp((y - belt + .055) / (height + .08), 0, 1);
    const roof = (t < .1 ? 5 * t * t : t > .9 ? .9 - 5 * (1 - t) ** 2 : t - .05) / .9;
    const flank = ease((u - .43) / .39);
    // A high shoulder and a rising hollow below it. Keep the lower edge
    // and the wheel openings proud of the door.
    const waist = belt - (utility ? .17 : .125) - (utility ? .012 : wedge ? .104 : .048) * z;
    const haunch = lerp(wing * (frontHalf ? front : rear), full, fill);
    const ridge = .019 * bell((y - waist) / .143) * (1 - .82 * wing) * (1 - fill) * (even ? door : 1);
    const scoop = inset * bell((y - (waist - .222)) / (utility ? .26 : .195)) * door * (1 - fill);
    const skirt = ease((.44 - y) / .2);
    const relief = haunch * (.88 + .12 * bell((y - waist) / .26)) + ridge - scoop + (swell ? swell[0] * low : .014 * skirt);
    // Raise the fender crowns while keeping the middle of the bonnet low.
    // Curve the ends in plan view, leaving the centre of the lamp panel flat.
    const crest = wing * (frontHalf ? hood * cowl(z) : tail) * ease((y - .39) / .39);
    const nose = ease((l - axle - .24) / .53);
    const out = ends ? ease((l - axle - .18) / .3) * flank * ends[0] : 0;
    const wrap = corner * (1 - (ends ? ends[1] : 0)) * (1 - .45 * fill * (id === 'raijin' ? 1 - roof : 1)) * (1 - (swell ? swell[1] * low : 0)) * nose * Math.max(0, even ? (u - .76) / .22 : (u - .31) / .66) ** 2;
    const cabin = roof * ease((axle + .54 - l) / .48);
    const archTop = even ? ease((u - .3) / .2) : ease((u - .345) / .394) - .45 * ease((u - .795) / .237);
    const X = x * (1 - taper * cabin) + side * (flank * relief * (1 - roof) + out - .48 * wrap);
    const Y = y + (crest * archTop - (even ? 0 : .022) * flank * flank * ease((y - .54) / .24)) * (1 - roof)
      - drop * ease((.55 - y) / .315);
    const Z = z - Math.sign(z) * wrap - rake * cabin * ease((z + .23) / .62);
    const back = plain ? plain(z) : boot ? boot(y, z) : 0;
    return back ? [boot ? X : lerp(X, x, back), lerp(Y, y, boot ? back / .6 : back), lerp(Z, z, back)] : [X, Y, Z];
  };
}

// The lamps and exhausts at both ends of a car, each as { geos, pipe }: a lamp with the bezel, rings and pop-up housing round it.
function lampGroups(P, parts) {
  const tips = new Set(P.tips.map(t => t.geo)), lights = new Set(P.light.map(l => l[0])), group = new Map();
  const size = g => g.boundingBox.getSize(new THREE.Vector3());
  const small = parts.filter(g => {
    const { min, max } = g.boundingBox, d = size(g);
    return min.x * max.x > 0 && Math.min(Math.abs(min.z), Math.abs(max.z)) > 1.25 && min.z * max.z > 0 && d.x < .75 && d.y < .6 && d.z < .6;
  });
  // how much of a's front view b covers, where the two also meet lengthwise
  const cover = (a, b) => {
    const p = a.boundingBox, q = b.boundingBox, side = (k, gap) => Math.min(p.max[k], q.max[k]) - Math.max(p.min[k], q.min[k]) + gap;
    return side('z', .03) < 0 || side('x', .004) < 0 || side('y', .004) < 0 ? 0 : Math.max(.001, side('x', 0) * side('y', 0) / (size(a).x * size(a).y));
  };
  const join = (a, b) => {
    const from = group.get(b), to = group.get(a);
    if (from !== to) for (const g of from.geos) { to.geos.push(g); group.set(g, to); }
  };
  const seeds = small.filter(g => lights.has(g) || tips.has(g));
  for (const g of small) group.set(g, { geos: [g] });
  for (const a of seeds) for (const b of small)
    if (a !== b && (lights.has(a) && lights.has(b) ? cover(a, b) : cover(a, b) > .5)) join(a, b);
  // and the small trim lying on any of those
  const inside = small.filter(g => !seeds.includes(g) && group.get(g).geos.length === 1);
  for (const a of inside) for (const b of small) if (a !== b && !inside.includes(b) && cover(a, b) > .6) { join(b, a); break; }
  const out = [...new Set(seeds.map(g => group.get(g)))];
  for (const g of out) g.pipe = g.geos.some(geo => tips.has(geo) && !lights.has(geo));         // an electric car's slot sits in its lamp
  return out;
}

// Shape the finished panels together so the glass, seals and trim follow the paint.
// Called once per design after length adjustments, before decals and exhaust anchors.
function sculptBody(P, id) {
  const straight = ['minos', 'raijin', 'scorpion', 'dyna', 'watta', 'ampera'].includes(id);
  const bounds = list => list.reduce((b, g) => b.union(g.boundingBox), new THREE.Box3());
  const body = bounds(P.paint), glass = bounds(P.glass);
  const sport = !['dune', 'rally', 'oasis', 'gt', 'buck'].includes(id);
  const radius = id === 'kuruma' ? .14 : id === 'omega' ? .2 : sport ? .52 : .38;
  const unit = t => clamp(t, 0, 1);
  const ease = t => { t = unit(t); return t * t * (3 - 2 * t); };
  const form = BODY_FORM[id] && coachwork(P, id, ease);
  function bend(x, y, z) {
    const p = straight ? [x, y, z] : base(x, y, z);
    return form ? form(...p) : p;
  }
  function base(x, y, z) {
    const u = Math.abs(x), length = Math.abs(z);
    if (id === 'drifter') {
      // Taper the glasshouse, keeping the roof flat at the antenna foot.
      const roof = ease((y - .805) / .43);
      return [x * (1 - .15 * roof * ease((.82 - u) / .065)), y, z];
    }
    // Leave just 10% of the horizontal bow across the window openings.
    const bow = glass.isEmpty() ? 1 : 1 - .9 * ease((y - glass.min.y + .26) / .23) *
      ease((glass.max.x + .19 - u) / .17) * ease((glass.max.z + .36 - z) / .32) * ease((z - glass.min.z + .36) / .32);
    if (id === 'buck') {
      const front = unit(z / 1.7);
      return [x * (1 + bow * front * .028 * Math.exp(-((y - .62) ** 2) / .085)),
        y - bow * front * .036 * x * x * unit((y - .42) * 2),
        z - front * (bow * .022 * x * x + .42 * Math.max(0, u - .53) ** 2)];
    }
    let weight = 1;
    switch (id) {
      case 'zeno': case 'mallardo': case 'rally': weight = .5; break;
      case 'oasis': weight = ease(z / 1.15); break;
      case 'dune': weight = ease(z / 1.15) * ease((1.34 - y) / .5); break;
      case 'donza': weight = ease((1.82 - length) / .64); break;
      case 'gt': case 'eagle': weight = 1 - unit((-z - .25) / .45) * unit((y - .51) / .24); break;
    }
    // the Omega's fenders are level across, so the bow stops at their inner edge (Joshua 01-02)
    const end = z > 0 ? body.max.z : -body.min.z, x2 = id === 'omega' ? Math.min(u, .5) ** 2 : x * x;
    const corner = .225 * Math.max(0, u + length - end - body.max.x + radius) ** 2 / radius;
    const roof = clamp(y - (sport ? .75 : .95), 0, .56) * unit(1.95 + z);
    const arch = Math.exp(-((length - 1.35) ** 2) / .24);
    const shoulder = (.046 + (['kuruma', 'mallardo', 'zeno', 'donza', 'volta', 'gt', 'eagle', 'rocket', 'dune', 'rally', 'scorpion'].includes(id) ? .008 : .048) * arch) * Math.max(0, 1 - ((y - .66) / .55) ** 2);
    const width = shoulder - (sport ? .33 : .19) * roof * roof - .023 * Math.max(0, length - 1.38) ** 2;
    let X = x + weight * (x * bow * width - Math.sign(x) * corner);
    let Y = y - weight * bow * .078 * x2 * unit((y - .39) * 2.2);
    let Z = z - weight * Math.sign(z) * (corner + bow * .043 * x2 * Math.max(0, length - 1.22));
    if (id === 'kuruma') Y += .05 * unit((.59 - y) / .295);
    if (id === 'zeno') {
      Y -= .1 * ease((y - .38) / .4) * ease((1.76 + z) / .85) * ease((1.2 - z) / .5) * ease((1.1 - y) / .28);
      Y += (y - Y) * ease((y - 1.05) / .08);
    }
    if (id === 'donza') {
      const t = .1 * ease((y - .58) / .22) * ease((.95 - u) / .21) * ease((1.85 + z) / .7) * ease((1.5 - z) / .6);
      X *= 1 + t; Y += (y - .74) * t; Z += z * t;
    }
    if (id === 'volta') Z -= .24 * ease((y - .55) / .24) * ease((.96 - u) / .23) * ease((1.57 + z) / 1.2) * ease((1.99 - z) / .62);
    return [X, Y, Z];
  }

  // Every window is a flat pane with straight edges (Joshua 12-31), so a cabin doesn't follow the curves of the body.
  // It only leans, narrows and slides evenly: across it x is scaled by a + b * y + c * z, and y and z move evenly too,
  // which keeps flat things flat. The numbers are the closest fit to where the curves would have put the glass,
  // so each car keeps its shape. P.flatCabin = [width at the belt, width at the roof] sets the lean by hand.
  const lean = P.flatCabin, panes = P.glass.filter(g => g.cabin || id === 'scorpion');
  const high = Math.max(...panes.map(g => g.boundingBox.max.y)), low = Math.min(...panes.map(g => g.boundingBox.min.y));
  let flat = null;
  if (lean) {
    const belt = BODY_FORM[id][0];
    flat = (x, y, z) => [x * (lean[0] + (lean[1] - lean[0]) * (y - belt) / (high - belt)), y, z];
  } else if (panes.length) {
    const seen = new Set(), rows = [];
    for (const { attributes: { position: a } } of panes) for (let i = 0; i < a.count; i++) {
      const v = [a.getX(i), a.getY(i), a.getZ(i)], key = v.map(q => q.toFixed(3)).join();
      if (!seen.has(key)) { seen.add(key); rows.push([v, bend(...v)]); }
    }
    // least squares for value = weight * (a + b * y + c * z)
    const fit = (weight, value) => {
      const m = new THREE.Matrix3(), e = m.elements.fill(0), r = new THREE.Vector3();
      for (const [v, w] of rows) {
        const k = weight(v), q = [k, k * v[1], k * v[2]], t = value(w);
        for (let i = 0; i < 9; i++) e[i] += q[i % 3] * q[i / 3 | 0];
        r.add(new THREE.Vector3(...q).multiplyScalar(t));
      }
      return r.applyMatrix3(m.invert());
    };
    const X = fit(v => v[0], w => w[0]), Y = fit(() => 1, w => w[1]), Z = fit(() => 1, w => w[2]);
    const at = (f, y, z) => f.x + f.y * y + f.z * z;
    flat = (x, y, z) => [x * at(X, y, z), at(Y, y, z), at(Z, y, z)];
  }
  // The Scorpion's windows are cut into its body: that is even from just under the glass up, and eases into the curves below.
  const upper = (x, y, z) => {
    const t = ease((y - low + .32) / .3), p = bend(x, y, z);
    return t ? flat(x, y, z).map((v, i) => p[i] + (v - p[i]) * t) : p;
  };
  const whole = id === 'scorpion' ? upper : bend;

  // Share transformed positions and normal matrices between adjoining triangles.
  let points, shaped;
  const curvedPoints = new Map(), flatPoints = new Map();
  function point(x, y, z) {
    const key = x + ',' + y + ',' + z;
    let p = points.get(key);
    if (!p) { p = { x, y, z, at: shaped(x, y, z) }; points.set(key, p); }
    return p;
  }
  const normal = new THREE.Vector3();
  function reshape(geo) {
    const even = flat && geo.cabin;
    points = even ? flatPoints : curvedPoints; shaped = even ? flat : whole;
    // Keep extra samples on curved panels. Short trim pieces need only
    // follow the surface, and subdivision of hidden faces adds no detail.
    const curved = form && (geo.skin || geo.seated || P.paint.includes(geo));
    const minEdge2 = geo.fine ? .0036 : !form ? .0324 : curved ? .0225 : .0529;
    const tolerance = geo.fine ? .0012 : !form ? .012 : curved ? .006 : .009;
    const { position, normal: normals } = (geo.index ? geo.toNonIndexed() : geo).attributes;
    const pos = [], nor = [];
    function emit({ p, n }) {
      const { x, y, z, at } = p;
      if (!p.matrix) {
        const dx = shaped(x + .001, y, z), dy = shaped(x, y + .001, z), dz = shaped(x, y, z + .001);
        p.matrix = new THREE.Matrix3().set(
          dx[0] - at[0], dy[0] - at[0], dz[0] - at[0],
          dx[1] - at[1], dy[1] - at[1], dz[1] - at[1],
          dx[2] - at[2], dy[2] - at[2], dz[2] - at[2]).invert().transpose();
      }
      normal.copy(n).applyMatrix3(p.matrix).normalize();
      pos.push(...at); nor.push(normal.x, normal.y, normal.z);
    }
    // Both faces sharing an edge use the same midpoint test. Keep tiny trim intact.
    const length2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2;
    function split(a, b, c, depth) {
      const p = a.p, q = b.p;
      const len2 = length2(p, q);
      if (len2 < minEdge2) return false;
      const m = point((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      if (len2 < (curved && Math.abs(m.x) > .68 && m.y > .31 ? .0841 : 1.44) && m.at.every((v, i) => Math.abs(v - (p.at[i] + q.at[i]) / 2) < tolerance)) return false;
      const mid = { p: m, n: a.n.clone().lerp(b.n, .5) };
      triangle(a, mid, c, depth + 1); triangle(mid, b, c, depth + 1);
      return true;
    }
    function triangle(a, b, c, depth = 0) {
      const ab = length2(a.p, b.p), bc = length2(b.p, c.p), ca = length2(c.p, a.p);
      if (bc > ab && bc >= ca) [a, b, c] = [b, c, a];
      else if (ca > ab) [a, b, c] = [c, a, b];
      if (depth < 14 && (split(a, b, c, depth) || split(b, c, a, depth) || split(c, a, b, depth))) return;
      emit(a); emit(b); emit(c);
    }
    const vertex = i => ({ p: point(position.getX(i), position.getY(i), position.getZ(i)), n: new THREE.Vector3().fromBufferAttribute(normals, i) });
    for (let i = 0; i < position.count; i += 3) triangle(vertex(i), vertex(i + 1), vertex(i + 2));
    geo.setIndex(null); geo.deleteAttribute('uv');
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.computeBoundingBox();
  }
  // Headlights, tail lights and exhausts keep the exact shape they were drawn in (Joshua 01-02): round stays round and
  // square stays square. Each lamp moves as one piece with its bezel, to where the curves put it, and only turns to face
  // the way the bodywork does there. Exhausts don't turn. Light bars across the middle of the car still follow its curves.
  const parts = [...P.paint, ...P.glass, ...P.detail, ...P.light].filter(part => form || !P.own.has(part)).map(part => Array.isArray(part) ? part[0] : part);
  const placed = new Set(lampGroups(P, parts).flatMap(({ geos, pipe }) => {
    const box = bounds(geos), mid = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(.5);
    const at = (i, j) => whole(mid.x + i * half.x, mid.y + j * half.y, mid.z), sum = new THREE.Vector3();
    const [left, right, down, up] = [at(-.8, 0), at(.8, 0), at(0, -.8), at(0, .8)];
    for (const q of [left, right, down, up]) sum.add(new THREE.Vector3(...q));
    const wide = right[0] - left[0], scale = pipe ? 1 : clamp(wide / (1.6 * half.x), .85, 1);
    const yaw = pipe ? 0 : clamp(Math.atan2(left[2] - right[2], wide), -.18, .18), pitch = pipe ? 0 : Math.atan2(up[2] - down[2], up[1] - down[1]);
    // no further out than the curves would have put its outer edge
    const x = sum.x / 4, edge = Math.abs(at(Math.sign(mid.x), 0)[0]), over = pipe ? 0 : Math.max(0, Math.abs(x) + scale * half.x - edge);
    const turn = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(pitch));
    for (const geo of geos) {
      if (geo.index) geo.copy(geo.toNonIndexed());
      geo.deleteAttribute('uv');
      geo.translate(-mid.x, -mid.y, -mid.z).scale(scale, scale, scale).applyMatrix4(turn).translate(x - Math.sign(x) * over, sum.y / 4, sum.z / 4);
      geo.computeBoundingBox();
    }
    return geos;
  }));
  for (const geo of parts) if (!placed.has(geo)) reshape(geo);
}

// Lights and logos are drawings on the bodywork, not blocks standing on it (Joshua 01-02). Once the body has its final
// shape, each light (with its bezel and rings) and each logo is pressed along the surface behind it: seen head on it
// keeps its outline, and every layer lies 5 mm above the one under it. Exhausts, pop-up housings and the
// separate spotlights (geo.pod) stay solid, and so does a deep housing (geo.solid) that carries a light.
const FLAT_LIFT = .005;
function flattenDrawings(P) {
  const parts = [...P.paint, ...P.detail.map(d => d[0]), ...P.light.map(l => l[0])], paint = new Set(P.paint), tips = new Set(P.tips.map(t => t.geo));
  parts.forEach(g => g.computeBoundingBox());
  const lights = new Set(P.light.map(l => l[0])), taken = new Set(), groups = [], pipes = new Set();
  const add = geos => { geos = geos.filter(g => !paint.has(g) && !taken.has(g) && !g.solid); geos.forEach(g => taken.add(g)); if (geos.length) groups.push(geos); };
  for (let { geos, pipe } of lampGroups(P, parts)) {
    geos = geos.filter(g => !g.logo);
    if (pipe) geos.forEach(g => pipes.add(g)); else if (!geos.some(g => g.pod)) add(geos); else geos.forEach(g => taken.add(g));
  }
  for (const g of lights) if (!g.pod && !g.logo) add([g]);
  for (const s of [-1, 1]) for (const kind of ['logo', 'plate']) add(parts.filter(g => g.logo === kind && g.boundingBox.max.z * s > 0));
  const v = () => new THREE.Vector3(), flat = new Set(groups.flat());
  const backing = parts.filter(g => !flat.has(g) && !pipes.has(g) && !taken.has(g));
  for (const geos of groups) {
    const box = geos.reduce((b, g) => b.union(g.boundingBox), new THREE.Box3()), mid = box.getCenter(v()), near = box.clone().expandByScalar(.16), tris = [];
    for (const g of backing) {
      if (!near.intersectsBox(g.boundingBox)) continue;
      const q = (g.index ? g.toNonIndexed() : g).attributes.position.array, { min, max } = near;
      const apart = (i, lo, hi) => Math.max(q[i], q[i + 3], q[i + 6]) < lo || Math.min(q[i], q[i + 3], q[i + 6]) > hi;
      for (let i = 0; i < q.length; i += 9) {
        if (apart(i, min.x, max.x) || apart(i + 1, min.y, max.y) || apart(i + 2, min.z, max.z)) continue;
        tris.push([0, 3, 6].map(k => v().fromArray(q, i + k)));
      }
    }
    // the surface under a point, looking along -n from just above the drawing: each triangle as seen from there
    let seen, across = v(), up = v();
    const look = n => {
      across.set(n.z, 0, -n.x).normalize(); up.crossVectors(n, across);
      seen = [];
      for (const t of tris) {
        const [a, b, c] = t.map(p => [p.dot(across), p.dot(up), p.dot(n)]), area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        if (Math.abs(area) > 1e-9) seen.push({ t, a, b, c, area, x0: Math.min(a[0], b[0], c[0]), x1: Math.max(a[0], b[0], c[0]), y0: Math.min(a[1], b[1], c[1]), y1: Math.max(a[1], b[1], c[1]) });
      }
    };
    const under = (p, top) => {
      const x = p.dot(across), y = p.dot(up);
      let best = null, h = top - .3;
      for (const s of seen) {
        if (x < s.x0 || x > s.x1 || y < s.y0 || y > s.y1) continue;
        const { a, b, c, area } = s;
        const k = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area, l = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
        if (k < -1e-6 || l < -1e-6 || k + l > 1.000001) continue;
        const d = a[2] + k * (b[2] - a[2]) + l * (c[2] - a[2]);
        if (d > h && d <= top) { h = d; best = s.t; }
      }
      return best && { h, t: best };
    };
    const points = geos.flatMap(g => { const q = g.attributes.position, l = []; for (let i = 0; i < q.count; i++) l.push(v().fromBufferAttribute(q, i)); return l; });
    const topOf = n => points.reduce((m, p) => Math.max(m, p.dot(n)), -9) + .012;
    // which way the bodywork faces here
    const n = v().set(0, .25, Math.sign(mid.z)).normalize(), half = box.getSize(v()).multiplyScalar(.3);
    for (let k = 0; k < 3; k++) {
      const sum = v(), top = topOf(n);
      look(n);
      for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const s = under(v().set(mid.x + i * half.x, mid.y + j * half.y, mid.z), top);
        if (s) { const f = v().subVectors(s.t[1], s.t[0]).cross(v().subVectors(s.t[2], s.t[0])).normalize(); sum.addScaledVector(f, Math.sign(f.dot(n))); }
      }
      if (sum.normalize().z * Math.sign(mid.z) > .2) n.copy(sum).setX(clamp(sum.x, -.18, .18)).normalize();        // round lights stay round from behind
    }
    const over = (a, b) => ['x', 'y'].every(k => Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) > .004);
    look(n);
    const top = topOf(n), all = geos.map(g => {
      const q = (g.index ? g.toNonIndexed() : g).attributes.position;
      const s = g.boundingBox.getSize(v());
      return { g, q, size: s.x * s.y, layer: 1 };
    }).sort((a, b) => b.size - a.size);
    all.forEach((a, i) => { for (const b of all.slice(0, i)) if (over(a.g.boundingBox, b.g.boundingBox)) a.layer = Math.max(a.layer, b.layer + 1); });
    const memo = new Map(), at = p => {
      const key = Math.round(p.x * 4e4) * 4e10 + Math.round(p.y * 4e4) * 4e5 + Math.round(p.z * 4e4);
      if (!memo.has(key)) { const s = under(p, top); memo.set(key, s ? s.h : null); }
      return memo.get(key);
    };
    for (const { g, q, layer } of all) {
      const pos = [], lift = FLAT_LIFT * layer;
      const put = p => { const h = at(p); return p.clone().addScaledVector(n, (h === null ? at0 : h) + lift - p.dot(n)); };
      let at0 = at(g.boundingBox.getCenter(v())); if (at0 === null) at0 = top - .03;
      const split = (a, b, c, depth) => {
        if (depth < 12 && a.distanceToSquared(b) > .0009) {
          const m = a.clone().add(b).multiplyScalar(.5), e = put(a).add(put(b)).multiplyScalar(.5);
          if (a.distanceToSquared(b) > .0144 || e.distanceTo(put(m)) > .0015) { tri(a, m, c, depth + 1); tri(m, b, c, depth + 1); return true; }
        }
      };
      const tri = (a, b, c, depth = 0) => {
        const ab = a.distanceToSquared(b), bc = b.distanceToSquared(c), ca = c.distanceToSquared(a);
        if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]; else if (ca > ab) [a, b, c] = [c, a, b];
        if (split(a, b, c, depth) || split(b, c, a, depth) || split(c, a, b, depth)) return;
        for (const p of [a, b, c]) pos.push(...put(p).toArray());
      };
      for (let i = 0; i < q.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map(k => v().fromBufferAttribute(q, i + k));
        if (v().subVectors(b, a).cross(v().subVectors(c, a)).normalize().dot(n) > .08) tri(a, b, c);      // only what faces out
      }
      g.setIndex(null); g.deleteAttribute('uv');
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => n.getComponent(i % 3)), 3));
      g.computeBoundingBox();
    }
  }
}

// Bending a body leaves its light direction uneven from one triangle to the next, and reflections came out jagged (Joshua 01-02).
// polish() evens out the light of every body skin once, as the cars are built. The shape is not touched.
// tidyCorners: a corner that took its light from a hair-thin triangle, which can face anywhere, gets a proper neighbour's.
function tidyCorners(pos, nor) {
  const at = new Map(), id = i => (Math.round(pos[i] * 1e4) * 4e4 + Math.round(pos[i + 1] * 1e4)) * 1e5 + Math.round(pos[i + 2] * 1e4), thin = [];
  const along = (i, f) => nor[i] * f[0] + nor[i + 1] * f[1] + nor[i + 2] * f[2], take = (i, f) => { nor[i] = f[0]; nor[i + 1] = f[1]; nor[i + 2] = f[2]; };
  const between = (i, f, g) => { const x = f[0] + g[0], y = f[1] + g[1], z = f[2] + g[2]; return nor[i] * x + nor[i + 1] * y + nor[i + 2] * z > f[0] * x + f[1] * y + f[2] * z - .03; };
  for (let i = 0; i < pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, size = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1e-12;
    const long = Math.sqrt(Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2));
    const f = [cx / size, cy / size, cz / size, size], narrow = size <= long * .02, hair = size <= long * .004;
    for (let k = i; k < i + 9; k += 3) {
      if (narrow) { thin.push([k, i, f, hair]); continue; }
      const key = id(k), list = at.get(key);
      if (list) list.push(f); else at.set(key, [f]);
      if (along(k, f) < .8) take(k, f);
    }
  }
  for (const [k, i, own, hair] of thin) {
    const list = at.get(id(k)) || [i, i + 3, i + 6].flatMap(q => at.get(id(q)) || []);
    // a narrow rounded edge is fine: its light turns from one neighbour to the other
    if (list.some((f, n) => list.some((g, m) => m > n && f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < .9 && between(k, f, g)))) continue;
    const fits = !hair && along(k, own) > .8;
    if (list.length ? !list.some(f => along(k, f) > (fits ? .5 : .8)) : !fits && !hair) take(k, list.length ? list.reduce((a, b) => b[3] > a[3] ? b : a) : own);
  }
}
const POLISH = { reach: .22, grain: .065, keep: .035, sheet: .05 };
function polish(P) {
  const { reach, grain, keep, sheet } = POLISH;
  const key = (x, y, z) => ((x + 64) * 128 + y + 64) * 128 + z + 64;
  for (const geo of P.shell || []) {
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
    tidyCorners(pos, nor);
    // the skin as small patches: where each one is, how large it is and the way it faces
    const patches = new Map();
    for (let i = 0; i < pos.length; i += 9) {
      const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2], vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx, area = Math.sqrt(cx * cx + cy * cy + cz * cz) / 2;
      if (area < 1e-9) continue;
      const long = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2);
      const n = Math.max(1, Math.ceil(Math.sqrt(long) / grain)), share = area / (n * n);
      for (let j = 0; j < n; j++) for (let k = 0; k < 2 * (n - j) - 1; k++) {
        const b = (j + (k % 2 ? 2 : 1) / 3) / n, c = ((k >> 1) + (k % 2 ? 2 : 1) / 3) / n, a = 1 - b - c;
        const x = pos[i] * a + pos[i + 3] * b + pos[i + 6] * c, y = pos[i + 1] * a + pos[i + 4] * b + pos[i + 7] * c, z = pos[i + 2] * a + pos[i + 5] * b + pos[i + 8] * c;
        const nx = nor[i] * a + nor[i + 3] * b + nor[i + 6] * c, ny = nor[i + 1] * a + nor[i + 4] * b + nor[i + 7] * c, nz = nor[i + 2] * a + nor[i + 5] * b + nor[i + 8] * c;
        const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), side = ax >= ay && ax >= az ? nx > 0 ? 0 : 1 : ay >= az ? ny > 0 ? 2 : 3 : nz > 0 ? 4 : 5;
        const id = key(Math.floor(x / grain), Math.floor(y / grain), Math.floor(z / grain)) * 6 + side;
        let t = patches.get(id);
        if (!t) patches.set(id, t = [0, 0, 0, 0, 0, 0, 0]);
        t[0] += x * share; t[1] += y * share; t[2] += z * share; t[3] += nx * share; t[4] += ny * share; t[5] += nz * share; t[6] += share;
      }
    }
    const cells = new Map(), cell = v => Math.floor(v / reach);
    for (const t of patches.values()) {
      const l = Math.sqrt(t[3] * t[3] + t[4] * t[4] + t[5] * t[5]) || 1;
      for (let k = 0; k < 3; k++) { t[k] /= t[6]; t[k + 3] /= l; }
      const id = key(cell(t[0]), cell(t[1]), cell(t[2])), list = cells.get(id);
      if (list) list.push(...t); else cells.set(id, t);
    }
    // the light at a point that faces about (nx, ny, nz); both halves of a car are alike, so only the left one is worked out
    const done = new Map(), r = v => Math.round(v * 1e4);
    const light = (px, y, z, mx, ny, nz) => {
      const s = px < -1e-4 || (px < 1e-4 && mx < 0) ? -1 : 1, x = px * s, nx = mx * s;
      const id = `${r(x)},${r(y)},${r(z)},${r(nx)},${r(ny)},${r(nz)}`;
      let out = done.get(id);
      if (!out) {
        let sx = nx * 1e-6, sy = ny * 1e-6, sz = nz * 1e-6;
        const ci = cell(x), cj = cell(y), ck = cell(z);
        for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (let k = ck - 1; k <= ck + 1; k++) {
          const t = cells.get(key(i, j, k));
          if (t) for (let q = 0; q < t.length; q += 7) {
            const dx = t[q] - x, dy = t[q + 1] - y, dz = t[q + 2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / reach;
            if (d >= 1) continue;
            const turn = 1 - (t[q + 3] * nx + t[q + 4] * ny + t[q + 5] * nz);
            if (turn > keep * 8) continue;
            const off = (dx * nx + dy * ny + dz * nz) / sheet, w = t[q + 6] * (1 - d) * (1 - d) * Math.exp(-turn / keep - off * off);
            sx += t[q + 3] * w; sy += t[q + 4] * w; sz += t[q + 5] * w;
          }
        }
        const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
        done.set(id, out = [sx / l, sy / l, sz / l]);
      }
      return [out[0] * s, out[1], out[2]];
    };
    for (let i = 0; i < pos.length; i += 3) {
      const l = light(pos[i], pos[i + 1], pos[i + 2], nor[i], nor[i + 1], nor[i + 2]);
      nor[i] = l[0]; nor[i + 1] = l[1]; nor[i + 2] = l[2];
    }
    geo.attributes.normal.needsUpdate = true;
  }
}
