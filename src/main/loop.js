// Frame-rate limit (Joshua 12-16: choppy on a 120/165 Hz laptop, smooth at 60 Hz).
// The game draws on every refresh, or on every 2nd/3rd/4th one (fpsDiv), so
// frames stay evenly spaced: a plain "60 fps" cap on a 165 Hz screen would mix
// 2- and 3-refresh gaps and judder. rafGaps keeps the last 60 refresh times.
let fpsDiv = (v => v >= 1 && v <= 4 ? v : 1)(Math.round(+store.get('fpsDiv') || 1));
let lastRaf = 0, rafSkip = 0, rafN = 0;
const rafGaps = new Float64Array(60);
function setFpsDiv(v) { fpsDiv = v; rafSkip = 0; store.set('fpsDiv', v); }
function refreshHz() {                               // the screen's refresh rate (median gap, so dropped frames don't count)
  const g = Array.from(rafGaps.subarray(0, Math.min(rafN, 60))).filter(x => x > 0.002).sort((a, b) => a - b);
  return g.length ? Math.round(1 / g[g.length >> 1]) : 60;
}
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - lastRaf) / 1000;
  lastRaf = now;
  rafGaps[rafN++ % 60] = raw;
  if (fpsDiv > 1 && --rafSkip > 0) return;          // not this refresh: wait for the next frame slot
  rafSkip = fpsDiv;
  notePace(now);
  pollPad();
  // The first animation timestamp can predate startup work on slower devices.
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  updateCoach(dt);
  const pace = finishPace() * coachPace();                    // slow motion after the finish line (finish-show.js)
  if (resuming) updateResume(now);
  if (!paused) {
    clock += dt * pace;
    if (state === 'countdown' && intro > 0) intro -= dt;
    else if (state === 'countdown') {
      const before = Math.ceil(countdown);
      countdown -= dt;
      const shown = Math.ceil(countdown);
      if (countdown <= 0) {
        if (rolling()) {
          // Finish the automated run-up at the same distance, even after a long frame.
          const pt = trackPoint(-ROLL_DISTANCE / SEG, 0), v = ROLL_SPEED();
          Object.assign(player, { x: pt.x, y: pt.y, z: pt.z, heading: pt.heading,
            prog: -ROLL_DISTANCE / SEG, idx: wrap(Math.round(-ROLL_DISTANCE / SEG)), speed: v,
            vx: Math.sin(pt.heading) * v, vz: Math.cos(pt.heading) * v });
        }
        state = 'race'; startGo(); restartMusic(); noteDriven();
      }
      else if (shown !== before || !$('flash').textContent) startBeat(Math.min(3, shown));
    }
    const gdt = dt * pace;
    if (state === 'race') raceTime += gdt;
    if (state !== 'menu' && state !== 'loading' && !rewardOn && !pod?.on) {
      // two smaller steps per frame keep fast collisions reliable
      for (let step = 0; step < 2; step++) {
        updatePlayer(gdt / 2);
        listenWalls();
        backmarker = backmarkerFactor();
        updatePackGaps();
        for (const car of cars) if (!car.isPlayer) updateRival(car, gdt / 2);
        if (state === 'race' || state === 'finished') { collideCars(); cars.forEach(placeModel); }
      }
    }
    noteDriving(gdt);
    swayAntenna(state === 'menu' || rewardOn || pod?.on ? { model: player.model, heading: 0 } : player, gdt);
    checkRaceProgress();
    updateSplits(dt);
    ghostUpdate(dt);
    updateSmoke(gdt);
    updateSparks(gdt);
    if (raceConfetti) raceConfetti.update(gdt);
  }
  updateStartShow(dt);
  for (const car of cars) blurWheels(car);
  updateTrails();
  updateCamera(dt);
  showJets();
  updateRaceLine();
  updateGuide();
  updateBackdrop();
  updateSkyLife();
  // rivals far down the road are only a few pixels in the fog: skip drawing them
  const cx = camera.position.x, cz = camera.position.z;
  // menus show your car alone on the start line (Joshua 12-13, menuGrid)
  const grid = state !== 'menu' && state !== 'loading';
  const zoom = Math.tan(camera.fov * Math.PI / 360) / Math.tan(35 * Math.PI / 180);      // a zoomed-in shot sees far cars bigger
  for (const car of cars) if (!car.isPlayer) {
    const away = Math.hypot(car.x - cx, car.z - cz);
    car.model.group.visible = grid && !(mode === 'test' && state === 'countdown') && away < 450;
    farCar(car, away * zoom);           // fewer parts in the distance (render/smooth.js)
  }
  updateHud(dt, now);
  updateCineBars();
  updateAudio();
  if (skidDirty) { skidGeo.attributes.position.needsUpdate = true; skidDirty = false; }
  followSunShadow(player);
  animDecals(clock);                    // moving number decals (12-13)
  if (state === 'menu') {
    chipGrade(false); drawBigSpeedo(); drawShowroom(dt); drawTrackModel(); updatePlates(dt);
    return;
  }
  if (rewardOn) { chipGrade(false); drawRewards(dt); updatePlates(dt); return; }
  if (pod && drawPodium(dt)) { chipGrade(false); updatePlates(dt); return; }
  updateWeather(dt * pace);
  sunAnswer();
  renderer.render(scene, camera);
  updateBloom(dt);
  drawRush();
  updatePlates(dt);
}

keepPartnerUnlocks(); keepOldOrder();
// restore the last choices
if (store.get('difficulty') === 'Normal') store.set('difficulty', 'Medium');
if (DIFFICULTY[store.get('difficulty')]) difficulty = store.get('difficulty');
else if (!profile.allTracks) difficulty = 'Easy';        // a first visit starts on Easy (Joshua 12-23)
chooseField();
loadTrack(ALL_TRACKS.find(t => t.id === store.get('track')) || TRACKS[0]);
toOpenTrack();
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
    src.buffer = loopBlend(song, await decodeSong(off, song.file));
    src.loop = !!song.loopEnd; src.loopStart = song.loopStart || 0; src.loopEnd = song.loopEnd || 0; g.gain.value = song.gain;
    src.connect(g); g.connect(audio.music.dry); src.start(0.05, song.chorus || 0);
  } else for (let st = 0, t = 0.05; t < seconds - 0.5; st++, t += six) playStep(song, st, t);
  const buf = await off.startRendering();
  audio = saved;
  let peak = 0, sum = 0;
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
  return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(3) };
}
window.SunsetCircuit = { TRACKS, renderSong, get musicStep() { return music.step; }, get musicFile() { return musicFile.id; }, get radio() { return { on: radio.on, playing: !!radio.src, station: radio.station.id, song: radioId(), at: radioAt(), open: radio.open }; }, radioSeek(s) { radioHush(0.02); radio.at = s; }, get musicChorusIn() { return audio && musicFile.src ? +(musicFile.chorusAt - audio.ctx.currentTime).toFixed(3) : null; }, get state() { return state; }, get cars() { return cars; }, player,
  get raceTime() { return raceTime; }, get paused() { return paused; }, touch, get frameInfo() { return renderer.info.render; } };
