// ---------------------------------------------------------------- gamepad
// Any pad the browser reports with the standard layout (Xbox, PlayStation,
// most USB pads). Race: left stick or d-pad steers, RT throttle, LT brake
// (both analog), A handbrake drift, X or RB nitro, Y camera, LB back to the
// track, Start pause. Menus: stick or d-pad moves,
// A selects, B goes back, right stick paints the car on the car screen.
const pad = { on: false, steer: 0, gas: 0, brake: 0, hand: false, nitro: false, prev: [], dir: '', next: 0 };
const deadzone = (v, dz) => (Math.abs(v) < dz ? 0 : Math.sign(v) * (Math.abs(v) - dz) / (1 - dz));
function tapKey(code) {
  window.dispatchEvent(new KeyboardEvent('keydown', { code }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code }));
}
function padContainer() {
  if (radio.open && radio.el.isConnected && !resuming) return radio.el;
  if (paused) return resuming ? null : $('tmenu');
  if (buyAsk) return $('buyask');
  if (cartOpen) return $('cartwin');
  if (rewardOn) return $('rewards');
  if (state === 'loading') return $('loading');
  if (!$('lbview').classList.contains('hidden')) return $('lbview');
  if (guideNext()) return guideSay;        // new player guide: a message with its own button
  if (state === 'menu' || state === 'finished') return $('panel');
  return null;
}
// move focus to the nearest control in a direction (d-pad style)
function padMove(dir) {
  const box = padContainer();
  if (!box) return;
  if (guideHold(dir)) return;                 // new player guide: stay on the glowing button
  const items = [...box.querySelectorAll('button, input, #wheel')].filter(el => el.offsetParent !== null && !el.disabled && !el.closest('[inert]'));
  if (!items.length) return;
  const cur = document.activeElement;
  if (!box.contains(cur) || cur === box) { (items.find(el => el.matches('#go, .mplay, .modeCard.race, #done, #gback, #gvback')) || items[0]).focus(); return; }
  if (cur.type === 'range' && (dir === 'left' || dir === 'right')) {   // sliders: left/right change the value
    const step = +cur.step || 5;
    cur.value = clamp(+cur.value + (dir === 'right' ? step : -step), +cur.min, +cur.max);
    cur.dispatchEvent(new Event('input'));
    return;
  }
  const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  let best = null, bestScore = 1e9;
  for (const el of items) {
    if (el === cur) continue;
    const q = el.getBoundingClientRect(), ex = q.left + q.width / 2, ey = q.top + q.height / 2;
    const along = (ex - cx) * dx + (ey - cy) * dy, across = Math.abs((ex - cx) * dy - (ey - cy) * dx);
    if (along < 4) continue;
    const score = along + across * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}
function pollPad() {
  const list = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null;
  for (const g of list) if (g && g.connected) { gp = g; break; }
  if (!gp) { pad.steer = pad.gas = pad.brake = 0; pad.hand = pad.nitro = false; return; }
  if (menuWiping) { pad.prev = gp.buttons.map(b => b && (b.pressed || b.value > 0.5)); return; }
  const val = i => (gp.buttons[i] ? Math.max(gp.buttons[i].value || 0, gp.buttons[i].pressed ? 1 : 0) : 0);
  const down = i => val(i) > 0.5;
  const hit = i => down(i) && !pad.prev[i];
  const sx = deadzone(gp.axes[0] || 0, 0.12), sy = deadzone(gp.axes[1] || 0, 0.12);
  const dl = down(14), dr = down(15), du = down(12), dd = down(13);
  const any = gp.buttons.some(b => b && b.pressed) || Math.abs(sx) > 0 || Math.abs(sy) > 0;
  if (any && !pad.on) { pad.on = true; document.body.classList.add('pad'); startAudio(); }

  const onReward = rewardOn && document.activeElement?.matches('.rwLook, .rwWear');       // A presses a reward's own button instead of moving on
  if (hit(0) && !onReward && showSkip()) { pad.prev = gp.buttons.map(b => b && (b.pressed || b.value > 0.5)); return; }   // intro, finish and reward shows

  // driving
  pad.steer = (dr ? 1 : 0) - (dl ? 1 : 0) || Math.sign(sx) * Math.pow(Math.abs(sx), 1.4);
  pad.gas = deadzone(val(7), 0.05);
  pad.brake = deadzone(val(6), 0.05);
  pad.hand = down(0);
  pad.nitro = down(2) || down(5);
  const driving = state === 'race' || state === 'countdown';
  if (driving && !paused) {
    if (hit(3)) tapKey('KeyC');
    if (hit(4)) tapKey('KeyR');
  }
  if (hit(9)) {                                       // Start
    if (state === 'loading') beginRace();
    else if (driving) tapKey('KeyP');
    else if (state === 'finished') finishedEnter();
    else { const go = $('panel').querySelector('#go, .modeCard.race, .cupcard.on, #play'); if (go) go.click(); }
  }
  if (hit(1)) tapKey('Escape');

  // menus
  const box = padContainer();
  if (state === 'menu' && menuStep === 'garage') {        // Garage: LB / RB switch Performance / Cosmetics
    const gi = GARAGE_TABS.indexOf(garageTab);                 // LB / RB step through Cars / Performance / Cosmetics
    if (hit(4) && gi > 0) garageTabTo(GARAGE_TABS[gi - 1]);
    if (hit(5) && gi < GARAGE_TABS.length - 1) garageTabTo(GARAGE_TABS[gi + 1]);
    if (garageView && !buyAsk && !cartOpen) {                           // VIEW: either stick turns the camera, triggers zoom
      const tx = sx || deadzone(gp.axes[2] || 0, 0.2), ty = sy || deadzone(gp.axes[3] || 0, 0.2);
      gview.yaw -= tx * 0.05; gview.pitch = clamp(gview.pitch + ty * 0.03, 0.03, 1.35);
      gview.dist = clamp(gview.dist * (1 + (val(6) - val(7)) * 0.03), 3.5, 14);
    }
  }
  if (box) {
    if (hit(0)) {
      if (state === 'loading' && !radio.el.contains(document.activeElement)) beginRace();
      else {
        const el = document.activeElement;
        if (el && box.contains(el) && el !== box && el.tagName === 'BUTTON') el.click();
        else padMove('down');
      }
    }
    const dir = dl || sx < -0.5 ? 'left' : dr || sx > 0.5 ? 'right' : du || sy < -0.5 ? 'up' : dd || sy > 0.5 ? 'down' : '';
    const now = performance.now();
    if (dir && (dir !== pad.dir || now > pad.next)) {
      pad.next = now + (dir !== pad.dir ? 380 : 140);   // hold to repeat
      padMove(dir);
    }
    pad.dir = dir;
    // right stick paints the car: direction picks the colour, distance the strength
    const rx = deadzone(gp.axes[2] || 0, 0.2), ry = deadzone(gp.axes[3] || 0, 0.2);
    if (state === 'menu' && menuStep === 'car' && $('wheel') && (rx || ry)) {
      const hsv = paintHSV();
      hsv[0] = (Math.atan2(ry, rx) * 180 / Math.PI + 360) % 360;
      hsv[1] = Math.min(1, Math.hypot(rx, ry));
      setPaint(hsvToHex(...hsv)); drawWheel();
    }
  } else pad.dir = '';
  pad.prev = gp.buttons.map(b => b && (b.pressed || b.value > 0.5));
}
window.addEventListener('gamepadconnected', () => { toast = 'Gamepad connected'; toastTime = 1.5; });
// browsers only allow sound after the first click or key press
window.addEventListener('pointerdown', startAudio, { once: true });
window.addEventListener('keydown', startAudio, { once: true });

