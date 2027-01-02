// ---------------------------------------------------------------- podium
// Joshua 12-24: 5 s after you cross the line the screen fades to blue and the race goes quiet. Your car drives up onto
// a podium, brakes to a stop and starts turning like in the main menu, on the right of the results. The race world is
// not run or drawn meanwhile. Every kind of finish ends here; a car that did not finish is already parked on it.
const POD_FADE = 0.5, POD_LIFT = 0.45;        // seconds to blue, and from blue to the podium
const POD_SPEED = 13, POD_RUN = 14, POD_BRAKE = 11, POD_REST = 0.8;   // m/s, metres before braking, metres of braking, seconds still before it turns
const POD_DROP = 0.42, POD_RAMP = [-6.8, -2.6];                      // the floor is this far below the top; where the ramp starts and ends
// The championship result (Joshua 01-02): the car already stands on a podium in the medal's colour. The camera starts
// right above it and moves out on a sine to the usual view; the result comes in near the end of that.
const CUP_HOLD = 0.3, CUP_PAN = 1.7, CUP_NEAR = 0.72, CUP_SHOW = CUP_HOLD + 0.72 * CUP_PAN;   // seconds above the car and moving out, how near it starts, when the result comes in
let pod = null;                               // { place, cup, pan, parked, on, t, spin, angle, dip, dipV, z, pose }
const podEl = document.createElement('div');
podEl.id = 'podFade'; podEl.hidden = true;
document.body.appendChild(podEl);

function startPodium(place, parked = false) {
  if (pod) return;
  pod = { place, parked: parked || quietMenus.matches, on: false, t: 0, spin: 0, angle: 0, dip: 0, dipV: 0, z: 0, pose: null };
  musicIntro();                               // the song starts from its beginning with the fade (Joshua 12-24)
  podEl.hidden = false; podEl.style.opacity = 0;
  document.body.classList.add('podwait');     // the results are filled in already; they come in with the podium
  $('panel').classList.remove('hidden');
}
function podiumOn() {
  const m = player.model;
  pod.on = true; pod.t = 0;
  player.lightMode = 0;                       // it may have been braking when the race faded out
  document.body.classList.remove('podwait');
  document.body.classList.add('podium');
  for (const f of m.flames) f.visible = false;
  for (const s of m.steerers) s.rotation.y = 0;
  m.chassis.rotation.set(0, 0, 0);
  m.beam.visible = false;
  const b = $('panel').querySelector('#cont, #go');
  if (b) b.focus();
}
// race 3's podium becomes the championship's, and stays for the rewards
function podiumCup(place, cup) {
  const p = pod, pan = !quietMenus.matches;
  if (!p) return;
  if (!p.on) podiumOn();
  Object.assign(p, { place, cup, pan, parked: true, manual: false, t: 0, spin: 0, angle: 0, dip: 0, dipV: 0, pose: null });
  document.body.classList.toggle('podpan', pan);
  podEl.hidden = !pan; podEl.style.opacity = 1;
}
// the result, now: true if it was still on its way
function podiumShow() {
  if (!document.body.classList.contains('podpan')) return false;
  document.body.classList.remove('podpan');
  $('cont')?.focus();
  return true;
}
function closePodium() {
  pod = null;
  podEl.hidden = true;
  document.body.classList.remove('podwait', 'podium', 'podpan');
  player.model.chassis.rotation.set(0, 0, 0);
  setTailLights(player.model, 0);
}

// ---- the stage: a round platform with your place on its side, a ramp up to it, and a soft pool of light on the floor
let podStage = null;
const CUP_TONES = { 1: [0xf0b428, '#ffe9a0', '#9a6508'], 2: [0xaab5c0, '#eef3f8', '#66727e'], 3: [0xc47a3e, '#ffc896', '#70390f'] }, CUP_GREY = [0x3b3f46, '#7b828c', '#1d2025'];   // the metal, its light and its shade
const POD_TONES = { 1: 0xffd34d, 2: 0xdfe8f0, 3: 0xe09a62 };
const podSky = canvasTexture(8, 512, (g, w, h) => {      // the same blues as #podFade in cinema.css
  const s = g.createLinearGradient(0, 0, 0, h);
  s.addColorStop(0, '#071b4d'); s.addColorStop(0.55, '#1a5fb4'); s.addColorStop(1, '#0c2f73');
  g.fillStyle = s; g.fillRect(0, 0, w, h);
});
function podiumStage(place, cup) {
  if (!podStage) {
    const g = new THREE.Group(), R = 3;
    const side = new THREE.MeshBasicMaterial(), top = new THREE.MeshPhongMaterial({ color: 0x1d3f86, specular: 0x16305e, shininess: 20 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, POD_DROP, 72), [side, top, top]);
    disc.position.y = -POD_DROP / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 8, 90), new THREE.MeshBasicMaterial());
    ring.rotation.x = Math.PI / 2;
    // the ramp: a wedge, a little lower than the platform where they meet
    const [z0, z1] = POD_RAMP, x = 1.5, y = -0.012, d = -POD_DROP, wedge = new THREE.BufferGeometry();
    const tri = [[-x, d, z0], [-x, y, z1], [x, y, z1], [-x, d, z0], [x, y, z1], [x, d, z0], [x, d, z0], [x, y, z1], [x, d, z1], [-x, d, z0], [-x, d, z1], [-x, y, z1]];
    wedge.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat(), 3)); wedge.computeVertexNormals();
    const ramp = new THREE.Mesh(wedge, new THREE.MeshPhongMaterial({ color: 0x2a57a8, specular: 0x16305e, shininess: 20 }));
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(256, 256, (c, w) => {
      const gr = c.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(150,205,255,.75)'); gr.addColorStop(0.45, 'rgba(90,160,240,.3)'); gr.addColorStop(1, 'rgba(60,130,220,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, w);
    }) }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = -POD_DROP - 0.01;
    // the championship's metal top: it stays still while the car turns, and so does the light on it
    const metal = new THREE.Mesh(new THREE.CircleGeometry(R, 72), new THREE.MeshPhongMaterial({ color: 0x9a9a9a, specular: 0x222222, shininess: 30 }));
    metal.rotation.x = -Math.PI / 2; metal.position.y = 0.004;
    g.add(pool, disc, ring, ramp, metal);
    podStage = { g, disc, ring, side, ramp, metal, key: null };
  }
  const key = place + '|' + (cup || '');
  if (podStage.key !== key) {
    podStage.key = key;
    const metal = cup && (CUP_TONES[place] || CUP_GREY), hex = c => '#' + new THREE.Color(c).getHexString();
    const tone = metal ? metal[1] : POD_TONES[place] || 0x68d8ff, css = hex(tone), text = (place ? ordinal(place) + (cup ? '  ·  ' + cup : '') : 'Sunset Circuit').toUpperCase();
    podStage.ramp.visible = !cup; podStage.metal.visible = !!cup;
    if (metal) {
      if (podStage.metal.material.map) podStage.metal.material.map.dispose();
      podStage.metal.material.map = canvasTexture(512, 512, (c, w) => {        // brushed metal: soft rays of light from the middle, fine rings
        const base = hex(metal[0]), s = c.createConicGradient ? c.createConicGradient(0.5, w / 2, w / 2) : c.createLinearGradient(0, 0, w, w);      // older Safari has no conic one
        for (let i = 0; i <= 8; i++) s.addColorStop(i / 8, i % 2 ? metal[1] : base);
        c.fillStyle = base; c.fillRect(0, 0, w, w);
        c.globalAlpha = 0.55; c.fillStyle = s; c.fillRect(0, 0, w, w);
        c.strokeStyle = metal[2];
        for (let r = 6; r < w / 2; r += 5) { c.globalAlpha = r % 3 ? 0.1 : 0.2; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); }
        c.globalAlpha = 0.8; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, w / 2, w * 0.455, 0, 7); c.stroke();
      });
      podStage.metal.material.needsUpdate = true;
    }
    podStage.ring.material.color.set(tone);
    if (podStage.side.map) podStage.side.map.dispose();
    podStage.side.map = canvasTexture(2048, 64, (c, w, h) => {
      c.fillStyle = '#0d2356';
      if (metal) { c.fillStyle = c.createLinearGradient(0, 0, 0, h); [metal[1], hex(metal[0]), metal[2]].forEach((t, i) => c.fillStyle.addColorStop(i / 2, t)); }
      c.fillRect(0, 0, w, h);
      c.font = '900 42px Orbitron, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = metal ? (CUP_TONES[place] ? '#1d1206' : '#fff') : css;
      const n = cup ? Math.max(1, Math.floor(w / (c.measureText(text).width + 90))) : place ? 10 : 4;
      for (let i = 0; i < n; i++) c.fillText(text, (i + 0.5) * w / n, h / 2 + 2);
    });
    podStage.side.needsUpdate = true;
  }
  return podStage;
}

// where the car is t seconds into its drive: distance to the stopping point, speed, and whether it is braking
function podDrive(t) {
  const cruise = POD_RUN / POD_SPEED, a = POD_SPEED * POD_SPEED / (2 * POD_BRAKE), b = t - cruise;
  if (t <= 0) return { z: -POD_RUN - POD_BRAKE, v: 0, brake: false };
  if (b < 0) return { z: -POD_RUN - POD_BRAKE + POD_SPEED * t, v: POD_SPEED, brake: false };
  if (b < POD_SPEED / a) return { z: -POD_BRAKE + POD_SPEED * b - a * b * b / 2, v: POD_SPEED - a * b, brake: true };
  return { z: 0, v: 0, brake: b < POD_SPEED / a + 0.45, rest: b - POD_SPEED / a };
}
const podGround = z => lerp(-POD_DROP, 0, clamp((z - POD_RAMP[0]) / (POD_RAMP[1] - POD_RAMP[0]), 0, 1));

// false while the race is still fading out: the world is drawn below the blue
function drawPodium(dt) {
  const p = pod, m = player.model;
  p.t += dt;
  if (!p.on) {
    podEl.style.opacity = smooth01(p.t / POD_FADE).toFixed(3);
    if (p.t < POD_FADE + 0.08) return false;
    podiumOn();
  }
  if (!podEl.hidden) {
    podEl.style.opacity = (1 - smooth01(p.t / POD_LIFT)).toFixed(3);
    if (p.t >= POD_LIFT) podEl.hidden = true;
  }
  const s = podiumStage(p.place, p.cup), d = p.parked ? { z: 0, v: 0, brake: false, rest: p.t } : podDrive(p.t - 0.2);
  if (p.pan && p.t >= CUP_SHOW) podiumShow();
  setTailLights(m, d.brake ? 1 : 0);
  for (const w of m.wheels) w.rotation.x += d.v * dt / 0.4;
  // the nose dips under braking and settles again once it has stopped
  if (!quietMenus.matches) { p.dipV += ((d.v > 0 && d.brake ? 0.03 : 0) - p.dip) * 130 * dt - p.dipV * 9 * dt; p.dip += p.dipV * dt; }
  m.chassis.rotation.x = p.dip;
  if (d.rest > (p.pan ? CUP_HOLD + CUP_PAN : POD_REST) && !p.manual && !quietMenus.matches) {
    p.spin = Math.min(1, p.spin + dt / SPIN_EASE);
    p.angle = (p.angle + SPIN_SPEED * smooth01(p.spin) * dt) % (2 * Math.PI);
  }
  if (m.ug.visible) { m.ugPool.opacity = 0.8; if (m.glowAnim) animGlow(m, clock, 0.8); }
  // the camera stands still; the picture is shifted so the podium fills the space the results leave free
  const w = canvas.clientWidth, h = canvas.clientHeight, tall = w / h < 1.05, pan = $('panel');
  const left = tall ? 0 : Math.min(0.62 * w, pan.offsetWidth * uiS + 16), wide = (w - left) / w;
  const want = [left / w + wide / 2, tall ? 0.2 : 0.56, Math.min(wide * 0.7, (tall ? 0.3 : 0.6) * h * 1.95 / w)];
  p.pose = p.pose ? p.pose.map((v, i) => lerp(v, want[i], 1 - Math.exp(-6 * dt))) : want;
  // out: 0 = right above the car and in the middle of the screen, 1 = the usual view
  const out = p.pan ? 0.5 - 0.5 * Math.cos(Math.PI * clamp((p.t - CUP_HOLD) / CUP_PAN, 0, 1)) : 1;
  const yaw = 0.8, pitch = lerp(Math.PI / 2, 0.17, out), dist = 5.65 / (Math.max(0.05, p.pose[2]) * w / h * 0.517) * lerp(CUP_NEAR, 1, out), flat = dist * Math.cos(pitch);
  showroomCam.position.set(Math.sin(yaw) * flat, 0.6 + dist * Math.sin(pitch), Math.cos(yaw) * flat);
  showroomCam.up.set(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));      // looking straight down has no up of its own
  showroomCam.lookAt(0, 0.6, 0);
  showroomCam.up.set(0, 1, 0);
  showroomCam.setViewOffset(w, h, (0.5 - p.pose[0]) * out * w, (0.5 - p.pose[1]) * out * h, w, h);
  const car = m.group, back = showroom.background, front = podGround(d.z + m.wheelZ), rear = podGround(d.z - m.wheelZ);
  studioPos.copy(car.position); studioRot.copy(car.quaternion);
  showroom.add(car, s.g); showroom.background = podSky;
  car.position.set(0, (front + rear) / 2, d.z);
  car.rotation.set(-Math.atan2(front - rear, 2 * m.wheelZ), -p.angle, 0, 'YXZ');
  s.disc.rotation.y = -p.angle;
  try { renderer.render(showroom, showroomCam); } finally {
    showroom.remove(s.g); showroom.background = back;
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot); car.updateMatrixWorld(true);
  }
  return true;
}
