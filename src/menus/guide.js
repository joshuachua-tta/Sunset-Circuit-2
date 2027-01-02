// ---------------------------------------------------------------- new player guide
// Joshua 01-02: a new player is led to a first Single Race (Sunset Circuit, Forward, Easy). One short message at a time, the
// button to press glows and the rest of the screen is dark and can't be pressed. It can't be skipped, and nothing else
// opens until that race is finished. The step comes from the screen that is open, so after a quit it simply carries on.
// profile.guide (career.js): 'race' until a race is finished, then 'done'. Players from before the guide have neither.
// Settings has Replay guide; only a replay (profile.replay) can be stopped.
const GUIDE_MENUS = ['title', 'setup', 'car'];
const guideOn = () => profile.guide === 'race' && !testMode;
const GUIDE_STEPS = {
  play:  ['#play', 'Welcome, driver!', 'Let’s do your first race.', 'PLAY'],
  mode:  ['.modeCard.race', 'Start here', 'You race against 7 other cars.', 'Single Race'],
  track: ['#go', 'This is Sunset Circuit', '2 laps, Easy.', 'NEXT'],
  car:   ['#go', 'This is your car', 'You can change it later.', 'RACE!'],
  ready: ['#ready']                                // only the glow: a message would cover the controls, and the button says what to do
};
const guideBox = document.createElement('div');
guideBox.id = 'guide'; guideBox.hidden = true;
guideBox.innerHTML = '<div class="gdark"></div><div class="gring"></div><div class="gsay" role="status"></div>';
document.body.appendChild(guideBox);
const [guideDark, guideRing, guideSay] = guideBox.children;
let guideStep = '', guideSpot = null, guideAt = '';

function guideNow() {                            // the step for what is on the screen, or ''
  if (!guideOn() || menuWiping) return '';
  if (state === 'loading') return 'ready';
  if (state !== 'menu') return '';
  return menuStep === 'title' ? (modesOpen ? 'mode' : 'play') : menuStep === 'setup' ? 'track' : menuStep === 'car' ? 'car' : '';
}
function guideHold() {
  if (!guideSpot || !guideNow() || state !== 'menu') return false;
  guideSpot.focus({ preventScroll: true });
  return true;
}
// The race of the guide, whatever was picked before (a replay can start from any track)
function guideRace() {
  selectRaceDifficulty('Easy');
  reverseOn = false; store.set('reverse', 0);
  loadTrack(TRACKS[0]);
}
// A finished race ends the guide. Called before the profile is saved.
function guideRaced() { if (guideOn()) { profile.guide = 'done'; delete profile.replay; } }
function replayGuide() {
  profile.guide = 'race'; profile.replay = 1; delete profile.drift; delete profile.dirt; saveProfile();
  showMenu('title');
}
function stopGuide() {
  profile.guide = 'done'; delete profile.replay; saveProfile();
  updateGuide(); focusSel('#play, #go');
}
function updateGuide() {                         // every frame: follows the button through animations, scrolling and resizes
  const step = guideNow(), [sel, title, text, name] = GUIDE_STEPS[step] || [];
  guideSpot = step ? (step === 'ready' ? $('loading') : $('panel')).querySelector(sel) : null;
  if (!guideSpot) { if (!guideBox.hidden) { guideBox.hidden = true; guideStep = guideAt = ''; } return; }
  const how = (pad.on ? 'pad' : touch.on ? 'touch' : 'mouse') + step;
  if (how !== guideStep) {
    guideStep = how; guideAt = '';
    const press = pad.on ? 'Press A' : (touch.on ? 'Tap ' : 'Click ') + name;
    if (title) guideSay.innerHTML = '<b>' + title + '</b><p>' + text + '</p><em>' + press + '</em>' + (profile.replay ? '<button type="button" id="guideStop">Stop the guide</button>' : '');
    guideBox.dataset.step = step;
    guideBox.hidden = false;
    guideSpot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    guideSpot.focus({ preventScroll: true });
  }
  const r = guideSpot.getBoundingClientRect(), W = innerWidth, H = innerHeight, at = [r.left, r.top, r.width, r.height, W, H, uiS].map(Math.round).join();
  if (at === guideAt) return;
  guideAt = at;
  const l = Math.round(r.left - 7), t = Math.round(r.top - 7), rt = Math.round(r.right + 7), b = Math.round(r.bottom + 7);
  guideDark.style.clipPath = 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' + [[l, t], [rt, t], [rt, b], [l, b], [l, t]].map(p => p[0] + 'px ' + p[1] + 'px').join() + ')';
  Object.assign(guideRing.style, { left: l + 'px', top: t + 'px', width: rt - l + 'px', height: b - t + 'px' });
  if (!title) return;
  // the message sits above the button, or below or beside it where there is no room
  const w = guideSay.offsetWidth * uiS, h = guideSay.offsetHeight * uiS, gap = 18, mid = (l + rt - w) / 2;
  let x = mid, y = t - gap - h;
  if (y < 8) y = b + gap;
  if (y + h > H - 8) { y = (t + b - h) / 2; x = l - gap - w > 8 ? l - gap - w : rt + gap; }
  x = clamp(x, 8, Math.max(8, W - w - 8)); y = clamp(y, 8, Math.max(8, H - h - 8));
  guideSay.style.left = x / uiS + 'px'; guideSay.style.top = y / uiS + 'px';
}
// Keyboard, gamepad and screen readers press buttons too: only the glowing one answers.
document.addEventListener('click', e => {
  if (e.target.closest?.('#guideStop')) { e.stopPropagation(); stopGuide(); return; }
  if (['', 'ready'].includes(guideNow()) || guideSpot?.contains(e.target)) return;
  e.preventDefault(); e.stopPropagation();
  guideSpot?.focus({ preventScroll: true });
}, true);
