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
// The preview stays high above the road. A more distant near plane gives
// water, shores and thin road markings enough depth precision at that range.
const flyCam = new THREE.PerspectiveCamera(52, 1, 5, 6000);
let flyTrack = null, flyTime = 0, flyFrame = -1, flyPaused = quietMenus.matches;
function flightControl() {
  const button = $('flightToggle');
  button.setAttribute('aria-label', flyPaused ? 'Play flyover' : 'Pause flyover');
  button.innerHTML = flyPaused ? mi('play', 'fill') : '<svg class="mi" viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="4"/></svg>';
}
// Both cameras move on the same clock. Only the overlaps need two renders.
const panCam = flyCam.clone(), ORBIT_SECONDS = 10, PAN_SECONDS = 10, PAN_SPEED = 50, SHOT_FADE = .65;
let courseShots, flightStamp;
function planCourseShots() {
  const x0 = Math.min(...PX), x1 = Math.max(...PX), z0 = Math.min(...PZ), z1 = Math.max(...PZ);
  const top = Math.max(...H), centre = new THREE.Vector3((x0+x1)/2,(Math.min(...H)+top)/2,(z0+z1)/2);
  let radius = 0;
  for (let i = 0; i < SAMPLES; i++) {
    radius = Math.max(radius, Math.hypot(PX[i]-centre.x,H[i]-centre.y,PZ[i]-centre.z));
  }
  // Travel parallel to the longer axis, keeping the lens pointed across it.
  // Reverse sees the other side of the course and travels the opposite way.
  const alongX = x1-x0 >= z1-z0, sign = reverseOn ? -1 : 1;
  const length = PAN_SECONDS * PAN_SPEED;
  const depth = alongX ? z1-z0 : x1-x0;
  const axis = new THREE.Vector3(alongX ? sign : 0, 0, alongX ? 0 : sign);
  const eye = centre.clone().addScaledVector(new THREE.Vector3(axis.z,0,-axis.x),depth*.78);
  eye.y = top + Math.max(depth*.39, TRACK.theme.scenery === 'city' ? 135 : 90);
  panCam.position.copy(eye);
  panCam.lookAt(centre);
  const start = eye.addScaledVector(axis,-length/2);
  panCam.position.copy(start);
  return { centre, radius, start, axis, period: ORBIT_SECONDS + PAN_SECONDS };
}
function positionCourseCameras(time, orbiting, out) {
  const { centre, radius, start, axis, period } = courseShots;
  // The next shot runs up to its starting pose during the dissolve.
  const orbitTime = orbiting ? time : time - period;
  const angle = (30 + (reverseOn ? -10 : 10) * orbitTime) * Math.PI / 180;
  // Account for the preview window cropping the 16:9 canvas.
  const aspect = out.clientWidth / Math.max(1, out.clientHeight);
  const crop = Math.max(1, aspect * 9 / 16);
  // Let foreground corners pass under the frame for a closer view of the road.
  const distance = (radius + ROAD_HALF) * Math.max(1.48, 1.27 + .21 * crop, 1.35 / aspect);
  flyCam.setViewOffset(16, 9, 0, 1.4 / crop, 16, 9);
  flyCam.position.set(Math.sin(angle) * .8, .6, Math.cos(angle) * .8).multiplyScalar(distance).add(centre);
  flyCam.lookAt(centre);
  panCam.position.copy(start).addScaledVector(axis, (time - ORBIT_SECONDS) * PAN_SPEED);
}

// Horizontal drags only in the regular showroom. Garage View owns its own gestures.
let studioDrag = null, studioAngle = null;
// Auto-spin (Joshua 12-16): 3 s after the last drag the car starts turning slowly on its own from where
// it was left, easing in over SPIN_EASE s. Any new press stops it at once.
const SPIN_WAIT = 3, SPIN_EASE = 1.5, SPIN_SPEED = 0.3;   // seconds, seconds, radians per second
let studioIdle = 0, studioSpin = 0;
function studioTouched() { studioIdle = 0; studioSpin = 0; }
function studioAutoSpin(dt) {
  if (studioAngle == null || studioDrag || quietMenus.matches) return;
  studioIdle += dt;
  if (studioIdle < SPIN_WAIT) return;
  studioSpin = Math.min(1, studioSpin + dt / SPIN_EASE);
  const ease = studioSpin * studioSpin * (3 - 2 * studioSpin);
  studioAngle = (studioAngle + SPIN_SPEED * ease * dt) % (2 * Math.PI);
}
function bindStudioTurn(slot) {
  studioDrag = null;
  if (!['title', 'car', 'garage'].includes(menuStep) || (menuStep === 'garage' && garageView)) return;
  slot.classList.add('turnable');
  slot.onpointerdown = e => {
    if (e.button !== 0 || !e.isPrimary) return;
    slot.setPointerCapture(e.pointerId);
    studioDrag = { x: e.clientX, yaw: studioPose.yaw, id: e.pointerId };
    studioTouched();
  };
  slot.onpointermove = e => {
    if (studioDrag && studioDrag.id === e.pointerId) {
      studioAngle = studioDrag.yaw - (e.clientX - studioDrag.x) * 2 * Math.PI / slot.clientWidth;
      studioTouched();
    }
  };
  slot.onlostpointercapture = () => { studioDrag = null; studioTouched(); };
}

function flyover() {
  const out = $('trackFlight');
  if (!out || !$('lbview').classList.contains('hidden')) { flightStamp = null; return; }
  if (flyTrack !== TRACK) { flyTrack = TRACK; flyTime = 0; flightStamp = null; courseShots = planCourseShots(); }
  const now = performance.now() / 1000;
  if (!flyPaused && flightStamp != null) flyTime += now - flightStamp;
  flightStamp = now;
  if (out.dataset.ready && (flyPaused || clock - flyFrame < 1 / 22)) return;
  out.dataset.ready = '1'; flyFrame = clock;
  const time = flyTime % courseShots.period;
  const orbiting = time < ORBIT_SECONDS;
  const remaining = (orbiting ? ORBIT_SECONDS : courseShots.period) - time;
  positionCourseCameras(time, orbiting, out);
  const ratio = renderer.getPixelRatio();
  const w = Math.min(640 / ratio, canvas.clientWidth, canvas.clientHeight * 16 / 9), h = w * 9 / 16;
  const ctx = out.getContext('2d');
  renderer.setScissorTest(true);
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h);
  const fog = scene.fog;
  scene.fog = null;
  function drawShot(shot, opacity) {
    shot.aspect = w / h; shot.updateProjectionMatrix();
    renderer.render(scene, shot);
    ctx.globalAlpha = opacity;
    ctx.drawImage(canvas, 0, canvas.height - h * ratio, w * ratio, h * ratio, 0, 0, out.width, out.height);
  }
  try {
    // Keep a full-strength base under the incoming image. Never fade the canvas.
    drawShot(orbiting ? flyCam : panCam, 1);
    if (remaining < SHOT_FADE) drawShot(orbiting ? panCam : flyCam, 1 - remaining / SHOT_FADE);
  } finally {
    ctx.globalAlpha = 1;
    scene.fog = fog;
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
  const setup = menuStep === 'setup';
  target('x', setup ? .5 : (slot.left + slot.width / 2) / w);
  target('y', setup ? .53 : (slot.top + slot.height / 2) / h);
  target('span', setup ? Math.min(1.31, 3 / (w / h)) : Math.min(slot.width / w, slot.height * 1.95 / w));
  if (!view && !setup) studioAutoSpin(dt);
  const orbit = quietMenus.matches ? 0 : 0.23 * Math.sin(clock * 0.32);
  const yaw = view ? gview.yaw : setup ? Math.PI / 2 : studioAngle ?? (nitro ? 2.73 : (garage ? 1.18 : 0.91) + orbit);
  target('yaw', pose.yaw + Math.atan2(Math.sin(yaw - pose.yaw), Math.cos(yaw - pose.yaw)));
  target('pitch', view ? gview.pitch : setup ? .045 : nitro ? 0.12 : 0.2);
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
    if (setup) flyover();
    else flightStamp = null;
    renderer.render(showroom, showroomCam);
  } finally {
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot);
    car.updateMatrixWorld(true);
  }
}

