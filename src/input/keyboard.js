// ---------------------------------------------------------------- input
const keys = {};
const NITRO_MIN = 0.2;      // minimum charge to start a boost
const DRIVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
// The teacher code also works typed in the menus.
let codeTyped = '';
window.addEventListener('keydown', e => {
  if (state !== 'menu' || !/^Key[A-Z]$/.test(e.code) || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  codeTyped = (codeTyped + e.code.slice(3).toLowerCase()).slice(-16);
  if (codeTyped.endsWith(TEACHER_CODE)) { codeTyped = ''; startTestMode(); showMenu(menuStep); }
});
window.addEventListener('keydown', e => {
  if (state === 'race' || state === 'countdown') {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (!e.repeat) {
        if (!paused || resuming) openPause();
        else if (e.code === 'Escape') pauseBack();
        else continueRace();
      }
      return;
    }
    if (resuming) {                              // getting ready: keys already held count as soon as the race goes on
      if (DRIVE_KEYS.includes(e.code)) e.preventDefault();
      keys[e.code] = true;
      return;
    }
    if (paused) {
      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
        padMove(e.code.slice(5).toLowerCase());
      }
      return;
    }
  }
  const onButton = e.target && e.target.tagName === 'BUTTON';
  if (DRIVE_KEYS.includes(e.code) && !onButton) e.preventDefault();
  if (e.repeat) return;
  if ((e.code === 'Space' || e.code === 'Enter') && !onButton && showSkip()) { e.preventDefault(); return; }
  if (state === 'menu' && menuStep === 'setup' && $('lbview').classList.contains('hidden') &&
      (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault();
    $('panel').querySelector('[data-cycle="' + (e.code === 'ArrowLeft' ? -1 : 1) + '"]').click();
    return;
  }
  // Preserve even a brief handbrake tap between physics updates.
  if (e.code === 'Space' && state === 'race' && mode === 'test' && player.timing) player.rec.tap = true;
  keys[e.code] = true;
  if (e.code === 'Enter' && !onButton && state === 'finished') finishedEnter();
  // keys on the radio work the radio
  if ((e.code === 'Space' || e.code === 'Enter') && state === 'loading' && !e.target.matches?.('#radio :focus-visible')) { e.preventDefault(); beginRace(); }
  // the results: arrow keys move between the buttons, as in the pause menu
  if (state === 'finished' && !rewardOn && e.code.startsWith('Arrow') && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) padMove(e.code.slice(5).toLowerCase());
  if (e.code === 'Escape' && state === 'loading') showMenu(cupOn ? 'cups' : mode === 'test' ? 'setup' : 'car', true);
  if (e.code === 'Escape' && buyAsk) closeBuy(true);              // the purchase card: Esc / gamepad B = Cancel
  else if (e.code === 'Escape' && cartOpen) closeCart(true);      // the cart window, the same way
  else if (e.code === 'Escape' && state === 'menu' && (menuStep !== 'title' || modesOpen)) menuBack();
  if (e.code === 'KeyC') { camMode = (camMode + 1) % CAMS.length; store.set('camera', camMode); toast = CAMS[camMode].name + ' camera'; toastTime = 1.2; }
  if (e.code === 'KeyV') { mirrorOn = !mirrorOn; store.set('mirror', mirrorOn ? 1 : 0); toast = 'Mirror ' + (mirrorOn ? 'on' : 'off'); toastTime = 1.2; }
  if (e.code === 'KeyM') { muted = !muted; setMusicVolume(music.volume); setSfxVolume(sfxVolume); }
  if (e.code === 'KeyR' && state === 'race' && !e.repeat) {
    if (mode === 'test') { toastTime = 0; startRace(true); }
    else backToTrack();
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'race' || state === 'countdown') openPause(); });
canvas.tabIndex = 0;

