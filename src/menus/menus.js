function savedLine(def) {
  try { const l = JSON.parse(store.get('line-' + def.id)); return l && l.d && l.d.length === def.data.n ? l : null; } catch (err) { return null; }
}

// Mobile-style menus (Joshua 12-11): a home screen with one big PLAY button, a gear for Settings,
// a trophy for the leaderboard, your level (tap it for your profile) and credits along the top.
// Steps: title (home) -> setup (track) -> car -> loading. Also garage, settings (a sheet) and profile.
// Every screen is drawn into #panel; class "scr" makes #panel a full-screen layer.
let menuStep = 'title';
let carFrom = 'setup';                 // the car screen opened from the home screen's CHANGE returns home
let carPeek = null;                    // a locked car you tapped on the car screen (shown, not chosen)
let profileRename = false;
const MI = {                           // menu icons (24x24 line drawings)
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5l1.6 2.4 2.8-.8.6 2.8 2.7 1-.9 2.7 1.9 2.2-2.2 1.9.9 2.7-2.7 1-.6 2.8-2.8-.8L12 21.5l-1.6-2.4-2.8.8-.6-2.8-2.7-1 .9-2.7L3.3 11.2l2.2-1.9-.9-2.7 2.7-1 .6-2.8 2.8.8z"/>',
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8M9 18h6"/>',
  watch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 015.2-2.3l-2.6 2.6.5 2 2 .5 2.6-2.6a4 4 0 01-5.2 5.2L8.4 20.5a2 2 0 01-2.9-2.9l8.6-8.6a4 4 0 01.4-2.5z"/>',
  play: '<path d="M7 4.5v15a1 1 0 001.5.9l12-7.5a1 1 0 000-1.7l-12-7.5A1 1 0 007 4.5z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  flag: '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>', check: '<path d="M4.5 12.5l5 5 10-11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  moon: '<path d="M20 14.5A8 8 0 119.5 4a6.5 6.5 0 0010.5 10.5z"/>',
  eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  car: '<path d="M3 15v-3l2-5h11l4 4.5 1 .5v3z"/><circle cx="7.5" cy="16" r="2"/><circle cx="16.5" cy="16" r="2"/>',
  people: '<circle cx="8" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M2.5 20a5.5 5.5 0 0111 0M13 20a4 4 0 018.5-1"/>',
  medal: '<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5L5 3h5l2 4 2-4h5l-3.5 7.5M12 12.5v5"/>',
  podium: '<path d="M3 20v-6h6v6M9 20V9h6v11M15 20v-8h6v8M2 20h20"/>',
  road: '<path d="M8 3L4 21M16 3l4 18M12 4v3M12 10.5v3M12 17v3"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pass: '<path d="M4 17l6-6 4 4 6-6M14 9h6v6"/>', pen: '<path d="M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'
};
const mi = (n, cls) => '<svg class="mi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + MI[n] + '</svg>';
const BIOME_ART = { forest: '#2d6a3e,#163824', jungle: '#2f7a4b,#0f3a2a', mountain: '#7fa7d6,#2b4c7a', island: '#2bb3c8,#145b80', desert: '#d98a4a,#7a3a22', city: '#3a2f7a,#120d33' };
const coin = '<i class="mcoin" aria-hidden="true">c</i>';
const nightOf = (def, rev) => (def.base || def).id === 'docks' ? !rev : rev;    // reverse flips the time of day
function topBar(step, title, crumb) {
  const need = xpToNext(profile.level), pct = Math.round(100 * profile.xp / need);
  const left = step === 'title'
    ? '<button type="button" class="mchip mprofile" id="profilebtn" aria-label="Your profile"><span class="mring" style="--p:' + pct + '%"><b>' + profile.level + '</b></span>' +
      '<span class="mxp">' + lbEsc(lbName() || 'Driver') + ' <em>VIEW &#8250;</em><small>' + profile.xp.toLocaleString('en-US') + ' / ' + need.toLocaleString('en-US') + ' XP</small></span></button>'
    : '<button type="button" class="mround" id="back" aria-label="Back">' + mi('back') + '</button><div class="mttl"><h1>' + title + '</h1>' + (crumb || '') + '</div>';
  return '<div class="mtop">' + left + '<span class="mchip mcred">' + coin + Math.round(profile.credits).toLocaleString('en-US') + '</span><span class="msp"></span>' +
    '<button type="button" class="mround" id="lbbtn" aria-label="Leaderboard">' + mi('trophy', 'gold') + '<span class="mtip">RANKS</span></button>' +
    (step === 'settings' ? '' : '<button type="button" class="mround" id="settings" aria-label="Settings">' + mi('gear') + '<span class="mtip">SETTINGS</span></button>') + '</div>';
}
function crumbs(step) {
  if (mode === 'test') return '';
  return '<div class="mcrumbs"><span class="' + (step === 'setup' ? 'on' : '') + '">1 TRACK</span>' + mi('next') + '<span class="' + (step === 'car' ? 'on' : '') + '">2 CAR</span></div>';
}
const seg = (items, cur, attr) => '<div class="mseg">' + items.map(([v, label]) =>
  '<button type="button" class="' + (String(v) === String(cur) ? 'on' : '') + '" data-' + attr + '="' + v + '" aria-pressed="' + (String(v) === String(cur)) + '">' + label + '</button>').join('') + '</div>';
const sw = (on, attr, val, label) => '<button type="button" class="msw' + (on ? ' on' : '') + '" data-' + attr + '="' + val + '" role="switch" aria-checked="' + on + '" aria-label="' + label + '"></button>';
function favOf(map, norm) {
  const sum = {};
  for (const k in map || {}) { const id = norm ? norm(k) : k; sum[id] = (sum[id] || 0) + map[k]; }
  let best = null;
  for (const k in sum) if (!best || sum[k] > sum[best]) best = k;
  return best ? [best, sum[best]] : null;
}
function setDriverName(n) {             // same rules as the leaderboard's own name box
  const renamed = lbName() && n !== lbName();
  store.set('lbName', n);
  if (renamed) {                        // re-post your best everywhere under the new name
    const mine = lbJSON('lbMine') || {}, cars = lbJSON('lbCars') || {}, looks = lbJSON('lbLooks') || {}, pend = lbJSON('lbPending') || {};
    for (const b in mine) if (!pend[b]) pend[b] = { lap: mine[b], car: cars[b] || '', cid: (looks[b] || {}).cid || '', look: (looks[b] || {}).look || '' };
    store.set('lbPending', JSON.stringify(pend));
  }
  lbSubmit().catch(() => {});
}
// back one screen (Esc, gamepad B, the back arrow)
function menuBack() {
  const step = menuStep;
  if (step === 'title') return;
  if (step === 'garage') { showMenu(garageFrom, true); focusSel(garageFrom === 'car' ? '#togarage' : '#garage'); return; }
  if (step === 'car') { showMenu(carFrom, true); focusSel(carFrom === 'title' ? '#changecar' : '#go'); return; }
  showMenu('title', true);
  focusSel(step === 'settings' ? '#settings' : step === 'profile' ? '#profilebtn' : '[data-mode="' + (mode === 'trial' ? 'trial' : 'race') + '"]');
}
