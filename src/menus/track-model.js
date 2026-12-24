// The spinning 3D model of the picked track on the track screen (Joshua 12-24), under the flyover video.
// The road and its real climbs, bridges and dips stand on a small slab of land with contour lines.
// Built from the track's own data, so new tracks get one by themselves. One small canvas of its own,
// drawn only while it is on the page.
// To show it anywhere in the menus: mountTrackModel(box, def), after the box is on the page. def is any track or
// its reverse (def.rev); call it again to switch. The box needs a size and the class modelBox. There is one model
// at a time, and it leaves by itself when its box is removed.
const MODEL_TURN = 10;                        // seconds for one full turn
const MODEL_RINGS = 30, MODEL_SPOKES = 84, MODEL_EDGE = 1.16, MODEL_CONTOURS = 9;
const trackModel = { canvas: null, renderer: null, scene: null, camera: null, spin: null, def: null, tall: 0, failed: false, size: '', built: new Map(),
  angle: 0.5, drag: null, idle: SPIN_WAIT + SPIN_EASE, last: 0 };
const MODEL_KEEP = 4;                        // models kept ready, so moving between a cup's tracks is instant

// Scale a track to a radius of 1. Heights are stretched so an almost flat track still shows its shape,
// and a hillier track always stands taller than a flatter one.
function modelShape(def) {
  const T = def.data, n = T.n;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, h0 = Infinity, h1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, T.PX[i]); x1 = Math.max(x1, T.PX[i]); z0 = Math.min(z0, T.PZ[i]); z1 = Math.max(z1, T.PZ[i]);
    h0 = Math.min(h0, T.H[i]); h1 = Math.max(h1, T.H[i]);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  let R = 0;
  for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(T.PX[i] - cx, T.PZ[i] - cz));
  const span = Math.max(1, h1 - h0), tall = Math.min(0.55, 0.15 + 1.5 * span / R);
  const pts = [];
  for (let i = 0; i < n; i++) {
    pts.push({ x: (T.PX[i] - cx) / R, z: (T.PZ[i] - cz) / R, y: (T.H[i] - h0) / span * tall, nx: T.NX[i], nz: T.NZ[i],
      up: !!(T.TOP?.[i] || T.BR?.[i] || T.HW?.[i]) });      // up: on a bridge or a highway deck, off the ground
  }
  return { T, pts, tall };
}

// The land's height at a point: a blend of the road heights around it, always kept just under the road.
function modelLand(pts, tall) {
  const step = Math.max(1, Math.round(pts.length / 260)), base = pts.filter((p, i) => i % step === 0);
  const ground = base.filter(p => !p.up);
  return (x, z) => {
    let sum = 0, weight = 0, roof = Infinity;
    for (const p of ground) {
      const d = (p.x - x) ** 2 + (p.z - z) ** 2 + 0.0015, w = 1 / (d * d);
      sum += w * p.y; weight += w;
    }
    for (const p of base) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 0.0081) roof = Math.min(roof, p.y - (p.up ? 0.075 : 0.022));
    return Math.max(-0.06, Math.min(weight ? sum / weight - 0.024 : -0.04, roof, tall));
  };
}

function modelMesh(pos, col, idx) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
}

function buildTrackModel(def) {
  const { T, pts, tall } = modelShape(def), land = modelLand(pts, tall), group = new THREE.Group();
  const [light, dark] = (BIOME_ART[folderOf(def)] || BIOME_ART.forest).split(',').map(c => new THREE.Color(c));
  const high = light.clone().lerp(new THREE.Color('#ffffff'), 0.3), tint = new THREE.Color();

  // Land: rings of points, coloured by height, with a skirt down to a flat bottom.
  const pos = [], col = [], idx = [], S = MODEL_SPOKES;
  for (let r = 0; r <= MODEL_RINGS + 1; r++) for (let s = 0; s < S; s++) {
    const a = s / S * 2 * Math.PI, rad = MODEL_EDGE * Math.min(r, MODEL_RINGS) / MODEL_RINGS, skirt = r > MODEL_RINGS;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad, y = skirt ? -0.17 : land(x, z);
    pos.push(x, y, z);
    if (skirt) tint.copy(dark).multiplyScalar(0.6);
    else tint.copy(dark).lerp(light, Math.min(1, 0.12 + 1.05 * Math.max(0, y) / tall)).lerp(high, 0.45 * Math.max(0, y / tall - 0.5));
    col.push(tint.r, tint.g, tint.b);
    if (r <= MODEL_RINGS) {
      const a0 = r * S + s, a1 = r * S + (s + 1) % S;
      idx.push(a0, a1, a0 + S, a1, a1 + S, a0 + S);
    }
  }
  group.add(modelMesh(pos, col, idx));

  // Contour lines: where each height level cuts the land's triangles.
  const lines = [], top = MODEL_RINGS * S * 6;
  for (let t = 0; t < top; t += 3) {
    const v = [0, 1, 2].map(k => idx[t + k] * 3);
    for (let c = 1; c < MODEL_CONTOURS; c++) {
      const level = tall * c / MODEL_CONTOURS, cut = [];
      for (let k = 0; k < 3; k++) {
        const a = v[k], b = v[(k + 1) % 3], ya = pos[a + 1], yb = pos[b + 1];
        if (ya > level === yb > level) continue;
        const f = (level - ya) / (yb - ya);
        cut.push(lerp(pos[a], pos[b], f), level + 0.004, lerp(pos[a + 2], pos[b + 2], f));
      }
      if (cut.length === 6) lines.push(...cut);
    }
  }
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  group.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34 })));

  // Road: a raised band with sides; bridges and highways are thin decks on posts. The colours are
  // the flat map's: white for road, brown for offroad (darker here, as the lights brighten it).
  const rp = [], rc = [], ri = [], half = 0.03;
  const paved = new THREE.Color(MAP_ROAD), dirt = new THREE.Color(MAP_DIRT).multiplyScalar(0.66), post = new THREE.Color('#b9b2c9');
  const quad = (a, b, c, d, color, shade) => {
    const k = rp.length / 3;
    rp.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) rc.push(color.r * shade, color.g * shade, color.b * shade);
    ri.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const hop = 2, every = 14;
  for (let i = 0; i < T.n; i += hop) {
    const p = pts[i], q = pts[(i + hop) % T.n < hop ? 0 : i + hop];
    const color = mapDirt(def, i) ? dirt : paved;
    const edge = (o, s, y) => [o.x + o.nx * half * s, o.y + y, o.z + o.nz * half * s];
    const deep = p.up ? -0.03 : -0.06;
    quad(edge(p, 1, 0.012), edge(p, -1, 0.012), edge(q, -1, 0.012), edge(q, 1, 0.012), color, 1);
    for (const s of [1, -1]) quad(edge(p, s, 0.012), edge(q, s, 0.012), edge(q, s, deep), edge(p, s, deep), color, 0.6);
    if (p.up && i % every === 0) {
      const foot = land(p.x, p.z) - 0.02, w = 0.009, y = p.y - 0.02;
      // no post where it would come down on a road passing underneath
      const blocked = pts.some(o => o.y < p.y - 0.05 && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 0.0025);
      if (y > foot && !blocked) for (const [dx, dz] of [[w, 0], [0, w]])
        quad([p.x - dx, y, p.z - dz], [p.x + dx, y, p.z + dz], [p.x + dx, foot, p.z + dz], [p.x - dx, foot, p.z - dz], post, 1);
    }
  }
  group.add(modelMesh(rp, rc, ri));

  // Start line in the flat map's orange, with an arrow over it pointing the way you drive.
  const start = pts[0], orange = new THREE.MeshBasicMaterial({ color: 0xffa726 });
  const heading = Math.atan2(T.TX[0], T.TZ[0]);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.035), orange);
  bar.position.set(start.x, start.y + 0.014, start.z); bar.rotation.y = heading;
  const head = new THREE.BufferGeometry();     // a flat arrowhead with a notch, drawn from both sides
  head.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.13, 0.085, 0, -0.08, 0, 0, -0.035, -0.085, 0, -0.08], 3));
  head.setIndex([0, 1, 2, 0, 2, 3]);
  const aim = new THREE.Mesh(head, new THREE.MeshBasicMaterial({ color: 0xffa726, side: THREE.DoubleSide }));
  aim.position.set(start.x, start.y + 0.12, start.z); aim.rotation.y = heading;
  group.add(bar, aim);
  return { group, tall };
}

function pickTrackModel(def) {
  const m = trackModel;
  if (m.def === def) return;
  if (m.spin) m.scene.remove(m.spin);
  const model = m.built.get(def) || buildTrackModel(def);
  m.built.delete(def); m.built.set(def, model);            // the newest is last, the oldest is dropped
  if (m.built.size > MODEL_KEEP) {
    const [old, gone] = m.built.entries().next().value;
    m.built.delete(old);
    gone.group.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } });
  }
  m.def = def; m.spin = model.group; m.tall = model.tall;
  m.idle = SPIN_WAIT + SPIN_EASE;                           // a newly picked track turns straight away (Joshua 12-24)
  m.scene.add(m.spin);
  if (m.size) aimTrackModel();
}

// Drag sideways with the mouse or a finger to turn it (Joshua 12-24). Like the car in the menus, it waits
// SPIN_WAIT seconds after you let go, then eases back into its own turn from where you left it.
function bindModelTurn() {
  const m = trackModel, el = m.canvas;
  el.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    m.drag = { x: e.clientX, angle: m.angle, id: e.pointerId };
  };
  el.onpointermove = e => {
    if (m.drag && m.drag.id === e.pointerId) m.angle = m.drag.angle + (e.clientX - m.drag.x) / el.getBoundingClientRect().width * 1.2 * Math.PI;
  };
  el.onlostpointercapture = () => { m.drag = null; m.idle = 0; };
}

// Put the model of this track in a box on a menu.
function mountTrackModel(box, def) {
  const m = trackModel;
  if (!m.renderer && !m.failed) {
    try {
      m.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      m.canvas = m.renderer.domElement;
      m.canvas.id = 'trackModel';
      m.canvas.setAttribute('role', 'img');
      bindModelTurn();
      m.scene = new THREE.Scene();
      m.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
      m.scene.add(new THREE.HemisphereLight(0xffffff, 0x8a86b8, 0.72));
      const sun = new THREE.DirectionalLight(0xfff0d8, 0.55);
      sun.position.set(-3, 4, 2); m.scene.add(sun);
    } catch (err) { m.failed = true; }
  }
  if (m.failed) {                            // no second 3D canvas on this device: the flat map
    box.innerHTML = '<img src="' + MINI[TRACKS.indexOf(def.base)] + '" alt="">';
    return;
  }
  if (m.canvas.parentNode !== box) box.appendChild(m.canvas);
  m.canvas.setAttribute('aria-label', '3D map of ' + def.name);
  pickTrackModel(def);
  drawTrackModel();
}

// Look down at about 35 degrees, as close as fits the whole slab at every angle.
function aimTrackModel() {
  const m = trackModel, pitch = 0.62, sin = Math.sin(pitch), cos = Math.cos(pitch);
  const t = Math.tan(m.camera.fov * Math.PI / 360) * 0.98;
  let best = Infinity, mid = 0;
  for (let look = -0.3; look < 0.4; look += 0.02) {
    let dist = 0;
    for (let a = 0; a <= 12; a++) for (const y of [-0.17, m.tall]) {
      const side = Math.sin(a / 12 * Math.PI) * MODEL_EDGE, front = Math.cos(a / 12 * Math.PI) * MODEL_EDGE, rise = y - look;
      dist = Math.max(dist, front * cos + rise * sin + Math.max(Math.abs(rise * cos - front * sin) / t, side / (t * m.camera.aspect)));
    }
    if (dist < best) { best = dist; mid = look; }
  }
  m.camera.position.set(0, mid + best * sin, best * cos);
  m.camera.lookAt(0, mid, 0);
}

function drawTrackModel() {
  const m = trackModel;
  if (!m.spin || !m.canvas.isConnected) return;
  const box = m.canvas.parentNode, w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  const ratio = Math.min(2, (window.devicePixelRatio || 1) * uiS), size = w + 'x' + h + 'x' + ratio;
  if (m.size !== size) {
    m.size = size;
    m.renderer.setPixelRatio(ratio);
    m.renderer.setSize(w, h, false);
    m.camera.aspect = w / h;
    m.camera.updateProjectionMatrix();
    aimTrackModel();
  }
  const now = performance.now() / 1000, dt = Math.min(0.25, now - m.last);
  m.last = now;
  if (!m.drag && !quietMenus.matches) {
    m.idle += dt;
    m.angle += dt * 2 * Math.PI / MODEL_TURN * smooth01(clamp((m.idle - SPIN_WAIT) / SPIN_EASE, 0, 1));
  }
  m.spin.rotation.y = m.angle;
  m.renderer.render(m.scene, m.camera);
}
