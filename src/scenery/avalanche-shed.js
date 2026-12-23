// Avalanche sheds (Mountain Hard, Joshua's sketch 12-13): a concrete gallery over the road on the long
// bridge. A solid wall on the mountain side (the side the rest of the track lies on), square columns on
// the open side every ~6 m, a roof sloping down to the open side with snow piled on top, and small
// lamps under the roof (lit at night). TRACK.data.SHED marks the samples (def.shed [from, to] spans).
const SHED_H = 7.2;
// The roof (with its snow and lamps) is hidden while the TV start runs (cineOn): the grid pan looks
// straight down from 13 m, and in reverse the grid stands under the shed. It comes back at GO, under the white flash.
let shedRoof = null;
function updateShedRoof() { if (shedRoof) shedRoof.visible = !cineOn; }
// the mountain side of the road: +1, -1, or 0 on a track without a shed
function shedSide() {
  const S = TRACK.data.SHED; if (!S) return 0;
  let cx = 0, cz = 0; for (let i = 0; i < SAMPLES; i++) { cx += PX[i]; cz += PZ[i]; } cx /= SAMPLES; cz /= SAMPLES;
  const mid = Math.max(0, S.indexOf(1));
  return Math.sign((cx - PX[mid]) * NX[mid] + (cz - PZ[mid]) * NZ[mid]) || 1;
}
function buildShed(stone) {
  shedRoof = null;
  const S = TRACK.data.SHED; if (!S) return;
  const roofGroup = new THREE.Group();
  const keep = i => S[i] && S[wrap(i + 1)];
  const mid = Math.max(0, S.indexOf(1)), sd = shedSide();   // the mountain side
  const tex = concreteTexture(), conc = lambert(0xd9d6cf, { map: tex, side: THREE.DoubleSide }), dark = lambert(0x8f8a84, { map: tex, side: THREE.DoubleSide });
  const snow = lambert(0xffffff, { side: THREE.DoubleSide });
  const WB = wallAt(mid), Wi = sd * (WB + 0.8), Wo = -sd * (WB + 1.3);
  // the mountain-side wall, from the deck edge up to the roof
  sweep([[sd * WB, 0], [sd * WB, SHED_H], [Wi, SHED_H], [Wi, -1.8], [sd * WB, -1.8]], keep, conc, null, 6);
  // the roof slab, sloping down to the open side, with its underside darker
  const roofMeshes = [];
  roofMeshes.push(sweep([[Wi, SHED_H + 0.9], [Wo, SHED_H + 0.4], [Wo, SHED_H - 0.4]], keep, conc, null, 6));
  roofMeshes.push(sweep([[Wo, SHED_H - 0.4], [Wi, SHED_H]], keep, dark, null, 6));
  // snow on the roof
  roofMeshes.push(sweep([[Wi, SHED_H + 0.9], [Wi + -sd * 0.6, SHED_H + 1.6], [Wo + sd * 0.6, SHED_H + 1.0], [Wo, SHED_H + 0.4]], keep, snow, null, 6));
  for (const m of roofMeshes) if (m) { world.remove(m); roofGroup.add(m); }
  world.add(roofGroup); shedRoof = roofGroup;
  // columns on the open side, and a lamp under the roof every other one
  const cols = [], lights = [];
  for (let i = 0; i < SAMPLES; i++) {
    if (!keep(i) || i % 2) continue;
    const o = -sd * (WB + 0.6), x = PX[i] + NX[i] * o, z = PZ[i] + NZ[i] * o;
    cols.push([x, z, H[i] + BANK[i] * o - 1.8, H[i] + SHED_H - 0.3, Math.atan2(TX[i], TZ[i])]);
    if (i % 4 === 0) lights.push([PX[i] + NX[i] * sd * WB * 0.5, H[i] + SHED_H - 0.7, PZ[i] + NZ[i] * sd * WB * 0.5]);
  }
  if (cols.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), conc, cols.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3(), upv = new THREE.Vector3(0, 1, 0);
    cols.forEach(([x, z, b, t, h], k) => { q.setFromAxisAngle(upv, h); m.compose(v.set(x, b, z), q, sc.set(1, t - b, 1)); im.setMatrixAt(k, m); });
    world.add(im);
  }
  const lampMat = new THREE.MeshBasicMaterial({ color: TRACK.theme.night ? 0xfff0c8 : 0xd8d4c8 });
  if (lights.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, 0.12, 0.4), lampMat, lights.length), m = new THREE.Matrix4();
    lights.forEach(([x, y, z], k) => { m.makeTranslation(x, y, z); im.setMatrixAt(k, m); });
    roofGroup.add(im);
    if (TRACK.theme.night) { glowPoints(lights, 0xffd79a, 3); const gl = world.children[world.children.length - 1]; world.remove(gl); roofGroup.add(gl); }
  }
}
