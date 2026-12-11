// Leaderboard from the trophy: any track, normal or reverse, Medium or Hard
let ranks = null;
function ranksOpen() {
  if (!ranks) ranks = { i: Math.max(0, TRACKS.indexOf(TRACK.base || TRACK)), rev: reverseOn, diff: TRIAL_DIFFS.includes(difficulty) ? difficulty : TRIAL_DIFFS[0] };
  const def = TRACKS[ranks.i], id = def.id + (ranks.rev ? '-rev' : '');
  const el = $('lbview');
  el.innerHTML = '<div class="lbcard mranks"><div class="mrh"><h2>' + mi('trophy', 'gold') + 'Leaderboard</h2><button type="button" class="mround" id="lbclose" aria-label="Close">' + mi('close') + '</button></div>' +
    '<div class="mrtrack"><button type="button" class="mround" id="rkprev" aria-label="Previous track">' + mi('back') + '</button>' +
    '<img src="' + MINI[ranks.i] + '" alt=""><div><b>' + lbEsc(def.name) + '</b><small>' + def.biome + ' · Time Trial best laps</small></div>' +
    '<button type="button" class="mround" id="rknext" aria-label="Next track">' + mi('next') + '</button></div>' +
    '<div class="mrrow">' + seg(TRIAL_DIFFS.map(d => [d, d.toUpperCase()]), ranks.diff, 'rkdiff') +
    seg([['fwd', mi(nightOf(def, false) ? 'moon' : 'sun') + 'NORMAL'], ['rev', mi(nightOf(def, true) ? 'moon' : 'sun') + 'REVERSE']], ranks.rev ? 'rev' : 'fwd', 'rkdir') + '</div>' +
    '<div id="lbbox"></div></div>';
  el.classList.remove('hidden');
  const re = (fn, sel) => () => { fn(); ranksOpen(); const b = $(sel) || el.querySelector(sel); if (b) b.focus(); };
  $('lbclose').addEventListener('click', lbClose);
  $('rkprev').addEventListener('click', re(() => { ranks.i = (ranks.i + TRACKS.length - 1) % TRACKS.length; }, 'rkprev'));
  $('rknext').addEventListener('click', re(() => { ranks.i = (ranks.i + 1) % TRACKS.length; }, 'rknext'));
  el.querySelectorAll('[data-rkdiff]').forEach(b => b.addEventListener('click', re(() => { ranks.diff = b.dataset.rkdiff; }, '[data-rkdiff="' + b.dataset.rkdiff + '"]')));
  el.querySelectorAll('[data-rkdir]').forEach(b => b.addEventListener('click', re(() => { ranks.rev = b.dataset.rkdir === 'rev'; }, '[data-rkdir="' + b.dataset.rkdir + '"]')));
  if (!el.contains(document.activeElement)) $('lbclose').focus();
  lbFill($('lbbox'), lbBoard({ id }, ranks.diff), 'Top ' + LB.top + ' · ' + ranks.diff + (ranks.rev ? ' · reverse' : ''));
}
