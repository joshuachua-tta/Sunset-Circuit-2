// ---------------------------------------------------------------- menu + HUD size
// Big screens and TVs (Joshua 12-14: buttons tiny on a 4K TV). The menus and
// HUD were laid out for about 1920x1080, so Auto grows them with the screen
// from there (2x on a 4K screen at 100% Windows scaling). Settings can pick a
// fixed size instead. Never below 100%, and never so big that less than a
// 1280x720 layout is left, so phones and laptops always stay at 100%.
// CSS: --ui on <html> drives `zoom` on #panel, the HUD and overlays (base.css).
const UI_SCALES = ['auto', 100, 125, 150, 175, 200, 250];
let uiPick = (v => UI_SCALES.includes(+v) ? +v : 'auto')(store.get('uiScale'));
let uiS = 1;
const uiRoom = () => Math.min(window.innerWidth / 1280, window.innerHeight / 720);
function applyUiScale() {
  const want = uiPick === 'auto' ? Math.min(window.innerWidth / 1920, window.innerHeight / 1080) : uiPick / 100;
  uiS = Math.round(100 * Math.max(1, Math.min(want, uiRoom()))) / 100;
  document.documentElement.style.setProperty('--ui', uiS);
  document.documentElement.classList.toggle('uipick', uiPick !== 'auto');      // the race display follows a picked size too (hud.css)
}
function setUiScale(v) { uiPick = v; store.set('uiScale', v); applyUiScale(); }
applyUiScale();

// ---------------------------------------------------------------- main loop
let viewW = window.innerWidth, viewH = window.innerHeight;      // measured here only: asking the page every frame would lay the race display out again
function resize() {
  applyUiScale();
  const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
  viewW = w; viewH = h;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  speedoSized = false;                 // the speedometer re-measures itself before its next drawing
}
window.addEventListener('resize', resize);

// Rear-view mirror: a second, small render along the top of the screen from
// a camera on your roof looking backwards. The world is flipped left to right
// for that render so it reads like a real mirror. V turns it on and off.
const mirrorCam = new THREE.PerspectiveCamera(50, 3.4, 0.5, 450);
let mirrorOn = store.get('mirror') !== '0';
