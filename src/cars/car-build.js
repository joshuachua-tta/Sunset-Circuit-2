// Cone UV runs from the pipe at zero to the tip at one. Keep the selected
// outer colour, with a cool transition around the hot core.
const jetFade = canvasTexture(4, 64, (g, w, h) => {
  const ramp = g.createLinearGradient(0, h, 0, 0);
  ramp.addColorStop(0, '#ffffff');
  ramp.addColorStop(.44, '#ffffffdb');
  ramp.addColorStop(1, '#ffffff00');
  g.fillStyle = ramp; g.fillRect(0, 0, w, h);
});
const jetCore = canvasTexture(4, 64, (g, w, h) => {
  const ramp = g.createLinearGradient(0, h, 0, 0);
  ramp.addColorStop(0, '#ffffff');
  ramp.addColorStop(.38, '#ffffff');
  ramp.addColorStop(.72, '#54edff');
  ramp.addColorStop(1, '#2474ff00');
  g.fillStyle = ramp; g.fillRect(0, 0, w, h);
});
const flameGeo = new THREE.ConeGeometry(0.065, 0.34, 8, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.17);
const flameCoreGeo = new THREE.ConeGeometry(0.048, 0.25, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -0.125);
const flameMat = new THREE.MeshBasicMaterial({ map: jetFade, color: 0xff8a2a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const flameCoreMat = new THREE.MeshBasicMaterial({ map: jetCore, color: 0xcfe8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const designGeo = {};
// the middle of the tail lamps on each side, for the brake glows
function brakeGlowSpots(lights) {
  const sides = { '-1': [], '1': [] }, box = new THREE.Box3(), c = new THREE.Vector3();
  for (const [geo, hex] of lights) {
    if (hex !== COL.red) continue;
    geo.computeBoundingBox(); box.copy(geo.boundingBox).getCenter(c);
    if (Math.abs(c.x) > 0.1) sides[Math.sign(c.x)].push(c.clone());
  }
  return Object.values(sides).filter(l => l.length).map(l => {
    const v = l.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(l.length);
    v.z = Math.min(...l.map(p => p.z)) - 0.06;
    return v;
  });
}
const BRAKE_DIM = 0x8a4a4a;
// which detail colours belong to a part you can repaint in the Garage
const PART_OF = { [COL.trim]: 'trim', [COL.carbon]: 'trim', [COL.chrome]: 'chrome', [COL.white]: 'stripe', 0xf2efe6: 'stripe' };
function wheelFor(design, style) {
  const g = designGeo[design], w = g.wheel;
  return g.wheels[style] || (g.wheels[style] = wheelGeo(w.r, w.w, w.rim, w.spokes, style, w.trail));
}
// Stripe liveries for any car: ribbons laid onto the body by firing rays at it.
// Stripes (ribbons laid on the body) and Vinyls (painted liveries, custom.vinyl) are separate
// slots (Joshua 12-11), so a car can wear both, each in its own colour.
const RIBBONS = { none: 'None', twin: 'Twin', wide: 'Bold' };      // 12-12 (Joshua): only Twin and Bold, both free
const STRIPES = RIBBONS;
const VINYL_NAMES = { none: 'None' };      // filled in below from VINYLS (id -> name)
function stripeGeo(design, style) {
  const g = designGeo[design];
  g.stripes = g.stripes || {};
  if (g.stripes[style] !== undefined) return g.stripes[style];
  const mesh = new THREE.Mesh(g.paint, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  g.paint.computeBoundingBox();
  const b = g.paint.boundingBox, ray = new THREE.Raycaster(), parts = [], down = new THREE.Vector3(0, -1, 0);
  const hitDown = (x, z) => { ray.set(new THREE.Vector3(x, b.max.y + 1, z), down); const h = ray.intersectObject(mesh)[0]; return h && h.face.normal.y > 0.15 ? h.point : null; };
  const lift = 0.014;
  const ribbon = rows => {                       // rows: [[pA, pB] | null, ...] -> quads between neighbours
    const pos = [];
    for (let k = 0; k + 1 < rows.length; k++) {
      const a = rows[k], c = rows[k + 1];
      if (!a || !c) continue;
      if (Math.abs(a[0].y - c[0].y) > 0.22 || Math.abs(a[1].y - c[1].y) > 0.22) continue;   // don't climb up walls
      pos.push(...a[0].toArray(), ...a[1].toArray(), ...c[1].toArray(), ...a[0].toArray(), ...c[1].toArray(), ...c[0].toArray());
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    parts.push([geo, COL.white]);
  };
  const halfW = (b.max.x - b.min.x) / 2;
  const lanes = { twin: [[0.1, 0.27], [-0.27, -0.1]], wide: [[-0.24, 0.24]], both: [[0.1, 0.27], [-0.27, -0.1]] }[style] || [];
  for (const [x0, x1] of lanes) {
    const rows = [];
    for (let z = b.max.z - 0.04; z > b.min.z + 0.04; z -= 0.07) {
      const p0 = hitDown(x0 * halfW / 0.95, z), p1 = hitDown(x1 * halfW / 0.95, z);
      rows.push(p0 && p1 ? [p0.clone().setY(p0.y + lift), p1.clone().setY(p1.y + lift)] : null);
    }
    ribbon(rows);
  }
  if (style === 'side' || style === 'both') {
    const yA = b.min.y + (b.max.y - b.min.y) * 0.5, yB = yA + 0.07;
    for (const sx of [-1, 1]) {
      const rows = [];
      let prevX = null;
      for (let z = b.max.z - 0.15; z > b.min.z + 0.15; z -= 0.07) {
        const hit = y => { ray.set(new THREE.Vector3(sx * 3, y, z), new THREE.Vector3(-sx, 0, 0)); const h = ray.intersectObject(mesh)[0]; return h ? h.point : null; };
        const p0 = hit(yA), p1 = hit(yB);
        const ok = p0 && p1 && Math.abs(p0.x - p1.x) < 0.08 && (prevX == null || Math.abs(p0.x - prevX) < 0.12);
        prevX = p0 ? p0.x : null;
        rows.push(ok ? [p0.clone().setX(p0.x + sx * lift), p1.clone().setX(p1.x + sx * lift)] : null);
      }
      ribbon(rows);
    }
  }
  return (g.stripes[style] = parts.length ? mergeColoured(parts) : null);
}
