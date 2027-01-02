// ---------------------------------------------------------------- new player missions
// Joshua 01-02: a mission card "like those gacha games": eight first goals, 5,000 credits each and 30,000 more once all
// eight are claimed (credits and CV, no XP). A new player can't buy a Tier 4 car until all eight are done (canBuy, career.js).
// No random draws, countdowns or streaks. The card is on the home screen from the end of the guide until the grand prize is claimed.
// profile.missions = { id: 1 done, 2 claimed, grand: 1 } is only made for new players (career.js); everyone else has none.
const MISSION_PAY = 5000, MISSION_GRAND = 30000;
const sunsetId = () => TRACKS[0].id;
// id, name, icon, done?, where GO leads
const MISSIONS = [
  ['race', 'Finish your first race', 'flag', () => profile.stats.races > 0, () => missionMode('race')],
  ['look', 'Put a free look on your car', 'brush', () => profile.guide === 'done', () => openGarage('title', 'look')],                 // the guide's own lesson
  ['upgrade', 'Buy your first upgrade', 'gauge', () => Object.values(profile.up).some(u => u.sp > 0), () => openGarage('title', 'perf')],
  ['podium', 'Finish a race in the top 3', 'podium', () => profile.stats.podiums > 0, () => missionMode('race')],
  ['track', 'Race on a different track', 'road', () => Object.keys(profile.stats.byTrack).some(id => id.replace(/-rev$/, '') !== sunsetId()), () => missionMode('race')],
  ['cv', 'Buy a look with CV', 'sparkle', () => profile.cos.length > 0, () => openGarage('title', 'look')],
  ['trial', 'Drive one Time Trial lap', 'watch', () => profile.stats.trialLaps > 0, () => missionMode('trial')],
  ['cup', 'Finish a Championship race', 'trophy', () => false, () => { if (mode !== 'race') setMode('race'); showMenu('cups'); cupFocus(); }],      // ticked by missionCup
];
const missionsOn = () => !!profile.missions && !profile.missions.grand && !testMode;
const missionIs = ([id, , , done]) => profile.missions[id] || (done() ? profile.missions[id] = 1 : 0);      // 0 to do, 1 done, 2 claimed; once done it stays done
const missionsDone = () => MISSIONS.filter(missionIs).length;
const missionsClaimed = () => MISSIONS.filter(m => missionIs(m) === 2).length;
const tier4Shut = () => missionsOn() && missionsDone() < MISSIONS.length;
function missionCup() { if (missionsOn()) profile.missions.cup ||= 1; }      // called before the profile is saved
function missionMode(m) { setMode(m); showMenu('setup'); focusSel('#go'); }

// the bar on the home screen
function missionBar() {
  if (!missionsOn() || (profile.guide !== 'done' && !profile.replay)) return '';
  const done = missionsDone(), ready = MISSIONS.filter(m => missionIs(m) === 1).length, next = MISSIONS.find(m => !missionIs(m));
  const prize = missionsClaimed() === MISSIONS.length;
  return '<button type="button" class="dailyBar missionBar' + (ready || prize ? ' canclaim' : '') + '" id="missionbtn">' + mi('medal') + '<span><small>NEW PLAYER MISSIONS</small><b>' +
    (prize ? 'Claim your grand prize!' : ready ? ready + (ready === 1 ? ' reward' : ' rewards') + ' to claim!' : next[1]) + '</b></span><em>' + done + ' / ' + MISSIONS.length + '</em></button>';
}
function missionsHTML() {
  const claimed = missionsClaimed(), n = MISSIONS.length, cr = v => coin + v.toLocaleString('en-US');
  return '<div class="modeWin" role="dialog" aria-modal="true" aria-labelledby="modesTitle"><div class="modeBox missions">' +
    '<header><h2 id="modesTitle">NEW PLAYER MISSIONS</h2><span class="mchip mcred" id="missionBank">' + cr(Math.round(profile.credits)) + '</span>' +
      '<button type="button" class="mround" id="modesClose" aria-label="Close">' + mi('close') + '</button></header>' +
    '<div class="mgrand' + (claimed === n ? ' canclaim' : '') + '"><div><small>GRAND PRIZE</small><b>' + cr(MISSION_GRAND) + '</b></div>' +
      '<div class="mfill"><span role="progressbar" aria-label="Rewards claimed" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + claimed + '"><i style="width:' + 100 * claimed / n + '%"></i></span>' +
        '<p>' + (claimed === n ? 'All done. Well driven!' : 'Claim all ' + n + ' rewards to win it. Finishing all ' + n + ' missions also opens Tier 4 cars.') + '</p></div>' +
      (claimed === n ? '<button type="button" class="mbtn small" data-claim="grand">CLAIM</button>' : '<em>' + claimed + ' / ' + n + '</em>') + '</div>' +
    '<ul class="mlist">' + MISSIONS.map(m => {
      const [id, name, icon] = m, s = missionIs(m);
      return '<li class="' + ['todo', 'canclaim', 'claimed'][s] + '">' + mi(icon) + '<span><b>' + name + '</b><small>' + cr(MISSION_PAY) + '</small></span>' +
        (s === 2 ? '<em>' + mi('check') + 'DONE</em>' : '<button type="button" class="mbtn small' + (s ? '' : ' ghost') + '" ' + (s ? 'data-claim' : 'data-goto') + '="' + id + '" aria-label="' + (s ? 'Claim: ' : 'Go: ') + name + '">' + (s ? 'CLAIM' : 'GO') + '</button>') + '</li>';
    }).join('') + '</ul></div></div>';
}
function bindMissions(on) {
  on('#missionbtn', () => { startAudio(); showModes('missions'); });
  on('[data-goto]', b => { startAudio(); const go = MISSIONS.find(m => m[0] === b.dataset.goto)[4]; menuWipe(go, { trial: 'trial', cup: 'cups', look: 'garage', upgrade: 'garage', cv: 'garage' }[b.dataset.goto] || 'race'); });
  on('[data-claim]', b => claimMission(b.dataset.claim, b.getBoundingClientRect()));
}
function claimMission(id, from) {
  const grand = id === 'grand', m = profile.missions;
  if (grand ? m.grand || missionsClaimed() < MISSIONS.length : m[id] !== 1) return;
  m[id] = grand ? 1 : 2;
  creditReward(grand ? MISSION_GRAND : MISSION_PAY);
  saveProfile();
  if (grand) { toast = 'New player missions complete! +' + money(MISSION_GRAND); toastTime = 5; levelChime(); showModes(false); }
  else { menuTap('buy'); showMenu('title'); focusSel('.missions [data-claim], .missions [data-goto]'); }
  flyCoins(from, $('missionBank') || $('panel').querySelector('.mcred'), grand ? 14 : 7);
}
// the credits fly from the button up to the balance
function flyCoins(from, to, n) {
  if (!to || quietMenus.matches) return;
  const t = to.getBoundingClientRect(), x = from.left + from.width / 2, y = from.top + from.height / 2;
  const dx = t.left + 18 - x, dy = t.top + t.height / 2 - y;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'), sx = (Math.random() - .5) * 90, sy = (Math.random() - .5) * 60;
    c.className = 'mcoin flycoin'; c.textContent = 'c'; c.style.left = x - 13 + 'px'; c.style.top = y - 13 + 'px';
    document.body.appendChild(c);
    c.animate([{ transform: 'scale(.4)' }, { transform: 'translate(' + sx + 'px,' + sy + 'px)', offset: .3 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.7)' }],
      { duration: 600 + i * 45, easing: 'ease-in-out' }).onfinish = () => c.remove();
  }
  to.animate([{ transform: 'none' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 300, delay: 550 });
}
