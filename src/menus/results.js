// ---- end of race: 1) where you placed, 2) driver XP ----
let resultStep = 0, resultNext = null, xpAnim = 0;
function finishedEnter() {             // Enter / Start on the results screens
  if (resultStep === 1 && resultNext) resultNext();
  else if (resultStep === 2 && xpAnim) return;            // the bar plays out before you can go on
  else { startAudio(); $('go').click(); }
}
function showPlacement(order, place, next, apexJustUnlocked, note = '') {
  resultStep = 1;
  const show = new Set([0, 1, 2, place - 2, place - 1, place].filter(i => i >= 0 && i < order.length));
  let rows = '', last = -1;
  [...show].sort((a, b) => a - b).forEach(i => {
    if (i > last + 1) rows += '<tr class="gap"><td colspan="2">···</td></tr>';
    const car = order[i];
    rows += '<tr' + (car.isPlayer ? ' class="me"' : '') + (i < 3 ? ' data-podium="' + (i + 1) + '"' : '') + '><td>' + ordinal(i + 1) + '</td><td>' + (car.isPlayer ? 'You' : car.name) + '</td></tr>';
    last = i;
  });
  $('panel').className = 'endscreen';
  $('panel').innerHTML = '<div class="placed"><span>You placed</span><b' + (place <= 3 ? ' class="podium"' : '') + '>' + ordinal(place) + '</b></div>' +
    (apexJustUnlocked ? '<p class="lineinfo">Apex unlocked · ' + TRACK.base.biome + '</p>' : '') + note +
    '<p class="where">' + TRACK.name + ' · ' + difficulty + '</p>' +
    '<table class="standings">' + rows + '</table>' +
    '<button id="cont" type="button">Click to continue</button>';
  let done = false;
  const panel = $('panel');
  resultNext = () => { if (done) return; done = true; resultNext = null; panel.removeEventListener('click', resultNext0); next(); };
  const resultNext0 = resultNext;
  panel.addEventListener('click', resultNext0);
  $('cont').focus();
}
function showXpScreen(before, r, up, newAch, miles, cup) {
  resultStep = 2;
  const gained = Math.round(r.total / 5);
  $('panel').className = 'endscreen';
  $('panel').innerHTML = '<p class="kicker">Driver level</p>' +
    '<div class="lvl"><b id="lvlNum">' + before.level + '</b><span id="xpGain">+0 XP</span></div>' +
    '<div class="xpbar"><u id="xpFill"></u></div>' +
    '<p class="xpline"><span id="xpText"></span><span class="cr">' + (r.km != null ? r.km.toFixed(1) + ' km · +' + money(r.finish) + ' &nbsp;·&nbsp; ' : '') + (r.cup ? 'Cup +' + money(r.cup) + ' &nbsp;·&nbsp; ' : '') + '+' + money(r.total) + ' &nbsp;·&nbsp; Bank ' + money(profile.credits) + '</span></p>' +
    (r.first ? '<p class="lineinfo">First clear bonus <b>+' + money(r.first) + '</b></p>' : '') +
    '<p class="levelup" id="unlockLine"></p>' +
    '<div class="endbtns" id="endBtns"><button id="go" type="button">' + (!cup ? 'Race again' : cup.done ? 'Championships' : 'Next race') + '</button> <button id="menu" class="ghost" type="button">Main menu</button></div>';
  $('go').addEventListener('click', () => { if (!cup) { startRace(); canvas.focus(); } else if (cup.done) { showMenu('cups'); cupFocus(); } else driveCup(); });
  $('menu').addEventListener('click', () => showMenu('title'));
  const fill = $('xpFill'), num = $('lvlNum'), text = $('xpText'), gain = $('xpGain');
  const draw = g => {                  // the bar after g of the gained XP
    let lvl = before.level, xp = before.xp + g;
    while (lvl < LEVEL_MAX && xp >= xpToNext(lvl)) { xp -= xpToNext(lvl); lvl++; }
    if (lvl >= LEVEL_MAX) xp = xpToNext(lvl);      // the top level: a full bar (prestige from the profile screen)
    fill.style.width = (100 * xp / xpToNext(lvl)).toFixed(2) + '%';
    text.textContent = lvl >= LEVEL_MAX ? 'MAX LEVEL · prestige from your profile' : Math.floor(xp).toLocaleString('en-US') + ' / ' + xpToNext(lvl).toLocaleString('en-US') + ' XP';
    gain.textContent = '+' + Math.floor(g).toLocaleString('en-US') + ' XP';
    return { lvl, frac: xp / xpToNext(lvl) };
  };
  draw(0);
  const dur = Math.min(4, Math.max(1.4, 1.6 * gained / xpToNext(before.level))) * 1000;
  const token = xpAnim = performance.now() + 1000;   // 1 s pause so the screen settles before the bar fills
  let shownLvl = before.level, lastTick = 0;
  const finishUp = () => {
    xpAnim = 0;
    $('endBtns').classList.add('shown'); $('go').focus();      // the buttons only come in once the bar is done
    const lines = [];
    if (up.unlocked.length) lines.push('New in the Garage shop: ' + up.unlocked.map(u => itemName(u[1], u[2]) + ' ' + KIND_NAMES[u[1]]).join(', ') + '.');
    if (miles && miles.length) lines.push('Milestone' + (miles.length > 1 ? 's' : '') + ': ' + miles.map(g => g.m.name + ' ' + g.goal.toLocaleString('en-US')).join(', ') + ' (+' + money(milesCr(miles)) + ').');
    if (newAch && newAch.length) lines.push('Achievement' + (newAch.length > 1 ? 's' : '') + ': ' + newAch.map(a => a.name + ' (' + itemName(a.kind, a.item) + ' ' + KIND_NAMES[a.kind] + ')').join(', ') + '!');
    if (lines.length) $('unlockLine').textContent = lines.join(' ');
  };
  const step = now => {
    if (!$('xpFill') || $('xpFill') !== fill) { xpAnim = 0; return; }   // left the screen
    const skip = false, t = Math.min(1, (now - token) / dur);
    const g = gained * (1 - Math.pow(1 - t, 2.2));
    const st = draw(g);
    if (st.lvl > shownLvl) {
      shownLvl = st.lvl; num.textContent = st.lvl;
      num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop');
      levelChime();
    } else if (!skip && now - lastTick > 55 && t < 1) { lastTick = now; xpTick(st.frac); }
    if (t < 1) requestAnimationFrame(step); else finishUp();
  };
  setTimeout(() => requestAnimationFrame(step), 1000);
}

function standings() {
  return cars.slice().sort((a, b) => {
    if (a.finish != null && b.finish != null) return a.finish - b.finish;
    if (a.finish != null) return -1;
    if (b.finish != null) return 1;
    return b.prog - a.prog;
  });
}

// Checkpoints (Joshua 12-04): tracks under 2 km get one, at half distance;
// 2 km and longer get two, at a third and two thirds. Any new track gets them
// automatically. In Time Trial and Track Test each one shows your split
// against the same point on your best lap (green faster, red slower).
let CP_AT = [];
function setCheckpoints() { CP_AT = (TRACK_LEN < 2000 ? [1 / 2] : [1 / 3, 2 / 3]).map(f => Math.round(f * SAMPLES)); }
const cpKey = () => bestKey(TRACK) + '-cp';
function checkSplits(p) {
  if (state !== 'race' || mode === 'race' || !p.timing) return;
  const within = p.prog - p.lapsDone * SAMPLES, n = p.cpNext || 0;
  if (n >= CP_AT.length || within < CP_AT[n] || within >= SAMPLES) return;
  const t = raceTime - p.lapStart;
  (p.splits = p.splits || [])[n] = t;
  p.cpNext = n + 1;
  let best = null;
  try { best = JSON.parse(store.get(cpKey()) || 'null'); } catch (err) {}
  const el = $('split'), faster = !!best && best[n] != null && t < best[n];
  if (best && best[n] != null) {
    const d = t - best[n];
    el.innerHTML = '<small>Checkpoint ' + (n + 1) + '</small>' + (d < 0 ? '\u2212' : '+') + Math.abs(d).toFixed(2);
    el.className = d < 0 ? 'hud faster' : 'hud slower';
  } else { el.innerHTML = '<small>Checkpoint ' + (n + 1) + '</small>' + fmt(t); el.className = 'hud'; }
  void el.offsetWidth; el.classList.add('show');
  beep(faster ? 1180 : 880, 0.07);
}

// Called for every car after it moves: counts laps and records times.
function countLaps(car) {
  if (car.isPlayer) { checkSplits(car); ghostRecTick(car); }
  // rolling start: the clock for lap 1 starts when you cross the line
  if (car.isPlayer && rolling() && !car.timing && state === 'race' && car.prog >= 0) {
    car.timing = true; car.lapStart = raceTime; flash('Timing', 0.8);
    if (mode === 'test') startRecording();   // exclude the rolling approach
    if (mode === 'trial') car.nitro = 1;           // full nitro every time you cross the line
    ghostRecStart(car);                            // record this lap for the leaderboard ghost
  }
  if (!car.isPlayer && mode === 'test' && !car.timing && car.prog >= 0) {
    car.timing = true; car.lapStart = raceTime; car.wallHits = 0;
  }
  const done = Math.floor(car.prog / SAMPLES);
  if (done <= car.lapsDone) return;
  car.lapsDone = done;
  if (!car.isPlayer && mode === 'test') {          // the test car: report each flying lap
    if (car.timing) {
      const t = raceTime - car.lapStart, h = car.wallHits;
      car.lastTestLap = t;
      toast = car.name + ' lap ' + fmt(t) + ' · ' + (h ? h + ' wall hit' + (h > 1 ? 's' : '') : 'no wall hits'); toastTime = 3.5;
      player.aiLaps.push({ name: car.name, t, hits: h });
    }
    car.timing = true; car.lapStart = raceTime; car.wallHits = 0;
    return;
  }
  const ghostData = car.isPlayer && mode === 'trial' ? ghostLapEnd(car) : null;   // this lap's recording
  const lapTime = raceTime - car.lapStart;
  car.lapStart = raceTime;
  if (car.isPlayer && mode === 'trial') ghostRecStart(car);
  if ((!car.isPlayer || mode !== 'test' || player.rec.clean) && (car.best == null || lapTime < car.best)) car.best = lapTime;
  if (car.isPlayer) {
    const clean = player.rec.clean, drift = mode === 'test' && player.rec.drift;
    if ((clean || mode === 'race') && (bestLap == null || lapTime < bestLap)) {   // invalid laps never set a best
      bestLap = lapTime;
      if (!sunsetDuel || sunsetDuel.apex) store.set(bestKey(TRACK), bestLap);
      if (mode !== 'race' && player.splits && player.splits.length === CP_AT.length) store.set(cpKey(), JSON.stringify(player.splits));   // this lap's checkpoint times are the new targets
    }
    player.cpNext = 0; player.splits = [];
    let taught = false;
    if (mode === 'test') taught = recordLap(lapTime); else startRecording();   // only Track Test teaches the rivals
    player.laps.push({ t: lapTime, clean, taught, drift });
    if (!sunsetDuel && mode !== 'test') { profile.stats.laps++; saveProfile(); }
    if (mode === 'trial') {
      player.nitro = 1;                              // full nitro at the line
      const cr = trialPay(), up = earn(cr);
      player.trialCr += cr; player.trialLaps++;
      profile.stats.trialLaps++; saveProfile();
      const medal = clean ? awardMedal(lapTime) : 0;
      const na = checkAch(), ml = checkMiles();
      toast = (medal ? TRIAL_MEDAL_NAMES[medal - 1] + (medal === 3 ? ' medal! Platinum unlocked · ' : ' medal! · ') : '') + '+' + cr.toLocaleString('en-US') + ' cr · +' + Math.round(cr / 5) + ' XP' + (up.levels ? ' · Driver level ' + profile.level + '!' : '') + (na.length ? ' · Achievement: ' + na[0].name + '!' : '') +
        (ml.length ? ' · ' + milesText(ml) + ' +' + money(milesCr(ml)) : ''); toastTime = medal || na.length || ml.length ? 4 : 2.5;
      if (medal) levelChime();
      if (up.levels) beep(1560, 0.12);
      const okLaps = player.laps.filter(l => l.clean);
      if (clean && okLaps.length && lapTime <= Math.min(...okLaps.map(l => l.t))) {   // a new best this session: post it straight away, with its ghost
        player.bestGhost = ghostData ? { lap: lapTime, g: ghostData } : null;
        lbSubmit({ board: lbBoard(), lap: lapTime, car: carType.name, cid: carType.id, look: lbLookOut(custom), ghost: ghostData }).catch(() => {});
      }
    }
    if (taught) player.newLine = true;
    if (done < LAPS) {
      const next = done === LAPS - 1 ? 'Final lap' : 'Lap ' + (done + 1);
      flash(rolling() ? fmt(lapTime) + (clean ? '' : ' (invalid)') : next, 1.6);
      if (taught) { toast = 'Best clean lap saved · New AI reference'; toastTime = 3; }
    }
  }
  if (done >= LAPS && car.finish == null) {
    car.finish = raceTime;
    if (car.isPlayer) { musicFinish(true); finishRace(); }   // the song's ending plays as you cross the line
  }
}

