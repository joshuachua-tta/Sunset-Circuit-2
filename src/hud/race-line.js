// ---------------------------------------------------------------- racing line on the road
// Joshua 01-02: arrows on the road along the racing line, for every difficulty, with a switch on the pause menu.
// Green: go. Yellow: ease off. Red: brake, you are too fast for that spot. The colours are worked out from your own
// car and your speed right now, so they turn green again as you slow down. Only a guide: it never touches the driving.
// On at first on Easy, off on the others; the switch is remembered for each difficulty.
const RL_GAP = 6, RL_COUNT = 34;                         // metres between arrows, and how many lie ahead of you
const RL_TIP = [[0, 1.9], [1.15, 0.5], [1.15, -0.9], [0, 0.5], [-1.15, -0.9], [-1.15, 0.5]];      // one arrow seen from above: sideways, forwards
const RL_GO = [0.16, 0.95, 0.42], RL_EASE = [1, 0.8, 0.1], RL_STOP = [1, 0.14, 0.12];
const raceLinePos = new Float32Array(RL_COUNT * 18), raceLineCol = new Float32Array(RL_COUNT * 24);
const raceLineGeo = new THREE.BufferGeometry();
raceLineGeo.setAttribute('position', new THREE.BufferAttribute(raceLinePos, 3).setUsage(THREE.DynamicDrawUsage));
raceLineGeo.setAttribute('color', new THREE.BufferAttribute(raceLineCol, 4).setUsage(THREE.DynamicDrawUsage));
raceLineGeo.setIndex(Array.from({ length: RL_COUNT }, (_, i) => [0, 1, 3, 1, 2, 3, 0, 3, 5, 3, 4, 5].map(k => i * 6 + k)).flat());
const raceLineMesh = new THREE.Mesh(raceLineGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
raceLineMesh.frustumCulled = false; raceLineMesh.visible = false;
scene.add(raceLineMesh);

const raceLineKey = () => 'raceLine-' + (sunsetDuel?.apex ? 'Apex' : difficulty);
const raceLineOn = () => { const v = store.get(raceLineKey()); return v == null || v === '' ? difficulty === 'Easy' : v === '1'; };
let raceLineShow = false;                                // read once per race and on the switch, not every frame
function setRaceLine(on) { store.set(raceLineKey(), on ? '1' : '0'); raceLineShow = on; }

// The fastest your car can be at each sample and still make the bends after it: the steering equation rivalPlan uses,
// without the rivals' own limits, then worked backwards with your brakes.
let raceLineFor = null;                                  // what the plan below was made for
function raceLinePlan() {
  const now = [LINE, CURVE, carType.hiTurn, carType.brakePower, speedScale()];
  if (raceLineFor && now.every((x, k) => x === raceLineFor[k])) return raceLineFor.v;
  const h = 24 * carType.hiTurn, v = new Float64Array(SAMPLES), x = i => PX[i] + NX[i] * LINE[i], z = i => PZ[i] + NZ[i] * LINE[i];
  for (let i = 0; i < SAMPLES; i++) v[i] = .5 * h * (Math.sqrt(1 + 4 * (looseAt(i) ? 1.65 : 2.52) / (h * Math.max(CURVE[i], 1e-5))) - 1);
  // Dirt is driven sideways, faster than that equation allows: go by the recorded lap there, 7% slower.
  if (learned?.v) for (let i = 0; i < SAMPLES; i++) if (looseAt(i)) v[i] = Math.max(v[i], learned.v[i] * (learned.s ? speedScale() : 1) * 0.93 * Math.min(1, carType.hiTurn));
  for (let n = 2 * SAMPLES - 1; n >= 0; n--) {
    const i = n % SAMPLES, j = wrap(i + 1);
    v[i] = Math.min(v[i], Math.sqrt(v[j] ** 2 + 2 * 29 * carType.brakePower * gripAt(i) * Math.hypot(x(i) - x(j), z(i) - z(j))));
  }
  raceLineFor = now; now.v = v;
  return v;
}
function updateRaceLine() {
  const show = raceLineShow && mode !== 'test' && (state === 'race' || (state === 'countdown' && intro <= 0));
  raceLineMesh.visible = show;
  if (!show) return;
  const plan = raceLinePlan(), p = player, speed = Math.abs(p.speed || 0), lap = Math.round(TRACK_LEN / RL_GAP), step = SAMPLES / lap;     // a whole number of arrows round the lap
  const first = Math.ceil(p.prog / step), night = NIGHT ? 0.62 : 0.85;
  for (let n = 0; n < RL_COUNT; n++) {
    const k = first + n, at = k * step, slot = ((k % RL_COUNT) + RL_COUNT) % RL_COUNT, i = wrap(Math.floor(at)), f = at - Math.floor(at), j = wrap(i + 1);
    const d = lerp(LINE[i], LINE[j], f), a = trackPoint(at - 0.5, lerp(LINE[wrap(Math.floor(at - 0.5))], LINE[wrap(Math.floor(at - 0.5) + 1)], wrapPart(at - 0.5)));
    const b = trackPoint(at + 0.5, lerp(LINE[wrap(Math.floor(at + 0.5))], LINE[wrap(Math.floor(at + 0.5) + 1)], wrapPart(at + 0.5)));
    const mid = trackPoint(at, d), len = Math.hypot(b.x - a.x, b.z - a.z) || 1, fx = (b.x - a.x) / len, fz = (b.z - a.z) / len, slope = (b.y - a.y) / len;
    const tilt = lerp(roadSlope(i, d), roadSlope(j, d), f), side = fz * NX[i] - fx * NZ[i] < 0 ? -1 : 1;         // which way is up the bank
    const far = (at - p.prog) * SEG, show1 = clamp((far - 3) / 6, 0, 1) * clamp((RL_COUNT * RL_GAP - far) / 60, 0, 1) * night;
    const over = speed / plan[i], [from, to, t] = over < 1 ? [RL_GO, RL_EASE, clamp((over - 0.93) / 0.07, 0, 1)] : [RL_EASE, RL_STOP, clamp((over - 1) / 0.08, 0, 1)];
    for (let c = 0; c < 6; c++) {
      const [s, fw] = RL_TIP[c], o = (slot * 6 + c);
      raceLinePos[o * 3] = mid.x + fx * fw + fz * s;
      raceLinePos[o * 3 + 1] = mid.y + slope * fw + tilt * side * s + ROAD_SURFACE_Y + 0.05;
      raceLinePos[o * 3 + 2] = mid.z + fz * fw - fx * s;
      for (let q = 0; q < 3; q++) raceLineCol[o * 4 + q] = lerp(from[q], to[q], t);
      raceLineCol[o * 4 + 3] = show1;
    }
  }
  raceLineGeo.attributes.position.needsUpdate = raceLineGeo.attributes.color.needsUpdate = true;
}
const wrapPart = x => x - Math.floor(x);
