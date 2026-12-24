// ---------------------------------------------------------------- antennas
// Garage look (Joshua 12-24): 23 antennas that weave and bob with the car. Every design is a bendy mast with a
// topper on its tip. Origin = the foot of the mast, y up, the car faces +z.
// The mast's points are bent in JS every frame (a few hundred points, only on cars that wear one, and not at all
// once it is at rest); the topper is a rigid group that rides on the tip. Toppers are merged by material when a
// design is first worn and then shared by every car.

// [z, y, x, mast length] per car, found by hand: on the roof (Oasis: the deck), on the right side seen from behind, clear
// of the spoilers. Tall cars get a short mast on the roof (Joshua: shorten it, don't move it down). New car: add its line.
const ANT_AT = {
  minos: [-0.72, 1.34, -0.55, 0.42], buck: [-0.42, 1.413, -0.55, 0.42], rally: [-0.45, 1.578, -0.55, 0.3], watta: [-0.4, 1.545, -0.55, 0.3],
  ampera: [-0.25, 1.395, -0.55, 0.42], kuruma: [-0.8, 1.345, -0.5, 0.42], zeno: [-0.4, 1.205, -0.5, 0.42], gt: [-0.85, 1.411, -0.5, 0.42],
  rocket: [-0.7, 1.455, -0.5, 0.42], omega: [-0.4, 1.223, -0.5, 0.42], dune: [-0.72, 1.96, -0.55, 0.18], oasis: [-1.7, 0.822, -0.54, 0.6],
  drifter: [-0.6, 1.369, -0.45, 0.42], raijin: [-0.55, 1.3, -0.45, 0.42], mallardo: [-0.3, 1.224, -0.5, 0.42], donza: [-0.25, 1.21, -0.5, 0.42],
  volta: [-0.2, 1.128, -0.5, 0.42], eagle: [-0.55, 1.45, -0.45, 0.42], dyna: [-0.25, 1.76, -0.5, 0.3], scorpion: [-1.07, 1.988, -0.4, 0.18]
};

// ---- small building blocks
const antPhong = (color, extra) => new THREE.MeshPhongMaterial(Object.assign({ color, specular: 0x555555, shininess: 50 }, extra));
const antFlat = color => new THREE.MeshBasicMaterial({ color });
const antV = (x, y, z) => new THREE.Vector3(x, y, z);
const ANT_TURN = Math.PI * 2, ANT_UP = antV(0, 1, 0);
function antMesh(geo, mat, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); return o; }
function antBall(r, mat, x, y, z, sx = 1, sy = 1, sz = 1) {
  const o = antMesh(new THREE.SphereGeometry(r, r > 0.04 ? 24 : 12, r > 0.04 ? 18 : 9), mat, x, y, z);
  o.scale.set(sx, sy, sz); return o;
}
const antBox = (w, h, d, mat, x, y, z) => antMesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const antRod = (top, bottom, h, mat, x, y, z, sides = 20) => antMesh(new THREE.CylinderGeometry(top, bottom, h, sides), mat, x, y, z);
const antRing = (r, tube, mat, x, y, z) => { const o = antMesh(new THREE.TorusGeometry(r, tube, 8, 32), mat, x, y, z); o.rotation.x = Math.PI / 2; return o; };
const antCurve = pts => new THREE.CatmullRomCurve3(pts.map(p => antV(p[0], p[1], p[2] || 0)));
// a flat outline given a thickness and soft edges
function antPlate(pts, depth, mat) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3 });
  return antMesh(g.translate(0, 0, -depth / 2), mat);
}
function antShape(pos, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (idx) g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const ANT_BLACK = antPhong(0x1b1a20), ANT_CHROME = antPhong(0xc9ccd6, { shininess: 120, specular: 0xffffff }), ANT_WHITE = antPhong(0xffffff), ANT_YELLOW = antPhong(0xffd21f);

// ---- the toppers: each adds its parts to g, standing on the tip of the mast
const antTops = {
  whip(g) { g.add(antBall(0.024, ANT_CHROME, 0, 0, 0)); },
  twin(g) { g.add(antRod(0.019, 0.019, 0.12, antPhong(0xff3b30), 0, -0.05, 0, 12)); },
  flag(g) {
    const map = canvasTexture(256, 160, c => { for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { c.fillStyle = (i + j) % 2 ? '#15141a' : '#ffffff'; c.fillRect(i * 32, j * 32, 32, 32); } });
    const cloth = new THREE.PlaneGeometry(0.36, 0.23, 18, 1), at = cloth.attributes.position;
    for (let i = 0; i < at.count; i++) { const u = (at.getX(i) + 0.18) / 0.36; at.setZ(i, Math.sin(u * 6) * 0.03 * u); }
    cloth.computeVertexNormals(); cloth.translate(0.18, 0, 0);
    const o = antMesh(cloth, new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide }), 0, -0.1, 0);
    o.rotation.y = 2.85;
    g.add(o, antBall(0.022, ANT_YELLOW, 0, 0.02, 0));
  },
  smile(g) {
    const map = canvasTexture(512, 256, (c, w, h) => {      // a face on the front and one on the back
      c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h);
      c.fillStyle = c.strokeStyle = '#1b1a20'; c.lineWidth = 9; c.lineCap = 'round';
      for (const x of [128, 384]) {
        for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 24, 104, 9, 17, 0, 0, ANT_TURN); c.fill(); }
        c.beginPath(); c.arc(x, 122, 42, 0.35, Math.PI - 0.35); c.stroke();
      }
    });
    g.add(antMesh(new THREE.SphereGeometry(0.12, 32, 24), antPhong(0xffffff, { map }), 0, 0.1, 0));
  },
  duck(g) {
    const beak = antPhong(0xff8a1f), wing = antPhong(0xf5bd12);
    g.add(antBall(0.105, ANT_YELLOW, 0, 0.08, -0.02, 1, 0.82, 1.25), antBall(0.078, ANT_YELLOW, 0, 0.205, 0.06),
      antBall(0.045, ANT_YELLOW, 0, 0.115, -0.14, 0.9, 0.8, 1.1), antBall(0.034, beak, 0, 0.195, 0.14, 1.3, 0.45, 1.2));
    for (const s of [-1, 1]) g.add(antBall(0.013, ANT_BLACK, s * 0.04, 0.225, 0.122), antBall(0.055, wing, s * 0.092, 0.09, -0.03, 0.4, 0.7, 1.2));
    g.rotation.y = 2.5;
  },
  star(g) {
    const pts = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 0.07 : 0.145, a = i * Math.PI / 5; return [Math.sin(a) * r, Math.cos(a) * r]; });
    const o = antPlate(pts, 0.04, antPhong(0xffc928, { emissive: 0x2a1a00, shininess: 100, specular: 0xffffff }));
    o.position.y = 0.11; g.add(o);
  },
  cone(g) {
    const orange = antPhong(0xff6a13), R = h => 0.078 - 0.06 * h / 0.24;
    g.add(antBox(0.2, 0.025, 0.2, orange, 0, 0.01, 0));
    for (const [a, b, mat] of [[0, 0.07, orange], [0.07, 0.125, ANT_WHITE], [0.125, 0.165, orange], [0.165, 0.2, ANT_WHITE], [0.2, 0.24, orange]])
      g.add(antRod(R(b), R(a), b - a, mat, 0, 0.022 + (a + b) / 2, 0, 24));
  },
  pin(g) {
    [0xff3b5c, 0xffc928, 0x2fb6ff, 0x3ccf6e].forEach((c, k) => {
      const mat = antPhong(c, { side: THREE.DoubleSide });
      for (const i of [k, k + 4]) {
        const o = antPlate([[0, 0], [0.1, 0.05], [0.03, 0.165]], 0.004, mat);
        o.rotation.set(0, 0.35, i * Math.PI / 4, 'ZYX'); o.position.set(0, 0.02, -0.03); g.add(o);
      }
    });
    g.add(antBall(0.027, ANT_WHITE, 0, 0.02, -0.045), antBall(0.02, ANT_BLACK, 0, 0.02, 0));
  },
  dice(g) {
    const S = 0.062, dots = { 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
      5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
    const die = (colour, x, y, turn) => {
      const d = new THREE.Group();
      d.add(antPlate([[-S, -S], [S, -S], [S, S], [-S, S]], S * 2, antPhong(colour)));
      for (const [n, axis, side] of [[5, 'z', -1], [2, 'z', 1], [3, 'x', 1], [4, 'x', -1], [6, 'y', 1]]) for (const [u, v] of dots[n]) {
        const p = antBall(0.0155, ANT_WHITE, 0, 0, 0), [a, b] = ['x', 'y', 'z'].filter(k => k !== axis);
        p.position[axis] = side * (S + 0.012); p.position[a] = u * 0.037; p.position[b] = v * 0.037; p.scale[axis] = 0.3; d.add(p);
      }
      d.position.set(x, y, 0); d.rotation.set(0, turn, turn * 0.5); g.add(d);
    };
    die(0xe8283f, 0, 0.075, 0.25); die(0x2468e8, 0.02, 0.222, -0.35);
  },
  bolt(g) {
    const o = antPlate([[-0.01, 0], [0.1, 0.16], [0.03, 0.16], [0.07, 0.29], [-0.075, 0.115], [-0.005, 0.115]], 0.035, antPhong(0x18b8f0, { emissive: 0x05405c, specular: 0xffffff, shininess: 100 }));
    o.position.y = -0.01; g.add(o);
  },
  tree(g) {                                                 // the forest tracks' own tree
    const t = new THREE.Group();
    t.add(antRod(0.4, 0.55, 3, phongFlat(0x5a3b2e), 0, 1.5, 0, 6), antMesh(pineCrown(false), phongFlat(0xffffff, { vertexColors: true })));
    t.scale.setScalar(0.027); g.add(t);
  },
  puppy(g) {
    const fur = antPhong(0xc98645, { shininess: 15 }), cream = antPhong(0xfff0d8, { shininess: 15 }), ear = antPhong(0x7a4524, { shininess: 15 }), dark = antPhong(0x17131a, { shininess: 90 });
    g.add(antBall(0.068, fur, 0, 0.075, -0.03, 1, 1.15, 1), antBall(0.05, cream, 0, 0.08, 0.008, 0.9, 1.1, 0.9), antBall(0.082, fur, 0, 0.205, 0.02, 1.05, 0.95, 1),
      antBall(0.043, cream, 0, 0.18, 0.09, 1.1, 0.8, 1), antBall(0.016, dark, 0, 0.198, 0.13, 1.25, 0.85, 0.8), antBall(0.018, cream, 0, 0.14, -0.15),
      antMesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(antV(0, 0.05, -0.08), antV(0, 0.06, -0.15), antV(0, 0.14, -0.15)), 8, 0.016, 8), fur));
    for (const s of [-1, 1]) {
      const e = antBall(0.045, ear, s * 0.086, 0.2, 0.01, 0.42, 1.25, 0.8); e.rotation.z = s * 0.28;
      g.add(e, antBall(0.013, dark, s * 0.034, 0.222, 0.09), antBall(0.005, antFlat(0xffffff), s * 0.034 + 0.004, 0.228, 0.102),
        antBall(0.026, cream, s * 0.045, 0.02, 0.055, 1, 0.7, 1.4), antBall(0.036, fur, s * 0.058, 0.035, -0.03, 0.8, 0.9, 1.3));
    }
    const collar = antRing(0.052, 0.011, antPhong(0xe8283f), 0, 0.138, 0); collar.rotation.x -= 0.15;
    g.add(collar, antBall(0.014, antPhong(0xffc928), 0, 0.126, 0.056));
    g.rotation.y = 2.55;
  },
  santa(g) {
    const fluff = antPhong(0xffffff, { shininess: 5 }), n = 28, sides = 20, q = antV();
    const line = antCurve([[0, 0.02], [0, 0.1], [-0.012, 0.175], [-0.06, 0.222], [-0.115, 0.205], [-0.135, 0.155]]);
    const hat = new THREE.TubeGeometry(line, n, 1, sides), at = hat.attributes.position;      // a tube that narrows to the bobble
    for (let i = 0; i < at.count; i++) {
      const u = Math.floor(i / (sides + 1)) / n, r = 0.098 * Math.pow(1 - u, 0.8) + 0.014;
      line.getPointAt(u, q);
      at.setXYZ(i, q.x + (at.getX(i) - q.x) * r, q.y + (at.getY(i) - q.y) * r, q.z + (at.getZ(i) - q.z) * r);
    }
    hat.computeVertexNormals();
    g.add(antMesh(hat, antPhong(0xd81e34, { shininess: 12 })), antRing(0.098, 0.028, fluff, 0, 0.025, 0), antBall(0.034, fluff, -0.136, 0.145, 0));
  },
  sun(g) {                                                  // the sun from the logo; its gaps are dark purple (Joshua)
    const R = 0.14, dark = new THREE.Color(0x2b0f4f), shades = [0xffe27a, 0xffb23e, 0xff5e62, 0xd9367a].map(c => new THREE.Color(c)), stops = [0, 0.45, 0.8, 1], pos = [], col = [];
    const shade = y => { const t = (1 - y) / 2; let i = 0; while (i < 2 && t > stops[i + 1]) i++; return shades[i].clone().lerp(shades[i + 1], clamp((t - stops[i]) / (stops[i + 1] - stops[i]), 0, 1)); };
    const band = (hi, lo, gap) => {                         // cut into strips, so the colours run smoothly down the disc
      const m = Math.max(4, Math.round((hi - lo) * 24)), h = gap ? 0.02 : 0.022;
      const L = Array.from({ length: m + 1 }, (_, i) => { const y = hi + (lo - hi) * i / m; return [Math.sqrt(Math.max(0, 1 - y * y)), y]; });
      const point = (x, y, z) => { pos.push(x * R, y * R + R, z); const c = gap ? dark : shade(y); col.push(c.r, c.g, c.b); };
      const quad = (a, b, c, d) => { for (const p of [a, b, c, a, c, d]) point(...p); };
      for (let i = 0; i < m; i++) {
        const [a, y] = L[i + 1], [b, Y] = L[i];
        quad([-b, Y, h], [-a, y, h], [a, y, h], [b, Y, h]); quad([b, Y, -h], [a, y, -h], [-a, y, -h], [-b, Y, -h]);
        quad([b, Y, h], [a, y, h], [a, y, -h], [b, Y, -h]); quad([-b, Y, -h], [-a, y, -h], [-a, y, h], [-b, Y, h]);
      }
      const [t, top] = L[0], [u, low] = L[m];
      quad([-t, top, h], [t, top, h], [t, top, -h], [-t, top, -h]); quad([-u, low, -h], [u, low, -h], [u, low, h], [-u, low, h]);
    };
    const cuts = [1, -0.18, -0.23, -0.34, -0.41, -0.52, -0.61, -0.72, -0.83, -1];
    for (let i = 0; i < 9; i++) band(cuts[i], cuts[i + 1], i % 2 === 1);
    g.add(antMesh(antShape(pos, col), new THREE.MeshBasicMaterial({ vertexColors: true })));
  },
  train(g) {
    const red = antPhong(0xe0263a), blue = antPhong(0x2468e8), yellow = antPhong(0xffc928), black = antPhong(0x24222b), pane = antPhong(0xbfe6ff);
    const lying = (r, l, mat, z) => { const o = antRod(r, r, l, mat, 0, 0.118, z, 24); o.rotation.x = Math.PI / 2; return o; };
    g.add(antBox(0.115, 0.03, 0.3, black, 0, 0.055, 0), lying(0.052, 0.17, red, 0.05), lying(0.055, 0.018, yellow, 0.135), lying(0.055, 0.014, yellow, 0.03), lying(0.03, 0.01, black, 0.147),
      antBox(0.12, 0.135, 0.11, blue, 0, 0.135, -0.09), antBox(0.15, 0.02, 0.145, yellow, 0, 0.212, -0.09),
      antRod(0.017, 0.017, 0.06, black, 0, 0.19, 0.1), antRod(0.033, 0.02, 0.03, black, 0, 0.23, 0.1), antRod(0.02, 0.02, 0.03, yellow, 0, 0.172, 0.03));
    for (const s of [-1, 1]) {
      g.add(antBox(0.006, 0.05, 0.055, pane, s * 0.061, 0.158, -0.09));
      for (const [z, r] of [[-0.09, 0.046], [0.02, 0.036], [0.1, 0.036]]) {
        const w = antRod(r, r, 0.022, yellow, s * 0.066, r, z, 24), hub = antRod(r * 0.55, r * 0.55, 0.026, red, s * 0.068, r, z);
        w.rotation.z = hub.rotation.z = Math.PI / 2; g.add(w, hub);
      }
    }
    const plough = antRod(0.02, 0.07, 0.045, yellow, 0, 0.03, 0.155, 4); plough.rotation.y = Math.PI / 4;
    g.add(plough); g.rotation.y = 2;
  },
  n67(g) {
    const tube = (pts, mat, n) => {
      g.add(antMesh(new THREE.TubeGeometry(antCurve(pts), n, 0.026, 14), mat));
      for (const p of [pts[0], pts[pts.length - 1]]) g.add(antBall(0.026, mat, p[0], p[1], 0));
    };
    const pink = antPhong(0xff3b6b), blue = antPhong(0x28b7ff), x = -0.082, y = 0.09;
    const loop = Array.from({ length: 15 }, (_, i) => { const t = Math.PI - i / 14 * ANT_TURN; return [x + Math.cos(t) * 0.052, y + Math.sin(t) * 0.057]; });
    tube([[x + 0.035, 0.262], [x - 0.012, 0.232], [x - 0.043, 0.17], ...loop], pink, 80);
    tube([[0.03, 0.25], [0.085, 0.25], [0.138, 0.25]], blue, 8); tube([[0.138, 0.25], [0.105, 0.15], [0.07, 0.033]], blue, 16);
    const bar = antRod(0.012, 0.012, 0.2, ANT_BLACK, -0.005, 0.006, 0, 10); bar.rotation.z = Math.PI / 2;     // holds both digits
    g.add(bar); g.rotation.y = Math.PI;
  },
  buoy(g) {
    const red = antPhong(0xf0322f), rope = antPhong(0xe9d9a8);
    for (let i = 0; i < 8; i++) {
      const o = antMesh(new THREE.TorusGeometry(0.1, 0.036, 16, 10, Math.PI / 4), i % 2 ? ANT_WHITE : red, 0, 0.13, 0);
      o.rotation.z = i * Math.PI / 4 + Math.PI / 8; g.add(o);
    }
    for (let i = 0; i < 4; i++) {
      const pts = [-0.72, 0, 0.72].map(d => { const a = i * Math.PI / 2 + Math.PI / 4 + d, r = d ? 0.137 : 0.158; return [Math.cos(a) * r, 0.13 + Math.sin(a) * r]; });
      g.add(antMesh(new THREE.TubeGeometry(antCurve(pts), 10, 0.006, 6), rope));
    }
  },
  snow(g) {
    const ball = new THREE.SphereGeometry(0.115, 36, 28), at = ball.attributes.position, n = antV();
    for (let i = 0; i < at.count; i++) {                    // slightly lumpy
      n.fromBufferAttribute(at, i).normalize();
      n.multiplyScalar(0.115 * (1 + 0.05 * Math.sin(n.x * 7 + 1) * Math.sin(n.y * 6) + 0.025 * Math.sin(n.z * 11 + n.y * 5) + 0.012 * Math.sin(n.x * 23) * Math.sin(n.z * 21 + n.y * 17)));
      at.setXYZ(i, n.x, n.y, n.z);
    }
    ball.computeVertexNormals();
    g.add(antMesh(ball, antPhong(0xb9cfe6, { shininess: 5, specular: 0x111111 }), 0, 0.1, 0));
  },
  cactus(g) {
    const green = phongFlat(0x4f9a3f), pot = antPhong(0xc4603a, { shininess: 10 }), petal = antPhong(0xff5fa2);
    const arm = (r, h, x, y, flat) => { const o = antRod(r, r, h, green, x, y, 0, 8); if (flat) o.rotation.z = Math.PI / 2; g.add(o); };
    const cap = (r, x, y) => g.add(antMesh(new THREE.SphereGeometry(r, 8, 6), green, x, y, 0));
    g.add(antRod(0.075, 0.055, 0.075, pot, 0, 0.037, 0), antRod(0.084, 0.084, 0.022, pot, 0, 0.078, 0), antRod(0.07, 0.07, 0.006, antPhong(0x5a3b2e), 0, 0.09, 0));
    arm(0.034, 0.19, 0, 0.18); cap(0.034, 0, 0.275);
    arm(0.019, 0.06, 0.05, 0.15, true); arm(0.021, 0.075, 0.085, 0.18); cap(0.021, 0.085, 0.218);
    arm(0.019, 0.055, -0.048, 0.185, true); arm(0.021, 0.06, -0.08, 0.212); cap(0.021, -0.08, 0.242);
    for (let i = 0; i < 5; i++) g.add(antBall(0.014, petal, Math.cos(i * ANT_TURN / 5) * 0.015, 0.312, Math.sin(i * ANT_TURN / 5) * 0.015, 1, 0.6, 1));
    g.add(antBall(0.009, ANT_YELLOW, 0, 0.32, 0));
  },
  gift(g) {
    const red = antPhong(0xe0202f), lid = antPhong(0xf02c3b), ribbon = antPhong(0x18a14a, { shininess: 90 });
    g.add(antBox(0.18, 0.15, 0.18, red, 0, 0.077, 0), antBox(0.196, 0.04, 0.196, lid, 0, 0.165, 0), antBox(0.04, 0.154, 0.186, ribbon, 0, 0.077, 0), antBox(0.186, 0.154, 0.04, ribbon, 0, 0.077, 0),
      antBox(0.042, 0.044, 0.202, ribbon, 0, 0.165, 0), antBox(0.202, 0.044, 0.042, ribbon, 0, 0.165, 0), antBall(0.02, ribbon, 0, 0.2, 0));
    for (const s of [-1, 1]) { const o = antMesh(new THREE.TorusGeometry(0.036, 0.013, 10, 24), ribbon, s * 0.042, 0.212, 0); o.scale.set(1.15, 0.75, 1.6); o.rotation.z = s * 0.45; g.add(o); }
    g.rotation.y = 0.5;
  },
  crown(g) {
    const gold = antPhong(0xf5b81c, { shininess: 110, specular: 0xffffff, side: THREE.DoubleSide }), gems = [0xe8283f, 0x2468e8, 0x18a14a].map(c => antPhong(c, { shininess: 120 })), n = 60, r = 0.095, pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const a = i / n * ANT_TURN, h = 0.075 + 0.085 * (1 - Math.abs((i / n * 6) % 1 - 0.5) * 2), k = i * 2;
      pos.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(a) * r * 1.16, h, Math.sin(a) * r * 1.16);
      if (i < n) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    g.add(antMesh(antShape(pos, null, idx), gold), antRing(0.097, 0.012, gold, 0, 0.008, 0), antRod(0.095, 0.095, 0.004, antPhong(0x8c1230), 0, 0.01, 0, 30));
    for (let i = 0; i < 6; i++) {
      const a = (i + 0.5) / 6 * ANT_TURN, b = i / 6 * ANT_TURN;
      g.add(antBall(0.017, gold, Math.cos(a) * 0.112, 0.168, Math.sin(a) * 0.112), antBall(0.014, gems[i % 3], Math.cos(b) * 0.102, 0.05, Math.sin(b) * 0.102));
    }
  },
  ball(g) {
    // black patches at the 12 corners of an icosahedron, seams halfway between neighbours
    const f = (1 + Math.sqrt(5)) / 2, spots = [];
    for (const a of [-1, 1]) for (const b of [-f, f]) for (const p of [[0, a, b], [a, b, 0], [b, 0, a]]) spots.push(antV(...p).normalize());
    const map = canvasTexture(512, 256, (c, w, h) => {
      const img = c.createImageData(w, h);
      for (let j = 0, o = 0; j < h; j++) {
        const y = Math.cos((j + 0.5) / h * Math.PI), r = Math.sqrt(1 - y * y);
        for (let i = 0; i < w; i++, o += 4) {
          const a = i / w * ANT_TURN, x = -Math.cos(a) * r, z = Math.sin(a) * r;
          let near = -1, next = -1;
          for (const s of spots) { const d = s.x * x + s.y * y + s.z * z; if (d > near) { next = near; near = d; } else if (d > next) next = d; }
          img.data[o] = img.data[o + 1] = img.data[o + 2] = near > 0.93 || near - next < 0.014 ? 26 : 250; img.data[o + 3] = 255;
        }
      }
      c.putImageData(img, 0, 0);
    });
    g.add(antMesh(new THREE.SphereGeometry(0.118, 36, 28), antPhong(0xffffff, { map }), 0, 0.105, 0));
  }
};

// name, then how it is built: long = mast length against the car's, size = topper size, least = shortest mast that
// keeps it off the roof, bend = how far the tip swings
// against a plain mast, masts = [sideways offset, length] for more than one, mast = its colour
const ANTENNAS = {
  none: { name: 'None' },
  whip: { name: 'Classic Whip', long: 1.15 },
  twin: { name: 'Rally Twins', masts: [[0, 1.15], [0.17, 0.9]], mast: 0xe8e6ee, size: 0.8 },
  led: { name: 'Neon Whip', long: 1.2, bend: 1.2 },
  flag: { name: 'Chequered Flag', long: 1.2, least: 0.42 },
  smile: { name: 'Smiley Ball' },
  duck: { name: 'Rubber Duck' },
  star: { name: 'Super Star' },
  cone: { name: 'Traffic Cone', size: 1.1 },
  pin: { name: 'Pinwheel', long: 1.12 },
  dice: { name: 'Lucky Dice', long: 0.9, size: 0.95 },
  bolt: { name: 'Lightning Bolt' },
  tree: { name: 'Forest Tree' },
  puppy: { name: 'Puppy', size: 1.05 },
  santa: { name: 'Santa Hat', size: 1.1 },
  sun: { name: 'Sunset Sun', size: 1.05 },
  train: { name: 'Toy Train', size: 0.95 },
  n67: { name: '67', size: 1.05 },
  buoy: { name: 'Lifebuoy' },
  snow: { name: 'Snowball' },
  cactus: { name: 'Cactus Pot', size: 1.05 },
  gift: { name: 'Present' },
  crown: { name: 'Gold Crown' },
  ball: { name: 'Football' }
};
const antIds = () => Object.keys(ANTENNAS);

// Join a group's meshes, one mesh per material. Plain colours of the same kind share a material (the colour goes
// into the points), so a topper costs 1-4 draws instead of up to 40.
function antMerge(group) {
  const sets = new Map();
  group.updateMatrixWorld(true);
  group.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, key = [m.type, m.shininess, m.specular && m.specular.getHex(), m.emissive && m.emissive.getHex(), m.side, m.flatShading, m.map && m.map.uuid].join();
    let s = sets.get(key);
    if (!s) sets.set(key, s = { m, pos: [], nor: [], col: [], uv: [], idx: [] });
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), from = s.pos.length / 3, n = g.attributes.position.count, own = g.attributes.color, uv = g.attributes.uv;
    for (let i = 0; i < n; i++) {
      s.pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
      s.nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i));
      if (own) s.col.push(own.getX(i), own.getY(i), own.getZ(i)); else s.col.push(m.color.r, m.color.g, m.color.b);
      s.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    for (let i = 0, c = g.index ? g.index.count : n; i < c; i++) s.idx.push(from + (g.index ? g.index.getX(i) : i));
  });
  return [...sets.values()].map(s => {
    const g = new THREE.BufferGeometry(), mat = s.m.clone();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(s.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3)); if (mat.map) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2));
    g.setIndex(s.idx);
    mat.vertexColors = true; mat.color.setHex(0xffffff);
    return new THREE.Mesh(g, mat);
  });
}
const antTopCache = {};                                     // id -> meshes, kept for good and shared
function antTop(id) {
  if (!antTops[id]) return [];
  if (!antTopCache[id]) {
    const g = new THREE.Group(), inner = new THREE.Group();
    antTops[id](inner); inner.scale.setScalar((ANTENNAS[id].size || 1) * 1.25); g.add(inner);
    antTopCache[id] = antMerge(g);
  }
  return antTopCache[id].map(o => new THREE.Mesh(o.geometry, o.material));
}
// a straight mast of length len, its foot and its spring
function antMast(id, len) {
  const g = new THREE.Group(), a = ANTENNAS[id], short = len < 0.3;
  if (id === 'led') {
    const n = 23;
    for (let i = 0; i < n; i++) g.add(antMesh(new THREE.CylinderGeometry(0.017, 0.017, len * 0.96 / n, 10, 1, i < n - 1), antFlat(new THREE.Color().setHSL(0.48 + 0.42 * (i + 1) / 24, 1, 0.6)), 0, len * (0.04 + 0.96 * (i + 0.5) / n), 0));
    g.add(antRod(0.03, 0.045, 0.07, ANT_BLACK, 0, 0.02, 0, 16));
    return g;
  }
  const r = short ? 0.014 : 0.011;
  g.add(antMesh(new THREE.CylinderGeometry(r, r, len, 8, 20), a.mast ? antPhong(a.mast) : ANT_BLACK, 0, len / 2, 0), antRod(0.03, 0.042, 0.035, ANT_BLACK, 0, 0.012, 0, 16));
  for (let i = 0; i < (short ? 4 : 6); i++) {
    const coil = antMesh(new THREE.TorusGeometry(0.021, 0.006, 6, 14), ANT_CHROME, 0, 0.04 + i * 0.015, 0);
    coil.rotation.x = Math.PI / 2; g.add(coil);
  }
  return g;
}

// put antenna id on a car model ('none' takes it off and frees its masts)
function applyAntenna(m, id) {
  if (!ANTENNAS[id] || !ANT_AT[m.design]) id = 'none';
  if ((m.antenna ? m.antenna.id : 'none') === id) return;
  if (m.antenna) {
    m.chassis.remove(m.antenna.group);
    for (const a of m.antenna.masts) for (const o of a.meshes) { o.geometry.dispose(); o.material.dispose(); }
    m.antenna = null;
  }
  if (id === 'none') return;
  const a = ANTENNAS[id], [z, y, x, base] = ANT_AT[m.design], group = new THREE.Group();
  group.position.set(x, y, z);
  const masts = (a.masts || [[0, a.long || 1]]).map(([side, long]) => {
    const len = Math.max(a.least || 0, base * long), one = new THREE.Group(), top = new THREE.Group(), meshes = antMerge(antMast(id, len));
    for (const o of meshes) o.rest = o.geometry.attributes.position.array.slice();
    one.position.x = side; for (const o of antTop(id)) top.add(o);
    one.add(top, ...meshes); group.add(one);
    return { len, k: a.masts ? long : a.bend || 1, top, meshes };
  });
  group.traverse(o => { if (o.isMesh) o.castShadow = id !== 'led'; });
  m.chassis.add(group);
  m.antenna = { id, group, masts, base, x: 0, z: 0, vx: 0, vz: 0, squash: 0, vs: 0, ax: 0, ay: 0, az: 0, t: 0, last: null, shown: null };
  bendAntenna(m.antenna, 0, 0, 1);
}

// ---- movement
// Bend the masts so the tip of a plain one sits x, z metres off centre. A point u of the way up moves by u squared,
// and turns with the mast; the topper sits on the end.
const antLean = antV(), antTurn = new THREE.Quaternion();
function bendAntenna(a, x, z, stretch) {
  for (const { len, k, top, meshes } of a.masts) {
    const L = len * stretch, bx = x * k, bz = z * k, H = Math.sqrt(Math.max(0.05 * L * L, L * L - bx * bx - bz * bz)), drop = H - L;
    for (const o of meshes) {
      const from = o.rest, at = o.geometry.attributes.position, to = at.array;
      for (let i = 0; i < from.length; i += 3) {
        const u = clamp(from[i + 1] / len, 0, 1), px = from[i], py = from[i + 1] - u * len, pz = from[i + 2];
        let tx = 2 * bx * u, ty = L + 2 * drop * u, tz = 2 * bz * u;
        const n = 1 / Math.hypot(tx, ty, tz); tx *= n; ty *= n; tz *= n;
        const q = (px * tx + pz * tz) / (1 + ty);           // turn (px, py, pz) from straight up to the mast's direction
        to[i] = bx * u * u + px + (py - q) * tx;
        to[i + 1] = u * L + drop * u * u + py * ty - px * tx - pz * tz;
        to[i + 2] = bz * u * u + pz + (py - q) * tz;
      }
      at.needsUpdate = true; o.frustumCulled = false;
    }
    antLean.set(2 * bx, L + 2 * drop, 2 * bz).normalize();
    top.position.set(bx, H, bz); top.quaternion.copy(antTurn.setFromUnitVectors(ANT_UP, antLean));
  }
}
// The spring (same movement as the clip Joshua saw, 12-24): the tip leans away from the way the car is pushed, the
// wind presses it back, the road makes it buzz. Car frame: +x = the car's left, +z = its nose.
function swayAntenna(car, dt) {
  const a = car.model.antenna;
  if (!a || !(dt > 0)) return;
  const short = a.base < 0.3, w = short ? 17 : 13.5, soft = short ? 0.7 : 1, damp = 0.13, reach = a.base * 0.62;      // sway speed (rad/s), how much it feels, how soon it settles, furthest bend
  const c = Math.cos(car.heading), s = Math.sin(car.heading), v = Math.hypot(car.vx || 0, car.vz || 0), cap = q => clamp(q, -45, 45), now = { vx: car.vx || 0, vz: car.vz || 0, y: car.y || 0, vy: 0 };
  if (a.last) {
    const k = Math.min(1, dt * 25), dx = (now.vx - a.last.vx) / dt, dz = (now.vz - a.last.vz) / dt;
    now.vy = (now.y - a.last.y) / dt;
    a.ax += (cap(dx * c - dz * s) - a.ax) * k; a.az += (cap(dx * s + dz * c) - a.az) * k; a.ay += (cap((now.vy - a.last.vy) / dt) - a.ay) * k;
  }
  a.last = now;
  const n = Math.max(1, Math.ceil(dt * 480)), h = dt / n, road = Math.min(1, v / 60), wind = -0.0035 * v * v;
  for (let i = 0; i < n; i++) {
    a.t += h; const t = a.t;
    const bx = road * (5 * Math.sin(t * 15.1) * Math.sin(t * 2.3) + 3 * Math.sin(t * 23.7 + 1)), bz = road * (5 * Math.sin(t * 13.3 + 2) * Math.sin(t * 1.7) + 3 * Math.sin(t * 27.1));
    a.vx += (-w * w * a.x - 2 * damp * w * a.vx - a.ax * soft + bx) * h; a.vz += (-w * w * a.z - 2 * damp * w * a.vz - a.az * soft + wind + bz) * h;
    a.x += a.vx * h; a.z += a.vz * h;
    a.vs += (-900 * a.squash - 9 * a.vs - a.ay * 1.2 + road * 14 * Math.sin(t * 31)) * h; a.squash += a.vs * h;
  }
  const r = Math.hypot(a.x, a.z), q = r > 1e-6 ? reach * Math.tanh(r / reach) / r : 1;       // bends less and less near the limit
  const x = a.x * q, z = a.z * q, stretch = 1 + clamp(a.squash, -0.12, 0.08), was = a.shown;
  if (was && Math.abs(was[0] - x) + Math.abs(was[1] - z) + Math.abs(was[2] - stretch) < 2e-4) return;       // at rest
  a.shown = [x, z, stretch];
  bendAntenna(a, x, z, stretch);
}
// a flick when it goes on in the Garage
function flickAntenna(m) { const a = m.antenna; if (a) { a.vx = 1.1 * Math.sqrt(a.base); a.vz = -0.6 * Math.sqrt(a.base); } }
// where the Garage picture's camera stands: behind the car, far enough back to fit the whole antenna, from its foot to the
// top of the tallest topper (ANT_TALL above the mast)
const ANT_TALL = 0.45;
const antennaView = design => { const [z, y, x, len] = ANT_AT[design], h = len + ANT_TALL; return [3.75, 0.1, 2.15 * h + 0.2, x, y + h / 2, z]; };
