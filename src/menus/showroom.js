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
// Each palette keeps the same striped sun. The last five colours are peaks, floor and grid.
const studioPalettes = [
  ['Dusk', '#14112e','#823e83','#ff8872','#ffc677', '#a74b89','#542965','#261b46','#843d78','#ffb2e223'],
  ['Lagoon', '#071834','#137498','#f8ac85','#fff1aa', '#328698','#185671','#10344e','#116373','#60ffe55c'],
  ['Ember', '#231331','#97344d','#ff804f','#ffd27b', '#c45443','#802f45','#3f203d','#993648','#ffb06763'],
  ['Glacier', '#101641','#4553b2','#f7a5c8','#ffe2bd', '#747bc5','#394593','#192653','#384995','#8cdeff66'],
  ['Orchid', '#220f45','#883cb7','#ff82b4','#ffb376', '#a341ad','#66298a','#351959','#682b92','#ff8bf975'],
  ['Mint', '#061f34','#187770','#ffae79','#ffe491', '#398678','#175856','#103340','#14584e','#98ffc269'],
  ['White', '#98abc2','#e3edf7','#fff9eb','#fffbf1', '#f4f8ff','#d3dfed','#a7bcd1','#f7fbff','#6283aa88','#b1c6de'],
  ['Grey', '#475361','#8999ad','#cbd3dc','#f1eee6', '#a3b0bd','#727f91','#475466','#8492a3','#d3e6f87a','#273346'],
  ['Yellow', '#48270e','#cb6c17','#ffe594','#fff7b2', '#e6a01d','#a5640d','#56310b','#ac6c09','#ffec7299','#24150b'],
  ['Dark Grey', '#090b0e','#35393f','#878a8e','#dbd6cc', '#55595e','#34373c','#17191c','#393c42','#e2e6ec44','#090a0d'],
  ['Cyan', '#012347','#008bc4','#59eaff','#cefbff', '#21cfe9','#087fa9','#023956','#02779d','#50f9ff9c','#031629']
];
const studioPlaces = ['Studio','Forest','Mountain','Island','Desert','Jungle','City'];
const savedStudio = (key, options) => Math.max(0, options.indexOf(store.get(key)));
let studioTint = savedStudio('studioTint', studioPalettes.map(p => p[0]));
let studioPlace = savedStudio('studioPlace', studioPlaces);
// Dark panels keep white type readable even over the snow-white floor.
const menuTones = {
  Lagoon: ['#071d30','#125368','#66fff1'],
  Ember: ['#2b111e','#7b2e35','#ffb47b'],
  Glacier: ['#111a38','#324888','#9bddff'],
  Orchid: ['#241036','#642a79','#ffa6fa'],
  Mint: ['#082523','#176050','#99ffcf'],
  White: ['#1e2e45','#516b8a','#ffffff'],
  Grey: ['#1a222c','#414e60','#d8e4f2'],
  Yellow: ['#251c0c','#694609','#ffe053'],
  'Dark Grey': ['#101113','#303236','#d4d5d8'],
  Cyan: ['#031e30','#005879','#50f4ff']
};
function applyMenuTone() {
  const tone = menuTones[studioPalettes[studioTint][0]], panel = $('panel');
  panel.toggleAttribute('data-tone', !!tone);
  for (const [i, key] of ['--baseTone','--panelTone','--highlight'].entries()) {
    if (tone) panel.style.setProperty(key, tone[i]);
    else panel.style.removeProperty(key);
  }
}
function bindStudioButton() {
  const button = $('studioChoice');
  if (!button) return;
  const garage = menuStep === 'garage';
  function label() {
    const name = garage ? studioPlaces[studioPlace] : studioPalettes[studioTint][0];
    button.setAttribute('aria-label', (garage ? 'Change garage scene' : 'Change menu colours') + ', current ' + name);
    button.querySelector('span').textContent = name.toUpperCase();
  }
  button.onclick = () => {
    if (garage) {
      studioPlace = (studioPlace + 1) % studioPlaces.length;
      store.set('studioPlace', studioPlaces[studioPlace]);
    } else {
      studioTint = (studioTint + 1) % studioPalettes.length;
      store.set('studioTint', studioPalettes[studioTint][0]);
      applyMenuTone();
      for (const key of ['dusk','dark']) {
        studioSkies[key]?.dispose();
        delete studioSkies[key];
      }
    }
    label();
  };
  label();
}

// Forward road circuits only. Sample indices are on near-level, unbanked straights,
// away from the timing stripe. Reuse the race world's road, barriers and scenery.
const garageSpots = {
  Forest: ['lakeside',821], Mountain: ['frostpeak',110], Island: ['lagoon2',681],
  Desert: ['quarry',23], Jungle: ['serpent',523], City: ['docks',75]
};
function parkedScene(place) {
  const [id,i] = garageSpots[place];
  if (world?.userData.trackId !== id) {
    const selected = TRACK, laps = LAPS, checkpoints = CP_AT;
    try {
      useTrackData(TRACKS.find(t => t.id === id));
      setCheckpoints();
      buildWorld();
    } finally {
      useTrackData(selected);
      LAPS = laps;
      CP_AT = checkpoints;
    }
  }
  if (world.userData.park) return world.userData.park;
  const {PX,PZ,H,TX,TZ,NX,NZ,BANK,seg} = TRACKS.find(t => t.id === id).data;
  const grade = (H[i+1] - H[i-1]) / (2*seg);
  const up = new THREE.Vector3(-grade*TX[i]-BANK[i]*NX[i], 1, -grade*TZ[i]-BANK[i]*NZ[i]).normalize();
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),up);
  rotation.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(TX[i],TZ[i])-.72));
  const lane = 3.6;
  const origin = new THREE.Vector3(PX[i]+lane*NX[i], H[i]+.06+lane*BANK[i], PZ[i]+lane*NZ[i]);
  const fog = new THREE.Fog(scene.fog.color,18,93);
  return world.userData.park = {origin, rotation, fog};
}

const studioSkies = {};
function studioSky(style) {
  if (studioSkies[style]) return studioSkies[style];
  return studioSkies[style] = canvasTexture(1440, 810, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h);
    const palette = studioPalettes[studioTint];
    const tone = menuTones[palette[0]];
    const stops = style === 'light' ? ['#c1cee0', '#f6f4ef', '#e7eef4', '#a3b4cc'] :
      style === 'dusk' ? palette.slice(1,5) : tone ? [tone[0],tone[1],palette[6],palette[5]] : ['#0c1225', '#222044', '#433664', '#67527b'];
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
      g.lineTo(w, 530); g.fillStyle = style === 'dusk' || tone ? palette[5+i] : ['#a74b89', '#542965', '#261b46'][i];
      g.globalAlpha = style === 'dusk' ? 1 : 0.28; g.fill();
    }
    g.globalAlpha = 1;
    const floor = g.createLinearGradient(0, 480, 0, 780);
    floor.addColorStop(0, style === 'dusk' ? palette[8] : tone?.[1] || '#332956');
    floor.addColorStop(1, (style === 'dusk' ? palette[10] : tone?.[0]) || '#0c1022');
    g.fillStyle = floor; g.fillRect(0, 480, w, 330);
    g.strokeStyle = style === 'dusk' ? palette[9] : tone ? tone[2] + '23' : '#ffb2e223'; g.beginPath();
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

const studioGroundPos = new THREE.Vector3(), studioGroundRot = new THREE.Quaternion();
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
  const set = garage && studioPlace ? parkedScene(studioPlaces[studioPlace]) : null;
  // Keep the lower edge of the near plane above the road at low orbit angles.
  // Allow extra clearance for kerbs and changes in elevation near the camera.
  const bottomSlope = 2 * (1 - pose.y) * Math.tan(showroomCam.fov * Math.PI / 360);
  const groundDepth = showroomCam.position.y / (Math.sin(pose.pitch) + bottomSlope * Math.cos(pose.pitch));
  showroomCam.near = set ? Math.max(.1, Math.min(dist - 5, groundDepth * .65)) : .1;
  showroomCam.far = set ? dist + 95 : 80;
  showroomCam.setViewOffset(w, h, (0.5 - pose.x) * w, (0.5 - pose.y) * h, w, h);
  showroom.fog = set?.fog || null;
  showroom.background = set ? scene.background : studioSky(garage ? 'light' : menuStep === 'title' ? 'dusk' : 'dark');
  const car = player.model.group;
  // Parked cars already sit at the surface. Reuse the car shadow once,
  // without carrying over the race bank or the sun offset from the last lap.
  const {ground, pools, cast} = player.model, hadCast = cast.visible;
  studioGroundPos.copy(ground.position); studioGroundRot.copy(ground.quaternion);
  ground.position.set(0, .008, 0); pools.position.copy(ground.position);
  ground.quaternion.identity(); pools.quaternion.identity(); cast.visible = false;
  studioPos.copy(car.position); studioRot.copy(car.quaternion);
  showroom.add(car); car.position.set(0, 0, 0); car.quaternion.identity();
  if (set) {
    showroom.add(world);
    car.position.copy(set.origin); car.quaternion.copy(set.rotation);
    showroomCam.position.applyQuaternion(set.rotation).add(set.origin);
    showroomCam.quaternion.premultiply(set.rotation);
  }
  try {
    renderer.render(showroom, showroomCam);
  } finally {
    if (set) {
      scene.add(world);
      showroom.fog = null; showroomCam.near = .1; showroomCam.far = 80;
    }
    ground.position.copy(studioGroundPos); pools.position.copy(studioGroundPos);
    ground.quaternion.copy(studioGroundRot); pools.quaternion.copy(studioGroundRot);
    cast.visible = hadCast;
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot);
    car.updateMatrixWorld(true);
  }
}

