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

