// ---------------------------------------------------------------- input
const keys = {};
const NITRO_MIN = 0.2;      // minimum charge to start a boost
const DRIVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
// Developer tools (12-05): Track Test, the rivals' line info and Save/Load lines stay hidden until
// you type "test" on the keyboard in the menus. Only for this visit: a reload hides them again.
let devTools = false, devTyped = '';
window.addEventListener('keydown', e => {
  if (devTools || state !== 'menu' || !/^Key[A-Z]$/.test(e.code) || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  devTyped = (devTyped + e.code.slice(3).toLowerCase()).slice(-4);
  if (devTyped === 'test') { devTools = true; toast = 'Track Test unlocked'; toastTime = 1.5; showMenu(menuStep); }
});
// Cheat codes (Joshua 12-11): type one in the menus. They only give credits, so leaderboard laps are untouched.
const CHEATS = { riffraff: () => { profile.credits += 1000000; saveProfile(); return '+1,000,000 cr'; } };
CHEATS[TEACHER_CODE] = () => { openAllTracks(); return 'every track is open'; };
let cheatTyped = '';
window.addEventListener('keydown', e => {
  if (state !== 'menu' || !/^Key[A-Z]$/.test(e.code) || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
  cheatTyped = (cheatTyped + e.code.slice(3).toLowerCase()).slice(-16);
  for (const code in CHEATS) if (cheatTyped.endsWith(code)) {
    cheatTyped = ''; toast = 'Cheat code: ' + CHEATS[code](); toastTime = 2.5; showMenu(menuStep);
  }
});
window.addEventListener('keydown', e => {
  if (state === 'race' || state === 'countdown') {
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (!e.repeat) {
        if (!paused) openPause();
        else if (e.code === 'Escape') pauseBack();
        else resumeRace();
      }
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
  if (e.code === 'Space' && state === 'loading') { e.preventDefault(); beginRace(); }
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

