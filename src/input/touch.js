// ---------------------------------------------------------------- touch (phones)
// Joshua 12-03: the left half of the screen is two steer buttons (left, right);
// the right side has Brake and Accel. Slide your finger up on Accel (without
// lifting it) to fire the nitro, slide back down to stop. Brake brakes when you
// aren't steering; steer while holding it and it becomes the handbrake (drift).
// Shown only on touch screens; the keyboard and gamepad are unchanged.
const touch = { on: false, steer: 0, gas: 0, brake: 0, hand: false, nitro: false };
{
  const tp = {};                               // live pointers: id -> { zone, x0, y0, x, y }
  const NITRO_SLIDE = 38;                      // px up from where the Accel press started
  function enableTouch() {
    if (touch.on) return;
    touch.on = true; document.body.classList.add('touch');
    if (state === 'loading') showLoading();    // swap the keyboard help for touch help
    else if (state === 'menu') showMenu(menuStep);   // phone-only menu buttons (full screen)
  }
  setTimeout(() => { if (window.matchMedia && matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0) enableTouch(); }, 0);
  window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') enableTouch(); }, true);
  const mid = (a, b) => { const r1 = $(a).getBoundingClientRect(), r2 = $(b).getBoundingClientRect(); return (r1.left + r1.right + r2.left + r2.right) / 4; };
  function refresh() {
    let steerP = null, accel = null, brakeOn = false;
    for (const id in tp) {
      const t = tp[id];
      if (t.zone === 'L') { if (!steerP || t.t > steerP.t) steerP = t; }   // newest finger on the left wins
      else if (t.side === 'A') accel = t;
      else brakeOn = true;
    }
    touch.steer = steerP ? (steerP.x < mid('tbL', 'tbR') ? -1 : 1) : 0;
    touch.gas = accel ? 1 : 0;
    touch.nitro = !!accel && accel.y0 - accel.y > NITRO_SLIDE;
    // brake + steering = handbrake (not in Track Test, and not when nearly stopped so you can reverse and turn)
    const moving = Math.abs(player.speed || 0) > 4;
    touch.hand = brakeOn && touch.steer !== 0 && mode !== 'test' && moving;
    touch.brake = brakeOn && !touch.hand ? 1 : 0;
    $('tbL').classList.toggle('on', touch.steer < 0);
    $('tbR').classList.toggle('on', touch.steer > 0);
    $('tbA').classList.toggle('on', !!accel);
    $('tbA').classList.toggle('nitro', touch.nitro && mode !== 'test');
    $('tbB').classList.toggle('on', brakeOn);
    $('tbB').classList.toggle('drift', touch.hand);
    $('tbBtxt').textContent = touch.hand ? 'DRIFT' : 'BRAKE';
  }
  function down(e) {
    e.preventDefault();
    const zone = e.currentTarget.id === 'tzL' ? 'L' : 'R';
    tp[e.pointerId] = { zone, side: zone === 'R' ? (e.clientX > mid('tbB', 'tbA') ? 'A' : 'B') : '', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now() };
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
    startAudio(); refresh();
  }
  function move(e) { const t = tp[e.pointerId]; if (!t) return; t.x = e.clientX; t.y = e.clientY; refresh(); }
  function up(e) { delete tp[e.pointerId]; refresh(); }
  for (const z of ['tzL', 'tzR']) {
    const el = $(z);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  let wentFull = false;                          // first tap goes full screen (once; the player can leave it)
  window.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && !wentFull) { wentFull = true; touch.goFull(); } }, true);
  touch.release = () => { for (const id in tp) delete tp[id]; refresh(); };
  window.addEventListener('blur', touch.release);
  // pause button and the pause card
  const tap = (id, fn) => $(id).addEventListener('click', e => { e.preventDefault(); fn(); });
  tap('tpause', () => { if (state === 'race' || state === 'countdown') { touch.release(); paused = true; $('tmQuit').textContent = mode === 'trial' ? 'Finish' : 'Quit to menu'; } });
  tap('tmResume', () => { paused = false; });
  tap('tmCam', () => tapKey('KeyC'));
  tap('tmReset', () => { if (state === 'race') { paused = false; backToTrack(); } });
  tap('tmQuit', () => quitRace());
  // Garage on phones: hold Preview to hide the menu and see the car, let go to bring it back
  const pv = $('tpreview'), peek = on => document.body.classList.toggle('peek', on);
  pv.addEventListener('pointerdown', e => { e.preventDefault(); try { pv.setPointerCapture(e.pointerId); } catch (err) {} peek(true); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) pv.addEventListener(ev, () => peek(false));
  pv.addEventListener('contextmenu', e => e.preventDefault());
  // keep body classes in step with the game so the controls show only while driving
  let last = '';
  requestAnimationFrame(function sync() {
    const racing = state === 'race' || state === 'countdown';
    const garage = state === 'menu' && menuStep === 'garage';
    if (document.body.classList.contains('garage') !== garage) { document.body.classList.toggle('garage', garage); if (!garage) peek(false); }
    const key = racing + '|' + paused + '|' + state;
    if (key !== last) {
      last = key;
      document.body.classList.toggle('racing', racing);
      document.body.classList.toggle('paused', racing && paused);
      document.body.classList.toggle('done', !racing);
      if (!racing || paused) touch.release();
    }
    if (racing && !paused) refresh();          // speed decides brake vs handbrake while held
    requestAnimationFrame(sync);
  });
  // full screen + landscape lock where the phone allows it (Android; iPhone Safari ignores it)
  touch.goFull = () => {
    if (!touch.on || document.fullscreenElement) return;
    const el = document.documentElement, rq = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!rq) return;
    try {
      const p = rq.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {})).catch(() => {});
    } catch (err) {}
  };
}

