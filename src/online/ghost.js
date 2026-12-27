// ---------------------------------------------------------------- leaderboard ghosts (Joshua 12-12)
// Every Time Trial lap is recorded at 10 Hz (position, heading, slope and track
// progress). When a lap posts to the leaderboard its recording goes with it, in
// its own doc boards/{board}/ghosts/{uid} (a few KB of base64), so the board
// itself stays light. On the Time Trial setup screen the player may pick ONE
// ghost from the top 10 ('No ghost' is the default). It drives as a see-through
// car in its owner's car and livery, never collides, and restarts every time
// you start a lap. The HUD shows the live gap to it.
const GHOST_HZ = 10, GHOST_Q = 0.05, GHOST_MAX_S = 600, GHOST_PROG = 4;
let ghostRec = null;          // the lap being recorded
let ghostPick = null;         // { board, uid, name, lap, cid, look, car, data, status } picked on the setup screen
let ghost = null;             // the ghost in the current run

function ghostPose(p, base) {
  return { x: p.x, y: p.y || 0, z: p.z, yaw: p.heading + (p.slip || 0) + (p.wob || 0), tilt: p.tilt || 0, prog: p.prog - base * SAMPLES };
}
// a new lap starts: begin recording from the line
function ghostRecStart(p) {
  if (mode !== 'trial') { ghostRec = null; return; }
  const pose = ghostPose(p, p.lapsDone);
  ghostRec = { t0: raceTime, base: p.lapsDone, s: [pose], next: 1, prev: { t: 0, pose }, full: false };
}
// called after every physics step: adds the 10 Hz samples passed since the last
// step, blended between the two steps so a sample lands at exactly k / 10 s
function ghostRecTick(p) {
  const r = ghostRec;
  if (!r || r.full || state !== 'race') return;
  const t = raceTime - r.t0, pose = ghostPose(p, r.base), a = r.prev;
  while (r.next / GHOST_HZ <= t + 1e-9) {
    const ts = r.next / GHOST_HZ, f = t > a.t ? clamp((ts - a.t) / (t - a.t), 0, 1) : 1, A = a.pose;
    let dy = pose.yaw - A.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    r.s.push({ x: A.x + (pose.x - A.x) * f, y: A.y + (pose.y - A.y) * f, z: A.z + (pose.z - A.z) * f, yaw: A.yaw + dy * f,
      tilt: A.tilt + (pose.tilt - A.tilt) * f, prog: A.prog + (pose.prog - A.prog) * f });
    r.next++;
    if (r.s.length > GHOST_MAX_S * GHOST_HZ) { r.full = true; break; }
  }
  r.prev = { t, pose };
}
// the lap just ended: returns its recording (base64) and starts the next one
function ghostLapEnd(p) {
  ghostRecTick(p);
  const r = ghostRec;
  const out = r && !r.full && r.s.length > 10 ? ghostEncode(r.s) : null;
  ghostRec = null;
  return out;
}

// Format v1, little-endian: byte 1, int32 x, y, z of the first sample (in 5 cm),
// then 11 bytes per sample: int16 dx, dy, dz (5 cm), uint16 yaw (full turn = 65536),
// int8 slope (0.004 rad), uint16 track progress x4 (wraps; read back as a delta).
function ghostEncode(s) {
  const buf = new ArrayBuffer(13 + s.length * 11), v = new DataView(buf);
  const q = k => Math.round(k / GHOST_Q);
  v.setUint8(0, 1);
  let px = q(s[0].x), py = q(s[0].y), pz = q(s[0].z);
  v.setInt32(1, px, true); v.setInt32(5, py, true); v.setInt32(9, pz, true);
  const i16 = n => Math.max(-32768, Math.min(32767, n));
  s.forEach((p, i) => {
    const o = 13 + i * 11;
    const dx = i16(q(p.x) - px), dy = i16(q(p.y) - py), dz = i16(q(p.z) - pz);
    px += dx; py += dy; pz += dz;            // follow the stored values, so rounding never drifts
    v.setInt16(o, dx, true); v.setInt16(o + 2, dy, true); v.setInt16(o + 4, dz, true);
    v.setUint16(o + 6, ((Math.round(p.yaw / (2 * Math.PI) * 65536) % 65536) + 65536) % 65536, true);
    v.setInt8(o + 8, Math.max(-127, Math.min(127, Math.round(p.tilt / 0.004))));
    v.setUint16(o + 9, ((Math.round(p.prog * GHOST_PROG) % 65536) + 65536) % 65536, true);
  });
  let bin = '';
  const u8 = new Uint8Array(buf);
  for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(bin);
}
function ghostDecode(str) {
  const bin = atob(str), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const v = new DataView(u8.buffer);
  if (u8.length < 13 + 11 * 2 || v.getUint8(0) !== 1) throw new Error('bad ghost');
  const n = Math.floor((u8.length - 13) / 11);
  const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), YAW = new Float32Array(n), TILT = new Float32Array(n), PROG = new Float32Array(n);
  let px = v.getInt32(1, true), py = v.getInt32(5, true), pz = v.getInt32(9, true), yaw = 0, prog = 0, lastY = 0, lastP = 0;
  for (let i = 0; i < n; i++) {
    const o = 13 + i * 11;
    px += v.getInt16(o, true); py += v.getInt16(o + 2, true); pz += v.getInt16(o + 4, true);
    X[i] = px * GHOST_Q; Y[i] = py * GHOST_Q; Z[i] = pz * GHOST_Q;
    const ry = v.getUint16(o + 6, true), rp = v.getUint16(o + 9, true);
    if (i === 0) { yaw = ry / 65536 * 2 * Math.PI; prog = (rp > 32767 ? rp - 65536 : rp) / GHOST_PROG; }
    else {
      let d = ry - lastY; if (d > 32767) d -= 65536; if (d < -32768) d += 65536; yaw += d / 65536 * 2 * Math.PI;   // unwrapped, so it blends smoothly
      let e = rp - lastP; if (e > 32767) e -= 65536; if (e < -32768) e += 65536; prog += e / GHOST_PROG;
    }
    lastY = ry; lastP = rp;
    YAW[i] = yaw; TILT[i] = v.getInt8(o + 8) * 0.004; PROG[i] = prog;
  }
  return { n, X, Y, Z, YAW, TILT, PROG };
}

// ---- online: one ghost doc per leaderboard entry
async function ghostFetch(board, uid) {
  const j = await lbFetch(LB.docs + '/boards/' + board + '/ghosts/' + uid);
  const f = j.fields || {};
  const lap = f.lap ? +(f.lap.doubleValue != null ? f.lap.doubleValue : f.lap.integerValue) : null;
  if (!f.g || !f.g.stringValue) throw new Error('no ghost');
  return { lap, data: ghostDecode(f.g.stringValue) };
}
const ghostBoardOk = () => !!ghostPick && ghostPick.board === lbBoard();
// the setup screen: pick a row's ghost (or none) and fetch it straight away
async function ghostChoose(row, board) {
  if (!row) { ghostPick = null; return; }
  const pick = { board, uid: row.uid, name: row.name, lap: row.lap, cid: row.cid, look: row.look, car: row.car, data: null, status: 'loading' };
  ghostPick = pick;
  try {
    const g = await ghostFetch(board, row.uid);
    if (g.lap != null && Math.abs(g.lap - row.lap) > 0.002) throw new Error('old ghost');
    pick.data = g.data; pick.status = 'ready';
  } catch (err) { pick.status = 'failed'; }
}

// ---- the ghost car in a run
function ghostClear() {
  if (!ghost) return;
  scene.remove(ghost.model.group); applyAntenna(ghost.model, 'none');
  ghost.mats.forEach(m => m.mat.dispose());
  ghost = null;
  document.body.classList.remove('ghoston');
}
function ghostSetup() {
  ghostClear();
  if (mode !== 'trial' || !ghostBoardOk() || !ghostPick.data) return;
  const m = makeCarModel(0xffffff, lbCarId(ghostPick.cid, ghostPick.car), lbLookIn(ghostPick.look));
  [m.cast, m.contact, m.beam, m.ug].forEach(o => { if (o) o.visible = false; });
  (m.glows || []).forEach(sp => { sp.visible = false; });
  (m.flames || []).forEach(f => { if (f) f.visible = false; });
  if (m.flame) m.flame.visible = false;
  // a depth-only copy of every part is drawn first, so only the ghost's outer surface shows
  // (without it you see the far wheels and the cabin through the body, an x-ray look)
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
  const mats = [{ mat: depthMat, base: 0, depth: true }], seen = new Map(), parts = [];
  m.group.traverse(o => { if ((o.isMesh || o.isSprite) && o.visible) parts.push(o); });
  parts.forEach(o => {
    o.castShadow = false; o.receiveShadow = false; o.renderOrder = 2;
    if (o.isMesh) { const d = new THREE.Mesh(o.geometry, depthMat); d.renderOrder = 1; o.add(d); }
    const swap = mat => {
      if (!seen.has(mat)) {
        const c = mat.clone(); c.transparent = true; c.depthWrite = false;
        seen.set(mat, c); mats.push({ mat: c, base: mat.transparent ? mat.opacity : 1 });
      }
      return seen.get(mat);
    };
    o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
  });
  ghost = { model: m, mats, d: ghostPick.data, lap: ghostPick.lap, name: ghostPick.name, colour: lbLookIn(ghostPick.look).body, op: -1 };
  m.group.visible = false;
  document.body.classList.add('ghoston');
  $('t_ghostname').textContent = ghostPick.name;
  $('t_ghost').textContent = '-'; $('t_ghost').classList.remove('faster', 'slower');
}
// where the ghost is t seconds into its lap
function ghostAt(t) {
  const d = ghost.d, f = clamp(t * GHOST_HZ, 0, d.n - 1), i = Math.min(d.n - 2, Math.floor(f)), k = f - i;
  const L = (A) => A[i] + (A[i + 1] - A[i]) * k;
  return { x: L(d.X), y: L(d.Y), z: L(d.Z), yaw: L(d.YAW), tilt: L(d.TILT) };
}
// the time at which the ghost reached track progress `pr` (binary search; progress only grows)
function ghostTimeAt(pr) {
  const P = ghost.d.PROG, n = ghost.d.n;
  if (pr <= P[0]) return 0;
  if (pr >= P[n - 1]) return (n - 1) / GHOST_HZ;
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid] < pr) lo = mid; else hi = mid; }
  const k = P[hi] > P[lo] ? (pr - P[lo]) / (P[hi] - P[lo]) : 0;
  return (lo + k) / GHOST_HZ;
}
let ghostHudT = 0;
function ghostUpdate(dt) {
  if (!ghost) return;
  const g = ghost.model.group;
  const live = mode === 'trial' && (state === 'race' || state === 'finished') && player.timing;
  const t = live ? raceTime - player.lapStart : 0;
  if (!live || t > ghost.lap + 0.5) { g.visible = false; if (!live) $('t_ghost').textContent = '-'; return; }
  const p = ghostAt(t);
  g.position.set(p.x, p.y + ROAD_SURFACE_Y, p.z);
  g.rotation.set(p.tilt, p.yaw, 0, 'YXZ');
  g.visible = true;
  // see-through, and fainter still when it is right on top of you so it never hides the road
  const dist = Math.hypot(p.x - player.x, p.z - player.z);
  const op = Math.round((0.16 + 0.26 * clamp((dist - 3) / 14, 0, 1)) * 100) / 100;
  if (op !== ghost.op) { ghost.op = op; ghost.mats.forEach(m => { if (!m.depth) m.mat.opacity = m.base * op; }); }
  // live gap: when did the ghost reach the point of the lap you are at now?
  ghostHudT -= dt;
  if (ghostHudT <= 0) {
    ghostHudT = 0.1;
    const gap = t - ghostTimeAt(player.prog - player.lapsDone * SAMPLES), el = $('t_ghost');
    el.textContent = (gap < 0 ? '−' : '+') + Math.abs(gap).toFixed(2);
    el.classList.toggle('faster', gap < 0); el.classList.toggle('slower', gap >= 0);
  }
}
