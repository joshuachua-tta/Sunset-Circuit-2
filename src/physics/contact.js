// ---------------------------------------------------------------- car contact
// Each car is two overlapping discs (front and back), which fits its long,
// narrow shape far better than one circle. Overlapping discs are pushed apart
// and their speeds along the hit are shared out, so nobody drives through anybody.
const DISC_R = 1.0, DISC_OFF = 1.1;
// Every car shares one hitbox (Joshua, 11-30): a 4 m x 2 m box that turns with the car.
const HIT_HALF_L = 2.0, HIT_HALF_W = 1.0;
// Separating-axis test for two turned boxes. Returns the push direction (from B
// towards A) and how deep they overlap, or null if they don't touch.
function boxOverlap(A, B) {
  const ax = [[Math.sin(A.heading), Math.cos(A.heading)], [Math.cos(A.heading), -Math.sin(A.heading)]];
  const bx = [[Math.sin(B.heading), Math.cos(B.heading)], [Math.cos(B.heading), -Math.sin(B.heading)]];
  const dx = A.x - B.x, dz = A.z - B.z;
  let best = null;
  for (const [u, v] of [...ax, ...bx]) {
    const rA = HIT_HALF_L * Math.abs(ax[0][0] * u + ax[0][1] * v) + HIT_HALF_W * Math.abs(ax[1][0] * u + ax[1][1] * v);
    const rB = HIT_HALF_L * Math.abs(bx[0][0] * u + bx[0][1] * v) + HIT_HALF_W * Math.abs(bx[1][0] * u + bx[1][1] * v);
    const dist = dx * u + dz * v, depth = rA + rB - Math.abs(dist);
    if (depth <= 0) return null;
    if (!best || depth < best.depth) best = { nx: u * (dist < 0 ? -1 : 1), nz: v * (dist < 0 ? -1 : 1), depth };
  }
  return best;
}
function velocityOf(c) {
  return c.isPlayer ? [c.vx, c.vz] : [Math.sin(c.heading) * c.speed, Math.cos(c.heading) * c.speed];
}
function setVelocity(c, vx, vz) {
  if (c.isPlayer) { c.vx = vx; c.vz = vz; }
  else c.speed = Math.max(0, vx * Math.sin(c.heading) + vz * Math.cos(c.heading));
}
// Rivals bumping each other lose at most 10% of their speed: we remember the
// speed at first contact for a second, and never let them drop below 90% of it.
function holdBump(c) { if (!(c.bumpUntil > clock)) { c.bumpRef = c.speed; } c.bumpUntil = clock + 1; }
function capBump(c) { c.speed = Math.max(c.speed, c.bumpRef * 0.9); }
// A rival you knock from the side swerves away from you for a moment: a
// sideways dodge it steers into, plus a twitch of the body. If there's no room
// (the edge of the road or another car is there) it only shuffles a little.
function bumpReact(c, dir, hit) {
  const edge = RW[c.idx] - 1.7;
  const want = clamp(1.2 + hit * 0.35, 1.2, 3);
  const target = c.d + dir * want;
  let room = Math.abs(target) < edge;
  if (room) for (const o of cars) {
    if (o === c || o.isPlayer) continue;
    const along = loopDelta(o.prog - c.prog) * SEG;
    if (along > -6 && along < 10 && Math.abs(o.d - target) < 2.6) { room = false; break; }
  }
  const amount = room ? want : 0.35;
  if (!(c.dodgeT > 0.4) || Math.abs(amount) > Math.abs(c.dodge || 0)) c.dodge = dir * amount;
  c.dodgeT = 1.4;
  if (hit > 1.5 && !(c.wobble > 0.015)) {     // a fresh knock (not just rubbing) starts a twitch
    c.wobble = room ? 0.05 + Math.min(0.05, hit * 0.01) : 0.035;
    c.wobT = 0;
  }
}
function collideCars() {
  if (mode === 'test') return;           // the Track Test car is a ghost
  const n = cars.length;
  for (let a = 0; a < n; a++) {
    const A = cars[a];
    for (let b = a + 1; b < n; b++) {
      const B = cars[b];
      if (Math.abs(A.x - B.x) > 5 || Math.abs(A.z - B.z) > 5) continue;
      if (Math.abs((A.y || 0) - (B.y || 0)) > 3) continue;           // one on the bridge, one under it
      const fa = [Math.sin(A.heading), Math.cos(A.heading)], fb = [Math.sin(B.heading), Math.cos(B.heading)];
      {
        const hit = boxOverlap(A, B);
        if (!hit) continue;
        const nx = hit.nx, nz = hit.nz, push = hit.depth / 2;
        A.x += nx * push; A.z += nz * push;
        B.x -= nx * push; B.z -= nz * push;
        const [avx, avz] = velocityOf(A), [bvx, bvz] = velocityOf(B);
        const closing = (avx - bvx) * nx + (avz - bvz) * nz;
        if (closing < 0) {
          const j = -closing * 0.6;                   // a soft, slightly bouncy knock
          const aiOnly = !A.isPlayer && !B.isPlayer;
          if (aiOnly) { holdBump(A); holdBump(B); }
          if (aiOnly) {
            setVelocity(A, avx + nx * j, avz + nz * j);
            setVelocity(B, bvx - nx * j, bvz - nz * j);
            capBump(A); capBump(B);
          } else {
            // you and a rival: a nose-to-tail hit trades speed as before; a hit
            // from the side leaves both speeds alone and the rival swerves away
            const R = A.isPlayer ? B : A, P = A.isPlayer ? A : B, sgn = A.isPlayer ? 1 : -1;
            const along = Math.abs(nx * Math.sin(R.heading) + nz * Math.cos(R.heading));
            if (along > 0.75) {
              setVelocity(A, avx + nx * j, avz + nz * j);
              setVelocity(B, bvx - nx * j, bvz - nz * j);
            } else {
              // Side hits are shared out by who drove into whom: the car that
              // moved into the other takes less of the knock. You can lean on a
              // rival and push it wide, and it can do the same to you.
              const tx = -nx * sgn, tz = -nz * sgn;                       // from you towards the rival
              const [rvx, rvz] = velocityOf(R);
              const pIn = Math.max(0, P.vx * tx + P.vz * tz), rIn = Math.max(0, -(rvx * tx + rvz * tz));
              const w = (pIn + 0.05) / (pIn + rIn + 0.1);                 // 1 = all your doing
              const fpx = Math.sin(P.heading), fpz = Math.cos(P.heading);
              let dvx = -tx * j * (0.25 + 0.5 * (1 - w)), dvz = -tz * j * (0.25 + 0.5 * (1 - w));
              const f = dvx * fpx + dvz * fpz;
              dvx -= fpx * f; dvz -= fpz * f;
              P.vx += dvx; P.vz += dvz;
              // the rival slides sideways (not just steers away)
              const frx = Math.sin(R.heading), frz = Math.cos(R.heading);
              let kx = tx * j * (0.35 + 0.65 * w), kz = tz * j * (0.35 + 0.65 * w);
              const fr = kx * frx + kz * frz;
              kx -= frx * fr; kz -= frz * fr;
              R.kx = (R.kx || 0) + kx; R.kz = (R.kz || 0) + kz;
              const away = Math.sign(R.d - P.d) || Math.sign(-(nx * NX[wrap(R.idx)] + nz * NZ[wrap(R.idx)]) * sgn) || 1;
              bumpReact(R, away, -closing);
            }
            shake = Math.max(shake, Math.min(0.6, -closing / 12)); crunch(-closing);
            if (-closing > 1.5) sparks((A.x + B.x) / 2, ((A.y || 0) + (B.y || 0)) / 2 + 0.5, (A.z + B.z) / 2, (avx + bvx) / 2, (avz + bvz) / 2, Math.min(18, 4 + Math.round(-closing * 2)));
          }
        }
      }
    }
  }
}

