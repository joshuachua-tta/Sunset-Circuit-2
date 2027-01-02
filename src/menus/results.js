// ---- end of race, on the podium (menus/podium.js): 1) where you placed, 2) what you earned ----
let resultStep = 0, resultNext = null;
function finishedEnter() {             // Enter / Start on the results screens
  if (document.activeElement?.tagName === 'INPUT') return;      // typing a leaderboard name
  if (showSkip()) return;                // the finish shots, the rewards counting up or a reward card
  if (resultStep === 1 && resultNext) resultNext();
  else if ($('go') && !$('endBtns')?.hasAttribute('inert')) { startAudio(); $('go').click(); }
}
// your race in times: the total, then every lap, the quickest in gold (Joshua 12-26)
function raceTimes() {
  if (!player.laps?.length) return '';
  const best = Math.min(...player.laps.map(l => l.t)), cell = (name, t, cls) => '<div' + (cls ? ' class="' + cls + '"' : '') + '><small>' + name + '</small><b>' + fmt(t) + '</b></div>';
  return '<div class="raceTimes">' + (player.finish != null ? cell('Race', player.finish) : '') + player.laps.map((l, i) => cell('Lap ' + (i + 1), l.t, l.t === best ? 'best' : '')).join('') + '</div>';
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
    raceTimes() +
    '<button id="cont" type="button">Continue</button>';
  let done = false;
  resultNext = () => { if (done) return; done = true; resultNext = null; next(); };
  $('cont').onclick = resultNext;
  offerLighter($('cont'));
  $('cont').focus();
}
// 2) the rewards, one at a time (Joshua 12-24): each one shows its credits, the balance counts up, then its XP fills
// the driver gauge, and only then comes the next. Everything is paid before this starts.
// Continue finishes a count or advances to the next card.
const PAY_PACE = 1.5;                   // how fast they count: 1 = as on 12-24, 1.5 = 50% faster (Joshua 12-26)
let payOn = null;                       // { skip } while the rewards are counting up, or done and waiting for that click
const continueButton = (more = '') => '<div class="goOn"><button type="button" class="rewardContinue">Continue</button>' + more + '</div>';
// rows: [name, detail, credits, true when it gives XP]
function payRows(rows, miles) {
  let sum = 0;
  const out = rows.filter(x => x[2] > 0).map(([name, note, cr, xp]) => {
    const before = Math.round(sum / 5);
    if (xp) sum += cr;
    return { name, note, cr, xp: xp ? Math.round(sum / 5) - before : 0 };     // adds up to exactly what earn() gave
  });
  const own = miles.length > 4 ? 3 : miles.length, rest = miles.slice(own);
  for (const g of miles.slice(0, own)) out.push({ name: g.m.name + ' ' + g.goal.toLocaleString('en-US'), note: 'Milestone', cr: g.cr, xp: 0 });
  if (rest.length) out.push({ name: rest.length + ' more milestones', note: rest.map(g => g.m.name).join(', '), cr: milesCr(rest), xp: 0 });
  return out;
}
// before = { level, xp, credits } from before anything was paid
function showRewards(title, rows, before, up, newAch, cup, titles) {
  resultStep = 2; $('panel').onclick = null;
  const lvlName = level => starsAt(level) ? 'Prestige ' + starsAt(level) + ' level' : 'Driver level';
  const num = n => Math.round(n).toLocaleString('en-US');
  $('panel').className = 'endscreen pay';
  $('panel').innerHTML = '<p class="kicker">' + title + '</p>' +
    '<div class="payTop"><div><small id="lvlName">' + lvlName(before.level) + '</small><b id="lvlNum">' + levelNo(before.level) + '</b></div><div class="payBanks"><div class="payBank"><small>Credits</small><b>' + coin + '<span id="payBank">' + num(before.credits) + '</span></b></div>' +
      '<div class="payBank"><small>Vouchers <em>+' + num(profile.cv - before.cv) + '</em></small><b>' + cvNote + '<span id="payCv">' + num(before.cv) + '</span></b></div></div></div>' +
    '<div class="xpbar"><u id="xpFill"></u></div>' +
    '<p class="xpline"><span id="xpText"></span><span id="xpGain"></span></p>' +
    (titles && titles.ups.length ? '<p class="upline">Title rank up: ' + titles.ups.map(t => titleHTML(t.id + ':' + profile.titles[t.id])).join(' ') + '</p>' : '') +
    '<ul class="payList">' + rows.map(x => '<li><span>' + x.name + (x.note ? '<small>' + x.note + '</small>' : '') + '</span><b class="cr">+' + money(x.cr) + '</b><b class="xp">' + (x.xp ? '+' + num(x.xp) + ' XP' : '') + '</b></li>').join('') + '</ul>' +
    '<div class="payEnd">' + continueButton() + endButtons(cup) + '</div>';
  bindEndButtons(cup);
  $('panel').querySelector('.rewardContinue').onclick = () => payOn?.skip();
  const fill = $('xpFill'), lvlEl = $('lvlNum'), text = $('xpText'), gain = $('xpGain'), bank = $('payBank'), cvBank = $('payCv'), items = [...$('panel').querySelectorAll('.payList li')];
  const cards = rewardCards(before.level, up.unlocked, newAch, titles);
  let shownLvl = before.level, lastTick = 0, lastDraw = '';
  const draw = (cr, g) => {              // the balance after cr of the credits, the gauge after g of the XP
    let lvl = before.level, xp = before.xp + g;
    while (lvl < LEVEL_MAX && xp >= xpToNext(lvl)) { xp -= xpToNext(lvl); lvl++; }
    if (lvl >= LEVEL_MAX) xp = xpToNext(lvl);      // the top level: a full bar
    const frac = xp / xpToNext(lvl), key = Math.round(cr) + '|' + g;
    if (key === lastDraw) return frac;
    lastDraw = key;
    bank.textContent = num(before.credits + cr);
    cvBank.textContent = num(before.cv + (profile.cv - before.cv) * (total[0] ? cr / total[0] : 1));
    fill.style.transform = 'scaleX(' + clamp(frac, 0, 1).toFixed(4) + ')';
    text.textContent = lvl >= LEVEL_MAX ? 'Top level' : num(Math.floor(xp)) + ' / ' + num(xpToNext(lvl)) + ' XP';
    gain.textContent = '+' + num(Math.floor(g)) + ' XP';
    if (lvl > shownLvl) {
      shownLvl = lvl; lvlEl.textContent = levelNo(lvl); $('lvlName').textContent = lvlName(lvl);
      lvlEl.classList.remove('pop'); void lvlEl.offsetWidth; lvlEl.classList.add('pop');
      levelChime();
    }
    return frac;
  };
  const CR_T = 0.5, xpT = x => x.xp ? clamp(1.5 * x.xp / xpToNext(before.level), 0.55, 1.5) : 0, ease = u => 1 - Math.pow(1 - clamp(u, 0, 1), 2.2);
  let i = 0, t = -0.6, cr = 0, xp = 0, last = performance.now(), over = false;      // a short pause so the screen settles first
  const total = [rows.reduce((a, x) => a + x.cr, 0), rows.reduce((a, x) => a + x.xp, 0)];
  const show = k => { if (!items[k].classList.contains('in')) { items[k].classList.add('in'); items[k].scrollIntoView({ block: 'nearest' }); } };
  const finish = () => {
    if (over) return;
    over = true;
    items.forEach((_, k) => show(k));
    draw(...total);

  };
  const end = () => {                  // back on the podium. The buttons wait a moment, so a fast clicker can't restart by accident
    const box = $('endBtns');
    $('panel').querySelector('.goOn').remove();
    box.classList.add('shown'); box.setAttribute('inert', '');
    setTimeout(() => { if (box.isConnected) { box.removeAttribute('inert'); $('go').focus(); } }, 500);
  };
  const run = payOn = { skip: () => {
    if (!fill.isConnected) { payOn = null; return; }
    if (over) { payOn = null; if (cards.length) rewardShow(cards, end); else end(); return; }      // level-ups, achievements and titles get their show
    if (i >= rows.length - 1) { finish(); return; }
    show(i); cr += rows[i].cr; xp += rows[i].xp; i++; t = 0;
    draw(cr, xp);
  } };
  draw(0, 0);
  const step = now => {
    if (over) return;
    if (!fill.isConnected || state !== 'finished') { if (payOn === run) payOn = null; return; }      // left the screen
    t += PAY_PACE * Math.min(0.05, (now - last) / 1000); last = now;
    const x = rows[i];
    if (!x) { finish(); return; }
    if (t >= 0) {
      show(i);
      const a = 0.2, b = a + CR_T, c = b + xpT(x), g = x.xp ? xp + x.xp * ease((t - b) / (c - b)) : xp;
      const frac = draw(cr + x.cr * ease((t - a) / CR_T), g);
      if (x.xp && t > b && t < c && now - lastTick > 55) { lastTick = now; xpTick(frac); }
      if (t >= c + 0.3) { cr += x.cr; xp += x.xp; i++; t = 0; }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ---- Restart race and Menu, on the podium. A cup race counts once, so cups go on to the next race instead.
const endButtons = (cup, shown) => '<div class="endbtns' + (shown ? ' shown' : '') + '" id="endBtns">' + (lessonOn() ? '<button id="go" type="button">Go to Garage</button>' : cup && cup.done ? '<button id="go" type="button">Menu</button>' :
  '<button id="go" type="button">' + (cup ? 'Next race' : mode === 'trial' ? 'Restart run' : 'Restart race') + '</button>' + (cup ? '' : ' <button id="menu" class="ghost" type="button">Menu</button>')) + '</div>';
function bindEndButtons(cup) {
  if (lessonOn()) { $('go').addEventListener('click', () => menuWipe(() => openGarage('title', 'cars'), 'garage')); return; }     // new player guide
  $('go').addEventListener('click', () => { if (cup) resultsMenu(cup); else { startRace(); canvas.focus(); } });
  if ($('menu')) $('menu').addEventListener('click', () => resultsMenu(cup || (cupOn && profile.cup)));
}
// back to the mode you were playing, with that mode's own transition (Joshua 12-24)
// Only announce a newly affordable tier when leaving a completed run.
function nextTierOffer() {
  const tier = 1 + Math.max(...BUILT_CARS.filter(owns).map(c => c.tier));
  return BUILT_CARS.filter(c => c.tier === tier).sort((a, b) => carPrice(a) - carPrice(b))[0];
}
function notifyTier() {
  const offer = nextTierOffer();
  if (!offer || profile.tierNotice >= offer.tier || !canBuy(offer).ok || testMode) return;
  profile.tierNotice = offer.tier;
  saveProfile();
  toast = 'Tier ' + offer.tier + ' is within reach! Find the ' + offer.name + ' in Garage · Cars for ' + money(carPrice(offer)) + '.';
  toastTime = 6;
}
function resultsMenu(cup) {
  if (resultStep === 2 && !sunsetDuel && mode !== 'test') notifyTier();
  if (sunsetDuel) { showMenu('title'); return; }
  if (mode === 'test') { showMenu('setup'); return; }
  if (dailyOn) { menuWipe(() => { showMenu('daily'); focusSel('#go'); }, 'daily'); return; }
  menuWipe(() => { showMenu(cup ? 'cups' : 'setup'); if (cup) cupFocus(); else focusSel('#go'); }, cup ? 'cups' : mode);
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
// (splits from before a start line moved belong to other checkpoints)
const cpKey = () => bestKey(TRACK) + '-cp' + (TRACK.startMove || '');
function checkSplits(p) {
  if (state !== 'race' || mode === 'race' || !p.timing) return;
  const within = p.prog - p.lapsDone * SAMPLES, n = p.cpNext || 0;
  if (n >= CP_AT.length || within < CP_AT[n] || within >= SAMPLES) return;
  const t = raceTime - p.lapStart;
  (p.splits = p.splits || [])[n] = t;
  p.cpNext = n + 1;
  let best = null;
  try { best = JSON.parse(store.get(cpKey()) || 'null'); } catch (err) {}
  const known = !!best && best[n] != null, faster = known && t < best[n];
  splitLeft = 0;                          // straight away, even if another card is still up
  splitWait.own = { label: 'Checkpoint ' + (n + 1), text: known ? signed(t - best[n]) : fmt(t), cls: known ? faster ? 'faster' : 'slower' : '' };
  beep(faster ? 1180 : 880, 0.07);
}

// Called for every car after it moves: counts laps and records times.
function countLaps(car) {
  if (car.isPlayer) { checkSplits(car); ghostRecTick(car); }
  timeGates(car);                        // race split times (hud/splits.js)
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
  if (state === 'race' && car.finish == null && (!car.isPlayer || mode !== 'test' || player.rec.clean) && (car.best == null || lapTime < car.best)) car.best = lapTime;
  if (car.isPlayer) {
    const tested = testMode && mode === 'trial';     // test mode: Time Trial laps never count (Joshua 12-26)
    const clean = player.rec.clean && !tested, drift = mode === 'test' && player.rec.drift;
    if ((clean || mode === 'race') && (bestLap == null || lapTime < bestLap)) {   // invalid laps never set a best
      if (bestLap != null && mode !== 'test') lapRecord(lapTime);      // the first lap ever sets the time to beat, without a notice
      bestLap = lapTime;
      store.set(bestKey(TRACK), bestLap);
      if (mode !== 'race' && player.splits && player.splits.length === CP_AT.length) store.set(cpKey(), JSON.stringify(player.splits));   // this lap's checkpoint times are the new targets
    }
    player.cpNext = 0; player.splits = [];
    let taught = false;
    if (mode === 'test') taught = recordLap(lapTime); else startRecording();   // only Track Test teaches the rivals
    player.laps.push({ t: lapTime, clean, taught, drift });
    raceLapDone(lapTime);                            // races: the lap time on screen (hud/splits.js)
    if (!sunsetDuel && mode !== 'test') { profile.stats.laps++; saveProfile(); }
    if (tested) {
      player.nitro = 1; player.trialLaps++;
      toast = 'Test mode: this lap doesn\'t count'; toastTime = 2.5;
    } else if (mode === 'trial') {
      player.nitro = 1;                              // full nitro at the line
      const cr = trialPay(), up = earn(cr);
      player.trialCr += cr; player.trialLaps++;
      profile.stats.trialLaps++; saveProfile();
      const medal = clean ? awardMedal(lapTime) : 0;
      if (clean) noteTrialLap(lapTime);
      const na = checkAch(), ml = checkMiles();
      player.trialUp.unlocked.push(...up.unlocked); player.trialUp.ach.push(...na); player.trialUp.miles.push(...ml);   // shown when the session ends
      toast = (medal ? TRIAL_MEDAL_NAMES[medal - 1] + (medal === 3 ? ' medal! Platinum unlocked · ' : ' medal! · ') : '') + '+' + cr.toLocaleString('en-US') + ' cr · +' + Math.round(cr / 5) + ' XP' + (up.levels ? ' · ' + levelText() + '!' : '') + (na.length ? ' · Achievement: ' + na[0].name + '!' : '') +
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
      flash(rolling() ? fmt(lapTime) + (clean || tested ? '' : ' (invalid)') : next, 1.6);
      if (taught) { toast = 'Best clean lap saved · New AI reference'; toastTime = 3; }
    }
  }
  if (done >= LAPS && car.finish == null) {
    car.finish = raceTime;
    if (car.isPlayer) { musicFinish(true); finishRace(); }   // the song's ending plays as you cross the line; the song starts again from its beginning with the podium (musicIntro)
  }
}

