// where number decals go: found by firing rays at the body (both doors, roof)
function decalSpots(design) {
  const g = designGeo[design];
  if (g.decals) return g.decals;
  const mesh = new THREE.Mesh(g.paint, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  g.paint.computeBoundingBox(); g.glass.computeBoundingBox();
  const b = g.paint.boundingBox, gb = g.glass.boundingBox, ray = new THREE.Raycaster(), out = [];
  const yDoor = b.min.y + (b.max.y - b.min.y) * 0.36, zMid = (gb.min.z + gb.max.z) / 2;
  for (const sx of [-1, 1]) {
    ray.set(new THREE.Vector3(sx * 3, yDoor, zMid - 0.1), new THREE.Vector3(-sx, 0, 0));
    const hit = ray.intersectObject(mesh)[0];
    if (hit) out.push({ p: hit.point.clone(), n: new THREE.Vector3(sx, 0, 0), size: 0.5 });
  }
  ray.set(new THREE.Vector3(0, b.max.y + 2, zMid - 0.15), new THREE.Vector3(0, -1, 0));
  const top = ray.intersectObject(mesh)[0];
  if (top && top.face && top.face.normal.y > 0.6 && top.point.y > gb.max.y - 0.1) out.push({ p: top.point.clone(), n: new THREE.Vector3(0, 1, 0), size: 0.6, roof: true });
  return (g.decals = out);
}
// Side details (door lines, vents, number boards, sills, mirrors) are pulled
// onto the body surface so none of them float off the side of the car.
function snapToBody(parts, paintGeo) {
  const body = new THREE.Mesh(paintGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(), box = new THREE.Box3(), c = new THREE.Vector3();
  for (const [geo] of parts) {
    geo.computeBoundingBox(); box.copy(geo.boundingBox); box.getCenter(c);
    if (Math.abs(c.x) < 0.55) continue;
    const sx = Math.sign(c.x), inner = sx > 0 ? box.min.x : -box.max.x, outer = sx > 0 ? box.max.x : -box.min.x;
    let surf = null;
    for (const z of [c.z, box.min.z + 0.02, box.max.z - 0.02]) {
      ray.set(new THREE.Vector3(sx * 3, c.y, z), new THREE.Vector3(-sx, 0, 0));
      const h = ray.intersectObject(body)[0];
      if (h) surf = Math.max(surf == null ? -1 : surf, Math.abs(h.point.x));
    }
    if (surf == null) continue;
    let move = 0;
    if (inner - surf > 0.012) move = inner - surf - 0.004;                                        // floating: sit it on the body
    if (outer - move - surf > 0.06 && box.max.y - box.min.y < 0.2) move = outer - surf - 0.04;     // sills: no more than 4 cm proud
    if (move > 0) { geo.translate(-sx * move, 0, 0); geo.computeBoundingBox(); }
  }
}
for (const [id, build] of Object.entries(DESIGNS)) {
  const P = { paint: [], glass: [], detail: [], light: [] };
  build(P);
  { const bodyGeo = mergeGeos(P.paint.map(g => [g])); snapToBody(P.detail, bodyGeo); snapToBody(P.light, bodyGeo); }
  // Joshua (11-30): no car longer than 4.5 m. Anything over 4.3 m is squeezed
  // front-to-back so the longest (4.86 m) comes out at 4.48 m, keeping the order.
  {
    const box = new THREE.Box3();
    const all = [...P.paint, ...P.glass, ...P.detail.map(d => d[0]), ...P.light.map(d => d[0])];
    all.forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
    const len = box.max.z - box.min.z;
    if (len > 4.3) {
      const k = (4.3 + (len - 4.3) * 0.32) / len;
      // small parts (lamps, pipes, badges) slide with the body instead of being
      // squashed, so round tail lamps and exhausts stay round
      const small = new Set([...P.detail, ...P.light].map(d => d[0]).filter(g => g.boundingBox.max.z - g.boundingBox.min.z < 0.35));
      all.forEach(g => {
        if (small.has(g)) { const cz = (g.boundingBox.max.z + g.boundingBox.min.z) / 2; g.translate(0, 0, cz * (k - 1)); }
        else g.scale(1, 1, k);
        g.computeBoundingBox();
      });
      P.wheel.z *= k;
      if (P.exhaust) P.exhaust.forEach(e => { e[2] *= k; });
    }
  }
  const w = P.wheel;
  designGeo[id] = {
    wheel: w, wheels: {}, exhaust: P.exhaust,
    paint: mergeGeos(P.paint.map(g => [g])), glass: mergeGeos(P.glass.map(g => [g])),
    detail: mergeColoured(P.detail.filter(([, hex]) => !PART_OF[hex])),
    parts: Object.fromEntries(['trim', 'chrome', 'stripe'].map(k => [k, mergeColoured(P.detail.filter(([, hex]) => PART_OF[hex] === k))])),
    light: mergeColoured(P.light.filter(([, hex]) => hex !== COL.red)),
    // tail lamps are their own mesh so they can light up, with one glow per side
    brake: mergeColoured(P.light.filter(([, hex]) => hex === COL.red)), glowAt: brakeGlowSpots(P.light)
  };
}

function makeCarModel(colour, design, custom) {
  design = design || 'drifter';
  const g = designGeo[design], w = g.wheel;
  const group = new THREE.Group(), chassis = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color: colour, specular: 0x5a5a5a, shininess: 60 });
  const glass = glassMat.clone();
  const parts = {};
  chassis.add(new THREE.Mesh(g.paint, paint), new THREE.Mesh(g.glass, glass), new THREE.Mesh(g.detail, detailMat), new THREE.Mesh(g.light, lightMat));
  for (const [k, geo] of Object.entries(g.parts)) {
    parts[k] = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (geo.attributes.position.count) chassis.add(new THREE.Mesh(geo, parts[k]));
  }
  parts.rims = new THREE.MeshLambertMaterial({ vertexColors: true });
  // tail lamps: dim normally, bright red with a glow when braking, a faint
  // yellow glow on the handbrake
  const brakeMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: BRAKE_DIM });
  chassis.add(new THREE.Mesh(g.brake, brakeMat));
  const glowMat = new THREE.SpriteMaterial({ map: softDot, color: 0xff2a3c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const glows = g.glowAt.map(p => { const sp = new THREE.Sprite(glowMat); sp.position.copy(p); sp.scale.set(0.8, 0.55, 1); sp.visible = false; chassis.add(sp); return sp; });
  group.add(chassis);
  const wheels = [], steerers = [], tyres = [], rims = [];
  const wg = wheelFor(design, 'stock');
  const wx = w.x - 0.1;                  // wheels tucked a little further under the body
  for (const z of [w.z, -w.z]) for (const x of [-wx, wx]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, w.r, z);
    const wheel = new THREE.Group(), tyre = new THREE.Mesh(wg.tyre, tyreMat), rim = new THREE.Mesh(wg.rim, parts.rims);
    wheel.add(tyre, rim); tyres.push(tyre); rims.push(rim);
    pivot.add(wheel); group.add(pivot); wheels.push(wheel);
    if (z > 0) steerers.push(pivot);
  }
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.1;
  group.add(shadow);
  chassis.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const beam = new THREE.Mesh(beamGeo, beamMat.clone());
  beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.16, w.z + w.r + 9.2);
  beam.visible = false;
  group.add(beam);
  // underglow: road pools front and back, and a strip under each bumper (hidden until chosen)
  const ugPool = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const ugStrip = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ug = new THREE.Group(); ug.visible = false;
  for (const sgn of [1, -1]) {
    const pool = new THREE.Mesh(glowPoolGeo, ugPool); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.15, sgn * (w.z + 0.45)); ug.add(pool);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(wx * 1.7, 0.035, 0.06), ugStrip); strip.position.set(0, 0.2, sgn * (w.z + w.r * 0.9)); ug.add(strip);
  }
  const midPool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4 * w.z), ugPool); midPool.rotation.x = -Math.PI / 2; midPool.position.y = 0.14; midPool.scale.set(1, 1, 1); ug.add(midPool);
  group.add(ug);
  const cast = new THREE.Mesh(shadowGeo, castMat);
  cast.rotation.x = -Math.PI / 2; cast.position.y = 0.09; cast.scale.set(0.9, 0.95, 1);
  const contact = new THREE.Mesh(contactGeo(wx, w.z, w.r), contactMat);
  contact.position.y = 0.12;
  cast.visible = gfx.shadows && !gfx.rtshadows; contact.visible = gfx.shadows;
  group.add(cast, contact);
  const flame = flameMat.clone(), flameCore = flameCoreMat.clone();
  const flames = [];
  for (const [x, y, z] of g.exhaust || []) {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(flameGeo, flame), new THREE.Mesh(flameCoreGeo, flameCore));
    f.position.set(x, y, z); f.visible = false;
    chassis.add(f); flames.push(f);
  }
  scene.add(group);
  const model = { group, chassis, wheels, steerers, paint, glass, parts, tyres, rims, flame, flameCore, flames, brakeMat, glowMat, glows, lightMode: 0, design, decals: [], cast, contact, finish: 'gloss', beam, wheelX: wx, wheelZ: w.z, ug, ugPool, ugStrip };
  if (custom) applyCustom(model, custom); else reflectModel(model);
  return model;
}

