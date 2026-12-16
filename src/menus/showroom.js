// One studio camera for menu navigation. Leave the race camera and track transforms alone.
const showroom = new THREE.Scene(), showroomCam = new THREE.PerspectiveCamera(29, 1, 0.1, 80);
showroom.add(new THREE.HemisphereLight(0xfffaff, 0xbfc6e0, 0.88));
for (const [x, y, z, power] of [[4, 7, 3, 0.83], [-4, 3, -4, 0.62]]) {
  const light = new THREE.DirectionalLight(0xfff9ef, power);
  light.position.set(x, y, z); showroom.add(light);
}
const quietMenus = window.matchMedia('(prefers-reduced-motion: reduce)');
const studioPose = { x: 0.32, y: 0.58, span: 0.5, yaw: 0.88, pitch: 0.19 };
const studioPos = new THREE.Vector3(), studioRot = new THREE.Quaternion();
const studioSkies = {};
function studioSky(style) {
  if (studioSkies[style]) return studioSkies[style];
  return studioSkies[style] = canvasTexture(1440, 810, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    const stops = style === 'light' ? ['#c1cee0', '#f6f4ef', '#e7eef4', '#a3b4cc'] :
      style === 'dusk' ? ['#14112e', '#823e83', '#ff8872', '#ffc677'] : ['#0c1225', '#222044', '#433664', '#67527b'];
    stops.forEach((c, i) => sky.addColorStop(i * 0.19, c));
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (style === 'light') {
      g.fillStyle = '#ffffff63'; g.transform(1, 0, -0.62, 1, 0, 0);
      for (let x = 1050; x < 1450; x += 95) g.fillRect(x, 0, 73, h);
      return;
    }
    if (style === 'dusk') {
      const sun = g.createLinearGradient(0, 137, 0, 465);
      sun.addColorStop(0, '#fff69c'); sun.addColorStop(1, '#ff8158');
      g.save(); g.beginPath(); g.arc(660, 307, 166, 0, Math.PI * 2); g.clip();
      g.fillStyle = sun; g.fillRect(490, 136, 340, 142);
      for (let y = 280; y < 478; y += 21) g.fillRect(490, y, 340, 17);
      g.restore();
    }
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(0, 530);
      for (let x = 0; x <= w; x += 24)
        g.lineTo(x, 360 + i * 54 + 29 * Math.sin(x / 92 + i) + 13 * Math.cos(x / 51) + Math.sin(x * 2) * 9);
      g.lineTo(w, 530); g.fillStyle = ['#a74b89', '#542965', '#261b46'][i];
      g.globalAlpha = style === 'dusk' ? 1 : 0.28; g.fill();
    }
    g.globalAlpha = 1;
    const floor = g.createLinearGradient(0, 480, 0, 780);
    floor.addColorStop(0, style === 'dusk' ? '#843d78' : '#332956'); floor.addColorStop(1, '#0c1022');
    g.fillStyle = floor; g.fillRect(0, 480, w, 330);
    g.strokeStyle = '#ffb2e223'; g.beginPath();
    for (let x = -1800; x < 3300; x += 180) {
      g.moveTo(480 + (x - 480) * 0.24, 480); g.lineTo(x, h);
    }
    for (let y = 482; y < h; y += 12 + (y - 480) * 0.29) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();
  });
}

// Draw the selected world into a small corner of the shared WebGL buffer before
// the studio pass. Cache that frame in the side panel between flyover updates.
const flyCam = new THREE.PerspectiveCamera(52, 1, 1, 1100);
let flyTrack = null, flyTime = 0, flyFrame = -1, flyPaused = quietMenus.matches;
function flightControl() {
  const button = $('flightToggle');
  button.setAttribute('aria-label', flyPaused ? 'Play flyover' : 'Pause flyover');
  button.innerHTML = flyPaused ? mi('play', 'fill') : '<svg class="mi" viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="4"/></svg>';
}
// Fixed world-space crane moves. Pick bends by change of heading over 64 m,
// separated around the lap. Each shot travels across the local road normal.
let courseShots = [];
function planCourseShots() {
  const def = TRACK.base, span = Math.max(1, Math.round(32 / SEG));
  const candidates = [];
  for (let i = 0; i < SAMPLES; i++) {
    const a = wrap(i - span), b = wrap(i + span);
    if (TUN[i] || TUN[a] || TUN[b]) continue;
    candidates.push({ i, score: 1 - TX[a] * TX[b] - TZ[a] * TZ[b] });
  }
  candidates.sort((a, b) => b.score - a.score);
  const bends = [];
  for (const { i } of candidates) {
    if (bends.every(k => Math.abs(loopDelta(i - k)) > SAMPLES * 0.16)) bends.push(i);
    if (bends.length === 3) break;
  }
  const shots = [];
  function shot(i, reach, high, side, focus) {
    const x = PX[i], z = PZ[i], y = H[i];
    const crossing = wrap(i - Math.round(reach * 0.76 / SEG)), across = reach * 0.74 * side;
    const start = new THREE.Vector3(PX[crossing], H[crossing], PZ[crossing]);
    const end = start.clone();
    start.x -= NX[crossing] * across; start.z -= NZ[crossing] * across;
    end.x += NX[crossing] * across; end.z += NZ[crossing] * across;
    // Clear the terrain across the whole shot, including the centre of the pass.
    let floor = Math.max(y, H[crossing]);
    for (let j = 0; j <= 8; j++) floor = Math.max(floor, groundAt(lerp(start.x, end.x, j / 8), lerp(start.z, end.z, j / 8)));
    start.y = floor + high; end.y = floor + high * 0.72;
    const target = new THREE.Vector3(x, y + 2, z);
    if (focus) target.lerp(focus, 0.62);
    shots.push({ start, end, target });
  }
  const first = bends[0] || 0;
  shot(first, 56, 47, 1);
  const scale = def.scale || 1, volcano = volcanoInfo();
  const site = def.hybrid && hybridSites.find(s => !s.water);
  const landmark = def.lighthouse || ({ ridge: [535, 215], switchyard: [225, 145], meteor: [430, 238], orchid: [535, 216] })[def.id];
  let focus = null;
  if (site) focus = new THREE.Vector3(site.x, site.y + 8, site.z);
  else if (volcano) focus = new THREE.Vector3(volcano.x, volcano.lava + 20, volcano.z);
  else if (landmark) {
    const x = landmark[0] * scale, z = landmark[1] * scale;
    focus = new THREE.Vector3(x, groundAt(x, z) + 10, z);
  } else if (TRACK.data.gorge) {
    const [x, z, y] = TRACK.data.gorge.river[0];
    focus = new THREE.Vector3(x, y + 23, z);
  }
  let feature = 0, best = -Infinity;
  for (let i = 0; i < SAMPLES; i++) {
    if (TUN[i]) continue;
    const score = focus ? -Math.hypot(PX[i] - focus.x, PZ[i] - focus.z) :
      (BR[i] ? 100 : 0) + H[i] + 20 * Math.abs(loopDelta(first - i)) / SAMPLES;
    if (score > best) { feature = i; best = score; }
  }
  shot(feature, volcano ? 134 : 92, volcano ? 168 : 81, -1, focus);
  shot(bends[1] ?? first, 43, 34, -1);
  shot(bends[2] ?? feature, 97, 93, 1);
  return shots;
}
function frameCourseShot(seconds) {
  const n = seconds / 5.5, shot = courseShots[Math.floor(n) % courseShots.length];
  const u = n % 1;
  flyCam.position.lerpVectors(shot.start, shot.end, lerp(u, smooth01(u), 0.35));
  flyCam.lookAt(shot.target);
}

function flyover(dt) {
  const out = $('trackFlight');
  if (!out || !$('lbview').classList.contains('hidden')) return;
  if (flyTrack !== TRACK) { flyTrack = TRACK; flyTime = 0; courseShots = planCourseShots(); }
  if (!flyPaused) flyTime += dt;
  if (out.dataset.ready && (flyPaused || clock - flyFrame < 1 / 22)) return;
  out.dataset.ready = '1'; flyFrame = clock;
  frameCourseShot(flyTime);
  const ratio = renderer.getPixelRatio();
  const w = Math.min(640 / ratio, canvas.clientWidth, canvas.clientHeight * 16 / 9), h = w * 9 / 16;
  flyCam.aspect = w / h; flyCam.updateProjectionMatrix();
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
  try {
    renderer.render(scene, flyCam);
    out.getContext('2d').drawImage(canvas, 0, canvas.height - h * ratio, w * ratio, h * ratio, 0, 0, out.width, out.height);
  } finally {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvas.clientWidth, canvas.clientHeight);
  }
}

function drawShowroom(dt) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const garage = menuStep === 'garage', view = garage && garageView;
  const nitro = garage && garageTab === 'look' && garageSub === 'nitro';
  const slot = $('carSpace').getBoundingClientRect(), pose = studioPose;
  const t = !showroom.background || quietMenus.matches ? 1 : 1 - Math.exp(-10 * dt);
  const target = (k, value) => { pose[k] = lerp(pose[k], value, t); };
  target('x', (slot.left + slot.width / 2) / w);
  target('y', (slot.top + slot.height / 2) / h);
  target('span', Math.min(slot.width / w, slot.height * 1.95 / w));
  const orbit = quietMenus.matches ? 0 : 0.23 * Math.sin(clock * 0.32);
  const yaw = view ? gview.yaw : nitro ? 2.73 : (garage ? 1.18 : 0.91) + orbit;
  target('yaw', pose.yaw + Math.atan2(Math.sin(yaw - pose.yaw), Math.cos(yaw - pose.yaw)));
  target('pitch', view ? gview.pitch : nitro ? 0.12 : 0.2);
  const dist = view ? gview.dist : 5.65 / (Math.max(0.05, pose.span) * w / h * 0.517);
  const radius = dist * Math.cos(pose.pitch);
  showroomCam.position.set(Math.sin(pose.yaw) * radius, 0.81 + dist * Math.sin(pose.pitch), Math.cos(pose.yaw) * radius);
  showroomCam.lookAt(0, 0.81, 0);
  showroomCam.setViewOffset(w, h, (0.5 - pose.x) * w, (0.5 - pose.y) * h, w, h);
  showroom.background = studioSky(garage ? 'light' : menuStep === 'title' ? 'dusk' : 'dark');
  const car = player.model.group;
  studioPos.copy(car.position); studioRot.copy(car.quaternion);
  showroom.add(car); car.position.set(0, 0, 0); car.quaternion.identity();
  try {
    if (menuStep === 'setup') flyover(dt);
    renderer.render(showroom, showroomCam);
  } finally {
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot);
    car.updateMatrixWorld(true);
  }
}

