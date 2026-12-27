// ---------------------------------------------------------------- radio
// The menu radio (Joshua 12-26): a purple tab in the menu top bar with a spinning record and the song's title. It drops
// down on hover, a tap, Enter or gamepad A: play / pause, next song, volume, the stations and the station's playlist.
// One station per biome plus Sunset Circuit Radio (RADIO_EXTRAS): calmer menu songs and songs that did not end up on a
// track, open to everyone. A biome station fills itself from its tracks' recorded songs, so giving a track a new SONGS
// entry with a `file` puts it on air; a biome with none yet shows SOON. A track's song is locked until that track has
// been driven once (songOpen, Joshua 12-26).
// The same radio is on the "how to" page before a race and in the pause menu. There it shows the race's song, the
// track's own unless the player picks another one, and music.js plays it (pickSong). The menus' own song fades out
// before a race and carries on from the same spot afterwards, or makes way for the race's song when the race was left early.
const RADIO_EXTRAS = ['classyDisplay', 'sunsetDrive', 'chillTropic'];
const STATIONS = [{ id: 'sunset', name: 'Sunset Circuit Radio', tab: 'Sunset', colours: ['#ffd36b', '#ff4d8d'], songs: RADIO_EXTRAS.map(id => ({ id, from: '' })) }]
  .concat(FOLDERS.map(([id, name, icon]) => ({ id, name: name + ' Radio', tab: name, icon, colours: BIOME_ART[id].split(','),
    songs: coursesIn(id).filter(t => SONGS[t.music] && SONGS[t.music].file).map(t => ({ id: t.music, from: t.name === SONGS[t.music].title ? '' : t.name }))
      .filter((s, i, all) => all.findIndex(o => o.id === s.id) === i) })));
const RADIO_FADE = 4;                    // seconds: a song without a full recording (`cut`) fades out over its end
const radio = { on: store.get('radio') !== '0', station: STATIONS[0], n: 0, src: null, gain: null, buf: null, loading: null, at: 0, t0: 0, begun: false, fails: 0, wait: 0, ahead: null,
  loop: store.get('radioLoop') === '1', join: null, fading: false, open: false, browsing: null, list: store.get('radioList') === '1', el: null };
{
  const [st, song] = (store.get('radioSong') || '').split('/'), s = STATIONS.find(x => x.id === st && x.songs.length);
  if (s) { radio.station = s; radio.n = Math.max(0, s.songs.findIndex(x => x.id === song)); }
  else radio.n = Math.floor(Math.random() * RADIO_EXTRAS.length);
  const open = nextOpen(radio.station, radio.n - 1);
  if (open < 0) { radio.station = STATIONS[0]; radio.n = 0; } else radio.n = open;
}
function songOpen(id) {
  return testMode || RADIO_EXTRAS.includes(id) || TRACKS.some(t => t.music === id && profile.driven[t.id]) || (!music.menu && id === TRACK.music);
}
// the station's first open song after place n, going round; -1 if there is none
function nextOpen(station, n) {
  const len = station.songs.length;
  for (let i = 1; i <= len; i++) { const k = (n + i + len) % len; if (songOpen(station.songs[k].id)) return k; }
  return -1;
}
// what the radio shows: its own song in the menus, the race's song from the "how to" page on (n is -1 for a track
// whose music is made by the game, which is on no station)
function radioView() {
  if (music.menu) return radio;
  const at = s => s.songs.findIndex(x => x.id === music.song), station = STATIONS.find(s => at(s) >= 0) || STATIONS[0];
  return { station, n: at(station) };
}
const radioId = () => radio.station.songs[radio.n].id;
const radioTitle = () => { const { station, n } = radioView(); return n < 0 ? 'Track music' : SONGS[station.songs[n].id].title; };
// Every song plays once, from its intro to its real ending (Joshua 12-26), unless the loop button is on (Joshua 12-27).
// Then it goes round its race loop: from anywhere before loopEnd it plays on and jumps there. Past loopEnd it plays its
// ending, starts again from the beginning and loops from then on. Switched off, the song plays through to its ending.
const radioLength = song => song.cut ? song.loopEnd : radio.buf.duration;
const radioAt = () => radio.src ? radio.at + audio.ctx.currentTime - radio.t0 : radio.at;       // seconds since the song began

// `level`: go on at once from this loudness, for a song that is playing already
function radioStart(level = 0) {
  const song = SONGS[radioId()], ctx = audio.ctx, g = ctx.createGain(), t = ctx.currentTime + 0.02;
  const left = Math.max(0.1, radioLength(song) - radio.at);
  g.gain.setValueAtTime(level, t); g.gain.linearRampToValueAtTime(song.gain, t + Math.min(radio.at ? 0.6 : 0.05, left / 2));
  g.connect(audio.music.dry);
  Object.assign(radio, { gain: g, t0: t, begun: true, fails: 0, join: null, fading: false });
  const part = radioPart(t, radio.at);
  radio.src = part.src; radio.part = part.fade;
  radioPaint();
}
// the song from second `at`, starting at ctx time `t`, with its own gain for the jump in a loop
function radioPart(t, at) {
  const src = audio.ctx.createBufferSource(), fade = audio.ctx.createGain();
  src.buffer = radio.buf;
  src.connect(fade); fade.connect(radio.gain);
  const whole = (x, rate) => Math.round(x * rate) / rate;     // whole samples, so nothing gets resampled
  src.start(whole(t, audio.ctx.sampleRate), whole(at, radio.buf.sampleRate));
  return { src, fade };
}
// The jump from loopEnd back to loopStart: a second copy of the song takes over, mixed like loopBlend does it for a race.
// It is set up LOOP_AHEAD seconds before, so slow timers can't break it, and can be called off until the mix begins.
const LOOP_AHEAD = 3, LOOP_CURVE = Array.from({ length: 65 }, (_, i) => i / 64);
function radioJoin(song, left) {
  const mix = Math.min(song.blend || 0.005, left - 0.03), end = radio.t0 + song.loopEnd - radio.at, from = end - mix;
  const { src, fade } = radioPart(from, song.loopStart - mix), old = radio.part.gain;
  const curve = song.blend ? x => Math.sin(x * Math.PI / 2) : x => x;      // `cut` songs have their blend in the file already
  fade.gain.setValueCurveAtTime(LOOP_CURVE.map(curve), from, mix);
  old.setValueCurveAtTime(LOOP_CURVE.map(x => curve(1 - x)), from, mix);
  radio.src.stop(end + 0.05);
  radio.join = { src, fade, from, end };
}
function radioUnjoin() {
  const { join, src, part } = radio;
  radio.join = null;
  join.src.stop(); join.fade.disconnect();
  part.gain.cancelScheduledValues(0); part.gain.value = 1;
  src.stop(audio.ctx.currentTime + radio.buf.duration);      // the latest stop counts
}
// once the jump has been made, the second copy is the song
function radioJoined() {
  const { join } = radio;
  if (!join || audio.ctx.currentTime < join.end) return;
  Object.assign(radio, { src: join.src, part: join.fade, at: SONGS[radioId()].loopStart, t0: join.end, join: null });
}
function radioLoop() {
  radio.loop = !radio.loop;
  store.set('radioLoop', radio.loop ? 1 : 0);
  if (radio.src) {
    radioJoined();
    if (!radio.loop && radio.join && audio.ctx.currentTime < radio.join.from - 0.02) radioUnjoin();     // in the mix already: one more round, then its ending
  }
  radioPaint();
}
// a song without a full recording fades out over its end, and comes back up if the loop is switched on meanwhile
function radioFade(song, left) {
  const out = !!song.cut && !radio.loop && !radio.join && left < RADIO_FADE;
  if (out === radio.fading) return;
  radio.fading = out;
  const g = radio.gain.gain, t = audio.ctx.currentTime, level = g.value;
  g.cancelScheduledValues(t); g.setValueAtTime(level, t);
  g.linearRampToValueAtTime(out ? 0 : song.gain, t + (out ? Math.max(0.05, left) : 0.3));
}
// the race was completed: its song goes on in the menus from the same spot, and from here on plays through to its real ending
function radioTakeOver() {
  const f = musicFile, song = SONGS[f.id], station = STATIONS.find(s => s.songs.some(x => x.id === f.id));
  const level = f.gain.gain.value, buf = f.src.buffer;
  radioHush();
  Object.assign(radio, { station, n: station.songs.findIndex(x => x.id === f.id), buf: loopUndo(song, buf), at: songFileAt() + 0.02, wait: 0, ahead: null });
  f.src.stop(audio.ctx.currentTime + 0.02);
  Object.assign(f, { src: null, id: null, buf: {}, sting: {} });
  store.set('radioSong', station.id + '/' + radioId());
  radioStart(level);
}
// silent, keeping its place in the song; the decoded song is dropped, as a race needs the memory (60 MB or more)
function radioHush(fade = 0.15) {
  radio.loading = null; radio.buf = null;
  if (!radio.src) return;
  radioJoined();
  const t = audio.ctx.currentTime, g = radio.gain.gain;
  radio.at = Math.max(0, radioAt());
  const level = g.value;
  g.cancelScheduledValues(t); g.setValueAtTime(level, t); g.setTargetAtTime(0, t, fade);
  radio.src.stop(t + fade * 6);
  if (radio.join) radio.join.src.stop(t + fade * 6);
  radio.src = radio.join = null;
  radioPaint();
}
// called by musicTick, 40 times a second: `wanted` in the menus only
const RADIO_AHEAD = 25, RADIO_RETRY = 15;  // seconds: fetch the next song this long before the end; look for a connection again
const noSignal = () => performance.now() < radio.wait;
// no connection: go on with a song this browser already has, or wait on this one
async function radioLost(job) {
  const { station, n } = radio, len = station.songs.length;
  let next = -1;
  for (let i = 1; i < len && next < 0; i++) if (songOpen(station.songs[(n + i) % len].id) && await songKept(SONGS[station.songs[(n + i) % len].id].file)) next = (n + i) % len;
  if (radio.loading !== job) return;       // stopped or changed meanwhile
  radio.loading = null;
  if (next >= 0) return radioPlay(station, next, false);
  radio.wait = performance.now() + RADIO_RETRY * 1000;
  radioPaint();
}
// Keep the next pick stable while preloading. Manual choices count toward this rotation.
let sunsetQueue = null, sunsetCurrent = -1;
function radioNextIndex(station, n) {
  if (station !== STATIONS[0] || n < 0 || station.songs.length < 2) return nextOpen(station, n);
  if (sunsetCurrent === n) return sunsetQueue[0];
  sunsetCurrent = n;
  if (!sunsetQueue) sunsetQueue = station.songs.map((_, i) => i);
  const played = sunsetQueue.indexOf(n);
  if (played >= 0) sunsetQueue.splice(played, 1);
  if (played >= 0) {
    if (!sunsetQueue.length) sunsetQueue = station.songs.map((_, i) => i);
    for (let i = sunsetQueue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [sunsetQueue[i], sunsetQueue[j]] = [sunsetQueue[j], sunsetQueue[i]];
    }
  }
  if (sunsetQueue[0] === n) [sunsetQueue[0], sunsetQueue[1]] = [sunsetQueue[1], n];
  return sunsetQueue[0];
}
function radioTick(wanted) {
  if (!wanted || !radio.on) { if (radio.src || radio.buf || radio.loading) radioHush(); return; }
  if (radio.src) {
    radioJoined();
    const song = SONGS[radioId()], left = radioLength(song) - radioAt(), toJump = song.loopEnd - radioAt();
    radioFade(song, left);
    if (radio.join) return;
    if (radio.loop) {
      if (toJump > 0.06) { if (toJump < LOOP_AHEAD) radioJoin(song, toJump); }
      else if (left <= 0) { radio.src.stop(); radio.src = null; radio.at = 0; radioStart(); }      // past the loop: from the beginning again
      return;
    }
    const { songs } = radio.station, index = radioNextIndex(radio.station, radio.n), next = SONGS[songs[index].id].file;
    if (left <= 0) radioPlay(radio.station, index, false);
    else if (left < RADIO_AHEAD && radio.ahead !== next && !inFile(next)) { radio.ahead = next; songJob(next).bytes.catch(() => {}); }
    return;
  }
  if (radio.buf) { radioStart(); return; }
  if (radio.loading || noSignal()) return;
  const job = radio.loading = {}, mine = fn => b => { if (radio.loading === job) { radio.loading = null; fn(b); } };
  decodeSong(audio.ctx, SONGS[radioId()].file).then(mine(b => { radio.buf = b; }), e => e.offline ? radio.loading === job && radioLost(job) : mine(() => {
    if (++radio.fails >= radio.station.songs.length) { radio.on = false; radio.fails = 0; radioPaint(); }       // nothing on this station plays here
    else radioPlay(radio.station, nextOpen(radio.station, radio.n), false);
  })());
  radioPaint();
}
function radioPlay(station, n, tapped = true) {
  if (!music.menu) { pickSong(station.songs[n].id); return; }
  radioHush(0.06);
  radio.station = station; radio.n = n; radio.at = 0; radio.wait = 0; radio.ahead = null;
  if (tapped) { radio.on = true; radio.fails = 0; store.set('radio', 1); }
  store.set('radioSong', station.id + '/' + radioId());
  radioDraw();
}
function radioToggle() {
  if (!music.menu) {                       // before or in a race: silence, or the race's song again from its drop
    if (racePlaying()) { music.hold = true; music.lead = null; radioPaint(); } else pickSong(music.song);
    return;
  }
  // the first click on the page also starts the sound, so before any song has played this button always means play
  radio.on = !radio.on || !radio.begun;
  radio.wait = 0;
  store.set('radio', radio.on ? 1 : 0);
  radioPaint();
}

const racePlaying = () => !!musicFile.src || (!music.hold && !SONGS[music.song]?.file);

// ---- the tab and its drop-down. One element for the whole visit: it moves into each new top bar, the "how to" page and the pause menu.
const RI = { loop: '<path d="M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"/>', pause: '<path d="M8 5v14M16 5v14"/>', skip: '<path d="M6 5l9 7-9 7zM18.5 5v14"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>' };
const ri = n => '<svg class="mi" viewBox="0 0 24 24" aria-hidden="true">' + (RI[n] || MI[n]) + '</svg>';
const record = '<span class="rrec" aria-hidden="true"><i></i></span>';
const stationIcon = s => s.icon ? '<i class="rico" style="--icon:url(' + s.icon + ')"></i>' : '<i class="rsun"></i>';
function radioBuild() {
  const el = radio.el = document.createElement('div');
  el.id = 'radio';
  el.innerHTML = '<button type="button" id="radioTab" aria-expanded="false" aria-controls="radioBox">' + record + '<span class="rnow"><small></small><b></b></span>' + mi('next', 'rarrow') + '</button>' +
    '<div id="radioBox" role="group" aria-label="Radio" hidden>' +
      '<div class="rhead">' + record + '<div class="rnow" aria-live="polite"><small></small><b></b><em></em></div></div>' +
      '<div class="rctl"><button type="button" id="radioPlay"></button><button type="button" id="radioNext" aria-label="Next song">' + ri('skip') + '</button>' +
        '<button type="button" id="radioLoop" aria-label="Loop this song" title="Loop">' + ri('loop') + '</button>' +
        '<label class="rvol">' + mi('music') + '<input type="range" id="radioVol" min="0" max="100" step="5" aria-label="Music volume"></label></div>' +
      '<div class="rstations">' + STATIONS.map(s => '<button type="button" data-station="' + s.id + '" aria-label="' + s.name + (s.songs.length ? '' : ', coming soon') + '"' + (s.songs.length ? '' : ' disabled') + '>' +
        stationIcon(s) + '<span>' + s.tab + '</span>' + (s.songs.length ? '' : '<em>SOON</em>') + mi('lock', 'rlock') + '</button>').join('') + '</div>' +
      '<p class="rhint" role="status" hidden></p>' +
      '<button type="button" id="radioTrack" hidden>' + ri('list') + '<span>Back to this track\'s song</span></button>' +
      '<button type="button" id="radioList" aria-expanded="false" aria-controls="radioSongs">' + ri('list') + '<span></span>' + mi('next', 'rarrow') + '</button>' +
      '<div class="rsongs" id="radioSongs"></div>' +
    '</div>';
  const q = s => el.querySelector(s);
  q('#radioPlay').onclick = radioToggle;
  q('#radioNext').onclick = () => { const { station, n } = radioView(); radioPlay(station, radioNextIndex(station, n)); };
  q('#radioLoop').onclick = radioLoop;
  q('#radioTrack').onclick = () => { playSongFor(TRACK); pickSong(music.song); q('#radioTab').focus(); };
  q('#radioVol').oninput = e => { setMusicVolume(e.target.value / 100); const o = $('musicvol'); if (o) o.value = e.target.value; };
  q('#radioList').onclick = () => { radio.list = !radio.list; store.set('radioList', radio.list ? 1 : 0); radioDraw(); };
  el.querySelectorAll('[data-station]').forEach(b => b.onclick = () => {
    const s = STATIONS.find(x => x.id === b.dataset.station);
    // Browse independently of the menu queue or the race song.
    radio.browsing = s;
    radio.list = true;
    radioDraw();
    q('.rsongs').scrollTop = 0;
  });
  q('.rsongs').onclick = e => {
    const b = e.target.closest('[data-song]');
    if (!b) return;
    const station = radio.browsing || radioView().station, n = +b.dataset.song, song = station.songs[n];
    if (!songOpen(song.id)) { radioHint('Drive ' + trackOfSong(song.id) + ' to open ' + SONGS[song.id].title + '.'); return; }
    radioPlay(station, n); q('[data-song="' + n + '"]').focus();
  };
  // a mouse opens it by hovering; its click only keeps it open. Touch, keys and gamepad open and close it with the tab.
  let leaving = 0, touched = false;
  el.addEventListener('pointerdown', e => { touched = e.pointerType !== 'mouse'; });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(leaving); radioOpen(true); } });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) leaving = setTimeout(() => radioOpen(false), 300); });
  q('#radioTab').onclick = e => { radioOpen(e.detail && !touched ? true : !radio.open); };      // detail 0: a key or the gamepad
  // after a mouse click or tap the keyboard goes back to the page, so Space still starts the race
  el.addEventListener('click', e => { if (e.detail && el.contains(document.activeElement)) document.activeElement.blur(); });
  radioDraw();
}
const trackOfSong = id => TRACKS.find(t => t.music === id).name;
function radioHint(text) {
  const p = radio.el.querySelector('.rhint');
  p.textContent = text; p.hidden = !text;
  if (text) menuTap('no');
}
function radioOpen(open) {
  if (radio.open === open) return;
  radio.open = open;
  if (!open && radio.browsing) { radio.browsing = null; radioDraw(); }
  const box = radio.el.querySelector('#radioBox'), tab = radio.el.querySelector('#radioTab'), paused = radio.el.closest('#tmenu');
  if (!open && box.contains(document.activeElement)) tab.focus();
  box.hidden = !open; tab.setAttribute('aria-expanded', open);
  radioHint('');
  if (paused) {                            // the pause menu scrolls, so the drop-down floats over it; and the music is clear while you choose
    pauseMix(!open);
    const zoom = tab.currentCSSZoom || 1, high = innerHeight / zoom;
    box.style.setProperty('--top', Math.max(10, Math.min(tab.getBoundingClientRect().bottom / zoom + 8, high - 420)) + 'px');
  }
  radio.el.classList.toggle('open', open);
}
// station, title and playlist; radioPaint only what changes while a song starts and stops
function radioDraw() {
  const { el } = radio, q = s => el.querySelector(s);
  if (!el) return;
  const active = radioView(), station = radio.browsing || active.station;
  const n = active.n, race = !music.menu, open = station.songs.filter(s => songOpen(s.id)).length, all = station.songs.length;
  el.style.setProperty('--r1', active.station.colours[0]); el.style.setProperty('--r2', active.station.colours[1]);
  el.querySelectorAll('.rnow b').forEach(b => { b.textContent = radioTitle(); });
  q('.rnow em').textContent = n < 0 ? TRACK.base.name : active.station.songs[n].from;
  q('#radioTrack').hidden = !race || music.song === (SONGS[TRACK.music] ? TRACK.music : 'synthwave');
  radioHint('');
  el.querySelectorAll('[data-station]').forEach(b => { const on = b.dataset.station === station.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    const s = STATIONS.find(x => x.id === b.dataset.station); b.classList.toggle('locked', s.songs.length > 0 && nextOpen(s, -1) < 0); });
  q('#radioList span').textContent = 'Playlist · ' + (open < all ? open + ' of ' : '') + all + (all === 1 ? ' song' : ' songs');
  q('#radioList').setAttribute('aria-expanded', radio.list);
  const songs = q('.rsongs'), top = songs.scrollTop;
  songs.hidden = !radio.list; el.classList.toggle('listing', radio.list);
  songs.innerHTML = station.songs.map((s, i) => '<button type="button" data-song="' + i + '"' + (station === active.station && i === n ? ' class="on" aria-current="true"' : songOpen(s.id) ? '' : ' class="locked" aria-disabled="true"') + '>' +
    (songOpen(s.id) ? '<i class="rbars"><u></u><u></u><u></u></i>' : mi('lock')) + '<b>' + SONGS[s.id].title + '</b><small>' + (songOpen(s.id) ? s.from : 'Drive ' + trackOfSong(s.id)) + '</small></button>').join('');
  songs.scrollTop = top;
  radioPaint();
}
function radioPaint() {
  const { el } = radio, q = s => el.querySelector(s);
  if (!el) return;
  const race = !music.menu, { station } = radioView(), heard = !muted && music.volume > 0;
  const playing = heard && (race ? racePlaying() : !!radio.src), on = race ? racePlaying() || !music.hold : radio.on && radio.begun;
  el.classList.toggle('playing', playing);
  el.querySelectorAll('.rnow small').forEach(s => { s.textContent = race ? (muted ? 'MUTED' : musicFile.buf[music.song] === null ? 'NO SIGNAL' : q('#radioTrack').hidden ? 'THIS TRACK\'S SONG' : 'YOUR PICK') : !radio.on ? 'PAUSED' : muted ? 'MUTED' : noSignal() ? 'NO SIGNAL' : playing || !radio.loading ? station.name : 'TUNING IN'; });
  const b = q('#radioPlay');
  b.innerHTML = on ? ri('pause') : mi('play', 'fill'); b.setAttribute('aria-label', on ? 'Pause' : 'Play');
  el.querySelector('#radioTab').setAttribute('aria-label', 'Radio: ' + radioTitle() + (playing ? ', playing' : ''));
  const loop = q('#radioLoop');
  loop.hidden = race;                      // a race always loops its song
  loop.classList.toggle('on', radio.loop); loop.setAttribute('aria-pressed', radio.loop);
  const v = el.querySelector('#radioVol');
  if (document.activeElement !== v || +v.value !== Math.round(music.volume * 100)) v.value = Math.round(music.volume * 100);
}
function mountRadio() {
  const slot = $('radioSlot');
  if (!slot) return;
  if (!radio.el) radioBuild();
  const had = radio.focus;
  if (state !== 'menu') radioOpen(false);
  slot.replaceWith(radio.el);
  radioDraw();
  radio.el.style.setProperty('--spun', -(performance.now() % 3000) + 'ms');      // the record keeps its angle from menu to menu
  if (had) $(had)?.focus();
  radio.focus = null;
}
// a tap anywhere else, or Esc / gamepad B, closes it before the menu below hears the key
document.addEventListener('pointerdown', e => { if (radio.open && !radio.el.contains(e.target)) radioOpen(false); }, true);
window.addEventListener('keydown', e => {
  if (!radio.open || !radio.el.isConnected) return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); radioOpen(false); $('radioTab').focus(); }
  else if (e.code.startsWith('Arrow') && e.target.id === 'radioVol') e.stopImmediatePropagation();       // the slider's own keys, not the track picker's
}, true);
