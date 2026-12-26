// ---------------------------------------------------------------- radio
// The menu radio (Joshua 12-26): a purple tab in the menu top bar with a spinning record and the song's title. It drops
// down on hover, a tap, Enter or gamepad A: play / pause, next song, volume, the stations and the station's playlist.
// Every song is open to every player. One station per biome plus Sunset Circuit Radio (RADIO_EXTRAS): calmer menu
// songs and songs that did not end up on a track. A biome station fills itself from its tracks' recorded songs, so
// giving a track a new SONGS entry with a `file` puts it on air; a biome with none yet shows SOON.
// Races play their own track's song. The radio fades out for them and carries on from the same spot back in the menus.
const RADIO_EXTRAS = ['classyDisplay', 'sunsetDrive'];
const STATIONS = [{ id: 'sunset', name: 'Sunset Circuit Radio', tab: 'Sunset', colours: ['#ffd36b', '#ff4d8d'], songs: RADIO_EXTRAS.map(id => ({ id, from: '' })) }]
  .concat(FOLDERS.map(([id, name, icon]) => ({ id, name: name + ' Radio', tab: name, icon, colours: BIOME_ART[id].split(','),
    songs: coursesIn(id).filter(t => SONGS[t.music] && SONGS[t.music].file).map(t => ({ id: t.music, from: t.name === SONGS[t.music].title ? '' : t.name }))
      .filter((s, i, all) => all.findIndex(o => o.id === s.id) === i) })));
const RADIO_FADE = 4;                    // seconds: a looping song fades out over its end, then the next one starts
const radio = { on: store.get('radio') !== '0', station: STATIONS[0], n: 0, src: null, gain: null, buf: null, loading: null, at: 0, t0: 0, begun: false, fails: 0,
  open: false, list: store.get('radioList') === '1', el: null };
{
  const [st, song] = (store.get('radioSong') || '').split('/'), s = STATIONS.find(x => x.id === st && x.songs.length);
  if (s) { radio.station = s; radio.n = Math.max(0, s.songs.findIndex(x => x.id === song)); }
}
const radioId = () => radio.station.songs[radio.n].id;
const radioTitle = () => SONGS[radioId()].title;
// Race songs are cut to loop for ever. On the radio each one plays from its beginning and ends, with a second time round
// its loop if it is a short one. `whole` songs are the full recording with their own ending.
const radioLoops = song => !song.whole && song.loopEnd < 130 ? 1 : 0;
const radioLength = song => song.loopEnd + radioLoops(song) * (song.loopEnd - song.loopStart);
const radioAt = () => radio.src ? radio.at + audio.ctx.currentTime - radio.t0 : radio.at;       // seconds since the song began, second time round included

function radioStart() {
  const song = SONGS[radioId()], ctx = audio.ctx, src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + 0.02;
  const total = radioLength(song), left = total - radio.at, fade = Math.min(RADIO_FADE, left);
  src.buffer = radio.buf;
  src.loop = radioLoops(song) > 0; src.loopStart = song.loopStart; src.loopEnd = song.loopEnd;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(song.gain, t + Math.min(radio.at ? 0.6 : 0.05, left / 2));
  if (!song.whole && left > 1) { g.gain.setValueAtTime(song.gain, t + left - fade + 0.01); g.gain.linearRampToValueAtTime(0, t + left); }
  src.connect(g); g.connect(audio.music.dry);
  src.start(t, radio.at < song.loopEnd ? radio.at : radio.at - (song.loopEnd - song.loopStart));
  src.stop(t + left);
  Object.assign(radio, { src, gain: g, t0: t, begun: true, fails: 0 });
  radioPaint();
}
// silent, keeping its place in the song; the decoded song is dropped, as a race needs the memory (60 MB or more)
function radioHush(fade = 0.15) {
  radio.loading = null; radio.buf = null;
  if (!radio.src) return;
  const t = audio.ctx.currentTime, g = radio.gain.gain;
  radio.at = Math.max(0, radioAt());
  const level = g.value;
  g.cancelScheduledValues(t); g.setValueAtTime(level, t); g.setTargetAtTime(0, t, fade);
  radio.src.stop(t + fade * 6);
  radio.src = null;
  radioPaint();
}
// called by musicTick, 40 times a second: `wanted` in the menus only
function radioTick(wanted) {
  if (!wanted || !radio.on) { if (radio.src || radio.buf || radio.loading) radioHush(); return; }
  if (radio.src) { if (radioAt() >= radioLength(SONGS[radioId()])) radioPlay(radio.station, radio.n + 1, false); return; }
  if (radio.buf) { radioStart(); return; }
  if (radio.loading) return;
  const job = radio.loading = {}, mine = fn => b => { if (radio.loading === job) { radio.loading = null; fn(b); } };
  decodeSong(audio.ctx, SONGS[radioId()].file).then(mine(b => { radio.buf = b; }), mine(() => {
    if (++radio.fails >= radio.station.songs.length) { radio.on = false; radio.fails = 0; radioPaint(); }       // nothing on this station plays here
    else radioPlay(radio.station, radio.n + 1, false);
  }));
  radioPaint();
}
function radioPlay(station, n, tapped = true) {
  radioHush(0.06);
  radio.station = station; radio.n = n % station.songs.length; radio.at = 0;
  if (tapped) { radio.on = true; radio.fails = 0; store.set('radio', 1); }
  store.set('radioSong', station.id + '/' + radioId());
  radioDraw();
}
function radioToggle() {
  // the first click on the page also starts the sound, so before any song has played this button always means play
  radio.on = !radio.on || !radio.begun;
  store.set('radio', radio.on ? 1 : 0);
  radioPaint();
}

// ---- the tab and its drop-down. One element for the whole visit: showMenu puts it into each new top bar.
const RI = { pause: '<path d="M8 5v14M16 5v14"/>', skip: '<path d="M6 5l9 7-9 7zM18.5 5v14"/>', list: '<path d="M4 6h16M4 12h16M4 18h10"/>' };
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
        '<label class="rvol">' + mi('music') + '<input type="range" id="radioVol" min="0" max="100" step="5" aria-label="Music volume"></label></div>' +
      '<div class="rstations">' + STATIONS.map(s => '<button type="button" data-station="' + s.id + '" aria-label="' + s.name + (s.songs.length ? '' : ', coming soon') + '"' + (s.songs.length ? '' : ' disabled') + '>' +
        stationIcon(s) + '<span>' + s.tab + '</span>' + (s.songs.length ? '' : '<em>SOON</em>') + '</button>').join('') + '</div>' +
      '<button type="button" id="radioList" aria-expanded="false" aria-controls="radioSongs">' + ri('list') + '<span></span>' + mi('next', 'rarrow') + '</button>' +
      '<div class="rsongs" id="radioSongs"></div>' +
    '</div>';
  const q = s => el.querySelector(s);
  q('#radioPlay').onclick = radioToggle;
  q('#radioNext').onclick = () => radioPlay(radio.station, radio.n + 1);
  q('#radioVol').oninput = e => { setMusicVolume(e.target.value / 100); const o = $('musicvol'); if (o) o.value = e.target.value; };
  q('#radioList').onclick = () => { radio.list = !radio.list; store.set('radioList', radio.list ? 1 : 0); radioDraw(); };
  el.querySelectorAll('[data-station]').forEach(b => b.onclick = () => {
    const s = STATIONS.find(x => x.id === b.dataset.station);
    if (s !== radio.station || !radio.on) radioPlay(s, s === radio.station ? radio.n : 0);
  });
  q('.rsongs').onclick = e => { const b = e.target.closest('[data-song]'); if (b) { radioPlay(radio.station, +b.dataset.song); q('[data-song="' + radio.n + '"]').focus(); } };
  // a mouse opens it by hovering; its click only keeps it open. Touch, keys and gamepad open and close it with the tab.
  let leaving = 0, touched = false;
  el.addEventListener('pointerdown', e => { touched = e.pointerType !== 'mouse'; });
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(leaving); radioOpen(true); } });
  el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !e.buttons) leaving = setTimeout(() => radioOpen(false), 300); });
  q('#radioTab').onclick = e => { radioOpen(e.detail && !touched ? true : !radio.open); };      // detail 0: a key or the gamepad
  radioDraw();
}
function radioOpen(open) {
  if (radio.open === open) return;
  radio.open = open;
  const box = $('radioBox');
  if (box) { if (!open && box.contains(document.activeElement)) $('radioTab').focus(); box.hidden = !open; $('radioTab').setAttribute('aria-expanded', open); }
  radio.el.classList.toggle('open', open);
}
// station, title and playlist; radioPaint only what changes while a song starts and stops
function radioDraw() {
  const { el, station } = radio, q = s => el.querySelector(s);
  if (!el) return;
  el.style.setProperty('--r1', station.colours[0]); el.style.setProperty('--r2', station.colours[1]);
  el.querySelectorAll('.rnow b').forEach(b => { b.textContent = radioTitle(); });
  q('.rnow em').textContent = station.songs[radio.n].from;
  el.querySelectorAll('[data-station]').forEach(b => { const on = b.dataset.station === station.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  q('#radioList span').textContent = 'Playlist · ' + station.songs.length + (station.songs.length === 1 ? ' song' : ' songs');
  q('#radioList').setAttribute('aria-expanded', radio.list);
  const songs = q('.rsongs'), top = songs.scrollTop;
  songs.hidden = !radio.list; el.classList.toggle('listing', radio.list);
  songs.innerHTML = station.songs.map((s, i) => '<button type="button" data-song="' + i + '"' + (i === radio.n ? ' class="on" aria-current="true"' : '') + '><i class="rbars"><u></u><u></u><u></u></i><b>' + SONGS[s.id].title + '</b><small>' + s.from + '</small></button>').join('');
  songs.scrollTop = top;
  radioPaint();
}
function radioPaint() {
  const { el, station } = radio;
  if (!el) return;
  const playing = !!radio.src && !muted && music.volume > 0, on = radio.on && radio.begun;
  el.classList.toggle('playing', playing);
  el.querySelectorAll('.rnow small').forEach(s => { s.textContent = !radio.on ? 'PAUSED' : muted ? 'MUTED' : playing || !radio.loading ? station.name : 'TUNING IN'; });
  const b = el.querySelector('#radioPlay');
  b.innerHTML = on ? ri('pause') : mi('play', 'fill'); b.setAttribute('aria-label', on ? 'Pause' : 'Play');
  el.querySelector('#radioTab').setAttribute('aria-label', 'Radio: ' + radioTitle() + (playing ? ', playing' : ''));
  const v = el.querySelector('#radioVol');
  if (document.activeElement !== v || +v.value !== Math.round(music.volume * 100)) v.value = Math.round(music.volume * 100);
}
function mountRadio() {
  const slot = $('radioSlot');
  if (!slot) return;
  if (!radio.el) radioBuild();
  const had = radio.focus;
  slot.replaceWith(radio.el);
  radio.el.style.setProperty('--spun', -(performance.now() % 3000) + 'ms');      // the record keeps its angle from menu to menu
  if (had) $(had)?.focus();
  radio.focus = null;
}
// a tap anywhere else, or Esc / gamepad B, closes it before the menu below hears the key
document.addEventListener('pointerdown', e => { if (radio.open && !radio.el.contains(e.target)) radioOpen(false); }, true);
window.addEventListener('keydown', e => {
  if (!radio.open || state !== 'menu') return;
  if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); radioOpen(false); $('radioTab').focus(); }
  else if (e.code.startsWith('Arrow') && e.target.id === 'radioVol') e.stopImmediatePropagation();       // the slider's own keys, not the track picker's
}, true);
