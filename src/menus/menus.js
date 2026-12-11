// ---------------------------------------------------------------- menus
function miniMap(def, size) {
  const T = def.data, c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d');
  const minX = Math.min(...T.PX), maxX = Math.max(...T.PX), minZ = Math.min(...T.PZ), maxZ = Math.max(...T.PZ);
  const k = size * 1.6 / Math.max(maxX - minX, maxZ - minZ);
  const pt = i => [size - (T.PX[i] - (minX + maxX) / 2) * k, size - (T.PZ[i] - (minZ + maxZ) / 2) * k];
  g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff6e9';
  g.beginPath();
  for (let i = 0; i <= T.n; i += 4) { const [x, y] = pt(i % T.n); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke();
  if (T.cross) {                                    // the bridge passes over: a gap either side of it
    for (const [wd, col] of [[9, '#1a0e2c'], [5, '#fff6e9']]) {
      g.lineWidth = wd; g.strokeStyle = col; g.lineCap = 'butt'; g.beginPath();
      let pen = false;
      for (let i = 0; i < T.n; i++) { if (!T.BR[i]) { pen = false; continue; } const [x, y] = pt(i); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }
      g.stroke();
    }
  }
  const [sx, sy] = pt(0);
  g.fillStyle = '#ffb23e'; g.beginPath(); g.arc(sx, sy, 7, 0, Math.PI * 2); g.fill();
  return c.toDataURL();
}
const MINI = TRACKS.map(def => miniMap(def, 60));

function savedLine(def) {
  try { const l = JSON.parse(store.get('line-' + def.id)); return l && l.d && l.d.length === def.data.n ? l : null; } catch (err) { return null; }
}

// The menu is three short screens: mode, then track and field, then car and
// paint. Start leads to a short loading screen that shows the controls.
let menuStep = 'title';
function showMenu(step, back) {
  step = step || 'title';
  const moved = step !== menuStep || state !== 'menu' || back !== undefined;
  menuStep = step;
  state = 'menu'; paused = false;
  document.body.classList.add('inmenu');
  if (music.hold) restartMusic();          // back to the menu: the track preview plays again
  LAPS = TRACK.laps;
  $('laps').textContent = ' / ' + LAPS;
  $('loading').classList.add('hidden');
  chooseField();
  gridReset();
  const trial = mode === 'trial', test = mode === 'test';
  $('testbtn').classList.toggle('hidden', step !== 'title' || !devTools);
  const chips = (list, current, attr, labels) => list.map((v, k) =>
    '<button type="button" class="chip' + (String(v) === String(current) ? ' on' : '') + '" data-' + attr + '="' + v + '" aria-pressed="' + (String(v) === String(current)) + '">' + (labels ? labels[k] : v) + '</button>').join('');
  const steps = '<div class="steps">' + (test ? [['setup', 'Track']] : [['setup', trial ? 'Trial setup' : 'Race setup'], ['car', 'Car']]).map(([id, label], k) =>
    '<span class="' + (id === step ? 'on' : '') + '">' + (k + 1) + ' · ' + label + '</span>').join('') + '</div>';
  let html = '';
  if (step === 'title') {
    const anyLine = ALL_TRACKS.some(savedLine);
    html =
      '<h1>Sunset Circuit 2<span class="ver"><b>v' + SC2_VERSION.num + '</b>' + SC2_VERSION.name + ' update</span></h1>' +
      '<p class="tagline">Start at the back. Carve through the pack.</p>' + profileStrip() +
      '<div class="modes">' +
      '<button type="button" class="mode" data-mode="race"><b>Race</b><small>2 to 4 laps (by difficulty) against up to 31 rivals, starting from the back of the grid.</small></button>' +
      '<button type="button" class="mode" data-mode="trial"><b>Time Trial</b><small>Endless laps alone against the clock from a rolling start. Every lap pays credits and XP, and crossing the line refills your nitro.</small></button>' +
      '</div>' +
      '<button type="button" class="mode garage" id="garage"><b>Garage</b><small>Paint, rims, number decals and nitro colours for ' + carType.makeName + ' ' + carType.name + '.</small></button>' +
      '<div class="files">' +
      (devTools && anyLine ? '<button id="export" class="ghost small" type="button">Save my lines (.json)</button>' : '') +
      (devTools ? '<button id="import" class="ghost small" type="button">Load lines (.json)</button>' : '') +
      '<button id="settings" class="ghost small" type="button">Settings</button></div>';
  } else if (step === 'setup') {
    const openF = menuFolder || folderOf(TRACK);
    const folderButtons = FOLDERS.map(([id, name, icon]) => {
      const count = TRACKS.filter(d => folderOf(d) === id).length, on = id === openF;
      return '<button type="button" class="folder' + (on ? ' on' : '') + '" data-folder="' + id + '" aria-pressed="' + on + '">' +
        '<i style="--icon:url(' + icon + ')"></i><b>' + name + '</b><small>' + count + (count === 1 ? ' track' : ' tracks') + '</small></button>';
    }).join('');
    const trackButtons = TRACKS.map((def, i) => {
      if (folderOf(def) !== openF) return '';
      const best = parseFloat(store.get(bestKey(def)));
      const here = def === TRACK.base;
      return '<button type="button" class="card' + (here ? ' on' : '') + '" data-track="' + i + '" aria-pressed="' + here + '">' +
        '<img src="' + MINI[i] + '" alt="">' +
        '<span><b>' + def.name + '</b><small>' + (def.level ? def.biome + ' · ' + def.level + ' · ' : '') + (def.data.len / 1000).toFixed(1) + ' km · ' + Math.round(def.data.climb) + ' m climb' +
        (def.grip < 1 ? ' · low grip' : '') + (best > 0 ? ' · best ' + fmt(best) : '') + '</small></span></button>';
    }).join('');
    const line = savedLine(TRACK);
    const lineText = line
      ? 'Rivals follow <b>your</b> line from a ' + fmt(line.t) + ' lap here.'
      : BAKED_LINES[TRACK.id]
        ? 'Rivals follow the recorded line (a ' + fmt(BAKED_LINES[TRACK.id].lapTime) + ' lap). Drive a clean lap in Track Test and they copy yours.'
        : 'Rivals use the built-in racing line. Drive a clean lap in Track Test and they copy yours.';
    html =
      steps + '<h1>' + (test ? 'Track Test' : trial ? 'Time Trial' : 'Race') + '</h1>' +
      '<div class="label">Track</div><div class="folders">' + folderButtons + '</div><div class="cards">' + trackButtons + '</div>' +
      '<p class="blurb">' + TRACK.blurb + '</p>' +
      '<div class="row">' +
        (test ? '' : '<div><div class="label">Difficulty</div><div class="chips">' + chips(trial ? TRIAL_DIFFS : Object.keys(DIFFICULTY), difficulty, 'diff') + '</div></div>') +
        '<div><div class="label">Direction</div><div class="chips">' + chips(['fwd', 'rev'], reverseOn ? 'rev' : 'fwd', 'dir', ['Normal', 'Reverse']) + '</div></div>' +
        '<div><div class="label">Crowd</div><div class="chips">' + chips(['on', 'off'], crowdOn ? 'on' : 'off', 'crowd', ['On', 'Off']) + '</div></div></div>' +
      '<p class="lineinfo">' + (test ? 'Track Test: the Pegasus at Hard speed, no nitro, no handbrake, rolling start, lap until you press Esc. Your fastest clean lap (no grass, no R resets) becomes the rivals\' line, and one AI car drives it so you can watch. It can\'t hit you.' : trial ? 'Time Trial: endless laps on your own from a rolling start, until you quit from the pause menu. Each lap pays ' + (TRIAL_PAY[difficulty] || 1000).toLocaleString('en-US') + ' cr on ' + difficulty + ' (Medium 1,000, Hard 1,250) and refills your nitro at the line. Running wide onto the grass is fine, but a lap where you press R doesn\'t count for your best time or the leaderboard.' : { Easy: 'Easy: 8 drivers, all cars 20% slower.', Medium: 'Medium: 16 drivers, normal speed.', Hard: 'Hard: 24 drivers, all cars 20% faster.' }[difficulty]) + '</p>' +
      (devTools ? '<p class="lineinfo">' + lineText + (line ? ' <button type="button" class="link" id="forget">Forget it</button>' : '') + '</p>' : '') +
      '<div class="row"><div><div class="label">Music volume</div><input type="range" class="vol" id="musicvol" min="0" max="100" step="5" value="' + Math.round(music.volume * 100) + '" aria-label="Music volume"></div>' +
      '<div><div class="label">Car sounds</div><input type="range" class="vol" id="sfxvol" min="0" max="100" step="5" value="' + Math.round(sfxVolume * 100) + '" aria-label="Car sounds volume"></div></div>' +
      '<div class="nav"><button id="go" type="button">' + (test ? 'Start track test' : 'Next: choose car') + '</button>' + '<button id="back" class="ghost" type="button">Back</button></div>' +
      (trial ? '<div id="lbsetup" class="lbsetup"></div>' : '');   // Joshua 12-11: the picked track's board, right away
  } else if (step === 'car') {
    html =
      steps + '<h1>Your car</h1>' +
      '<div class="makes">' + MAKES.map(m => '<button type="button" class="make' + (m.id === menuMake ? ' on' : '') + '" data-make="' + m.id + '" aria-pressed="' + (m.id === menuMake) + '">' +
        '<svg viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + m.id + '"/></svg><span>' + m.name + '</span></button>').join('') + '</div>' +
      '<p class="blurb short makeblurb">' + MAKES.find(m => m.id === menuMake).blurb + '</p>' +
      '<div class="cards three">' + CAR_TYPES.filter(c => c.make === menuMake).map(c => {
        const bars = STAT_KEYS.map(([k, label]) => '<span class="stat"><i>' + label + '</i><s><u style="width:' + c.stats[k] * 10 + '%"></u></s><em>' + c.stats[k] + '</em></span>').join('');
        if (c.soon) return '<button type="button" class="card car soon" disabled><span><b>' + c.name + ' <small>coming soon</small></b>' + bars + '</span></button>';
        if (!owns(c)) {
          const b = canBuy(c);
          return '<div class="card car locked"><span><b>' + c.name + ' <small>Tier ' + c.tier + '</small></b>' + bars +
            '<span class="price">' + money(CAR_PRICES[c.id]) + '</span>' +
            (b.ok ? '<button type="button" class="chip buy" data-buy="' + c.id + '">Buy</button>' : '<span class="why">' + b.why + '</span>') + '</span></div>';
        }
        return '<button type="button" class="card car' + (c === carType ? ' on' : '') + '" data-car="' + c.id + '" aria-pressed="' + (c === carType) + '">' +
          '<span><b>' + c.name + ' <small>Tier ' + c.tier + '</small></b>' + bars + '</span></button>';
      }).join('') + '</div>' +
      '<p class="blurb short">' + (carType.make === menuMake ? '<b>' + carType.makeName + ' ' + carType.name + ':</b> ' + carType.blurb : 'Your car: ' + carType.makeName + ' ' + carType.name + '.') + '</p>' +
      '<p class="lineinfo">' + money(profile.credits) + ' to spend. Tier 1 cars are free; Tier 3 cars need two Tier 2 cars first, and Tier 4 cars need two Tier 3 cars.</p>' +
      '<div class="nav"><button id="go" type="button">' + (trial ? 'Start time trial' : 'Start race') + '</button><button id="togarage" class="ghost" type="button">Garage</button><button id="back" class="ghost" type="button">Back</button></div>';
  } else if (step === 'garage') {
    html = garageHTML();
  } else if (step === 'settings') {
    const cur = currentPreset();
    html = '<h1>Settings</h1><div class="label">Graphics preset</div><div class="chips">' +
      Object.keys(GFX_PRESETS).map(n => '<button type="button" class="chip' + (cur === n ? ' on' : '') + '" data-preset="' + n + '" aria-pressed="' + (cur === n) + '">' + n + '</button>').join('') +
      (cur === 'Custom' ? '<span class="chip on" style="cursor:default">Custom</span>' : '') + '</div>' +
      '<div class="label">Effects</div><div class="setrows">' +
      GFX_OPTS.map(([k, name, about]) => '<div class="setrow"><span><b>' + name + '</b><small>' + about + '</small></span>' +
        '<button type="button" class="chip' + (gfx[k] ? ' on' : '') + '" data-gfx="' + k + '" aria-pressed="' + gfx[k] + '">' + (gfx[k] ? 'On' : 'Off') + '</button></div>').join('') +
      '</div><p class="lineinfo">Low suits school laptops. Max adds real-time shadows, the slowest effect.</p>' +
      '<div class="nav"><button id="allfx" class="ghost" type="button">All on</button><button id="nofx" class="ghost" type="button">All off</button><button id="back" class="ghost" type="button">Back</button></div>';
  }
  $('panel').className = 'wide';
  $('panel').innerHTML = '<div class="step' + (moved ? '' : ' still') + (back ? ' back' : '') + '">' + html + '</div>';
  if (!moved) $('panel').firstChild.style.animation = 'none';
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  on('[data-mode]', b => { startAudio(); setMode(b.dataset.mode); menuFolder = null; showMenu('setup'); focusSel('#go'); });
  on('[data-folder]', b => { menuFolder = b.dataset.folder; showMenu('setup'); focusSel('[data-folder="' + menuFolder + '"]'); });
  on('[data-track]', b => { loadTrack(TRACKS[+b.dataset.track]); showMenu('setup'); focusSel('[data-track="' + b.dataset.track + '"]'); });
  on('[data-dir]', b => { reverseOn = b.dataset.dir === 'rev'; store.set('reverse', reverseOn ? 1 : 0); loadTrack(TRACK); showMenu('setup'); focusSel('[data-dir="' + b.dataset.dir + '"]'); });
  on('[data-crowd]', b => { crowdOn = b.dataset.crowd === 'on'; store.set('crowd', crowdOn ? 1 : 0); buildWorld(); fitMap(); showMenu('setup'); focusSel('[data-crowd="' + b.dataset.crowd + '"]'); });
  on('[data-diff]', b => { difficulty = b.dataset.diff; diffBeforeTrial = null; store.set('difficulty', difficulty); refreshBest(); showMenu('setup'); focusSel('[data-diff="' + difficulty + '"]'); });
  on('[data-car]', b => { setCarType(CAR_TYPES.find(c => c.id === b.dataset.car)); refreshBest(); showMenu('car'); focusSel('[data-car="' + carType.id + '"]'); });
  on('[data-make]', b => { menuMake = b.dataset.make; showMenu('car'); focusSel('[data-make="' + menuMake + '"]'); });
  on('#forget', () => { store.set('line-' + TRACK.id, ''); showMenu('setup'); focusSel('#go'); });
  on('#export', exportLines);
  on('#import', importLines);
  on('#back', () => {
    if (step === 'garage') { showMenu(garageFrom, true); focusSel(garageFrom === 'car' ? '#togarage' : '#garage'); return; }
    showMenu(step === 'car' ? 'setup' : 'title', true); focusSel(step === 'car' ? '#go' : '[data-mode="' + mode + '"]');
  });
  if ($('musicvol')) $('musicvol').addEventListener('input', e => { startAudio(); setMusicVolume(e.target.value / 100); });
  if ($('sfxvol')) $('sfxvol').addEventListener('input', e => { startAudio(); setSfxVolume(e.target.value / 100); });
  if (step === 'garage') setupGarage();
  on('#garage', () => { garageFrom = 'title'; garageSec = 'vinyl'; garagePart = 'vinylc'; showMenu('garage'); focusSel('[data-part]'); });
  on('#settings', () => { showMenu('settings'); focusSel('[data-gfx]'); });
  on('[data-gfx]', b => { setGfx(b.dataset.gfx, !gfx[b.dataset.gfx]); showMenu('settings'); focusSel('[data-gfx="' + b.dataset.gfx + '"]'); });
  on('[data-preset]', b => { const keys = presetKeys(b.dataset.preset); GFX_OPTS.forEach(([k]) => { if (gfx[k] !== keys.includes(k)) setGfx(k, keys.includes(k)); }); showMenu('settings'); focusSel('[data-preset="' + b.dataset.preset + '"]'); });
  on('#allfx', () => { GFX_OPTS.forEach(([k]) => { if (!gfx[k]) setGfx(k, true); }); showMenu('settings'); focusSel('#allfx'); });
  on('#nofx', () => { GFX_OPTS.forEach(([k]) => { if (gfx[k]) setGfx(k, false); }); showMenu('settings'); focusSel('#nofx'); });
  if ($('lbsetup')) lbFill($('lbsetup'), lbBoard(), 'Leaderboard · ' + lbEsc(TRACK.name) + ' · ' + difficulty + ' · top ' + LB.top);
  on('#togarage', () => { garageFrom = 'car'; garageSec = 'vinyl'; garagePart = 'vinylc'; showMenu('garage'); focusSel('[data-part]'); });
  on('[data-buy]', b => {
    const c = CAR_TYPES.find(t => t.id === b.dataset.buy);
    if (!canBuy(c).ok) return;
    profile.credits -= CAR_PRICES[c.id]; profile.owned.push(c.id); saveProfile();
    const na = checkAch();
    setCarType(c); refreshBest(); toast = c.makeName + ' ' + c.name + ' is yours!' + (na.length ? ' Achievement: ' + na.map(a => a.name).join(', ') + '!' : ''); toastTime = na.length ? 4 : 2.5;
    showMenu('car'); focusSel('[data-car="' + c.id + '"]');
  });
  on('#go', () => { startAudio(); if (step === 'setup' && !test) { showMenu('car'); focusSel('#go'); } else showLoading(); });
}

// Before the race: the world blurs behind cards showing the controls, and
// the race starts when the player presses Space.
$('testbtn').addEventListener('click', () => { startAudio(); setMode('test'); showMenu('setup'); focusSel('#go'); });
function showLoading() {
  state = 'loading';
  $('panel').classList.add('hidden');
  const key = (k, cls) => '<span class="key' + (cls ? ' ' + cls : '') + '">' + k + '</span>';
  const mini = (k, label) => key(k, 'sm') + '<span>' + label + '</span>';
  const el = $('loading');
  el.innerHTML =
    '<h2>' + TRACK.name + '</h2>' +
    '<div class="sub">' + (mode === 'test' ? 'Track Test · laps until Esc · Hard' : mode === 'trial' ? 'Time Trial · endless laps · ' + difficulty : 'Race · ' + RACE_LAPS[difficulty] + ' laps · ' + fieldSize + ' drivers · ' + difficulty) +
    ' · ' + carType.makeName + ' ' + carType.name + '</div>' +
    (touch.on ? touchHelp() :
    '<div class="ctrl">' +
      '<div class="tile"><h3>Drive</h3><div class="keys wasd">' +
        '<span style="grid-area:w">' + key('W') + '</span><span style="grid-area:a">' + key('A') + '</span>' +
        '<span style="grid-area:s">' + key('S') + '</span><span style="grid-area:d">' + key('D') + '</span></div>' +
        '<p><b>W</b> accelerate, <b>S</b> brake and reverse, <b>A</b> / <b>D</b> steer. Arrow keys work too.</p></div>' +
      '<div class="tile"><h3>Drift</h3><div class="keys">' + key('Space', 'wide hot') + '</div>' +
        '<p>Hold the handbrake into a corner to slide. Drifting refills your nitro.</p></div>' +
      '<div class="tile nitrotile"><h3>Nitro</h3><div class="keys">' + key('Shift', 'mid cool') + '</div>' +
        '<p>Hold with the throttle for a burst of speed. Watch the blue bar.</p></div>' +
      '<div class="tile"><h3>More</h3><div class="minis">' +
        mini('C', 'Change camera') + mini('V', 'Rear-view mirror') + mini('R', 'Back to the track') +
        mini('P', 'Pause') + mini('Esc', 'Menu') + mini('M', 'Mute') + '</div></div>' +
    '</div>') +
    (pad.on ? '<p class="padhelp"><b>Gamepad:</b> left stick steer · RT throttle · LT brake · A drift · X or RB nitro · Y camera · LB back to track · View mirror · Start pause</p>' : '') +
    (touch.on ? '<button type="button" class="ready" id="ready">Tap here to start racing</button>' :
    '<button type="button" class="ready" id="ready">Press <span class="key wide hot">Space</span>' + (pad.on ? ' or <span class="key hot">A</span>' : '') + ' to start racing</button>');
  el.classList.remove('hidden');
  $('ready').addEventListener('click', beginRace);
}
// the same cards for phones: what the four buttons do
function touchHelp() {
  const t = (h, icon, p) => '<div class="tile ttile"><h3>' + h + '</h3><div class="ticon">' + icon + '</div><p>' + p + '</p></div>';
  return '<div class="ctrl">' +
    t('Steer', '<span>&#9664;</span><span>&#9654;</span>', 'Hold the left or right button on the left side of the screen.') +
    t('Accel', '<span>ACCEL</span>', 'Hold to drive. Brake also reverses when you are stopped.') +
    (mode === 'test' ? '' : t('Nitro', '<span class="cool">&#9650; slide up</span>', 'Keep holding Accel and slide your finger up. Slide down to stop.')) +
    (mode === 'test' ? '' : t('Drift', '<span class="hot">BRAKE + steer</span>', 'Steer while holding Brake and it becomes the handbrake. Drifting refills nitro.')) +
    '</div>';
}
function beginRace() {
  if (state !== 'loading') return;
  if (touch.on) touch.goFull();
  $('loading').classList.add('hidden');
  startRace();
  canvas.focus();
}
// play the track's song again from its first bar
function restartMusic() {
  music.hold = false;
  music.step = 0;
  if (audio) music.next = audio.ctx.currentTime + 0.1;
}

