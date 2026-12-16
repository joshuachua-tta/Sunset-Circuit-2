function frame(now) {
  requestAnimationFrame(frame);
  pollPad();
  // The first animation timestamp can predate startup work on slower devices.
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (!paused) {
    clock += dt;
    if (state === 'countdown' && intro > 0) intro -= dt;
    else if (state === 'countdown') {
      const before = Math.ceil(countdown);
      countdown -= dt;
      const shown = Math.ceil(countdown);
      if (countdown <= 0) {
        state = 'race'; flash('Go!', 0.9); beep(1046, 0.55); restartMusic();
        if (cineOn) { setCine(false); const wf = $('whiteflash'); wf.classList.remove('go'); void wf.offsetWidth; wf.classList.add('go'); }
      }
      else if (shown !== before || !$('flash').textContent) {
        const n = Math.min(3, shown);
        flash(String(n), 1.2);
        if (n !== lastBeep) {
          lastBeep = n; beep(523, 0.2);
          if (cineOn) $('flash').animate?.([{ scale:'1.42', opacity:.3 }, { scale:'1', opacity:1 }],
            { duration:170, easing:'ease-out' });
        }
      }
    }
    const gdt = dt;
    if (state === 'race') raceTime += gdt;
    if (state !== 'menu' && state !== 'loading') {
      // two smaller steps per frame keep fast collisions reliable
      for (let step = 0; step < 2; step++) {
        updatePlayer(gdt / 2);
        backmarker = backmarkerFactor();
        for (const car of cars) if (!car.isPlayer) updateRival(car, gdt / 2);
        if (state === 'race' || state === 'finished') { collideCars(); cars.forEach(placeModel); }
      }
    }
    ghostUpdate(dt);
    updateSmoke(dt);
    updateSparks(dt);
    updateFlashes(dt);
  }
  for (const car of cars) blurWheels(car);
  updateTrails();
  updateCamera(dt);
  updateBackdrop();
  // rivals far down the road are only a few pixels in the fog: skip drawing them
  const cx = camera.position.x, cz = camera.position.z;
  // menus show your car alone on the start line (Joshua 12-13, menuGrid)
  const grid = state !== 'menu' && state !== 'loading';
  for (const car of cars) if (!car.isPlayer) car.model.group.visible = grid && (car.x - cx) ** 2 + (car.z - cz) ** 2 < 450 * 450;
  updateHud(dt);
  updateCineBars();
  updateAudio();
  if (skidDirty) { skidGeo.attributes.position.needsUpdate = true; skidDirty = false; }
  followSunShadow(player);
  animDecals(clock);                    // moving number decals (12-13)
  if (state === 'menu') {
    drawShowroom(dt); renderMirror(); updatePlates(dt);
    return;
  }
  renderer.render(scene, camera);
  renderMirror();
  updateBloom(dt);
  drawRush();
  updatePlates(dt);
}

// restore the last choices
if (store.get('difficulty') === 'Normal') store.set('difficulty', 'Medium');
if (DIFFICULTY[store.get('difficulty')]) difficulty = store.get('difficulty');
chooseField();
loadTrack(ALL_TRACKS.find(t => t.id === store.get('track')) || TRACKS[0]);
buildSmoke();
showMenu();
resize();
requestAnimationFrame(now => {
  frame(now);
  const splash = $('splash');
  splash.style.opacity = 0;
  setTimeout(() => splash.remove(), 500);
});

// read-only hooks for automated checks
// test helper: render a few seconds of a song offline and report its loudness
async function renderSong(id, seconds) {
  const off = new OfflineAudioContext(2, 44100 * seconds, 44100), saved = audio;
  audio = { ctx: off, master: off.destination };
  startMusicBus();
  const song = SONGS[id], six = 60 / song.bpm / 4;
  if (song.file) {                       // recorded song: play it from the chorus, through the loop
    const src = off.createBufferSource(), g = off.createGain();
    src.buffer = await off.decodeAudioData(songBytes(song.file));
    src.loop = true; src.loopStart = song.loopStart; src.loopEnd = song.loopEnd; g.gain.value = song.gain;
    src.connect(g); g.connect(audio.music.dry); src.start(0.05, song.chorus);
  } else for (let st = 0, t = 0.05; t < seconds - 0.5; st++, t += six) playStep(song, st, t);
  const buf = await off.startRendering();
  audio = saved;
  let peak = 0, sum = 0;
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
  return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(3) };
}
window.SunsetCircuit = { TRACKS, renderSong, get musicStep() { return music.step; }, get musicFile() { return musicFile.id; }, get musicChorusIn() { return audio && musicFile.src ? +(musicFile.chorusAt - audio.ctx.currentTime).toFixed(3) : null; }, get state() { return state; }, get cars() { return cars; }, player,
  get raceTime() { return raceTime; }, get paused() { return paused; }, touch, get frameInfo() { return renderer.info.render; } };
