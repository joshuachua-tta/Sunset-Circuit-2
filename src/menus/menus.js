// ---------------------------------------------------------------- menus
// Every track map uses the same two colours (Joshua 12-24): white for road, brown for offroad. That is the flat
// outlines, the race map and the 3D models. Rally stages are brown but for their tarmac bridges.
const MAP_ROAD = '#fff6e9', MAP_DIRT = '#a0622f';
const mapDirt = (def, i) => def.data.dirt ? !!def.data.dirt[i] : !!def.rally;
function miniMap(def, size) {
  const T = def.data, c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d');
  const minX = Math.min(...T.PX), maxX = Math.max(...T.PX), minZ = Math.min(...T.PZ), maxZ = Math.max(...T.PZ);
  const k = size * 1.6 / Math.max(maxX - minX, maxZ - minZ);
  const pt = i => [size - (T.PX[i] - (minX + maxX) / 2) * k, size - (T.PZ[i] - (minZ + maxZ) / 2) * k];
  const mixed = def.hybrid || def.rally;
  g.lineJoin = 'round'; g.lineWidth = mixed ? 9 : 5; g.strokeStyle = mixed ? '#1a0e2cb0' : MAP_ROAD;   // a dark edge keeps brown clear of the desert cards
  g.beginPath();
  for (let i = 0; i <= T.n; i += 4) { const [x, y] = pt(i % T.n); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke();
  if (!mixed && (T.cross || T.TOP)) {                                    // the bridge passes over: a gap either side of it
    for (const [wd, col] of [[9, '#1a0e2c'], [5, '#fff6e9']]) {
      g.lineWidth = wd; g.strokeStyle = col; g.lineCap = 'butt'; g.beginPath();
      let pen = false;
      for (let i = 0; i < T.n; i++) { if (!(T.TOP ? T.TOP[i] : T.BR[i])) { pen = false; continue; } const [x, y] = pt(i); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }
      g.stroke();
    }
  }
  if (mixed) drawMixedRoad(g, def, pt, 5);
  const [sx, sy] = pt(0);
  g.fillStyle = '#ffb23e'; g.beginPath(); g.arc(sx, sy, 7, 0, Math.PI * 2); g.fill();
  return c.toDataURL();
}
const MINI = TRACKS.map(def => miniMap(def, 60));

function savedLine(def) {
  try { const l = JSON.parse(store.get('line-' + def.id)); return l && l.d && l.d.length === def.data.n ? l : null; } catch (err) { return null; }
}

// Mobile-style menus (Joshua 12-11): a home screen with one big PLAY button, a gear for Settings,
// a trophy for the leaderboard, your level (tap it for your profile) and credits along the top.
// Steps: title (home) -> setup (track) -> car -> loading. Also garage, settings (a sheet) and profile.
// Every screen is drawn into #panel; class "scr" makes #panel a full-screen layer.
let menuStep = 'title', modesOpen = false;   // modesOpen: the mode window over the home screen ('missions': the New Player missions instead)
let carFrom = 'setup';                 // the car screen opened from the home screen's CHANGE returns home
let carPeek = null;                    // a locked car you tapped on the car screen (shown, not chosen)
// Preview before buying (Joshua 12-12): a locked car you tap is shown in 3D (its own model swaps in for
// yours) with its stats; tapping it again buys it, if you can. peekArmed: the player tapped it (a make
// tab with no car of yours previews its first car, but only a tap arms the buy).
let peekOwn = null, peekArmed = false;
function peekCar(c, armed) {
  peekArmed = !!(c && armed);
  if (c === carPeek) return;
  if (peekOwn) { scene.remove(player.model.group); player.model.paint.dispose(); applyAntenna(player.model, 'none'); player.model = peekOwn; peekOwn.group.visible = true; peekOwn = null; }
  carPeek = c;
  if (!c) return;
  peekOwn = player.model; peekOwn.group.visible = false;
  player.model = makeCarModel(DEFAULT_CUSTOM.body, c.id, loadCustom(c.id));
  if (player.x != null) placeModel(player);
}
// second tap (or BUY): the confirm card if you can afford it, else why not
function askCar(c, sel) {
  const b = canBuy(c);
  const st = menuStep === 'garage' ? 'garage' : 'car', att = st === 'garage' ? 'data-gcar' : 'data-car';   // the car screen or the Garage's Cars tab
  if (!b.ok) { toast = b.why || 'You can\'t buy this car yet'; toastTime = 2.5; menuTap('no'); showMenu(st); focusSel(sel); return; }
  askBuy(c.makeName + ' ' + c.name, 'Tier ' + c.tier + ' car', carPrice(c), () => { if (buyCar(c)) { showMenu(st); focusSel('[' + att + '="' + c.id + '"]'); } }, () => focusSel(sel));
}
function buyCar(c) {
  const b = canBuy(c);
  if (!b.ok) { toast = b.why || 'You can\'t buy this car yet'; toastTime = 2.5; menuTap('no'); return false; }
  peekCar(null);
  profile.credits -= carPrice(c); profile.owned.push(c.id); saveProfile();
  const na = checkAch(), ml = checkMiles();
  setCarType(c); rememberTier(c); refreshBest();
  if (na.length || ml.length) { toast = (na.length ? 'Achievement: ' + na.map(a => a.name).join(', ') + '! ' : '') + (ml.length ? 'Milestone: +' + money(milesCr(ml)) : ''); toastTime = 4; }
  return true;
}
let profileRename = false, profileFrom = 'title', settingsFrom = 'title';   // the menu the profile / Settings was opened from
const MI = {                           // menu icons (24x24 line drawings)
  gear: '<circle cx="12" cy="12" r="3"/><path d="M10.46 4.86L10.68 2.19L13.32 2.19L13.54 4.86A7.3 7.3 0 0 1 15.96 5.87L18.01 4.13L19.87 5.99L18.13 8.04A7.3 7.3 0 0 1 19.14 10.46L21.81 10.68L21.81 13.32L19.14 13.54A7.3 7.3 0 0 1 18.13 15.96L19.87 18.01L18.01 19.87L15.96 18.13A7.3 7.3 0 0 1 13.54 19.14L13.32 21.81L10.68 21.81L10.46 19.14A7.3 7.3 0 0 1 8.04 18.13L5.99 19.87L4.13 18.01L5.87 15.96A7.3 7.3 0 0 1 4.86 13.54L2.19 13.32L2.19 10.68L4.86 10.46A7.3 7.3 0 0 1 5.87 8.04L4.13 5.99L5.99 4.13L8.04 5.87A7.3 7.3 0 0 1 10.46 4.86Z" stroke-width="1.9"/>',      // eight even teeth, worked out, not drawn by hand
  trophy: '<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M12 14v4M8 21h8M9 18h6"/>',
  watch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M10 2.5h4M12 2.5V6M18.5 6.5l1.5-1.5"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 015.2-2.3l-2.6 2.6.5 2 2 .5 2.6-2.6a4 4 0 01-5.2 5.2L8.4 20.5a2 2 0 01-2.9-2.9l8.6-8.6a4 4 0 01.4-2.5z"/>',
  restart: '<path fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M4 4v6h6M4 10a8.4 8.4 0 1 1 1.5 7"/>',
  play: '<path d="M7 4.5v15a1 1 0 001.5.9l12-7.5a1 1 0 000-1.7l-12-7.5A1 1 0 007 4.5z"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.8v4M16 2.8v4M8.5 15l2.5 2.3 4.5-4.6"/>',
  flag: '<path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/>', check: '<path d="M4.5 12.5l5 5 10-11"/>',
  cart: '<path d="M2.5 4h3l2.6 11h10l2.4-8H6.4"/><circle cx="9.5" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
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
  brush: '<path d="M19.5 3.5a1.6 1.6 0 012.3 2.3l-8.6 9.4-3.1-3.1z"/><path d="M9.6 12.6c-2.4-.3-4.3 1.4-4.3 3.6 0 1.6-1 2.6-2.8 3 1.4 1.3 3.2 1.8 5 1.8 3.1 0 5-2.2 4.6-5.1"/>',
  drop: '<path d="M12 3s6 6.4 6 11a6 6 0 01-12 0c0-4.6 6-11 6-11z"/><path d="M9.2 14.2a2.9 2.9 0 002.8 3"/>',
  sticker: '<path d="M4 4h16v10l-6 6H4z"/><path d="M14 20v-6h6"/><path d="M7.5 13c1.5-3.5 4.5-5.5 8.5-5.5"/>',
  stripes: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 5v14M14 5v14"/>',
  rim: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3v6.4M12 14.6V21M3.4 10l6.1 1.3M14.5 12.7l6.1 1.3M6.3 18.9l4.1-4.7M13.6 9.8l4.1-4.7"/>',
  spoiler: '<path d="M3 4.5v7M21 4.5v7M3 6.5c6-1.6 12-1.6 18 0v2.8c-6-1.6-12-1.6-18 0z"/><path d="M8.5 8.6L8 14M15.5 8.6L16 14M3.5 19.5l1.5-5.5h14l1.5 5.5"/>',
  decal: '<circle cx="12" cy="12" r="9"/><path d="M10.5 7.5l-1.2 9M14.9 7.5l-1.2 9M7.6 10.4h9M7.2 13.8h9"/>',
  antenna: '<path d="M12 21V11M7.5 21h9M10.5 18h3M10.5 16h3"/><circle cx="12" cy="7" r="4"/>',
  flame: '<path d="M12 2.5c.6 3.6 5.5 5.6 5.5 11a5.5 5.5 0 01-11 0c0-2.6 1.3-4.3 2.6-5.3-.1 2 .8 3.4 2.1 3.6.2-3.2-1-6 .8-9.3z"/>',
  gauge: '<path d="M4.2 18a9 9 0 1115.6 0z"/><path d="M12 14l4-5M6.5 13h1M12 7.5v1"/>',
  glow: '<path d="M4 13l2-5h11l3 5v3H4z"/><circle cx="7.5" cy="16" r="1.6"/><circle cx="16.5" cy="16" r="1.6"/><path d="M2.5 20.5h19M5.5 18.5L4 21M18.5 18.5L20 21"/>',
  rotate: '<path d="M20 12a8 8 0 01-14.6 4.5M4 12a8 8 0 0114.6-4.5"/><path d="M19 3.5v4.3h-4.3M5 20.5v-4.3h4.3"/>',
  tree: '<path d="M12 21v-5M12 3l5 7h-3l4 6H6l4-6H7z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'
};
const mi = (n, cls) => '<svg class="mi' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + MI[n] + '</svg>';
const BIOME_ART = { forest: '#2d6a3e,#163824', jungle: '#2f7a4b,#0f3a2a', mountain: '#7fa7d6,#2b4c7a', island: '#2bb3c8,#145b80', desert: '#d98a4a,#7a3a22', city: '#3a2f7a,#120d33' };
const cvNote = '<i class="cvnote" aria-hidden="true">CV</i>';
const cvChip = () => cvNote + Math.round(profile.cv).toLocaleString('en-US');       // the voucher balance beside the credits (Joshua 01-02)
const coin = '<i class="mcoin" aria-hidden="true">c</i>';
const nightOf = (def, rev) => (def.base || def).id === 'docks' ? !rev : rev;    // reverse flips the time of day
// full screen button on phones (Joshua 12-11): the first tap already goes full screen; this brings it back after leaving it
const canFull = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFull() {
  if (isFull()) { const ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) try { const p = ex.call(document); if (p && p.catch) p.catch(() => {}); } catch (err) {} }
  else touch.goFull();
}
['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => { if (state === 'menu' && menuStep === 'title') { showMenu('title'); focusSel('#fullbtn'); } }));
// Track medals on the Race track cards (Joshua 12-11): one difficulty at a time (normal + reverse),
// fading to the next every 2.5 s. 1st-3rd = gold/silver/bronze, otherwise the place, '-' = not raced.
const MEDAL_CYCLE = 2500;
function medalChip(id, diff, night) {
  const p = medalPos(id, diff), cls = p === 1 ? 'gold' : p === 2 ? 'silver' : p === 3 ? 'bronze' : p ? 'place' : 'none';
  return '<span class="mmd ' + cls + '">' + mi(night ? 'moon' : 'sun') + '<b>' + (p ? (p <= 3 ? p : ordinal(p)) : '&ndash;') + '</b></span>';
}
function medalBoard(def) {
  const off = performance.now() % (MEDAL_CYCLE * 3);       // all cards fade together, even after a redraw
  return '<span class="mmedals">' + MEDAL_DIFFS.map((d, k) => '<span class="mmset" style="animation-delay:-' + Math.round(((off - k * MEDAL_CYCLE) % (MEDAL_CYCLE * 3) + MEDAL_CYCLE * 3) % (MEDAL_CYCLE * 3)) + 'ms">' +
    '<i class="mdot ' + d + '"></i><small>' + d.toUpperCase() + '</small>' + medalChip(def.id, d, nightOf(def, false)) + medalChip(def.id + '-rev', d, nightOf(def, true)) + '</span>').join('') + '</span>';
}
// Milestones screen: one card per line, with the next goal and its reward
function milesHTML() {
  const card = m => {
    const n = m.count() || 0, i = mileStep(m), next = m.goals[i], prev = i ? m.goals[i - 1] : 0;
    const pct = next == null ? 100 : Math.round(100 * Math.max(0, n - prev) / (next - prev));
    return '<div class="mml' + (next == null ? ' done' : '') + '">' + mi(m.icon) + '<div><b>' + m.name + '</b>' +
      '<small>' + Math.floor(n).toLocaleString('en-US') + (next == null ? ' · all ' + m.goals.length + ' done' : ' / ' + next.toLocaleString('en-US') + ' · next ' + coin + milePay(m, i).toLocaleString('en-US')) + '</small>' +
      '<s><u style="width:' + pct + '%"></u></s><span class="mdots">' + m.goals.map((g, k) => '<i class="' + (k < i ? 'on' : '') + '"></i>').join('') + '</span></div></div>';
  };
  const group = (title, list) => '<div class="mlab">' + title + '</div><div class="mmgrid">' + list.map(card).join('') + '</div>';
  return '<div class="mmiles mpop"><p class="msub">Credits for everything you do (no XP). Goals you had already reached were paid when this update arrived.</p>' +
    group('Driving', MILESTONES.filter(m => !m.make && !m.car)) +
    group('Makes', MILESTONES.filter(m => m.make)) +
    group('Cars', MILESTONES.filter(m => m.car && BUILT_CARS.some(c => c.id === m.car))) + '</div>';
}
function topBar(step, title, crumb) {
  const need = xpToNext(profile.level), pct = Math.round(100 * profile.xp / need);
  // your profile sits beside the credits on every menu but Settings (Joshua 12-24); on its own screen it is not a button
  const here = step === 'profile', tag = here ? 'div' : 'button';
  const me = step === 'settings' ? '' : '<' + tag + (here ? '' : ' type="button" id="profilebtn" aria-label="My profile"') + ' class="mchip mprofile"><span class="mring" style="--p:' + pct + '%"><b>' + levelNo(profile.level) + '</b>' + starsHTML() + '</span>' +
    '<span class="mxp"><span><b>' + lbEsc(lbName() || 'Driver') + '</b>' + (here ? '' : ' <em>VIEW &#8250;</em>') + '</span><small>' + profile.xp.toLocaleString('en-US') + ' / ' + need.toLocaleString('en-US') + ' XP</small></span></' + tag + '>';
  const left = step === 'title' ? ''
    : '<button type="button" class="mround" id="back" aria-label="Back">' + mi('back') + '</button><div class="mttl"><h1>' + title + '</h1>' + (crumb || '') + '</div>';
  return '<div class="mtop' + (step === 'title' ? '' : ' titled') + '">' + left + me + '<div class="mbank"><span class="mchip mcred">' + coin + Math.round(profile.credits).toLocaleString('en-US') + '</span>' +
    (step === 'settings' ? '' : '<span class="mchip mcred mcv" title="Cosmetic vouchers">' + cvChip() + '</span>') + '</div><span class="msp"></span>' +
    (step === 'title' || step === 'garage' ? '<button type="button" id="studioChoice" class="mround"><svg class="mi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><circle cx="16" cy="6" r="3" fill="#ffbc58" stroke="none"/><path d="M2 19 9 6l5 9 3-5 5 9Z"/><path d="m6 12 3-1 3 1"/></svg><span class="mtip"></span></button>' : '') +
    '<span id="radioSlot"></span>' +
    (step === 'title' && touch.on && canFull() ? '<button type="button" class="mround" id="fullbtn" aria-label="' + (isFull() ? 'Leave full screen' : 'Full screen') + '">' + mi(isFull() ? 'unfull' : 'full') + '<span class="mtip">' + (isFull() ? 'EXIT FULL' : 'FULL SCREEN') + '</span></button>' : '') +
    (TOURS[step] || ['setup', 'garage'].includes(step) ? '<button type="button" class="mround" id="tourbtn" aria-label="Show this page’s tour"><b>?</b><span class="mtip">HELP</span></button>' : '') +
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
  return lbSubmit({ rename: renamed });
}
// back one screen (Esc, gamepad B, the back arrow)
function menuBack() {
  if (tour) { endTour(); return; }         // Esc and gamepad B close a page tour
  if (guideNow()) return;                  // Esc and gamepad B: the guide only goes forward
  if (menuStep === 'garage' && !garageView && !(garageTab === 'look' && garageSub) && cartReady().length) { openCart(); return; }   // never lose a cart without asking
  const place = wipeBack();
  if (place) return menuWipe(returnToMenu, place, { back: true });
  returnToMenu();
}
function returnToMenu() {
  const step = menuStep;
  if (step === 'title') { if (modesOpen) showModes(false); return; }
  if (step === 'garage' && garageView) { garageViewOff(); return; }          // VIEW -> back to the page you were on
  if (step === 'garage' && garageTab === 'look' && garageSub) { closePage(); return; }   // Esc or gamepad B: a cosmetics page -> the buttons
  if (step === 'garage') { showMenu(garageFrom, true); focusSel(garageFrom === 'car' ? (garageTab === 'perf' ? '#togarage' : '#topaint') : '#garage'); return; }
  if (step === 'miles') { showMenu('profile', true); focusSel('#milesbtn'); return; }
  if (step === 'titles') { showMenu('profile', true); focusSel('#titlesbtn'); return; }
  if (step === 'profile') { showMenu(profileFrom, true); focusSel('#profilebtn'); return; }
  if (step === 'car') { showMenu(carFrom, true); focusSel(carFrom === 'title' ? '#garage' : '#go'); return; }
  if (step === 'settings') { showMenu(settingsFrom, true); focusSel('#settings'); return; }   // the menu it was opened from (Joshua 12-26)
  modesOpen = step === 'cups' || (step === 'setup' && mode !== 'test');       // a mode -> the window it was picked in
  showMenu('title', true);
  focusSel(step === 'cups' ? '#cupsbtn' : step === 'daily' ? '#dailybtn' : modesOpen ? '[data-mode="' + mode + '"]' : '#play');
}
// PLAY opens this window over the home screen: Championship, Single Race or Time Trial (Joshua 12-23)
function modesHTML() {
  const cup = profile.cup;
  const card = (cls, attr, icon, name, text) => '<button type="button" class="modeCard ' + cls + '" ' + attr + '>' + mi(icon) + '<b>' + name + '</b><small>' + text + '</small></button>';
  return '<div class="modeWin" role="dialog" aria-modal="true" aria-labelledby="modesTitle"><div class="modeBox">' +
    '<header><h2 id="modesTitle">CHOOSE A MODE</h2><button type="button" class="mround" id="modesClose" aria-label="Close">' + mi('close') + '</button></header>' +
    '<div class="modeCards">' +
      card('cups', 'id="cupsbtn"', 'trophy', 'Championship', cup ? 'Race ' + (cup.race + 1) + ' of ' + CUP_RACES + ' is next in ' + cupOf(cup.id).name + '.' : CUP_RACES + ' races for points. Finish in the top 3 overall to open tracks.') +
      card('race', 'data-mode="race"', 'flag', 'Single Race', 'Pick any open track and fight through the field.') +
      card('trial', 'data-mode="trial"', 'watch', 'Time Trial', 'Endless laps for medals and the leaderboard.') +
    '</div></div></div>';
}
function showModes(open) {
  const was = modesOpen;
  modesOpen = open;
  showMenu('title');
  focusSel(open === 'missions' ? '.missions [data-claim], .missions [data-goto]' : !open ? was === 'missions' ? '#missionbtn, #play' : '#play' : profile.cup ? '#cupsbtn' : '[data-mode="race"]');
  if (open) popWindow();
}
function popWindow() {
  if (!quietMenus.matches) $('panel').querySelector('.modeBox').animate([{ transform: 'scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
}
// Leaderboard page: any track, normal or reverse, Medium or Hard. Its trophy button left the top bar (Joshua 12-24);
// nothing opens it until its new menu is made. A button with id lbbtn would open it.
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
    seg([['fwd', mi(nightOf(def, false) ? 'moon' : 'sun') + 'FORWARD'], ['rev', mi(nightOf(def, true) ? 'moon' : 'sun') + 'REVERSE']], ranks.rev ? 'rev' : 'fwd', 'rkdir') + '</div>' +
    '<div id="lbbox"></div></div>';
  el.classList.remove('hidden');
  const re = (fn, sel) => () => { fn(); ranksOpen(); const b = $(sel) || el.querySelector(sel); if (b) b.focus(); };
  $('lbclose').addEventListener('click', lbClose);
  $('rkprev').addEventListener('click', re(() => { ranks.i = (ranks.i + TRACKS.length - 1) % TRACKS.length; }, 'rkprev'));
  $('rknext').addEventListener('click', re(() => { ranks.i = (ranks.i + 1) % TRACKS.length; }, 'rknext'));
  el.querySelectorAll('[data-rkdiff]').forEach(b => b.addEventListener('click', re(() => { ranks.diff = b.dataset.rkdiff; }, '[data-rkdiff="' + b.dataset.rkdiff + '"]')));
  el.querySelectorAll('[data-rkdir]').forEach(b => b.addEventListener('click', re(() => { ranks.rev = b.dataset.rkdir === 'rev'; }, '[data-rkdir="' + b.dataset.rkdir + '"]')));
  if (!el.contains(document.activeElement)) $('lbclose').focus();
  lbFill($('lbbox'), lbBoard({ id }, ranks.diff), 'Top ' + LB.top + ' · ' + ranks.diff + (ranks.rev ? ' · Reverse' : ' · Forward'));
}
// the line under a car's name on the car screen: its tier, or what a second tap does while it is previewed
function peekHint(c, own) {
  if (own || c !== carPeek) return '<small>Tier ' + c.tier + '</small>';
  if (!peekArmed) return '<small class="mhint">Tap to preview</small>';
  const b = canBuy(c);
  return b.ok ? '<small class="mhint go">Tap again to buy</small>' : '<small class="mhint no">' + b.why + '</small>';
}
// Short enough to sit beside the map on a landscape phone.
const courseNotes = {
  sunset: 'Ease into the forest bends and find your rhythm under the pines.',
  lakeside: 'Carry speed by the water, but leave room for the next turn.',
  hillzone: 'Brake before the crest. The hills hide your next apex.',
  canyon: 'Read the red rock walls and line up your exit early.',
  rattlesnake: 'Follow the rails through the desert and try a few wider lines.',
  quarry: 'The quarry rewards a clean climb. One wide exit costs momentum.',
  docks: 'Keep a steady line along the waterfront and watch the barriers.',
  skyway: 'Enjoy the skyline and let the long bends guide you home.',
  cityhard: 'Thread the city at speed. A late turn puts you into the wall.',
  frostpeak: 'Pick a smooth line through the pass and mind the changes in grade.',
  skibowls: 'Ride the snowy slopes and get comfortable with the climbs.',
  summit: 'Commit to the climb, then save some brakes for the descent.',
  cove2: 'Cruise past the palms and follow the coast around the cove.',
  lagoon2: 'Link the lagoon bends without drifting wide on the way out.',
  volcano2: 'Brake early at the crater. Lava makes a fierce backdrop.',
  serpent: 'Unwind the jungle curves one gentle turn at a time.',
  cascade: 'Keep your eyes on the far side of the gorge as you turn in.',
  veil: 'Look past the spray. These jungle bends demand precise timing.',
  orchid: 'Slide through the basin and catch the car before the next bend.',
  ridge: 'Set up the slide early and unwind it through the corkscrew.',
  threepeaks: 'Balance the throttle as the loose road rises and falls.',
  manta: 'Skim the island dirt with a light touch on the steering.',
  meteor: 'Let the tail swing around the bowl, then straighten up for speed.',
  switchyard: 'Kick up dust through the yard. Keep the slide tight near the rails.',
  nightshift: 'Expert hybrid. Switch grip in tight city quarters with no room to drift wide.',
  mirage: 'Expert hybrid. The desert changes grip just when you want to push.',
  cloudbreak: 'Expert hybrid. Master the slopes and the surface changes in one run.',
  rainbird: 'Expert hybrid. Read the jungle road early or lose the next two turns.',
  kiln: 'Expert hybrid. Tame the loose sections and nail the return to tarmac.',
  breakwater: 'Expert hybrid. Trade slides for clean exits on the changing coast.'
};
function courseBrief(base, best) {
  const stats = [['Distance', (TRACK_LEN / 1000).toFixed(2) + ' km'],
    ['Elevation span', Math.round(Math.max(...H) - Math.min(...H)) + ' m'],
    ['Laps', mode === 'race' ? raceLaps(base) : 'Endless'], ['Best lap', best > 0 ? fmt(best) : '—']];
  return '<section class="courseBrief"><div id="modelSlot" class="modelBox"></div><div class="courseText"><div class="courseNote">' + courseNotes[base.id] + '</div><dl>' +
    stats.map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join('') + '</dl></div></section>';
}

// Track Test and the rivals' line files (Joshua 12-24: moved here from the home screen). Only in test mode, and not in the pause menu.
function testTools() {
  if (!testMode || state !== 'menu') return '';
  const row = (icon, name, about, id, label) => '<div class="mrow">' + mi(icon) + '<div class="mgrow"><b>' + name + '</b><small>' + about + '</small></div><button type="button" class="mbtn small" id="' + id + '">' + label + '</button></div>';
  return '<div class="mlab">Test tools</div>' +
    row('car', 'Track Test', 'Drive the Testca to teach the rivals your racing line.', 'testbtn', 'START') +
    (ALL_TRACKS.some(savedLine) ? row('flag', 'Save my lines', 'Your recorded laps, as a .json file.', 'export', 'SAVE') : '') +
    row('flag', 'Load lines', 'Laps from a .json file.', 'import', 'LOAD');
}

// Songs downloaded so far, and the button that removes them (Joshua 12-15). Not in the offline version, which has them inside.
const songsOnline = !inFile(SONGS.pineCircuit.file) && location.protocol !== 'file:';
async function paintSongsKept() {
  const { songs, bytes } = await songsKept(), text = $('songsKept');
  if (!text) return;
  text.textContent = songs ? songs + (songs === 1 ? ' song, ' : ' songs, ') + (bytes / 1e6).toFixed(1) + ' MB saved in this browser. Cleared songs download again when they play.' : 'Nothing saved. Songs are saved after their first play.';
  $('songsClear').disabled = !songs;
  $('songsClear').textContent = songs ? 'CLEAR ' + Math.max(1, Math.round(bytes / 1e6)) + ' MB' : 'CLEAR';      // short screens hide the small text
}
function settingsSheet(moved) {
  const cur = currentPreset();
  return '<div class="msheet' + (moved ? ' rise' : '') + '"><div class="mgrab"></div>' + testTools() +
    '<div class="mlab">Sound</div>' +
    '<div class="mrow">' + mi('music') + '<div class="mgrow"><b>Music</b><small>Race music and the radio</small></div><input type="range" class="vol" id="musicvol" min="0" max="100" step="5" value="' + Math.round(music.volume * 100) + '" aria-label="Music volume"></div>' +
    '<div class="mrow">' + mi('car') + '<div class="mgrow"><b>Car sounds</b><small>Engine, tyres and nitro</small></div><input type="range" class="vol" id="sfxvol" min="0" max="100" step="5" value="' + Math.round(sfxVolume * 100) + '" aria-label="Car sounds volume"></div>' +
    '<div class="mrow">' + mi('tree') + '<div class="mgrow"><b>Ambience</b><small>Birds, waves, rain and waterfalls</small></div><input type="range" class="vol" id="ambvol" min="0" max="100" step="5" value="' + Math.round(ambVolume * 100) + '" aria-label="Ambience volume"></div>' +
    (songsOnline ? '<div class="mrow">' + mi('music') + '<div class="mgrow"><b>Downloaded music</b><small id="songsKept">Songs are saved after their first play.</small></div><button type="button" class="mbtn small" id="songsClear" disabled>CLEAR</button></div>' : '') +
    '<div class="mlab">Race</div>' +
    '<div class="mrow">' + mi('car') + '<div class="mgrow"><b>Driving help</b><small>Helps you steer on Easy and Medium, and brake on Easy.</small></div>' + sw(driveHelp, 'drivehelp', '1', 'Driving help') + '</div>' +
    (uiRoom() > 1 ? '<div class="mlab">Screen</div>' +
    '<div class="mrow">' + mi('eye') + '<div class="mgrow"><b>Menu size</b><small>Bigger menus and HUD for TVs and big screens. Now ' + Math.round(uiS * 100) + '%.</small></div>' +
      seg(UI_SCALES.map(v => [v, v === 'auto' ? 'AUTO' : v + '%']), uiPick, 'uiscale') + '</div>' : '') +
    (state === 'menu' && !testMode ? '<div class="mrow">' + mi('flag') + '<div class="mgrow"><b>New player guide</b><small>Shows a new driver the way to a first race and round the Garage. Your credits, cars and looks stay.</small></div><button type="button" class="mbtn small" id="replayGuide">REPLAY</button></div>' : '') +
    '<div class="mlab">Tracks</div>' +
    '<div class="mrow">' + mi(testMode ? 'check' : 'lock') + '<div class="mgrow"><b>' + (testMode ? 'Test mode is on' : 'Teacher code') + '</b><small>' +
      (testMode ? 'Nothing is saved, and Time Trial laps don\'t count. Ending it reloads the game with your own save.' : state === 'menu' ? 'Test mode: every track, car and upgrade.' : 'Enter it from the main menu.') + '</small></div>' +
      (state !== 'menu' ? '' : testMode ? '<button type="button" class="mbtn small" id="testend">END</button>' : '<div class="mname"><input id="tcode" maxlength="16" placeholder="Code" aria-label="Teacher code" autocomplete="off"><button type="button" class="mbtn small" id="tcodego">OPEN</button></div>') + '</div>' +
    '<div class="mlab">Graphics</div>' +
    // Frame rate (Joshua 12-16): every refresh, or every 2nd/3rd/4th one, shown as the fps it gives on this screen
    (() => { const hz = refreshHz(), opts = [1, 2, 3, 4].filter(n => n <= Math.max(2, fpsDiv) || hz / n >= 28);
      return '<div class="mrow">' + mi('clock') + '<div class="mgrow"><b>Frame rate</b><small>Lower it if the race looks choppy on a fast (120 Hz+) screen. Screen: ' + hz + ' Hz.</small></div>' +
        seg(opts.map(n => [n, n === 1 ? 'MAX' : Math.round(hz / n) + '']), fpsDiv, 'fpsdiv') + '</div>'; })() +
    '<div class="mrow">' + mi('eye') + '<div class="mgrow"><b>Quality</b><small>Low suits school laptops. Max adds real-time shadows.</small></div>' +
      seg(Object.keys(GFX_PRESETS).map(n => [n, n.toUpperCase()]).concat(cur === 'Custom' ? [['Custom', 'CUSTOM']] : []), cur, 'preset') + '</div>' +
    '<div class="mrow">' + mi('eye') + '<div class="mgrow"><b>Resolution</b><small>Lower is faster. Only the 3D view gets softer, not the menus or the race display.</small></div>' +
      seg(VIEW_SCALES.map(v => [v, v + '%']), viewScale, 'viewscale') + '</div>' +
    '<div class="mrow">' + mi('clock') + '<div class="mgrow"><b>FPS counter</b><small>Shows the frames drawn each second in a race</small></div>' + sw(showFps, 'showfps', '1', 'FPS counter') + '</div>' +
    GFX_OPTS.map(([key, name, about]) => '<div class="mrow">' + mi('sparkle') + '<div class="mgrow"><b>' + name + '</b><small>' + about + '</small></div>' + sw(gfx[key], 'gfx', key, name) + '</div>').join('') +
    '<div class="mnav"><button id="allfx" class="ghost small" type="button">All effects on</button><button id="nofx" class="ghost small" type="button">All effects off</button></div>' +
    '</div>';
}

function bindSettings(on, refresh) {
  on('#testbtn', () => { startAudio(); setMode('test'); showMenu('setup'); focusSel('#go'); });
  on('#export', exportLines);
  on('#import', importLines);
  on('#testend', () => location.reload());
  on('#replayGuide', replayGuide);
  on('[data-drivehelp]', () => { setDriveHelp(!driveHelp); refresh('[data-drivehelp]'); });
  on('#songsClear', async () => { await clearSongs(); paintSongsKept(); });
  if (songsOnline) paintSongsKept();
  on('#tcodego', () => {
    if ($('tcode').value.toLowerCase().replace(/[^a-z]/g, '') === TEACHER_CODE) { startTestMode(); refresh('.vol'); }
    else { $('tcode').value = ''; $('tcode').placeholder = 'Try again'; $('tcode').focus(); }
  });
  if ($('tcode')) $('tcode').addEventListener('keydown', e => { if (e.code === 'Enter') $('tcodego').click(); });
  if ($('musicvol')) $('musicvol').addEventListener('input', e => { startAudio(); setMusicVolume(e.target.value / 100); });
  if ($('sfxvol')) $('sfxvol').addEventListener('input', e => { startAudio(); setSfxVolume(e.target.value / 100); });
  if ($('ambvol')) $('ambvol').addEventListener('input', e => { startAudio(); setAmbVolume(e.target.value / 100); });
  on('[data-fpsdiv]', b => { setFpsDiv(+b.dataset.fpsdiv); refresh('[data-fpsdiv="' + b.dataset.fpsdiv + '"]'); });   // Frame rate (Joshua 12-16)
  on('[data-uiscale]', b => { const v = b.dataset.uiscale; setUiScale(v === 'auto' ? 'auto' : +v); refresh('[data-uiscale="' + v + '"]'); });   // Menu size (Joshua 12-14)
  on('[data-viewscale]', b => { setViewScale(+b.dataset.viewscale); refresh('[data-viewscale="' + b.dataset.viewscale + '"]'); });   // Resolution (Joshua 12-29)
  on('[data-showfps]', () => { setShowFps(!showFps); refresh('[data-showfps]'); });
  on('[data-gfx]', b => { setGfx(b.dataset.gfx, !gfx[b.dataset.gfx]); refresh('[data-gfx="' + b.dataset.gfx + '"]'); });
  on('[data-preset]', b => { if (b.dataset.preset === 'Custom') return; const keys = presetKeys(b.dataset.preset); setGfxGroup(keys); refresh('[data-preset="' + b.dataset.preset + '"]'); });
  on('#allfx', () => { setGfxGroup(presetKeys('Max')); refresh('#allfx'); });
  on('#nofx', () => { setGfxGroup([]); refresh('#nofx'); });
}

function showMenu(step, back) {
  step = step || 'title';
  if (guideShut(step)) step = 'title';
  applyLighter();
  leaveCup(); leaveDaily();
  if (step !== 'title') modesOpen = false;
  if (step !== 'cups') cupSure = false;
  if (step !== 'setup' && step !== 'settings') toOpenTrack();      // a locked track can be looked at on the track screen only (Settings goes back to it)
  if (sunsetDuel && step === 'title') leaveSunsetDuel();
  const moved = step !== menuStep || state !== 'menu' || back !== undefined;
  if (step !== 'car' && !(step === 'garage' && garageTab === 'cars')) peekCar(null);
  if (player.model.circuitLight != null) {
    player.model.circuitLight = null;
    reflectModel(player.model);
  }
  if (step !== 'garage') { endPeek(); closeCart(); }
  if (!['garage', 'settings', 'profile', 'miles', 'titles'].includes(step)) emptyCart();      // a look at Settings or your profile keeps the cart
  closeBuy();
  if (step !== 'profile') profileRename = false;
  if (menuStep === 'titles' && step !== 'titles') leaveTitles();
  announceTitles();
  menuStep = step;
  state = 'menu'; paused = false; ghostClear();
  document.body.classList.add('inmenu');
  menuMusic();                             // the radio, not the race's song
  LAPS = TRACK.hybrid ? raceLaps(TRACK) : TRACK.laps;
  $('laps').textContent = ' / ' + LAPS;
  $('loading').classList.add('hidden');
  chooseField();
  gridReset();
  menuGrid();
  const trial = mode === 'trial', test = mode === 'test';
  let html = '', cls = 'scr s-' + step;
  if (step === 'title') {
    const base = TRACK.base || TRACK;
    html = (modesOpen === 'missions' ? missionsHTML() : modesOpen ? modesHTML() : '') + topBar('title') +
      '<svg class="mlogo" viewBox="0 0 640 300" role="img" aria-label="Sunset Circuit 2"><use href="#sc2-logo"/></svg>' +
      '<div class="driverCard"><section><small>' + carType.makeName + ' &nbsp; / &nbsp; TIER ' + carType.tier + '</small><b>' + carType.name + '</b></section>' +
        '<div>' + STAT_KEYS.slice(0, 4).map(([key, label]) => statRow(carType, key, label)).join('') + '</div></div>' +
      '<div class="mdock">' + missionBar() + dailyBar() + '<div class="raceCard">' +
        '<img src="' + MINI[TRACKS.indexOf(base)] + '" alt=""><small>' + mi('flag') + ' YOUR TRACK</small>' +
        '<b>' + base.name + '</b><span>' + base.biome + ' &nbsp; / &nbsp; ' + (base.data.len / 1000).toFixed(1) + ' km' + ' &nbsp; / &nbsp; ' + (reverseOn ? 'Reverse' : 'Forward') + '</span>' +
        '<button type="button" class="mbtn mplay" id="play">PLAY' + mi('next') + '</button></div>' +
        '<button type="button" class="mtile" id="garage">' + mi('wrench') + 'Garage' + mi('next') + '</button></div>' +
      '<span class="mver">v' + (SC2_VERSION.num + ' ' + SC2_VERSION.name).trim() + '</span>';
  } else if (step === 'setup') {
    const openF = folderOf(TRACK), courses = test ? coursesIn(openF) : shownIn(openF), base = TRACK.base || TRACK;
    const tabs = FOLDERS.map(([id, name, icon]) => {
      const all = coursesIn(id), open = all.filter(t => trackOpen(t)).length, on = id === openF;
      return '<button type="button" class="mtab' + (on ? ' on' : '') + '" data-folder="' + id + '" aria-pressed="' + on + '">' +
        '<i style="--icon:url(' + icon + ')"></i>' + name.toUpperCase() + '<small>' + (open < all.length ? open + '/' : '') + all.length + '</small></button>';
    }).join('');
    const laps = def => test ? 'endless laps' : trial ? 'endless laps' : lapText(def);
    const i = TRACKS.indexOf(base), best = parseFloat(store.get(bestKey(TRACK)));
    const goal = trackGoal(base), revLocked = !trackOpen(base, true);
    const dots = courses.map((def, k) => '<button type="button" class="' + (trackOpen(def) ? '' : 'locked') + '" data-course="' + k + '" aria-label="' + levelName(def) + ' · ' + def.name +
      '" aria-pressed="' + (base === def) + '"></button>').join('');
    const adjacent = dir => {
      const def = courses[(courses.indexOf(base) + dir + courses.length) % courses.length];
      const arrow = mi(dir < 0 ? 'back' : 'next');
      return '<button class="courseSide" type="button" data-cycle="' + dir + '" aria-label="' +
        (dir < 0 ? 'Previous' : 'Next') + ' track · ' + levelName(def) + ' · ' + def.name + (trackOpen(def) ? '' : ' (locked)') + '">' +
        '<span class="art" style="background:linear-gradient(160deg,' + BIOME_ART[openF] + ')">' +
        '<span class="mlv ' + def.level + '">' + levelName(def).toUpperCase() + '</span>' + (trackOpen(def) ? '' : mi('lock', 'lk')) +
        '<img src="' + MINI[TRACKS.indexOf(def)] + '" alt=""></span>' +
        '<span class="sideName">' + (dir < 0 ? arrow : '') + '<b>' + def.name + '</b>' + (dir > 0 ? arrow : '') + '</span></button>';
    };
    const cards = '<div class="courseDots">' + dots + '</div>' +
      (courses.length > 2 ? adjacent(-1) : '<span></span>') +
      '<div class="mtc on' + (goal ? ' locked' : '') + '" aria-live="polite"><span class="art" style="background:linear-gradient(160deg,' + BIOME_ART[openF] + ')">' +
        '<span class="mlv ' + base.level + '">' + levelName(base).toUpperCase() + (test ? '' : ' · Suggested T' + CUP_LEVELS[base.level][0]) + '</span>' +
        (best > 0 ? '<span class="mbest">' + mi('watch') + fmt(best) + '</span>' : '') +
        '<img src="' + MINI[i] + '" alt="">' + (goal ? '<span class="lockgoal">' + mi('lock') + '<b>' + goal + '</b></span>' : mode === 'race' ? medalBoard(base) : trial ? trialMedalBoard(base) : '') + '</span>' +
        '<span class="meta"><b>' + base.name + '</b><small>' + (base.data.len / 1000).toFixed(1) + ' km · ' + laps(base) +
        (base.grip < 1 ? ' · low grip' : '') + '</small></span></div>' +
      (courses.length > 1 ? adjacent(1) : '<span></span>');
    const line = savedLine(TRACK);
    const testBest = line?.m === 'test' ? fmt(line.t) : '—';
    const lineText = line
      ? 'Rivals follow <b>your</b> line from a ' + fmt(line.t) + ' lap here.'
      : BAKED_LINES[TRACK.id]
        ? 'Rivals follow the recorded line (a ' + fmt(BAKED_LINES[TRACK.id].lapTime) + ' lap). Drive a clean lap in Track Test and they copy yours.'
        : 'Rivals use the built-in racing line. Drive a clean lap in Track Test and they copy yours.';
    const diffs = (trial ? TRIAL_DIFFS : Object.keys(DIFFICULTY)).map(d => [d, '<i class="mdot ' + d + '"></i>' + d.toUpperCase()]);
    if (mode === 'race' && apexUnlocked(base)) diffs.push(['Apex', '<i class="mdot Apex"></i>APEX']);
    html = topBar('setup', test ? 'TRACK TEST' : trial ? 'TIME TRIAL' : 'SINGLE RACE', crumbs('setup')) +
      '<div class="mtabs">' + tabs + '</div>' +
      '<div class="mbody' + (trial ? ' withlb' : '') + '"><div class="coursePicker">' + cards + '</div>' +
        (trial ? '<div id="lbsetup" class="lbsetup mside"></div>' : '') + '</div>' +
      '<aside class="flight"><span id="flightSlot"></span>' +
        '<div>' + mi('road') + base.name + dirTag(reverseOn) + '</div><button type="button" id="flightToggle"></button></aside>' + courseBrief(base, best) +
      (test ? '<p class="mnote">Testca · Hard and Apex ghosts · No nitro. 250 m rolling start at 180 km/h. R restarts the test and keeps your best clean lap.</p>' : '') +
      (testMode ? '<p class="mnote">' + lineText + (line ? ' <button type="button" class="link" id="forget">Forget saved lines</button>' : '') + '</p>' : '') +
      '<div class="mbar">' +
        (test ? '<div class="testRanks"><b>Best clean lap</b><span>' + testBest + '</span></div>' : '<div><div class="mlab">Difficulty</div>' + seg(diffs, sunsetDuel?.apex ? 'Apex' : difficulty, 'diff') + '</div>') +
        '<div><div class="mlab">Direction</div>' + seg([['fwd', mi(nightOf(base, false) ? 'moon' : 'sun') + 'FORWARD'], ['rev', mi(revLocked ? 'lock' : nightOf(base, true) ? 'moon' : 'sun') + 'REVERSE']], reverseOn ? 'rev' : 'fwd', 'dir') + '</div>' +
        '<button id="go" type="button" class="mbtn"' + (goal ? ' disabled' : '') + '>' + (goal ? 'LOCKED' + mi('lock') : (test ? 'START' : 'NEXT') + mi('next')) + '</button>' +
      '</div>';
  } else if (step === 'cups') {
    html = cupsHTML();
  } else if (step === 'daily') {
    html = dailyHTML();
  } else if (step === 'car') {
    const list = CAR_TYPES.filter(c => c.make === menuMake);
    const show = carPeek && carPeek.make === menuMake ? carPeek : carType.make === menuMake ? carType : list.find(owns) || list[0];
    const mk = MAKES.find(m => m.id === menuMake);
    let buy = '';
    if (!owns(show) && !show.soon) {
      const b = canBuy(show);
      buy = '<div class="mbuy"><span class="mprice">' + coin + priceHTML(show) + '</span>' +
        (b.ok ? '<button type="button" class="mbtn small" data-buy="' + show.id + '">BUY</button>' : '<span class="mwhy">' + mi('lock') + b.why + '</span>') + '</div>';
    }
    html = topBar('car', sunsetDuel ? 'APEX DUEL' : 'YOUR CAR', carFrom === 'title' ? '' : carFrom === 'cups' ? '<div class="mcrumbs"><span class="on">' + cupPick.name.toUpperCase() + ' · TIER ' + cupPick.tier + ' RECOMMENDED</span></div>' : carFrom === 'daily' ? '<div class="mcrumbs"><span class="on">DAILY RACE</span></div>' : crumbs('car')) +
      '<div class="mmakes">' + MAKES.map(m => '<button type="button" class="mmake' + (m.id === menuMake ? ' on' : '') + '" data-make="' + m.id + '" aria-pressed="' + (m.id === menuMake) + '" aria-label="' + m.name + '">' +
        '<svg viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + m.id + '"/></svg></button>').join('') + '</div>' +
      '<div class="mstats mpop"><h2>' + show.name + '<span class="mtier">TIER ' + show.tier + '</span><span class="mtier mpi">PI ' + piOf(show.stats) + '</span>' + (show === carPeek ? '<span class="mtier mprev">PREVIEW</span>' : '') + '</h2>' +
        '<p class="msub">' + (show.blurb || mk.blurb) + '</p>' +
        STAT_KEYS.map(([key, label]) => statRow(show, key, label)).join('') +
        buy + '</div>' +
      '<div class="mcarrow">' + list.map(c => {
        const own = owns(c), on = c === show;
        if (c.soon) return '<button type="button" class="mcc soon" disabled>' + c.name + '<small>coming soon</small></button>';
        return '<button type="button" class="mcc' + (on ? ' on' : '') + (own ? '' : ' lock') + '" ' + (own ? 'data-car="' : 'data-peek="') + c.id + '" aria-pressed="' + (c === carType) + '">' +
          (own ? '' : mi('lock', 'lk')) + (c === carType ? mi('check', 'lk ok') : '') + c.name + peekHint(c, own) +
          (own ? '' : '<span class="mprice' + (carDiscounted(c) ? ' disc' : '') + '">' + coin + carPrice(c).toLocaleString('en-US') + '</span>') + '</button>';
      }).join('') + '</div>' +
      '<div class="mgo"><button id="togarage" class="mround big" type="button" aria-label="Performance upgrades">' + mi('wrench') + '<span class="mtip">UPGRADE</span></button>' +
        '<button id="topaint" class="mround big" type="button" aria-label="Cosmetics">' + mi('brush') + '<span class="mtip">PAINT</span></button>' +
        (!sunsetDuel && carFrom === 'title' ? '<button id="done" type="button" class="mbtn">' + mi('check') + 'DONE</button>'
          : '<button id="go" type="button" class="mbtn hot mrace">' + mi('flag', 'fill') + (trial ? 'START' : 'RACE!') + '</button>') + '</div>';
  } else if (step === 'garage') {
    cls = 'scr s-garage' + (garageView ? ' gviewing' : '');
    html = garageHTML();
  } else if (step === 'settings') {
    html = topBar('settings', 'SETTINGS') + settingsSheet(moved);
  } else if (step === 'profile') {
    const st = profile.stats, need = xpToNext(profile.level), pct = Math.round(100 * profile.xp / need);
    const next = (UNLOCKS.find(u => u[0] > profile.level) || [0])[0], nu = UNLOCKS.filter(u => u[0] === next), top = profile.level >= LEVEL_MAX;
    const mDone = MILESTONES.reduce((a, m) => a + mileStep(m), 0), mAll = MILESTONES.reduce((a, m) => a + m.goals.length, 0);
    const ft = favOf(st.byTrack, k => k.replace(/-rev$/, '')), fc = favOf(st.byCar);
    const fti = ft ? TRACKS.findIndex(d => d.id === ft[0]) : -1, fcar = fc ? CAR_TYPES.find(c => c.id === fc[0]) : null;
    const tile = (icon, val, label, c) => '<div class="msx mpop' + (c ? ' ' + c : '') + '">' + mi(icon) + '<b>' + val + '</b><span>' + label + '</span></div>';
    const n = v => Math.round(v || 0).toLocaleString('en-US');
    const hrs = Math.floor((st.time || 0) / 3600), mins = Math.floor((st.time || 0) % 3600 / 60);
    html = topBar('profile', 'MY PROFILE') +
      '<div class="mprof"><div class="mme mpop">' + myBanner('<h2>' + lbEsc(lbName() || 'Driver') + '</h2>' + titleHTML(wornTitle())) +
        '<div class="mbigring" style="--p:' + (top ? 100 : pct) + '%"><div><small>LEVEL</small>' + levelNo(profile.level) + '</div></div>' + starsHTML() +
        (profileRename
          ? '<div class="mname"><input id="pname" maxlength="14" placeholder="Your driver name" autocomplete="off" value="' + lbEsc(lbName()) + '"><button type="button" class="mbtn small" id="psave">SAVE</button></div><small class="mhint" id="phint">2 to 14 letters. This name shows on the leaderboard.</small>'
          : '<div class="plinks"><button type="button" class="mlink" id="prename">' + mi('pen') + (lbName() ? 'CHANGE NAME' : 'PICK A NAME') + '</button><button type="button" class="mlink" id="titlesbtn">' + mi('medal') + 'TITLE &amp; BANNER' + (profile.freshT.length ? '<i class="tnew">' + profile.freshT.length + '</i>' : '') + '</button></div>') +
        (top ? '<div class="mxpbar"><u style="width:100%"></u></div><div class="msub">TOP LEVEL</div>'
          : '<div class="mxpbar"><u style="width:' + pct + '%"></u></div><div class="msub">' + n(profile.xp) + ' / ' + n(need) + ' XP to ' + (levelNo(profile.level) < LEVELS_PER_STAR ? 'level ' + (levelNo(profile.level) + 1) : 'prestige ' + (starsAt(profile.level) + 1) + ' &#9733;') + '</div>') +
        '<button type="button" class="mbtn cool small" id="milesbtn">' + mi('medal') + 'MILESTONES · ' + mDone + ' / ' + mAll + '</button>' +
        (next ? '<div class="mnext">' + mi('wrench') + '<div><b>NEXT LOOKS · LEVEL ' + next + '</b>' + nu.map(u => itemName(u[1], u[2]) + ' ' + KIND_NAMES[u[1]]).join('<br>') + '</div></div>' : '') +
      '</div><div class="mgrid">' +
        tile('flag', n(st.races), 'Races finished') + tile('medal', n(st.wins), 'First places', 'gold') + tile('podium', n(st.podiums), 'Podiums') + tile('pass', n(st.overtakes), 'Cars overtaken', 'hot') +
        tile('road', n((st.distance || 0) / 1000) + '<small> km</small>', 'Distance driven') + tile('watch', n(st.trialLaps), 'Time Trial laps') +
        tile('bolt', n(st.topSpeed) + '<small> km/h</small>', 'Top speed') + tile('clock', hrs + '<small>h</small> ' + mins + '<small>m</small>', 'Time driving') +
        '<div class="msx mfav mpop">' + (fti >= 0 ? '<img src="' + MINI[fti] + '" alt="" style="background:linear-gradient(160deg,' + (BIOME_ART[folderOf(TRACKS[fti])] || BIOME_ART.forest) + ')">' : '<span class="mnone">' + mi('flag') + '</span>') +
          '<div><span>Favourite track</span><b>' + (fti >= 0 ? TRACKS[fti].name : 'Not yet') + '</b><small>' + (ft ? n(ft[1]) + (ft[1] === 1 ? ' race' : ' races') : 'Finish a race to find out') + '</small></div></div>' +
        '<div class="msx mfav mpop">' + (fcar ? '<svg class="mmk" viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + fcar.make + '"/></svg>' : '<span class="mnone">' + mi('car') + '</span>') +
          '<div><span>Favourite car</span><b>' + (fcar ? fcar.makeName + ' ' + fcar.name : 'Not yet') + '</b><small>' + (fc ? n(fc[1]) + (fc[1] === 1 ? ' race' : ' races') : 'Finish a race to find out') + '</small></div></div>' +
      '</div></div>';
  }
  else if (step === 'titles') html = titlesHTML();
  else if (step === 'miles') html = topBar('miles', 'MILESTONES') + milesHTML();
  // Same-screen re-renders (picking a car, make or paint) keep every list's scroll position (Joshua 12-16:
  // the screen looked like it refreshed). Matched by class name, first element wins.
  const keepScroll = moved ? [] : [...$('panel').querySelectorAll('*')].filter(e => e.scrollTop || e.scrollLeft)
    .map(e => [e.id, e.className, e.scrollTop, e.scrollLeft]);
  $('panel').className = cls;
  const flightOf = step === 'setup' ? TRACK :
    step === 'cups' ? (profile.cup ? cupOf(profile.cup.id).legs[profile.cup.race] : cupPick.legs[cupLeg]) :
    step === 'daily' ? dailyLeg() : null;
  const flight = flightOf && $('trackFlight')?.dataset.track === flightOf.id ? $('trackFlight') : null;
  if (!flight) releaseFlight();
  radio.focus = radio.el?.contains(document.activeElement) ? document.activeElement.id : null;
  $('panel').innerHTML = '<div class="step' + (moved ? '' : ' still') + (back ? ' back' : '') + '">' + html + '</div><div id="carSpace" aria-hidden="true"></div>';
  mountRadio();
  applyMenuTone();
  bindStudioButton();
  bindBannerName();
  bindStudioTurn($('carSpace'));
  const win = $('panel').querySelector('.modeWin');
  if (win) for (const el of $('panel').firstChild.children) el.inert = !el.matches('.modeWin');   // only the window takes clicks and focus
  if (!moved || menuWiping) $('panel').firstChild.style.animation = 'none';
  for (const [id, c, top, left] of keepScroll) {
    const e = id ? $('panel').querySelector('#' + CSS.escape(id)) : [...$('panel').querySelectorAll('*')].find(x => x.className === c);
    if (e) { e.scrollTop = top; e.scrollLeft = left; }
  }
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  if (flightOf) {
    mountFlight(flight, flightOf);
    mountTrackModel($('modelSlot'), flightOf);
    on('#flightToggle', () => { flyPaused = !flyPaused; syncFlight(); });
  }
  on('[data-mode]', b => { startAudio(); menuWipe(() => { setMode(b.dataset.mode); if (guideOn()) guideRace(); showMenu('setup'); focusSel('#go'); }, b.dataset.mode); });
  on('#play', () => { startAudio(); showModes(true); });
  on('#modesClose', () => showModes(false));
  if (step === 'title') bindMissions(on);
  on('#tourbtn', () => { const page = tourPage(); if (page) startTour(page, true); });
  if (win) win.addEventListener('click', e => { if (e.target === win) menuBack(); });   // a tap outside closes it
  function selectCourse(def, selector) {
    if (def !== TRACK.base) {
      if (sunsetDuel?.apex && !apexUnlocked(def)) leaveSunsetDuel();
      if (reverseOn && !trackOpen(def, true)) { reverseOn = false; store.set('reverse', 0); }
      loadTrack(def);
      showMenu('setup');
    }
    focusSel(selector);
  }
  on('[data-folder]', b => {
    const list = shownIn(b.dataset.folder), open = list.filter(t => trackOpen(t));
    selectCourse(open.find(t => t.level === TRACK.base.level) || open.at(-1) || list[0], '[data-folder="' + b.dataset.folder + '"]');
  });
  on('[data-course]', b => selectCourse(shownIn(folderOf(TRACK))[+b.dataset.course], '[data-course="' + b.dataset.course + '"]'));
  on('[data-cycle]', b => {
    const list = shownIn(folderOf(TRACK)), next = (list.indexOf(TRACK.base) + +b.dataset.cycle + list.length) % list.length;
    const from = b.getBoundingClientRect();
    selectCourse(list[next], '[data-cycle="' + b.dataset.cycle + '"]');
    if (quietMenus.matches) return;
    const current = $('panel').querySelector('.coursePicker .on');
    const to = current.getBoundingClientRect();
    const dx = from.left + from.width / 2 - to.left - to.width / 2;
    const ratio = from.width / to.width;
    const motion = { duration:240, easing:'cubic-bezier(.2,.7,.25,1)' };
    current.animate([{ transform:'translateX(' + dx + 'px) scale(' + ratio + ')', opacity:.5 },
      { transform:'none', opacity:1 }], motion);
    for (const side of $('panel').querySelectorAll('.courseSide')) {
      const entering = side.dataset.cycle === b.dataset.cycle;
      side.animate([{ transform:'translateX(' + (entering ? dx * .3 : dx) + 'px) scale(' + (entering ? .85 : 1 / ratio) + ')',
        opacity:entering ? 0 : 1 }, { transform:'none', opacity:.5 }], motion);
    }
  });
  on('[data-dir]', b => {
    if (b.dataset.dir === 'rev' && !trackOpen(TRACK.base, true)) { toast = trackGoal(TRACK.base, true) + ' to open Reverse'; toastTime = 2.5; menuTap('no'); return; }
    reverseOn = b.dataset.dir === 'rev'; store.set('reverse', reverseOn ? 1 : 0); loadTrack(TRACK); showMenu('setup'); focusSel('[data-dir="' + b.dataset.dir + '"]'); });
  on('[data-diff]', b => { selectRaceDifficulty(b.dataset.diff); showMenu('setup'); focusSel('[data-diff="' + b.dataset.diff + '"]'); });
  on('[data-car]', b => { peekCar(null); setCarType(CAR_TYPES.find(c => c.id === b.dataset.car)); rememberTier(carType); refreshBest(); showMenu('car'); focusSel('[data-car="' + carType.id + '"]'); });
  on('[data-peek]', b => {
    const c = CAR_TYPES.find(t => t.id === b.dataset.peek);
    if (c === carPeek && peekArmed) { askCar(c, '[data-peek="' + c.id + '"]'); return; }
    peekCar(c, true); showMenu('car'); focusSel('[data-peek="' + c.id + '"]');
  });
  on('[data-make]', b => { switchMake(b.dataset.make); showMenu('car'); focusSel('[data-make="' + menuMake + '"]'); });
  on('#forget', () => { store.set('line-' + TRACK.id, ''); showMenu('setup'); focusSel('#go'); });
  const leave = () => { if (step !== 'garage') menuBack(); else if (cartReady().length) openCart(); else leaveGarage(); };   // the back arrow and DONE leave the Garage from any page; looks for sale in the cart open it first (Joshua 12-24)
  on('#back', leave);
  on('#cupsbtn', () => { startAudio(); menuWipe(() => { if (mode !== 'race') setMode('race'); showMenu('cups'); cupFocus(); }, 'cups'); });
  if (step === 'cups') setupCups(on);
  on('#dailybtn', () => { startAudio(); menuWipe(() => { setMode('race'); showMenu('daily'); focusSel('#go'); }, 'daily'); });
  on('[data-dailydiff]', b => { dailyDiff = b.dataset.dailydiff; showMenu('daily'); focusSel('[data-dailydiff="' + dailyDiff + '"]'); });
  if (step === 'garage') setupGarage();
  on('#garage', () => menuWipe(() => openGarage('title'), 'garage'));
  on('#fullbtn', toggleFull);
  if (step === 'settings') bindSettings(on, sel => { showMenu('settings'); focusSel(sel); });
  on('#settings', () => { startAudio(); settingsFrom = step; showMenu('settings'); focusSel('#musicvol'); });
  on('#profilebtn', () => { startAudio(); if (step === 'miles' || step === 'titles') { menuBack(); return; } menuWipe(() => { profileFrom = step; showMenu('profile'); focusSel('#back'); }, 'profile'); });
  on('#lbbtn', () => { ranks = null; ranksOpen(); });
  on('#done', () => { if (step === 'garage' && cart.length) openCart(); else leave(); });
  on('#milesbtn', () => { showMenu('miles'); focusSel('#back'); });
  on('#titlesbtn', () => { showMenu('titles'); focusSel('#back'); });
  if (step === 'titles') bindTitles(on);
  on('#prename', () => { profileRename = true; showMenu('profile'); focusSel('#pname'); });
  on('#psave', () => {
    const v = lbCleanName($('pname').value);
    if (v.length < 2) { $('pname').focus(); return; }
    if (lbBad(v)) { $('pname').value = ''; $('pname').placeholder = 'Please pick a different name'; $('pname').focus(); return; }
    setDriverName(v); profileRename = false; showMenu('profile'); focusSel('#prename');
  });
  if ($('pname')) $('pname').addEventListener('keydown', e => { if (e.code === 'Enter') $('psave').click(); });
  if ($('lbsetup')) trialSummary($('lbsetup'), lbBoard());
  on('#togarage', () => openGarage('car', 'perf'));
  on('#topaint', () => openGarage('car', 'look'));
  on('[data-buy]', b => {
    askCar(CAR_TYPES.find(t => t.id === b.dataset.buy), '[data-buy]');
  });
  on('#go', () => {
    startAudio();
    if (step === 'cups') {
      if (profile.cup) driveCup();
      else menuWipe(() => { carFrom = 'cups'; menuMake = carType.make; showMenu('car'); focusSel('#go'); }, 'cups', { preload: true });
      return;
    }
    if (step === 'daily') { menuWipe(() => { carFrom = 'daily'; menuMake = carType.make; showMenu('car'); focusSel('#go'); }, 'daily', { preload: true }); return; }
    if (step === 'car' && carFrom === 'daily') { startDaily(); return; }
    if (step === 'car' && carFrom === 'cups') { startCup(cupPick, cupDiff); return; }
    if (mode === 'trial' && ghostBoardOk() && ghostPick.status === 'loading') { toast = 'Loading rival…'; toastTime = 2; return; } if (step === 'setup' && !test) { menuWipe(() => { carFrom = 'setup'; menuMake = carType.make; showMenu('car'); focusSel('#go'); }, mode, { preload: true }); } else showLoading(); });
  if (step === 'setup') $('panel').querySelector('.mtab.on').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

// Before the race: the world blurs behind cards showing the controls, and
// the race starts when the player presses Space.
// Read the last drive only at the next loading screen. No prompts while racing.
let tipIndex = 0, lastTip = '';
function loadingTip() {
  const notes = raceNotes;
  const brake = 'Brake before turning. Ease off the brake as you steer into the corner.';
  const limits = 'Leave a little room at the edge of the road. A wider entry gives you a straighter exit.';
  const slide = 'Sliding too far? Release the handbrake and steer gently towards the road ahead.';
  const boost = 'Use nitro as you straighten up out of a corner to carry more speed down the straight.';
  const tips = [brake, limits, slide, 'Look past the first bend. Set up your exit for the next one.'];
  if (mode !== 'test') tips.push(boost, 'Every 10 credits you earn also gives you 1 CV for Garage cosmetics.');
  if (mode === 'race') tips.push('Follow closely behind a rival for a slipstream, then pull out to pass.');
  const hint = notes.hits >= 3 ? brake : notes.excursions >= 3 ? limits :
    notes.sliding > 8 && (notes.wall || notes.off) ? slide : notes.elapsed > 30 && !notes.nitro && mode !== 'test' ? boost : '';
  let tip = hint;
  while (!tip || tip === lastTip) tip = tips[tipIndex++ % tips.length];
  lastTip = tip;
  return '<div class="driveTip"><b>TIP</b> ' + tip + '</div>';
}
function showLoading() {
  releaseFlight();
  applyLighter();
  if (world?.userData.trackId !== TRACK.id) buildWorld();
  if (state !== 'loading') musicBeforeRace();
  state = 'loading';
  checkSingleDay();
  $('panel').classList.add('hidden');
  const cup = cupOn ? cupOf(profile.cup.id) : null;
  const key = (k, cls) => '<span class="key' + (cls ? ' ' + cls : '') + '">' + k + '</span>';
  const mini = (k, label) => key(k, 'sm') + '<span>' + label + '</span>';
  const el = $('loading');
  el.classList.toggle('guided', guideOn());
  el.innerHTML = '<span id="radioSlot"></span>' +
    '<h2>' + TRACK.name + '</h2>' +
    '<div class="sub">' + (sunsetDuel ? 'Duel vs Apex · ' + lapText(TRACK) + ' · 50% starting nitro' : mode === 'test' ? 'Track Test · Hard and Apex ghosts · No nitro' : mode === 'trial' ? 'Time Trial · endless laps · ' + difficulty : (cup ? cup.name + ' · Race ' + (profile.cup.race + 1) + ' of ' + CUP_RACES + ' · Start ' + ordinal(cupStart(profile.cup)) : singleName()) + ' · ' + lapText(TRACK) + ' · ' + fieldSize + ' drivers · ' + difficulty) +
    ' · ' + carType.makeName + ' ' + carType.name + '</div>' +
    (touch.on ? touchHelp() :
    '<div class="ctrl">' +
      '<div class="tile"><h3>Drive</h3><div class="keys wasd">' +
        '<span style="grid-area:w">' + key('W') + '</span><span style="grid-area:a">' + key('A') + '</span>' +
        '<span style="grid-area:s">' + key('S') + '</span><span style="grid-area:d">' + key('D') + '</span></div>' +
        '<p><b>W</b> accelerate, <b>S</b> brake and reverse, <b>A</b> / <b>D</b> steer. Arrow keys work too.</p></div>' +
      '<div class="tile"><h3>Drift</h3><div class="keys">' + key('Space', 'wide hot') + '</div>' +
        (mode === 'test' ? '<p>Complete one clean lap. Drift whenever you like. Only your fastest clean lap is saved.</p>' :
          '<p>Hold the handbrake into a corner to slide. Drifting refills your nitro.</p>') + '</div>' +
      '<div class="tile nitrotile"><h3>Nitro</h3><div class="keys">' + key('Shift', 'mid cool') + '</div>' +
        '<p>Hold with the throttle for a burst of speed. Watch the blue bar.</p></div>' +
      '<div class="tile"><h3>More</h3><div class="minis">' +
        mini('C', 'Change camera') + mini('R', mode === 'test' ? 'Restart Track Test' : 'Back to the track') +
        mini('P', 'Pause') + mini('Esc', 'Pause menu') + mini('M', 'Mute') + '</div></div>' +
    '</div>') +
    loadingTip() +
    (pad.on ? '<p class="padhelp"><b>Gamepad:</b> left stick steer · RT throttle · LT brake · A drift · X or RB nitro · Y camera · LB back to track · Start pause</p>' : '') +
    (touch.on ? '<button type="button" class="ready" id="ready">Tap here to start racing</button>' :
    '<button type="button" class="ready" id="ready">Press <span class="key wide hot">Space</span>' + (pad.on ? ' or <span class="key hot">A</span>' : '') + ' to start racing</button>');
  if (mode === 'trial' && ghostBoardOk() && ghostPick.data) {
    el.querySelector('.ctrl').insertAdjacentHTML('beforeend', rivalCard(ghostPick));
  }
  el.classList.remove('hidden');
  $('ready').addEventListener('click', beginRace);
  mountRadio();
  raceHold = null;
  holdForSong();
}
// The race waits here for its song, so the drop can land on GO on a slow connection too. Pressing start meanwhile is
// remembered. After SONG_WAIT seconds, or when the song can't be loaded, the race starts without waiting; a song that
// arrives later still comes in.
const SONG_WAIT = 15;
let raceHold = null, readyText = '';     // { until, asked } while waiting; the button's own words
function holdForSong() {
  const button = $('ready'), start = readyText = raceHold ? readyText : button.innerHTML, hold = raceHold = { until: performance.now() + SONG_WAIT * 1000, asked: false };
  if (audio) loadSongFile(music.song, true);
  (function look() {
    if (raceHold !== hold) return;
    if (state !== 'loading') { raceHold = null; return; }
    if (musicFile.buf[music.song] === 'loading' && performance.now() < hold.until) {
      const text = (hold.asked ? 'Starting when the song is ready' : 'Loading the song') + (musicFile.job.part ? ' ' + Math.round(musicFile.job.part * 100) + '%' : '...');
      if (button.textContent !== text) button.textContent = text;
      setTimeout(look, 100);
      return;
    }
    raceHold = null;
    $('loading').querySelector('.nosong')?.remove();
    if (hold.asked) { beginRace(); return; }
    button.innerHTML = start;
    if (musicFile.buf[music.song] === null) button.insertAdjacentHTML('afterend', '<p class="padhelp nosong">' + (location.protocol === 'file:' ?
      'No music: index.html can only play songs online. Open the offline version instead.' : 'No music this time: the song could not be downloaded.') + '</p>');
  })();
}
// the same cards for phones: what the four buttons do
function touchHelp() {
  const t = (h, icon, p) => '<div class="tile ttile"><h3>' + h + '</h3><div class="ticon">' + icon + '</div><p>' + p + '</p></div>';
  return '<div class="ctrl">' +
    t('Steer', '<span>&#9664;</span><span>&#9654;</span>', 'Hold the left or right button on the left side of the screen.') +
    t('Accel', '<span>ACCEL</span>', 'Hold to drive. Brake also reverses when you are stopped.') +
    (mode === 'test' ? '' : t('Nitro', '<span class="cool">&#9650; slide up</span>', 'Keep holding Accel and slide your finger up. Slide down to stop.')) +
    t('Drift', '<span class="hot">BRAKE + steer</span>', mode === 'test' ? 'Drifting is optional. Release steering to brake without drifting.' : 'Steer while holding Brake and it becomes the handbrake. Drifting refills nitro.') +
    '</div>';
}
function beginRace() {
  if (state !== 'loading') return;
  if (touch.on) touch.goFull();
  if (raceHold) { raceHold.asked = true; return; }
  radioOpen(false);
  $('loading').classList.add('hidden');
  startRace();
  canvas.focus();
}
// play the track's song again from its first bar
function restartMusic() {
  music.hold = false; music.menu = music.intro = false;
  if (music.lead) music.go = true;         // recorded song already fading in: musicTick checks it is on the beat
  else music.restart = true;               // otherwise recorded songs start at the chorus
  music.step = 0;
  if (audio) music.next = audio.ctx.currentTime + 0.1;
}


// The regular menu resets the grid. Keep this dialog inside the current race.
function openPause() {
  if (resuming) return stopResuming();
  if (paused || (state !== 'race' && state !== 'countdown')) return;
  paused = true;
  if (music.lead) music.lead.paused = true;      // before GO: the song plays on and is not lined up with GO again
  touch.release();
  for (const k in keys) keys[k] = false;
  pausePage('main');
}
function resumeRace() {
  pauseMix(false);
  $('tmenu').close();
  $('tmenu').replaceChildren();
  paused = false;
  canvas.focus();
}
// Continue (Joshua 12-26): the race stays frozen for RESUME_TIME while the menu fades and the view sharpens,
// so there is time to get from the mouse back to the driving keys. Both follow 1 - t², slow first and quick
// at the end. Keys, pedals and pad held during the fade count from the first moment of driving.
const RESUME_TIME = 0.7;
let resuming = false, resumeFrom = 0;
function continueRace() {
  if (resuming) return;
  const box = $('tmenu');
  resuming = true; resumeFrom = 0;
  $('resumeVeil').hidden = false;                // takes over from the dialog's own blur, which can't fade
  fadeResume(1);
  box.close(); box.inert = true; box.show();     // no longer modal, so touches reach the pedals
  canvas.focus();
}
function fadeResume(k) {
  $('tmenu').style.opacity = k;
  $('resumeVeil').style.setProperty('--k', k);
}
function updateResume(now) {                     // every frame while the race is about to go on
  if (!resumeFrom) resumeFrom = now;
  const t = (now - resumeFrom) / 1000 / RESUME_TIME;
  if (t < 1) return fadeResume(1 - t * t);
  endResuming();
  resumeRace();
}
function endResuming() {
  resuming = false;
  $('resumeVeil').hidden = true;
  $('tmenu').inert = false;
  $('tmenu').style.opacity = '';
}
function stopResuming() {                        // Esc, P or another window during the fade: back to the menu
  endResuming();
  $('tmenu').close();
  touch.release();
  for (const k in keys) keys[k] = false;
  pausePage('main');
}
function pauseBack() {
  const page = $('tmenu').dataset.page;
  if (page === 'main') continueRace();
  else pausePage('main', page === 'settings' ? '#tmSettings' : page === 'restart' ? '#tmRestart' : '#tmQuit');
}
$('tmenu').addEventListener('cancel', e => { e.preventDefault(); pauseBack(); });
function pausePage(page, focus, scroll = 0) {
  pauseMix(page !== 'settings');
  const box = $('tmenu');
  box.dataset.page = page;
  const ending = mode === 'trial' && player.laps.length > 0 && state === 'race';
  const label = mode === 'test' ? 'Track Test' : mode === 'trial' ? 'Time Trial' : sunsetDuel ? 'Apex duel' : (cupOn ? 'Championship race ' + (profile.cup.race + 1) : singleName()) + ' · ' + difficulty;
  const lap = 'Lap ' + (player.lapsDone + 1) + (rolling() ? '' : ' / ' + LAPS);
  const action = (id, icon, text) => '<button type="button" id="' + id + '">' + mi(icon) + '<span>' + text + '</span></button>';
  const header = title => '<small>' + label + ' &nbsp; / &nbsp; ' + lap + '</small><h2 id="pauseTitle">' + title + '</h2>';
  const on = (sel, fn) => box.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  if (page === 'settings') {
    box.innerHTML = '<header>' + action('tmBack', 'back', 'Back') + '<h2 id="pauseTitle">Settings</h2></header>' + settingsSheet(false);
    on('#tmBack', pauseBack);
    bindSettings(on, sel => pausePage('settings', sel, box.querySelector('.msheet').scrollTop));
    box.querySelector('.msheet').scrollTop = scroll;
  } else if (page === 'restart') {
    box.innerHTML = header('Restart race?') +
      '<p>You’ll lose your progress in this race and start again from the grid.</p>' +
      action('tmBack', 'back', 'Cancel') + action('tmConfirmRestart', 'restart', 'Yes, restart race');
    on('#tmBack', pauseBack);
    on('#tmConfirmRestart', () => { resumeRace(); startRace(true); });
  } else if (page === 'exit') {
    box.innerHTML = header(ending ? 'Finish session?' : 'Return to menu?') +
      '<p>' + (rolling() ? 'Completed laps are saved. Your current lap will end.' : cupOn ? 'Your cup will pause. You’ll restart this race from the grid with your standings intact.' : 'You’ll lose progress in this race.') + '</p>' +
      action('tmBack', 'back', 'Stay here') + action('tmLeave', 'next', ending ? 'View results' : 'Return to menu');
    on('#tmBack', pauseBack);
    on('#tmLeave', () => { resumeRace(); quitRace(); });
  } else {
    box.innerHTML = '<span id="radioSlot"></span>' + header('Paused') + '<p>' + lbEsc((TRACK.base || TRACK).name) + dirTag(reverseOn) + '</p>' +
      (mode === 'race' && state === 'race' ? '<div class="raceTimes"><div><small>Position</small><b>' + (standings().indexOf(player) + 1) + '/' + cars.length + '</b></div><div><small>Race</small><b>' + fmt(raceTime) + '</b></div>' +
        player.laps.map((l, i) => '<div><small>Lap ' + (i + 1) + '</small><b>' + fmt(l.t) + '</b></div>').join('') + '</div>' : '') +
      action('tmResume', 'play', 'Continue') +
      (mode === 'race' && !cupOn ? action('tmRestart', 'restart', 'Restart race') : '') +
      (mode === 'test' ? '' : '<button type="button" id="tmLine" role="switch" aria-checked="' + raceLineShow + '">' + mi('road') + '<span>Racing line</span><i class="msw' + (raceLineShow ? ' on' : '') + '" aria-hidden="true"></i></button>') +
      (mode === 'race' && HELP[difficulty] && !sunsetDuel ? '<button type="button" id="tmHelp" role="switch" aria-checked="' + driveHelp + '">' + mi('car') + '<span>Driving help</span><i class="msw' + (driveHelp ? ' on' : '') + '" aria-hidden="true"></i></button>' : '') +
      action('tmSettings', 'gear', 'Settings') +
      action('tmQuit', 'back', ending ? 'Finish time trial' : 'Return to menu') +
      '<footer>' + action('tmCam', 'eye', CAMS[camMode].name) +
      (state === 'race' ? action('tmReset', 'car', 'Back to track') : '') + '</footer>' +
      (touch.on ? '' : '<div class="pauseKeys"><b>W / S</b> accelerate and brake &nbsp; <b>A / D</b> steer<br>Arrow keys also work &nbsp; <b>Space</b> drift<br>' +
        (mode === 'test' ? '' : '<b>Shift</b> nitro &nbsp; ') + '<b>C</b> camera &nbsp; <b>R</b> ' + (mode === 'test' ? 'restart test' : 'back to track') +
        '<br><b>P / Esc</b> pause &nbsp; <b>M</b> mute all</div>');
    on('#tmResume', continueRace);
    on('#tmRestart', () => pausePage('restart'));
    on('#tmLine', () => { setRaceLine(!raceLineShow); updateRaceLine(); pausePage('main', '#tmLine'); });
    if ($('tmHelp')) on('#tmHelp', () => { setDriveHelp(!driveHelp); pausePage('main', '#tmHelp'); });
    on('#tmSettings', () => pausePage('settings'));
    on('#tmQuit', () => pausePage('exit'));
    on('#tmCam', () => {
      camMode = (camMode + 1) % CAMS.length;
      store.set('camera', camMode);
      pausePage('main', '#tmCam');
    });
    on('#tmReset', () => { backToTrack(); continueRace(); });
    mountRadio();
  }
  if (!box.open) box.showModal();
  box.querySelector(focus || (page === 'main' ? '#tmResume' : '#tmBack')).focus();
}
