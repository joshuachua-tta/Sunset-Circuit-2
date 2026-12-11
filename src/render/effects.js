// ---------------------------------------------------------------- tyre smoke
const smoke = [];
let smokeNext = 0;
function buildSmoke() {
  for (let i = 0; i < 96; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ alphaMap: softDot, transparent: true, depthWrite: false, opacity: 0 }));
    sprite.visible = false;
    scene.add(sprite);
    smoke.push({ sprite, life: 0, alpha: 1 });
  }
}
function puff(x, y, z, tint, alpha) {
  const s = smoke[smokeNext = (smokeNext + 1) % smoke.length];
  s.life = 1; s.alpha = alpha || 1; s.sprite.visible = true;
  s.sprite.position.set(x + (Math.random() - 0.5), y + 0.5, z + (Math.random() - 0.5));
  s.sprite.material.color.setHex(tint);
}
function updateSmoke(dt) {
  for (const s of smoke) {
    if (s.life <= 0) continue;
    s.life -= dt * 1.4;
    if (s.life <= 0) { s.sprite.visible = false; continue; }
    const size = 1.2 + (1 - s.life) * 4.5;
    s.sprite.scale.set(size, size, 1);
    s.sprite.position.y += dt * 1.2;
    s.sprite.material.opacity = s.life * 0.5 * s.alpha;
  }
}

// ---------------------------------------------------------------- skid marks
// One mesh holding up to SKID_MAX short dark quads, reused oldest-first.
const SKID_MAX = 1600;
const skidPos = new Float32Array(SKID_MAX * 12);
const skidGeo = new THREE.BufferGeometry();
skidGeo.setAttribute('position', new THREE.BufferAttribute(skidPos, 3).setUsage(THREE.DynamicDrawUsage));
skidGeo.setIndex((() => { const ix = []; for (let i = 0; i < SKID_MAX; i++) { const a = i * 4; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } return ix; })());
const skidMesh = new THREE.Mesh(skidGeo, new THREE.MeshBasicMaterial({ color: 0x0b0810, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide,
  polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
skidMesh.frustumCulled = false;
scene.add(skidMesh);
let skidNext = 0, skidDirty = false;
function clearSkids() { skidPos.fill(0); skidGeo.attributes.position.needsUpdate = true; for (const c of cars) c.skidLast = null; }
function skidMarks(car, on) {
  const m = car.model;
  if (!on || !gfx.skids || !m) { car.skidLast = null; return; }
  const yaw = car.heading + (car.slip || 0), c = Math.cos(yaw), sn = Math.sin(yaw), y = (car.y || 0) + 0.1;
  const now = [-1, 1].map(sd => { const lx = sd * m.wheelX, lz = -m.wheelZ; return [car.x + lx * c + lz * sn, car.z - lx * sn + lz * c]; });
  const last = car.skidLast;
  if (last) {
    const d2 = (now[0][0] - last[0][0]) ** 2 + (now[0][1] - last[0][1]) ** 2;
    if (d2 < 0.16) return;                            // add a piece every 40 cm
    if (d2 < 36) for (let k = 0; k < 2; k++) {
      const [ax, az] = last[k], [bx, bz] = now[k], dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, px = -dz / l * 0.16, pz = dx / l * 0.16;
      skidPos.set([ax + px, last[2], az + pz, ax - px, last[2], az - pz, bx + px, y, bz + pz, bx - px, y, bz - pz], skidNext * 12);
      skidNext = (skidNext + 1) % SKID_MAX; skidDirty = true;
    }
  }
  car.skidLast = [now[0], now[1], y];
}
// ---------------------------------------------------------------- sparks
const SPARK_MAX = 160;
const sparkPos = new Float32Array(SPARK_MAX * 3).fill(-9999), sparkVel = new Float32Array(SPARK_MAX * 3), sparkLife = new Float32Array(SPARK_MAX);
const sparkGeo = new THREE.BufferGeometry();
sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3).setUsage(THREE.DynamicDrawUsage));
const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xffb040, size: 0.7, map: softDot, transparent: true,
  blending: THREE.AdditiveBlending, depthWrite: false }));
sparkPts.frustumCulled = false;
scene.add(sparkPts);
let sparkNext = 0, sparksAlive = 0;
function sparks(x, y, z, vx, vz, count) {
  if (!gfx.sparks) return;
  for (let n = 0; n < count; n++) {
    const i = sparkNext; sparkNext = (sparkNext + 1) % SPARK_MAX;
    sparkPos[i * 3] = x; sparkPos[i * 3 + 1] = y; sparkPos[i * 3 + 2] = z;
    sparkVel[i * 3] = vx * 0.7 + (Math.random() - 0.5) * 7;
    sparkVel[i * 3 + 1] = 1.5 + Math.random() * 4;
    sparkVel[i * 3 + 2] = vz * 0.7 + (Math.random() - 0.5) * 7;
    sparkLife[i] = 0.25 + Math.random() * 0.35;
  }
  sparksAlive = 1;
}
function updateSparks(dt) {
  if (!sparksAlive) return;
  let alive = 0;
  for (let i = 0; i < SPARK_MAX; i++) {
    if (sparkLife[i] <= 0) continue;
    sparkLife[i] -= dt;
    if (sparkLife[i] <= 0) { sparkPos[i * 3 + 1] = -9999; continue; }
    alive++;
    sparkVel[i * 3 + 1] -= 16 * dt;
    sparkPos[i * 3] += sparkVel[i * 3] * dt; sparkPos[i * 3 + 1] += sparkVel[i * 3 + 1] * dt; sparkPos[i * 3 + 2] += sparkVel[i * 3 + 2] * dt;
  }
  sparksAlive = alive;
  sparkGeo.attributes.position.needsUpdate = true;
}

