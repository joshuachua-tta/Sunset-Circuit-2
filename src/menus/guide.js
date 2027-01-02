// ---------------------------------------------------------------- new player guide
// Joshua 01-02: a new player is led to a first Single Race (Sunset Circuit, Forward, Easy). One short message at a time, the
// button to press glows and the rest of the screen is dark and can't be pressed. It can't be skipped, and nothing else
// opens until that race is finished. The step comes from the screen that is open, so after a quit it simply carries on.
// profile.guide (career.js): 'race' until a race is finished, then 'done'. Players from before the guide have neither.
// After that race comes the Garage lesson (profile.guide 'garage', profile.lesson: look, colour, cv, perf, end): a free stripe
// look, what CV is, and a first upgrade. The first race pays FIRST_RACE_BONUS once, so everyone reaches level 2 and can afford it.
// Settings has Replay guide; only a replay (profile.replay) can be stopped.
const FIRST_RACE_BONUS = 3000;
const guideOn = () => profile.guide === 'race' && !testMode;
const lessonOn = () => profile.guide === 'garage' && !testMode;
const guideShut = step => !(guideOn() ? ['title', 'setup', 'car'] : lessonOn() ? ['title', 'garage'] : [step]).includes(step);      // menus that stay closed
const GUIDE_STEPS = {
  play:  ['#play', 'Welcome, driver!', 'Let’s do your first race.', 'PLAY'],
  mode:  ['.modeCard.race', 'Start here', 'You race against 7 other cars.', 'Single Race'],
  track: ['#go', 'This is Sunset Circuit', '2 laps, Easy.', 'NEXT'],
  car:   ['#go', 'This is your car', 'You can change it later.', 'RACE!'],
  win:   ['#go', 'Well driven!', 'A free look is waiting for your car.', 'GO TO GARAGE'],
  garage: ['#garage', 'Your car is waiting', 'Let’s give it a free look.', 'Garage'],
  look:  ['[data-gtab="look"]', 'Make it yours', 'Looks for your car are in Cosmetics.', 'COSMETICS'],
  vinyl: ['[data-gpage="vinyl"]', 'Start with stripes', 'They are on the Vinyl page.', 'VINYL'],
  pick:  ['[data-stripes="twin"], [data-stripes="wide"]', 'Pick one', 'Both are free!', 'the one you like'],
  colour: ['.bars label', 'Nice! Try a colour', 'Slide to change it, or keep this one.', '', 'NEXT'],
  cv:    ['.mcv', 'What is CV?', () => 'CV means Cosmetic Vouchers. They buy looks for your car. Every 10 credits you earn also gives you 1 CV.<br>Credits buy cars and upgrades.<br>You have <b>' + cvText(profile.cv) + '</b>.' + firstLook(), '', 'GOT IT'],
  perf:  ['[data-gtab="perf"]', 'Now make your car better', 'Upgrades are in Performance.', 'PERFORMANCE'],
  buy:   ['#buysp', 'Buy a skill point', 'Credits buy skill points.', 'BUY SKILL POINT'],
  spend: [() => TUNE_FIRST.some(k => canTune(k)) ? TUNE_FIRST.map(tunePlus).join() : '.pbtn.plus:not(:disabled)', 'Use your skill point', 'Pick Braking or Drift to upgrade.', 'a + button'],
  end:   ['#done', () => profile.lesson === 'end' ? 'Nice! Your car is better now' : 'That’s your Garage!', () => nextGoal(), 'DONE'],
  ready: ['#ready']                                // only the glow: a message would cover the controls, and the button says what to do
};
const guideBox = document.createElement('div');
guideBox.id = 'guide'; guideBox.hidden = true;
guideBox.innerHTML = '<div class="gdark"></div><div class="gring"></div><div class="gsay" role="status"></div>';
document.body.appendChild(guideBox);
const [guideDark, guideRing, guideSay] = guideBox.children;
let guideStep = '', guideSpot = null, guideSpots = [], guideAt = '';
const TUNE_FIRST = ['brake', 'drift'], tunePlus = k => '[data-tune="' + k + '"][data-pdir="1"]';       // they cost 1 point each
const canTune = k => carType.stats[k] < STAT_MAX && spFree(carType) >= PI_COST[k];
function firstLook() {                           // the cheapest look for sale at this level
  const u = UNLOCKS.filter(([lv, kind, id]) => lv <= profile.level && !hasCos(kind, id)).sort((a, b) => lookPrice(a[1], a[2]) - lookPrice(b[1], b[2]))[0];
  return u ? ' The ' + itemName(u[1], u[2]) + ' ' + KIND_NAMES[u[1]] + ' costs ' + cvText(lookPrice(u[1], u[2])) + '.' : '';
}
function nextGoal() {
  const next = levelIn(folderOf(TRACKS[0]), courseOrder[1]).name;
  return trackCleared(TRACKS[0]) ? next + ' is open. Try it next!' : 'Next goal: finish in the top 3 on ' + TRACKS[0].name + ' to open ' + next + '.';
}
function lessonNow() {
  if (state === 'finished') { const b = $('endBtns'); return b?.classList.contains('shown') && !b.hasAttribute('inert') ? 'win' : ''; }
  if (state !== 'menu') return '';
  if (menuStep !== 'garage') return menuStep === 'title' ? 'garage' : '';
  const at = profile.lesson || 'look';
  if (at === 'look' || at === 'colour') return garageTab !== 'look' ? 'look' : garageSub !== 'vinyl' ? 'vinyl' : at === 'look' ? 'pick' : 'colour';
  if (at !== 'perf') return at;
  if (garageTab !== 'perf') return 'perf';
  if (STAT_KEYS.some(([k]) => canTune(k))) return 'spend';
  const price = spPrice(carType);
  return price && profile.credits >= price ? 'buy' : 'end';        // a replay can have every point, or too few credits
}
function lessonTo(at) { profile.lesson = at; saveProfile(); }

function guideNow() {                            // the step for what is on the screen, or ''
  if (menuWiping) return '';
  if (tour) return 'tour';                       // a page tour (menus/tours.js)
  if (lessonOn()) return lessonNow();
  if (!guideOn()) return '';
  if (state === 'loading') return 'ready';
  if (state !== 'menu') return '';
  return menuStep === 'title' ? (modesOpen ? 'mode' : 'play') : menuStep === 'setup' ? 'track' : menuStep === 'car' ? 'car' : '';
}
const guideNext = () => guideBox.hidden ? null : guideSay.querySelector('#guideNext');      // the message's own button, if it has one
// gamepad: a direction stays on the glowing button, moves between two of them, or slides the colour
function guideHold(dir) {
  if (!guideSpot || !guideNow() || state !== 'menu') return false;
  const bar = !tour && guideNext() && guideSpot.querySelector('input');
  if (bar && (dir === 'left' || dir === 'right')) {
    bar.value = clamp(+bar.value + (dir === 'right' ? 5 : -5), +bar.min, +bar.max);
    bar.dispatchEvent(new Event('input'));
  }
  (guideNext() || guideSpots[(guideSpots.indexOf(document.activeElement) + 1) % guideSpots.length]).focus({ preventScroll: true });
  return true;
}
// The race of the guide, whatever was picked before (a replay can start from any track)
function guideRace() {
  selectRaceDifficulty('Easy');
  reverseOn = false; store.set('reverse', 0);
  loadTrack(TRACKS[0]);
}
// A finished race leads on to the Garage lesson. Called before the profile is saved.
function guideRaced() { if (guideOn()) { profile.guide = 'garage'; profile.lesson = 'look'; } }
function guideDone() { profile.guide = 'done'; delete profile.replay; delete profile.lesson; saveProfile(); }
function replayGuide() {
  profile.guide = 'race'; profile.replay = 1; delete profile.drift; delete profile.dirt; saveProfile();
  showMenu('title');
}
function stopGuide() {
  guideDone();
  updateGuide(); focusSel('#play, #go, #done');
}
function updateGuide() {                         // every frame: follows the button through animations, scrolling and resizes
  tourNow();
  const step = guideNow(), stop = step === 'tour' ? tourStop() : null;
  const [sel, title, text, name, next] = stop ? [...stop.slice(0, 3), '', tour.i < tour.stops.length - 1 ? 'NEXT' : 'GOT IT'] : GUIDE_STEPS[step] || [];
  guideSpots = step ? [...(step === 'ready' ? $('loading') : $('panel')).querySelectorAll(typeof sel === 'function' ? sel() : sel)] : [];
  if (step === 'colour') guideSpots.length = Math.min(1, guideSpots.length);
  if (stop) guideSpots = guideSpots.filter(e => e.offsetParent);
  guideSpot = guideSpots[0] || null;
  if (stop && !guideSpot) { tourNext(); return; }
  if (!guideSpot) { if (!guideBox.hidden) { guideBox.hidden = true; guideStep = guideAt = ''; } return; }
  const how = (pad.on ? 'pad' : touch.on ? 'touch' : 'mouse') + step + (stop ? tour.page + tour.i : '');
  if (how !== guideStep) {
    guideStep = how; guideAt = '';
    const press = pad.on ? 'Press A' : (touch.on ? 'Tap ' : 'Click ') + name;
    if (title) guideSay.innerHTML = '<b>' + (typeof title === 'function' ? title() : title) + '</b><p>' + (typeof text === 'function' ? text() : text) + '</p>' + (next ? '<button type="button" id="guideNext" class="mbtn small">' + next + '</button>' : '<em>' + press + '</em>') + (stop ? (tour.stops.length > 1 ? '<small>' + (tour.i + 1) + ' / ' + tour.stops.length + '</small>' : '') + (tour.i < tour.stops.length - 1 ? '<button type="button" id="tourEnd">Close the tour</button>' : '') : profile.replay ? '<button type="button" id="guideStop">Stop the guide</button>' : '');
    guideBox.dataset.step = step;
    guideBox.hidden = false;
    guideSpot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    (guideNext() || guideSpot).focus({ preventScroll: true });
  }
  else if (pad.on && state === 'menu' && !guideNext() && !guideSpots.includes(document.activeElement)) guideSpot.focus({ preventScroll: true });      // the page was drawn again
  const seen = stop ? guideSpots.map(tourRect).filter(Boolean) : [], all = seen.length ? seen : guideSpots.map(b => b.getBoundingClientRect()), edge = (k, pick) => pick(...all.map(b => b[k]));
  const r = { left: edge('left', Math.min), top: edge('top', Math.min), right: edge('right', Math.max), bottom: edge('bottom', Math.max) };
  r.width = r.right - r.left; r.height = r.bottom - r.top;
  const W = innerWidth, H = innerHeight, at = [r.left, r.top, r.width, r.height, W, H, uiS].map(Math.round).join();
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
// White stripes have no colour to slide: the first move of the Colour slider also makes them vivid. Runs before the slider's own work.
document.addEventListener('input', e => {
  if (e.target.id !== 'c_h' || guideNow() !== 'colour' || (+$('c_s').value > 40 && +$('c_l').value < 80)) return;
  $('c_s').value = 90; $('c_l').value = 50;
}, true);
// Keyboard, gamepad and screen readers press buttons too: only the glowing one answers.
document.addEventListener('click', e => {
  if (e.target.closest?.('#guideStop')) { e.stopPropagation(); stopGuide(); return; }
  if (e.target.closest?.('#tourEnd')) { e.stopPropagation(); menuTap('pick'); endTour(); return; }
  const step = guideNow();
  if (tour && e.target.closest?.('#guideNext')) { e.stopPropagation(); menuTap('pick'); tourNext(); return; }
  if (e.target.closest?.('#guideNext')) { e.stopPropagation(); menuTap('pick'); lessonTo(step === 'colour' ? 'cv' : 'perf'); return; }
  if (['', 'ready'].includes(step)) return;
  if (step !== 'tour' && guideSpots.some(b => b.contains(e.target))) {      // the button does its own work after this
    if (step === 'pick') lessonTo('colour');
    if (step === 'spend') lessonTo('end');
    if (step === 'end') guideDone();
    return;
  }
  e.preventDefault(); e.stopPropagation();
  (guideNext() || guideSpot)?.focus({ preventScroll: true });
}, true);
