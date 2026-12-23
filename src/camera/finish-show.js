// ---------------------------------------------------------------- finish show
// Joshua 12-24, in real seconds from the moment you cross the line: for FINISH_SLOW seconds the game runs at 1/50 speed
// and the picture cuts at once to a trackside camera just past the line, looking back at your car, 10 degrees wider than a
// tight shot of it. That camera never moves. Then the cars drive away at normal speed past the still
// camera. The song's ending plays from the line. At FINISH_LEN the song starts from its beginning and it all fades to the podium,
// where the results are (menus/podium.js). The places, times and rewards are settled before this starts, so the slow
// motion changes nothing. Any key or tap skips it.
const FINISH_SLOW = 3, FINISH_LEN = 5, FINISH_PACE = 1 / 50, FINISH_WIDER = 10;
let fin = null;                               // { t, at, place, spot, aim, fov }
const finEl = document.createElement('div');
finEl.id = 'finishShow'; finEl.hidden = true;
document.body.appendChild(finEl);
finEl.addEventListener('click', () => showSkip());

function startFinishShow(order, place) {
  if (quietMenus.matches) { startPodium(place); return; }
  const p = player, k = p.prog + Math.max(10, Math.abs(p.speed) * 0.4) / SEG, side = p.d > 0 ? -1 : 1, spot = trackPt(k, besideRoad(k, side, RW[wrap(Math.round(k))] + 0.9), 1);
  const far = Math.max(1.5, Math.hypot(p.x - spot.x, p.z - spot.z));
  fin = { t: 0, at: performance.now(), place, spot, aim: new THREE.Vector3(p.x, (p.y || 0) + 0.62, p.z), fov: clamp(2 * Math.atan(2.5 / far) * 180 / Math.PI, 15, 58) + FINISH_WIDER };
  const rival = place > 1 ? order[place - 2] : null, gap = rival && rival.finish != null ? player.finish - rival.finish : null;
  finEl.className = (place <= 3 ? 'p' + place : '') + (side > 0 ? ' right' : '');      // the title stands where the car comes from, so it never covers it
  finEl.innerHTML = '<div class="finCard"><small>' + (place === 1 ? 'Winner' : place <= 3 ? 'Podium' : 'Finish') + '</small><b>' + ordinal(place) + '</b><span>' + fmt(player.finish) +
    (gap != null ? ' · ' + gap.toFixed(2) + ' s behind ' + rival.name : '') + '</span></div>';
  finEl.hidden = false;
  $('panel').classList.add('hidden');         // filled in already; it comes in with the podium
  $('flash').textContent = ''; flashTime = 0;
  const wf = $('whiteflash'); wf.classList.remove('go'); void wf.offsetWidth; wf.classList.add('go');
}
function endFinishShow() {
  if (!fin) return;
  const { place } = fin;
  fin = null; finEl.hidden = true;
  startPodium(place);
}
// how fast the race runs: 1/50 after the line, then back to normal
const finishPace = () => !fin ? 1 : fin.t < FINISH_SLOW ? FINISH_PACE : lerp(FINISH_PACE, 1, smooth01((fin.t - FINISH_SLOW) / 0.25));
const finishBars = () => smooth01(fin.t / 0.25) * smooth01((FINISH_LEN - fin.t) / 0.5);
// The trackside camera stands still from the line until the podium. Without the show (a Time Trial ended from the pause menu, a
// race not finished) it just stays where it was while the screen fades.
function finishCamera(p, dt) {
  shake = 0;
  if (!fin) return;
  const before = fin.t;
  fin.t = (performance.now() - fin.at) / 1000;
  camera.position.copy(fin.spot); camera.up.set(0, 1, 0); camera.lookAt(fin.aim); camera.rotateZ(0.05);
  camera.fov = fin.fov;
  if (before < FINISH_SLOW && fin.t >= FINISH_SLOW) {
    if (fin.place <= 3) for (const s of [-1, 1]) {
      const at = trackPt(p.prog + 2 / SEG, besideRoad(p.prog, s, RW[p.idx] + 0.6), 0.8);
      trackConfetti().burst(at.x, at.y, at.z, fin.place === 1 ? 80 : 45, CONFETTI[fin.place]);
    }
  }
  if (fin.t >= FINISH_LEN) endFinishShow();
}
// ---- confetti: one draw call, a few hundred little cards
const CONFETTI = { 1: [0xffd23a, 0xfff2b8, 0xff5d7a, 0x4de1ff, 0xffffff], 2: [0xdfe8f0, 0xffffff, 0x8fb8ff], 3: [0xf0a060, 0xffd9a8, 0xffffff] };
function makeConfetti(host, count) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.2), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), count);
  const bits = Array.from({ length: count }, () => ({ life: 0, p: new THREE.Vector3(0, -999, 0), v: new THREE.Vector3(), r: Math.random() * 6, s: 4 + Math.random() * 8 }));
  const o = new THREE.Object3D(), c = new THREE.Color();
  let next = 0, alive = false;
  mesh.frustumCulled = false; mesh.visible = false; host.add(mesh);
  for (let i = 0; i < count; i++) mesh.setColorAt(i, c.setHex(0xffffff));
  return {
    burst(x, y, z, n, colours) {
      for (let k = 0; k < n; k++) {
        const i = next = (next + 1) % count, b = bits[i], a = Math.random() * Math.PI * 2, out = Math.random() * 3.4;
        b.life = 2.6 + Math.random() * 1.6; b.floor = y - 0.8;
        b.p.set(x, y, z); b.v.set(Math.cos(a) * out, 5 + Math.random() * 6.5, Math.sin(a) * out);
        mesh.setColorAt(i, c.setHex(colours[k % colours.length]));
      }
      mesh.instanceColor.needsUpdate = true; alive = true;
    },
    update(dt) {
      mesh.visible = alive;
      if (!alive) return;
      alive = false;
      bits.forEach((b, i) => {
        if (b.life > 0) {
          alive = true; b.life -= dt;
          b.v.y = Math.max(-1.7, b.v.y - 11 * dt); b.v.x *= 1 - 0.9 * dt; b.v.z *= 1 - 0.9 * dt;
          b.p.addScaledVector(b.v, dt); b.r += b.s * dt;
          if (b.p.y < b.floor) b.life = 0;
        }
        o.position.copy(b.p); o.rotation.set(b.r, b.r * 0.7, i); o.scale.setScalar(b.life > 0 ? Math.min(1, b.life * 3) : 0);
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
let raceConfetti = null;
const trackConfetti = () => raceConfetti || (raceConfetti = makeConfetti(scene, 200));

