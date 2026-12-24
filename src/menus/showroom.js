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

// Load just the selected clip. Keep playback position across same-track menu redraws.
let flyPaused = quietMenus.matches;
function releaseFlight() {
  const video = $('trackFlight');
  if (!video) return;
  video.onerror = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.remove();
}
function syncFlight() {
  const video = $('trackFlight'), button = $('flightToggle');
  if (!video || !button) return;
  button.setAttribute('aria-label', flyPaused ? 'Play flyover' : 'Pause flyover');
  button.innerHTML = flyPaused ? mi('play', 'fill') : '<svg class="mi" viewBox="0 0 24 24"><path d="M8 4v16M16 4v16" stroke-width="4"/></svg>';
  if (flyPaused || document.hidden || !$('lbview').classList.contains('hidden')) video.pause();
  else video.play().catch(err => {
    if (err.name === 'NotAllowedError' && video === $('trackFlight')) {
      flyPaused = true;
      syncFlight();
    }
  });
}
function mountFlight(existing, track = TRACK) {
  const slot = $('flightSlot');
  $('flightToggle').classList.remove('hidden');
  const video = existing || document.createElement('video');
  slot.replaceWith(video);
  if (!existing) {
    video.id = 'trackFlight';
    video.dataset.track = track.id;
    video.setAttribute('aria-label', 'Flyover of ' + track.name);
    video.muted = video.loop = video.playsInline = true;
    video.preload = 'auto';
    video.onerror = () => {
      // Standalone copies without the video folder still have the embedded map.
      const map = new Image();
      map.alt = track.name;
      map.src = MINI[TRACKS.indexOf(track.base)];
      video.replaceWith(map);
      $('flightToggle').classList.add('hidden');
    };
    video.src = 'assets/previews/' + track.id + '.mp4';
  }
  syncFlight();
}
document.addEventListener('visibilitychange', syncFlight);
new MutationObserver(syncFlight).observe($('lbview'), { attributes: true, attributeFilter: ['class'] });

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

function drawShowroom(dt) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const garage = menuStep === 'garage', view = garage && garageView;
  const nitro = garage && garageTab === 'look' && garageSub === 'nitro';
  const rear = garage && garageTab === 'look' && garageSub === 'antenna';      // antennas sit at the back, on the right
  const tail = garage && garageTab === 'look' && garageSub === 'spoiler';     // the Spoiler page looks at the car from behind
  const slot = $('carSpace').getBoundingClientRect(), pose = studioPose;
  const t = !showroom.background || quietMenus.matches ? 1 : 1 - Math.exp(-10 * dt);
  const target = (k, value) => { pose[k] = lerp(pose[k], value, t); };
  const setup = ['setup', 'cups', 'daily'].includes(menuStep);
  target('x', setup ? .5 : (slot.left + slot.width / 2) / w);
  target('y', setup ? .53 : (slot.top + slot.height / 2) / h);
  target('span', setup ? Math.min(1.31, 3 / (w / h)) : Math.min(slot.width / w, slot.height * 1.95 / w));
  if (!view && !setup) studioAutoSpin(dt);
  const orbit = quietMenus.matches ? 0 : 0.23 * Math.sin(clock * 0.32);
  const yaw = view ? gview.yaw : setup ? Math.PI / 2 : studioAngle ?? (nitro ? 2.73 : rear ? 3.75 + orbit : tail ? 2.45 + orbit : (garage ? 1.18 : 0.91) + orbit);
  target('yaw', pose.yaw + Math.atan2(Math.sin(yaw - pose.yaw), Math.cos(yaw - pose.yaw)));
  target('pitch', view ? gview.pitch : setup ? .045 : nitro ? 0.12 : tail ? 0.27 : 0.2);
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
    renderer.render(showroom, showroomCam);
  } finally {
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot);
    car.updateMatrixWorld(true);
  }
}

