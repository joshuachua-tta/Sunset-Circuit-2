// ---------------------------------------------------------------- garage menu
let garageFrom = 'title', garagePart = 'body';
function profileStrip() {
  const need = xpToNext(profile.level);
  return '<div class="profile"><span><b>' + levelText() + starsHTML() + '</b> · ' + profile.xp.toLocaleString('en-US') + ' / ' + need.toLocaleString('en-US') + ' XP</span>' +
    '<span class="credits">' + money(profile.credits) + '</span><s><u style="width:' + Math.round(100 * profile.xp / need) + '%"></u></s></div>';
}
const hexCss = h => '#' + ('00000' + h.toString(16)).slice(-6);
// colour as hue (0-360), vividness (0-1) and lightness (0 black .. 0.5 full .. 1 white)
function hexToHSL(hex) { const c = new THREE.Color(hex), o = {}; c.getHSL(o); return [o.h * 360, o.s, o.l]; }
function hslToHex(h, s, l) { return new THREE.Color().setHSL(h / 360, s, l).getHex(); }
function partColour(k) {
  if (custom[k] != null) return custom[k];
  return { stripe: COL.white, vinylc: 0xf2efe6, trim: COL.trim, chrome: COL.chrome, rims: designGeo[carType.id].wheel.rim, glass: 0x8899aa }[k] || custom.body;
}
// Preview before buying (Joshua 12-12): tapping a look you don't have puts it on the car and in the cart (cart.js),
// never saved. Tapping it again, or its label over the car, buys it on its own, if you have the level and the vouchers.
let garagePeek = null;                 // 'kind:id' of the look tapped last on this page: the label is about this one
// Stripes are choices on the Vinyl page, and a car wears a vinyl or stripes, never both (Joshua 12-24). They are still
// saved as two looks (custom.stripes, custom.vinyl); in saves and rival cars that hold both, the vinyl shows.
const wearing = (kind, id) => kind === 'vinyl' ? { vinyl: id, stripes: 'none' } : kind === 'stripes' ? { stripes: id, vinyl: 'none' } : { [kind]: id };
const wears = (kind, id) => kind === 'vinyl' ? custom.vinyl === id && (id !== 'none' || custom.stripes === 'none')
  : kind === 'stripes' ? custom.vinyl === 'none' && custom.stripes === id : custom[kind] === id;
const stripeName = id => STRIPES[id] + ' Stripes';
function endPeek() { peekTag(); garagePeek = null; }      // the label goes; the look stays on the car, in the cart
// the label sits on the page (not in the menu panel) so it floats over the car
function peekTag(html) { const old = document.querySelector('body > .gpeek'); if (old) old.remove(); if (html) document.body.insertAdjacentHTML('beforeend', html); }
// can a second tap buy this look? ok + price, or why not
function peekBuy(kind, id) {
  const lv = unlockLevel(kind, id), a = achFor(kind, id), pr = presFor(kind, id);
  if (a) return { ok: false, why: 'Achievement look: ' + a.desc };
  if (pr) return { ok: false, why: 'Prestige look: reach prestige ' + pr.need };
  if (profile.level < lv) return { ok: false, why: 'Unlocks at driver level ' + lv };
  const price = lookPrice(kind, id);
  if (profile.cv < price) return { ok: false, poor: true, price, why: 'Need ' + cvText(price - profile.cv) + ' more' };
  return { ok: true, price };
}
// Purchase confirm (Joshua 12-12, like a mobile game): the second tap on something you can afford opens
// this card in front of a blurred screen, with the balance now and after. Cancel, Esc, gamepad B or a
// tap outside the card closes it and nothing is bought. Only shown when you can afford it.
let buyAsk = null;                     // { yes, back } while the card is open
function askBuy(name, kind, price, yes, back, cosmetic = false) {
  closeBuy();
  const balance = cosmetic ? profile.cv : profile.credits, c = cosmetic ? cvNote : coin, n = v => v.toLocaleString('en-US');
  document.body.insertAdjacentHTML('beforeend', '<div id="buyask" class="buyask"><div class="bacard" role="dialog" aria-modal="true" aria-labelledby="baname">' +
    '<div class="bahead">CONFIRM PURCHASE</div><h2 id="baname">' + name + '</h2><p class="basub">' + kind + '</p>' +
    '<div class="barows"><div><span>Your ' + (cosmetic ? 'vouchers' : 'credits') + '</span><b>' + c + n(balance) + '</b></div>' +
      '<div><span>Price</span><b class="neg">&minus; ' + n(price) + '</b></div>' +
      '<div class="bal"><span>After purchase</span><b>' + c + n(balance - price) + '</b></div></div>' +
    '<div class="babtns"><button type="button" class="mbtn small ghostb" id="bano">CANCEL</button><button type="button" class="mbtn small hot" id="bayes">BUY</button></div></div></div>');
  buyAsk = { yes, back };
  $('bano').addEventListener('click', () => closeBuy(true));
  // Buy: a short fake "transaction" spinner (Joshua 12-12), then the purchase and a flash
  $('bayes').addEventListener('click', () => {
    if (!buyAsk || buyAsk.busy) return;
    buyAsk.busy = true;
    $('buyask').querySelector('.bacard').innerHTML = '<div class="baspin" aria-hidden="true"></div><div class="bawait">Processing purchase...</div>';
    setTimeout(() => { const f = buyAsk && buyAsk.yes; buyAsk = null; const el = $('buyask'); if (el) el.remove(); if (f) f(); buyFlash(name); }, 500);
  });
  $('buyask').addEventListener('click', e => { if (e.target.id === 'buyask') closeBuy(true); });
  $('bayes').focus();
}
function closeBuy(cancelled) {
  if (buyAsk && buyAsk.busy) return;   // the purchase is going through
  const el = $('buyask'); if (el) el.remove();
  const a = buyAsk; buyAsk = null;
  if (cancelled && a && a.back) a.back();
}
// "Purchase Successful!" with a white flash, light rays and a shine across the text
function buyFlash(name) {
  const old = $('buyok'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', '<div id="buyok" class="buyok" aria-live="polite"><i class="bkflash"></i><i class="bkrays"></i>' +
    '<div class="bktext"><b>PURCHASE SUCCESSFUL!</b><span>' + name + '</span></div></div>');
  menuTap('buy');
  setTimeout(() => { const el = $('buyok'); if (el) el.remove(); }, 1700);
}
// the label over the car while previewing
function peekBanner() {
  if (!garagePeek) return '';
  const p = keyParts(garagePeek), b = peekBuy(p[0], p[1]), tag = b.ok ? 'button' : 'div';
  return '<' + tag + (b.ok ? ' type="button"' : '') + ' class="gpeek' + (b.ok ? ' buy' : ' no') + '"><b>PREVIEW</b><span>' + itemName(p[0], p[1]) + ' ' + KIND_NAMES[p[0]] + '</span><em>' +
    (b.ok ? mi('cart') + 'TAP TO BUY · ' + cvText(b.price) : b.why + (b.poor ? ' · costs ' + cvText(b.price) : '')) + '</em></' + tag + '>';
}
function lockedChip(kind, id, attr, label) {
  const lv = unlockLevel(kind, id), held = cart.includes(kind + ':' + id), on = held || (wears(kind, id) && !inCart(kind)), have = hasCos(kind, id), a = achFor(kind, id), peek = !have && garagePeek === kind + ':' + id;
  let cls = '', tip = '', tag = '';
  if (peek) {
    const b = peekBuy(kind, id);
    cls = ' peek' + (b.ok ? '' : ' poor'); tip = b.ok ? 'Tap again to buy for ' + cvText(b.price) : b.why;
    tag = ' <small>' + (b.ok ? 'Tap again: ' + b.price.toLocaleString('en-US') + ' CV' : b.poor ? 'Need ' + (b.price - profile.cv).toLocaleString('en-US') + ' more' : 'Preview') + '</small>';
  } else if (!have) {
    if (a) { const [d, t] = achProgress(a); cls = ' lockedchip achchip'; tip = a.name + ': ' + a.desc + ' (' + d + '/' + t + ')'; tag = ' <small>&#9733; ' + d + '/' + t + '</small>'; }
    else if (presFor(kind, id)) { const pr = presFor(kind, id); cls = ' lockedchip achchip'; tip = 'Prestige ' + pr.need + ' look'; tag = ' <small>&#9733;' + pr.need + '</small>'; }
    else if (profile.level < lv) { cls = ' lockedchip'; tip = 'Unlocks at driver level ' + lv; tag = ' <small>' + mi('lock') + 'Lv ' + lv + '</small>'; }
    else {
      const price = lookPrice(kind, id);
      cls = ' buychip' + (profile.cv < price ? ' poor' : '');
      tip = 'Tap to preview, ' + cvText(price);
      tag = ' <small>' + price.toLocaleString('en-US') + ' CV</small>';
    }
    if (held) { cls = ' peek' + (cartLocked(kind + ':' + id) ? ' poor' : ''); if (!cartLocked(kind + ':' + id)) tag = ' <small>In cart</small>'; }
  } else if (a || presFor(kind, id)) tag = ' <small>&#9733;</small>';
  return '<button type="button" class="chip look' + (on && !held ? ' on' : '') + cls + '" data-' + attr + '="' + id + '"' + (tip ? ' title="' + tip + '"' : '') + ' aria-pressed="' + on + '">' +
    lookSlot(kind + ':' + id) + '<span>' + label + '</span>' + tag + '</button>';
}
// a stat bar: factory part in blue, upgrades in green (Joshua 12-11)
function statRow(c, key, label) {
  const b = c.base[key], v = c.stats[key];
  return '<div class="mst"><span>' + label + '</span><s><u style="width:' + b * 10 + '%"></u>' + (v > b ? '<i style="width:' + (v - b) * 10 + '%"></i>' : '') + '</s><em' + (v > b ? ' class="up"' : '') + '>' + v + '</em></div>';
}
// buying or spending a point redraws only the Performance box (Joshua 12-12: no full-screen refresh, scroll stays put)
function refreshPerf(sel) {
  const box = $('panel').querySelector('.perf');
  if (!box) { showMenu('garage'); focusSel(sel); return; }
  box.outerHTML = perfHTML();
  const tabs = $('panel').querySelector('.gtabs'); if (tabs) { tabs.outerHTML = garageTabs(); bindTabs(); }
  const pl = $('panel').querySelector('.gplate'); if (pl) pl.outerHTML = plateHTML();
  const cr = $('panel').querySelector('.mcred'); if (cr) cr.innerHTML = coin + Math.round(profile.credits).toLocaleString('en-US');
  bindPerf();
  const el = $('panel').querySelector(sel);
  (el && !el.disabled ? el : $('buysp') || $('panel').querySelector('[data-gtab="perf"]')).focus();
}
function bindPerf() {
  $('panel').querySelectorAll('.perf [data-tune]').forEach(b => b.addEventListener('click', () => {
    if (tuneStat(carType, b.dataset.tune, +b.dataset.pdir)) menuTap(+b.dataset.pdir > 0 ? 'up' : 'down');
    refreshPerf('[data-tune="' + b.dataset.tune + '"][data-pdir="' + b.dataset.pdir + '"]');
  }));
  // phones have no hover: a tap on a row shows its note, another tap (or another row) puts it away
  const rows = [...$('panel').querySelectorAll('.pinfo')];
  rows.forEach(b => {
    b.addEventListener('click', () => { const was = b.classList.contains('open'); rows.forEach(r => r.classList.remove('open')); b.classList.toggle('open', !was); });
    b.addEventListener('blur', () => b.classList.remove('open'));
  });
  if ($('buysp')) $('buysp').addEventListener('click', () => {
    const price = spPrice(carType);
    if (profile.credits < price) { toast = 'Needs ' + money(price) + ' (you have ' + money(profile.credits) + ')'; toastTime = 2.5; return; }
    if (buySkillPoint(carType)) { toast = '+1 skill point for the ' + carType.name + ' (' + money(price) + ')'; toastTime = 2; menuTap('buy'); }
    refreshPerf('#buysp');
  });
}
// what each stat does, in Joshua's words (12-24): shown over its row on hover, a tap on phones, or keyboard / gamepad focus
const STAT_TIPS = {
  top: 'Improves top speed', accel: 'Improves acceleration', handle: 'Improves traction on corners', drift: 'Reduces speed loss and gains more Nitro on drift',
  nitro: 'Raises Nitro capacity and boost strength', brake: 'Improves braking power', offroad: 'Improves grip and acceleration on dirt, and reduces speed loss off the track'
};
// Performance section: buy skill points for this car and spend them on its stats
function perfHTML() {
  const c = carType, u = upOf(c), r = SKILL_PRICE[c.tier], price = spPrice(c), free = spFree(c);
  return '<div class="perf"><div class="perfhead"><span class="pi">PI <b>' + piOf(c.stats) + '</b>' + (piOf(c.stats) > TIER_RULES[c.tier].pi ? ' <small>(' + TIER_RULES[c.tier].pi + ' + ' + (piOf(c.stats) - TIER_RULES[c.tier].pi) + ')</small>' : '') + '</span>' +
    '<span class="sp">Skill points <b>' + free + '</b> free · ' + u.sp + ' / ' + r.max + ' bought</span></div>' +
    STAT_KEYS.map(([key, label]) => {
      const add = u.s[key] || 0, can = c.stats[key] < STAT_MAX && free >= PI_COST[key];
      return '<div class="prow"><button type="button" class="pinfo" aria-describedby="tip_' + key + '">' + statRow(c, key, label) + '</button>' +
        '<div class="ptip" id="tip_' + key + '" role="tooltip">' + STAT_TIPS[key] + '<b>Cost: ' + PI_COST[key] + ' SP</b></div><small>' + PI_COST[key] + ' SP</small>' +
        '<button type="button" class="pbtn" data-tune="' + key + '" data-pdir="-1"' + (add ? '' : ' disabled') + ' aria-label="Take back one ' + label + ' point">&minus;</button>' +
        '<button type="button" class="pbtn plus" data-tune="' + key + '" data-pdir="1"' + (can ? '' : ' disabled') + ' aria-label="Add one ' + label + ' point">+</button></div>';
    }).join('') +
    '<div class="pbuy">' + (price ? '<button type="button" class="mbtn small' + (profile.credits < price ? ' poor' : '') + '" id="buysp">BUY SKILL POINT · ' + (price < spFull(c) ? '<s>' + spFull(c).toLocaleString('en-US') + '</s> ' : '') + price.toLocaleString('en-US') + ' cr</button>' +
        (price < spFull(c) ? '<span class="lineinfo phalf">Half price: another Tier ' + c.tier + ' car already bought point ' + (upOf(c).sp + 1) + '.</span>' : '')
      : '<span class="lineinfo">All ' + r.max + ' skill points bought for this car.</span>') +
    '</div>' + garageProgress(c) + '</div>';
}
// chips in level order (free first), achievement looks last (Joshua 12-11)
// prestige looks come after those, and stay hidden until your first prestige
const sortKey = (kind, id) => presFor(kind, id) ? 2e3 + presFor(kind, id).need : achFor(kind, id) ? 1e3 : unlockLevel(kind, id);
const byLevel = (kind, ids) => ids.filter(id => !presFor(kind, id) || prestiged()).map((id, i) => [id, i]).sort((a, b) => {
  const la = sortKey(kind, a[0]), lb = sortKey(kind, b[0]);
  return la - lb || a[1] - b[1];
}).map(x => x[0]);
// Garage split (Joshua 12-12): two menus, Performance and Cosmetics, as big tabs under the top bar
// (cosmetics had grown too long to share one list). The car stays visible on the right, DONE sits bottom right.
let garageTab = 'look';                // 'cars', 'perf' or 'look'
const GARAGE_TABS = ['cars', 'perf', 'look'];
const garageScroll = {};               // each page keeps its scroll position while you tap around in it
// Cosmetics v2 (Joshua 12-12): big buttons, one per kind of look. Body holds the four colour-only parts
// (Chassis, Trim, Chrome, Windows). A page shows its colour bars (not Number decal, Nitro or
// Underglow) and its looks. Paint finishes sit under Chassis on the Body page (Joshua 12-24).
// Antennas (antennas.js) go between Rims and Number decal (Joshua 12-24). Inside a page BACK TO COSMETICS (top of the panel),
// the COSMETICS tab, Esc or gamepad B return to the buttons; DONE and the top left arrow leave the Garage (Joshua 12-24).
let garageSub = null, bodyPart = 'body';
const BODY_PARTS = [['body', 'Chassis'], ['trim', 'Trim'], ['chrome', 'Chrome'], ['glass', 'Windows']];
const COS_PAGES = [
  ['body', 'BODY', 'car', () => 'Colours and paint finish'],
  ['vinyl', 'VINYL', 'sticker', w => w.vinyl === 'none' && w.stripes !== 'none' ? stripeName(w.stripes) : VINYL_NAMES[w.vinyl]],
  ['rim', 'RIMS', 'rim', w => itemName('rim', w.rim)],
  ['spoiler', 'SPOILER', 'spoiler', w => itemName('spoiler', w.spoiler)],
  ['antenna', 'ANTENNAS', 'antenna', w => ANTENNAS[w.antenna].name],
  ['decal', 'NUMBER DECAL', 'decal', w => w.decal === 'none' ? 'None' : DECALS[w.decal] + ' #' + w.num],
  ['nitro', 'NITRO COLOUR', 'flame', w => NITRO_COLOURS[w.nitro].name],
  ['glow', 'UNDERGLOW', 'glow', w => UNDERGLOW[w.glow].name],
  ['speedo', 'SPEEDO', 'gauge', w => SPEEDOS[w.speedo].name],
  ['ach', 'ACHIEVEMENTS', 'medal', () => ACHIEVEMENTS.filter(a => profile.ach[a.id]).length + ' / ' + ACHIEVEMENTS.length + ' earned']
];
const pageNow = (id, now) => now(worn()) + (inCart(id === 'body' ? 'finish' : id) ? ' · in cart' : '');      // what the car wears, under each button and page title
// the part the colour bars paint on each page (Vinyl: the stripes or the vinyl, whichever is on the car or previewed)
const stripesOn = () => { const w = worn(); return w.vinyl === 'none' && w.stripes !== 'none'; };
const pagePart = () => garageSub === 'body' ? bodyPart : garageSub === 'vinyl' ? (stripesOn() ? 'stripe' : 'vinylc') : garageSub === 'rim' ? 'rims' : null;
const gkey = () => garageTab === 'look' && garageSub ? 'look:' + garageSub : garageTab;
// VIEW (Joshua 12-12): hides the menu and lets you turn the camera round the car (drag, pinch or wheel to zoom,
// gamepad sticks + triggers); BACK returns to the page you were on
let garageView = false;
const gview = { yaw: 0, pitch: 0.3, dist: 7, pts: new Map(), pinch: 0 };
function garageTabs() {
  const free = spFree(carType);
  const t = (id, icon, label, sub, badge) => '<button type="button" class="gtab' + (garageTab === id ? ' on' : '') + '" data-gtab="' + id + '" aria-pressed="' + (garageTab === id) + '">' +
    mi(icon) + '<span><b>' + label + '</b><small>' + sub + '</small></span>' + (badge ? '<em class="gbadge" title="Skill points to spend">' + badge + '</em>' : '') + '</button>';
  return '<div class="gtabs"><kbd class="gpadk">LB</kbd>' + t('cars', 'car', 'CARS', 'Pick &amp; buy') + t('perf', 'bolt', 'PERFORMANCE', 'PI ' + piOf(carType.stats) + ' · upgrades', free) +
    t('look', 'brush', 'COSMETICS', 'Paint &amp; looks') + '<kbd class="gpadk">RB</kbd></div>';
}
// the car's name, tier and PI over the car (Joshua 12-24); a car being previewed shows its own
function plateHTML() {
  const c = carPeek || carType;
  return '<div class="gplate"><div><b>' + c.makeName + ' ' + c.name + '</b><span class="mtier">TIER ' + c.tier + '</span><em>PI ' + piOf(c.stats) + '</em></div></div>';
}
function garageHTML() {
  if (garageView) return '<div class="gvhint">' + mi('rotate') + (touch.on ? 'Drag to look around · pinch to zoom' : 'Drag to look around · scroll to zoom') + '</div>' +
    '<div class="mgo"><button id="gvback" type="button" class="mbtn">' + mi('back') + 'BACK</button></div>';
  const page = garageTab === 'look' && garageSub;
  if (page && pagePart()) garagePart = pagePart();
  return topBar('garage', 'GARAGE') + garageTabs() + plateHTML() +
    '<div class="gpanel mpop"><div class="gbody"><div class="gcar">' + (page ? '<button id="gback" type="button" class="mbtn small">' + mi('back') + 'BACK TO COSMETICS</button>' : '') +
      '<small>' + levelText() + '</small></div>' +
      (garageTab === 'cars' ? carsHTML() : garageTab === 'perf' ? perfHTML() : lookHTML()) + '</div></div>' +
    '<div class="mgo"><button id="gviewbtn" class="mround big" type="button" aria-label="View: turn the camera round the car">' + mi('rotate') + '<span class="mtip">VIEW</span></button>' +
      '<button id="done" type="button" class="mbtn">' + (cart.length ? mi('cart') + 'CART (' + cartReady().length + ')' : mi('check') + 'DONE') + '</button></div>';
}
// switch tabs (tap, or LB / RB on a gamepad)
function garageTabTo(id) {
  if (menuStep !== 'garage' || buyAsk || cartOpen || garageView) return;
  if (id === garageTab) { if (id === 'look' && garageSub) closePage(); return; }   // COSMETICS again: back to its buttons
  endPeek(); garageTab = id; garageSub = null; garageScroll[gkey()] = 0;
  if (id === 'cars') menuMake = carType.make;
  showMenu('garage', false); focusSel('[data-gtab="' + id + '"]');
}
// Cars tab (Joshua 12-13: pick your car in the Garage; the home screen's CHANGE button is gone). Make logos,
// the shown car's stats, and that make's cars: tap one you own to drive it, tap a locked one to preview it
// in 3D, tap again (or BUY) to buy. Its own data-g* names: showMenu's data-car/data-make handlers open the car screen.
function carSprite(c) {
  const i = BUILT_CARS.indexOf(c);
  return '<span aria-hidden="true" class="carSprite" style="background-position:' + (i % 4 * 100 / 3) + '% ' + (Math.floor(i / 4) * 25) + '%"></span>';
}
// One spent skill point adds one PI, including stats that cost multiple points.
function garageProgress(c) {
  const next = BUILT_CARS.find(t => t.make === c.make && t.tier === c.tier + 1);
  const target = c === carType ? next : c;
  const row = t => {
    const now = piOf(t.stats), max = piOf(t.base) + SKILL_PRICE[t.tier].max;
    return '<div class="piLine"><span>T' + t.tier + ' · ' + t.name + '</span><i><u style="width:' + max + '%"></u><b style="width:' + now + '%"></b></i><strong>' + now + ' / ' + max + '</strong></div>';
  };
  return '<section class="tierPlan"><header>Performance index <small>Current / Max</small></header>' +
    row(carType) + (target ? row(target) : '') +
    (target && !owns(target) && c === carType ? '<p>' + target.name + ' · ' + money(carPrice(target)) + ' · ' + (canBuy(target).why || 'Ready to buy') + '</p>' : '') +
    '</section>';
}
function carsHTML() {
  const list = CAR_TYPES.filter(c => c.make === menuMake);
  const show = carPeek && carPeek.make === menuMake ? carPeek : carType.make === menuMake ? carType : list.find(owns) || list[0];
  const mk = MAKES.find(m => m.id === menuMake);
  let buy = '';
  if (!owns(show) && !show.soon) {
    const b = canBuy(show);
    buy = '<div class="mbuy"><span class="mprice">' + coin + priceHTML(show) + '</span>' +
      (b.ok ? '<button type="button" class="mbtn small" data-gbuy="' + show.id + '">BUY</button>' : '<span class="mwhy">' + mi('lock') + b.why + '</span>') + '</div>';
  }
  return '<div class="gcars"><div class="gmakes">' + MAKES.map(m => '<button type="button" class="mmake' + (m.id === menuMake ? ' on' : '') + '" data-gmake="' + m.id + '" aria-pressed="' + (m.id === menuMake) + '" aria-label="' + m.name + '">' +
      '<svg viewBox="0 0 260 150" aria-hidden="true"><use href="#logo-' + m.id + '"/></svg></button>').join('') + '</div>' +
    '<div class="gcarrow">' + list.map(c => {
      const own = owns(c), on = c === show;
      if (c.soon) return '<button type="button" class="mcc soon" disabled>' + c.name + '<small>coming soon</small></button>';
      return '<button type="button" class="mcc' + (on ? ' on' : '') + (own ? '' : ' lock') + '" ' + (own ? 'data-gcar="' : 'data-gpeek="') + c.id + '" aria-pressed="' + (c === carType) + '">' +
        (own ? '' : mi('lock', 'lk')) + (c === carType ? mi('check', 'lk ok') : '') + carSprite(c) + c.name + peekHint(c, own) +
        (own ? '' : '<span class="mprice' + (carDiscounted(c) ? ' disc' : '') + '">' + coin + carPrice(c).toLocaleString('en-US') + '</span>') + '</button>';
    }).join('') + '</div>' +
    garageProgress(show) + '<div class="gstats"><h3>' + show.name + '<span class="mtier">TIER ' + show.tier + '</span><span class="mtier mpi">PI ' + piOf(show.stats) + '</span>' +
      (show === carPeek ? '<span class="mtier mprev">PREVIEW</span>' : show === carType ? '<span class="mtier gdrive">DRIVING</span>' : '') + '</h3>' +
      '<p class="msub">' + (show.blurb || mk.blurb) + '</p>' +
      STAT_KEYS.map(([key, label]) => statRow(show, key, label)).join('') + buy + '</div></div>';
}
function bindCars() {
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  on('[data-gmake]', b => { switchMake(b.dataset.gmake); showMenu('garage'); focusSel('[data-gmake="' + menuMake + '"]'); });
  on('[data-gcar]', b => { peekCar(null); setCarType(CAR_TYPES.find(c => c.id === b.dataset.gcar)); rememberTier(carType); refreshBest(); menuTap('pick'); showMenu('garage'); focusSel('[data-gcar="' + carType.id + '"]'); });
  on('[data-gpeek]', b => {
    const c = CAR_TYPES.find(t => t.id === b.dataset.gpeek);
    if (c === carPeek && peekArmed) { askCar(c, '[data-gpeek="' + c.id + '"]'); return; }
    peekCar(c, true); showMenu('garage'); focusSel('[data-gpeek="' + c.id + '"]');
  });
  on('[data-gbuy]', b => askCar(CAR_TYPES.find(t => t.id === b.dataset.gbuy), '[data-gbuy]'));
}
function bindTabs() { $('panel').querySelectorAll('[data-gtab]').forEach(b => b.addEventListener('click', () => garageTabTo(b.dataset.gtab))); }
// into the Garage from the home tile (last tab you used) or the car screen (its Upgrade / Paint button)
function openGarage(from, tab) {
  garageFrom = from; if (tab) garageTab = tab;
  garageSub = null; garageView = false;
  for (const k in garageScroll) delete garageScroll[k];
  if (garageTab === 'cars') menuMake = carType.make;
  showMenu('garage'); focusSel(garageTab === 'cars' ? '[data-gcar].on, [data-gtab="cars"]' : garageTab === 'perf' ? '[data-gtab="perf"]' : '[data-gpage]');
}
function openPage(id) {
  endPeek(); garageSub = id; bodyPart = 'body';
  if (id === 'spoiler') studioAngle = null;     // turn a car that was dragged round back to show its tail
  garageScroll[gkey()] = 0;
  showMenu('garage', false); focusSel('.gbody [data-part], .gbody input, .gbody .chip, #gback');
}
function closePage() {
  const was = garageSub;
  endPeek(); garageSub = null;
  showMenu('garage', true); focusSel('[data-gpage="' + was + '"]');
}
function garageViewOn() {
  gview.yaw = studioPose.yaw; gview.pitch = studioPose.pitch; gview.dist = 7;
  gview.pts.clear(); garageView = true;
  showMenu('garage', false); focusSel('#gvback');
}
function garageViewOff() { garageView = false; showMenu('garage', true); focusSel('#gviewbtn'); }
const inGarageView = () => garageView && state === 'menu' && menuStep === 'garage';
window.addEventListener('pointerdown', e => { if (inGarageView() && !(e.target.closest && e.target.closest('button'))) { gview.pts.set(e.pointerId, [e.clientX, e.clientY]); gview.pinch = 0; } });
window.addEventListener('pointermove', e => {
  if (!inGarageView() || !gview.pts.has(e.pointerId)) return;
  const [ox, oy] = gview.pts.get(e.pointerId);
  gview.pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (gview.pts.size >= 2) {           // two fingers: pinch zoom
    const [a, b] = [...gview.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (gview.pinch) gview.dist = clamp(gview.dist * gview.pinch / d, 3.5, 14);
    gview.pinch = d; return;
  }
  gview.yaw -= (e.clientX - ox) * 0.008;
  gview.pitch = clamp(gview.pitch + (e.clientY - oy) * 0.006, 0.03, 1.35);
});
['pointerup', 'pointercancel'].forEach(ev => window.addEventListener(ev, e => { gview.pts.delete(e.pointerId); gview.pinch = 0; }));
window.addEventListener('wheel', e => { if (inGarageView()) gview.dist = clamp(gview.dist * (1 + e.deltaY * 0.001), 3.5, 14); }, { passive: true });
// the colour bars for the page's part (a Hue slider for full-colour vinyls)
function barsHTML() {
  const [h, sat, l] = hexToHSL(partColour(garagePart));
  const factory = garagePart !== 'body' && custom[garagePart] != null;
  return fixedVinyl() ? '<div class="bars"><label><span>Hue</span><input type="range" id="c_vh" min="0" max="359" value="' + (custom.vhue || 0) + '" class="cbar hue" aria-label="Vinyl hue"></label>' +
      '<button type="button" class="ghost small" id="vhreset"' + (custom.vhue ? '' : ' disabled') + '>Original colours</button><span class="lineinfo">' + VINYL_NAMES[worn().vinyl] + ' is full colour: slide to shift all its colours.</span></div>' :
    '<div class="bars">' +
      '<label><span>Colour</span><input type="range" id="c_h" min="0" max="360" value="' + Math.round(h) + '" class="cbar hue" aria-label="Colour"></label>' +
      '<label><span>Vivid</span><input type="range" id="c_s" min="0" max="100" value="' + Math.round(sat * 100) + '" class="cbar" aria-label="Vividness"></label>' +
      '<label><span>Shade</span><input type="range" id="c_l" min="0" max="100" value="' + Math.round(l * 100) + '" class="cbar" aria-label="Shade, dark to light"></label>' +
      (garagePart === 'body' ? '' : '<button type="button" class="ghost small" id="factory"' + (factory ? '' : ' disabled') + '>Factory colour</button>') +
    '</div>';
}
// every option shows a picture of the look (look-pics.js)
// (second: more options, put after the first one)
const chipsOf = (kind, ids, label, second = '') => '<div class="looks">' + byLevel(kind, ids).map((id, i) => lockedChip(kind, id, kind, label(id)) + (i ? '' : second)).join('') + '</div>';
const colourThen = looks => '<div class="label">Colour</div>' + barsHTML() + '<div class="label">Styles</div>' + looks;
function pageHTML(id) {
  if (id === 'body') return '<div class="gparts">' + BODY_PARTS.map(([k, label]) => '<button type="button" class="chip look' + (k === bodyPart ? ' on' : '') + '" data-part="' + k + '" aria-pressed="' + (k === bodyPart) + '">' +
      lookSlot('part:' + k) + '<span>' + label + '</span></button>').join('') + '</div>' + barsHTML() +
      (bodyPart === 'body' ? '<div class="label finishes">Paint finish</div>' + chipsOf('finish', Object.keys(FINISHES), k => FINISHES[k].name) : '');
  if (id === 'vinyl') return colourThen(chipsOf('vinyl', Object.keys(VINYL_NAMES), k => VINYL_NAMES[k] + (VINYLS[k] && VINYLS[k].fixed ? ' &#127912;' : ''),
    Object.keys(STRIPES).filter(k => k !== 'none').map(k => lockedChip('stripes', k, 'stripes', stripeName(k))).join('')));
  if (id === 'rim') return colourThen(chipsOf('rim', Object.keys(RIM_STYLES), k => itemName('rim', k)));
  if (id === 'antenna') return '<p class="lineinfo">Antennas sway as you drive.</p>' + chipsOf('antenna', antIds(), k => ANTENNAS[k].name);
  if (id === 'spoiler') return chipsOf('spoiler', Object.keys(SPOILERS).filter(k => k !== 'none' || hasStockSpoiler(carType.id)), k => itemName('spoiler', k));
  if (id === 'decal') return chipsOf('decal', Object.keys(DECALS), k => DECALS[k]) +
      '<label class="num">No. <input type="number" id="c_num" min="1" max="' + maxNum() + '" value="' + custom.num + '" aria-label="Car number"> <small>up to ' + maxNum() + ' (your level)</small></label>';
  if (id === 'nitro') return '<p class="lineinfo">Your car is boosting so you can see the flame. Tap a colour to try it.</p>' + chipsOf('nitro', Object.keys(NITRO_COLOURS), k => NITRO_COLOURS[k].name);
  if (id === 'glow') return chipsOf('glow', Object.keys(UNDERGLOW), k => UNDERGLOW[k].name);
  if (id === 'speedo') return '<p class="lineinfo">Your speedometer in races: speed, revs and nitro.</p>' + speedoSlot() + chipsOf('speedo', Object.keys(SPEEDOS), k => SPEEDOS[k].name);
  return '<div class="achlist">' + ACHIEVEMENTS.map(a => { const [d, t] = achProgress(a), done = !!profile.ach[a.id];
    return '<button type="button" class="ach' + (done ? ' done' : '') + '" data-achgo="' + a.kind + ':' + a.item + '">' + lookSlot(a.kind + ':' + a.item) + '<b>' + (done ? '&#9733; ' : '') + a.name + '</b><span>' + a.desc + '</span><em>' + itemName(a.kind, a.item) + ' ' + KIND_NAMES[a.kind] +
      (done ? ' · earned' : ' · ' + d + ' / ' + t) + '</em><s><u style="width:' + Math.round(100 * Math.min(1, d / Math.max(1, t))) + '%"></u></s></button>'; }).join('') + '</div>';
}
// an achievement card opens its look's page and puts the look on the car (Joshua 12-12)
const KIND_PAGE = { vinyl: 'vinyl', finish: 'body', glow: 'glow', decal: 'decal', stripes: 'vinyl', rim: 'rim', spoiler: 'spoiler', nitro: 'nitro', antenna: 'antenna', speedo: 'speedo' };
function achGo(key) {
  const i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1), page = KIND_PAGE[kind];
  if (!page) return;
  openPage(page);
  if (hasCos(kind, id)) { if (!wears(kind, id) || inCart(kind)) { cartDrop(kind); setCustom(wearing(kind, id)); showMenu('garage'); } }
  else { garagePeek = key; cartAdd(key); showMenu('garage'); }
  const el = $('panel').querySelector('[data-' + kind + '="' + id + '"]');
  if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); }
}
function lookHTML() {
  if (!garageSub) return '<div class="ggrid">' + COS_PAGES.map(([id, label, icon, now]) => '<button type="button" class="gtile" data-gpage="' + id + '">' + mi(icon) + '<b>' + label + '</b><small>' + pageNow(id, now) + '</small></button>').join('') + '</div>' +
    '<p class="lineinfo ghint">Tap any look to try it on: it goes in your cart, so you can put a whole style together and pay once. Tap it again to buy just that one. Race to earn XP: driver levels open new looks. Every 10 credits earned also gives you 1 cosmetic voucher (CV). &#9733; looks are earned through achievements. Looks are saved per car.</p>';
  const [id, label, icon, now] = COS_PAGES.find(x => x[0] === garageSub);
  return '<div class="gpagehead">' + mi(icon) + '<b>' + label + '</b><small>' + pageNow(id, now) + '</small></div>' + pageHTML(id);
}
// the Vinyl part, when the vinyl is one of the full-colour ones, gets a single Hue slider instead
const fixedVinyl = () => { const v = VINYLS[worn().vinyl]; return garagePart === 'vinylc' && v && v.fixed; };
function paintBars() {
  if (!$('c_h')) return;
  const h = +$('c_h').value, sat = $('c_s').value / 100, l = $('c_l').value / 100;
  $('c_s').style.background = 'linear-gradient(90deg,' + hexCss(hslToHex(h, 0, l)) + ',' + hexCss(hslToHex(h, 1, l)) + ')';
  $('c_l').style.background = 'linear-gradient(90deg,#000,' + hexCss(hslToHex(h, sat, 0.5)) + ',#fff)';
}
let nitroPreview = 0;
// buy one look now, through the confirm card; the rest of the cart stays
function buyLook(kind, id, after) {
  const sel = '[data-' + kind + '="' + id + '"]', b = peekBuy(kind, id), redo = () => { showMenu('garage'); focusSel(sel); };
  if (!b.ok) { toast = b.why; toastTime = 2.5; menuTap('no'); redo(); return; }
  askBuy(itemName(kind, id), KIND_NAMES[kind].replace(/^./, ch => ch.toUpperCase()), b.price, () => {
    if (hasCos(kind, id) || profile.cv < b.price) return;
    profile.cv -= b.price; profile.cos.push(kind + ':' + id); saveProfile();
    garagePeek = null; cartDrop(kind); setCustom(wearing(kind, id)); if (after) after(); redo();
  }, () => focusSel(sel), true);
}
function setupGarage() {
  bindTabs(); bindCars(); mountSpeedo();
  const gb = $('panel').querySelector('.gbody'), key = gkey();
  if (gb) { gb.scrollTop = garageScroll[key] || 0; gb.addEventListener('scroll', () => { garageScroll[key] = gb.scrollTop; }, { passive: true }); }
  cart = cart.filter(k => !hasCos(...keyParts(k)));          // earned or bought meanwhile
  if (cart.length) wearLooks();                              // also on a car just picked
  peekTag(garageView ? '' : peekBanner());
  const label = document.querySelector('body > .gpeek.buy');
  if (label) label.addEventListener('click', () => buyLook(...keyParts(garagePeek)));
  paintBars();
  const onBar = () => {
    const hex = hslToHex(+$('c_h').value, $('c_s').value / 100, $('c_l').value / 100);
    setCustom({ [garagePart]: hex });
    paintBars();
    if ($('factory')) $('factory').disabled = false;
  };
  if ($('c_h')) for (const id of ['c_h', 'c_s', 'c_l']) $(id).addEventListener('input', onBar);
  if ($('c_vh')) {
    $('c_vh').addEventListener('input', e => { setCustom({ vhue: +e.target.value }); $('vhreset').disabled = !+e.target.value; });
    $('vhreset').addEventListener('click', () => { setCustom({ vhue: 0 }); showMenu('garage'); focusSel('#c_vh'); });
  }
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  const redo = sel => { showMenu('garage'); focusSel(sel); };
  on('[data-part]', b => { endPeek(); bodyPart = garagePart = b.dataset.part; redo('[data-part="' + garagePart + '"]'); });
  on('[data-gpage]', b => openPage(b.dataset.gpage));
  on('[data-achgo]', b => achGo(b.dataset.achgo));
  on('#gback', closePage);
  on('#gviewbtn', garageViewOn);
  on('#gvback', garageViewOff);
  on('#factory', () => { setCustom({ [garagePart]: null }); redo('[data-part="' + garagePart + '"]'); });
  // a look you have: wear it. A look you don't have: the first tap puts it on the car and in the cart,
  // the second buys and wears it (only with the level and the vouchers; locked looks stay a preview).
  const pick = (kind, id, after) => {
    const sel = '[data-' + kind + '="' + id + '"]', key = kind + ':' + id;
    if (!hasCos(kind, id)) {
      if (garagePeek !== key) { garagePeek = key; cartAdd(key); if (after) after(); redo(sel); return; }
      buyLook(kind, id, after);
      return;
    }
    garagePeek = null; cartDrop(kind);
    setCustom(wearing(kind, id)); if (after) after(); redo(sel);
  };
  on('[data-stripes]', b => pick('stripes', b.dataset.stripes));
  on('[data-vinyl]', b => pick('vinyl', b.dataset.vinyl));
  on('[data-finish]', b => pick('finish', b.dataset.finish));
  on('[data-rim]', b => pick('rim', b.dataset.rim));
  on('[data-antenna]', b => { pick('antenna', b.dataset.antenna); flickAntenna(player.model); });
  on('[data-spoiler]', b => pick('spoiler', b.dataset.spoiler));
  on('[data-decal]', b => pick('decal', b.dataset.decal));
  on('[data-glow]', b => pick('glow', b.dataset.glow));
  on('[data-nitro]', b => pick('nitro', b.dataset.nitro, () => { nitroPreview = 2.5; }));
  on('[data-speedo]', b => pick('speedo', b.dataset.speedo));
  bindPerf();
  if ($('c_num')) $('c_num').addEventListener('change', e => { const n = Math.max(1, Math.min(maxNum(), Math.round(+e.target.value) || 1)); e.target.value = n; setCustom({ num: n }); });
}

function focusSel(sel) { const el = $('panel').querySelector(sel); if (el) el.focus(); }

// Download every recorded line as one JSON file, ready to be built into a later version.
function exportLines() {
  const out = { game: 'Sunset Circuit 2', format: 2, exported: new Date().toISOString(),
                note: 'offset = metres from the centre line (+ is left), speed = m/s, one value per track sample. Inputs in percent, negative steering left. Events mark handbrake and slide changes in ms from lap start. One fastest clean lap per layout.', tracks: {} };
  for (const def of ALL_TRACKS) {
    const l = savedLine(def);
    if (l && l.m === 'test') {
      // Keep the format-2 marker for older game builds.
      out.tracks[def.id] = { name: def.name, samples: def.data.n, metresPerSample: +def.data.seg.toFixed(4),
        gridSample: l.gridSample, lapTime: l.t, offset: l.d, speed: l.v, normalized: !!l.s, drift: !!l.drift, inputs: exportTestInputs(l), runners: [] };
      continue;
    }
    if (l) out.tracks[def.id] = { name: def.name, samples: def.data.n, metresPerSample: +def.data.seg.toFixed(4), lapTime: +l.t.toFixed(3), offset: l.d, speed: l.v };
  }
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sunset-circuit-lines.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Load a file made by "Save my lines" (for example on another computer).
function importLines() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json';
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    file.text().then(text => {
      let loaded = 0;
      const data = JSON.parse(text);
      for (const def of ALL_TRACKS) {
        const t = data.tracks && data.tracks[def.id];
        const valid = r => r && Number.isFinite(r.lapTime) && r.lapTime > 0 &&
          [r.offset, r.speed].every(a => Array.isArray(a) && a.length === def.data.n && a.every(Number.isFinite));
        if (!valid(t)) continue;
        if (Array.isArray(t.runners)) {
          const r = [t, ...t.runners.slice(0, 3)].filter(valid).sort((a, b) => a.lapTime - b.lapTime)[0];
          if (saveTestLap(def, { gridSample: r.gridSample, t: r.lapTime, d: r.offset, v: r.speed, m: 'test', s: +!!r.normalized,
              drift: r.drift === true, ...importTestInputs(r.inputs, def.data.n) })) loaded++;
        } else {
          store.set('line-' + def.id, JSON.stringify({ t: t.lapTime, d: t.offset, v: t.speed }));
          loaded++;
        }
      }
      buildRacingLine(); showMenu();
      toast = loaded ? 'Loaded lines for ' + loaded + (loaded === 1 ? ' track' : ' tracks') : 'No lines in that file fit these tracks';
      toastTime = 3;
    }).catch(() => { toast = 'That file could not be read'; toastTime = 3; });
  });
  input.click();
}

// Use unpaused race time and the furthest sample reached. Backing up or
// resetting to the same spot cannot repeatedly refresh the countdown.
const IDLE_LIMIT = 45, IDLE_WARNING = 15;
let furthestProgress = 0, lastProgressTime = 0;
function idleSecondsLeft() {
  if (mode !== 'race' || state !== 'race') return Infinity;
  return Math.ceil(IDLE_LIMIT - (raceTime - lastProgressTime));
}
function checkRaceProgress() {
  if (mode !== 'race' || state !== 'race' || paused) return;
  if (player.prog > furthestProgress) {
    furthestProgress = player.prog;
    lastProgressTime = raceTime;
  } else if (idleSecondsLeft() <= 0) {
    musicFinish(false);
    menuMusic(true);
    finishRace(true);
  }
}
function startRace(keepGrid = false) {
  applyLighter(); resetPace();
  LAPS = rolling() ? Infinity : raceLaps(TRACK);
  checkSingleDay(true);
  player.trialCr = 0; player.trialLaps = 0; player.trialUp = { before: { level: profile.level, xp: profile.xp, credits: profile.credits, cv: profile.cv }, unlocked: [], ach: [], miles: [] }; player.bestGhost = null; player.medalBefore = trialMedal(); player.openBefore = openLayouts(); ghostRec = null;
  $('laps').textContent = LAPS === Infinity ? '' : ' / ' + LAPS;
  if (cupOn) cupGrid(); else if (!keepGrid) shuffleField();
  chooseField();
  gridReset();
  resetSplits();
  furthestProgress = player.prog; lastProgressTime = 0; raceNotes = {};
  startRecording();
  player.laps = [];
  player.newLine = false;
  player.aiLaps = [];
  $('panel').onclick = null;
  raceLineShow = raceLineOn();
  startCoach();
  state = 'countdown'; countdown = 3.2; raceTime = 0; paused = false; lastBeep = 0;
  // Rolling starts keep the driver's view. Preserve the music cue at GO.
  startShow();
  musicLeadIn(intro + countdown);          // recorded songs fade in so the chorus hits on GO
  $('flash').textContent = ''; flashTime = 0;
  $('panel').classList.add('hidden');
  document.body.classList.remove('inmenu');
  ghostSetup();                            // Time Trial: the leaderboard ghost picked on the setup screen (if any)
  snapCamera();
}

function backToTrack() {
  const i = player.idx;
  player.x = PX[i]; player.z = PZ[i]; player.y = H[i];
  player.heading = Math.atan2(TX[i], TZ[i]);
  player.gear = 0; player.shiftLeft = 0;
  player.vx = player.vz = 0;
  if (player.rec && player.rec.clean && mode !== 'race' && player.timing) { toast = 'Lap invalid: track reset used'; toastTime = 2.5; }
  if (player.rec) player.rec.clean = false;      // this lap won't count
}

// leaving from the pause menu: an endless Time Trial ends on its results screen.
function quitRace() {
  if (mode !== 'test') menuMusic(true);
  if (mode === 'trial' && state === 'race' && player.laps && player.laps.length) { paused = false; finishRace(); }
  else showMenu();
}
function finishRace(timedOut = false) {
  state = 'finished'; resultStep = 0; $('panel').onclick = null;
  const lines = testMode ? ' <button id="export" class="ghost" type="button">Save my lines (.json)</button>' : '', again = endButtons(null, true) + lines;
  const learnt = player.newLine ? '<p class="lineinfo">The rivals learned a new racing line from you.</p>' : '';
  $('panel').className = '';
  if (timedOut) {
    // Leave finish unset. A DNF earns no rewards or career results.
    $('panel').innerHTML = '<h1>Did not finish</h1><p>No forward progress for ' + IDLE_LIMIT + ' seconds.</p>' + (cupOn ? '<p>Your cup is paused. Finish this race to advance.</p>' : '') + again;
  } else if (sunsetDuel) {
    const rival = cars[0];
    if (sunsetDuel.apex && standings()[0] === player) { profile.stats.apex[folderOf(TRACK)] = 1; saveProfile(); }
    $('panel').innerHTML = '<h1>' + (standings()[0] === player ? 'You win!' : 'Apex wins') + '</h1>' +
      '<p class="lineinfo">Apex duel · Best laps</p><p>You ' + fmt(player.best) + ' &nbsp; · &nbsp; Apex ' + fmt(rival.best) + '</p>' + recordNote() + again;
  } else if (mode === 'trial') {
    const okLaps = player.laps.filter(l => l.clean), best = okLaps.length ? Math.min(...okLaps.map(l => l.t)) : null;
    const rows = player.laps.map((l, i) => '<tr' + (l.t === best ? ' class="me"' : '') + '><td>Lap ' + (i + 1) + '</td><td>' +
      (l.clean ? '' : testMode ? 'test mode' : 'reset used')  + '</td><td>' + fmt(l.t) + '</td></tr>').join('');
    const cr = player.trialCr || 0;
    $('panel').innerHTML = '<h1>Time trial done</h1>' +
      '<p class="lineinfo"><b>' + player.laps.length + ' lap' + (player.laps.length === 1 ? '' : 's') + ' · +' + cr.toLocaleString('en-US') + ' cr · +' + Math.round(cr / 5).toLocaleString('en-US') + ' XP</b> &nbsp;·&nbsp; ' + levelText() + ' &nbsp;·&nbsp; Bank ' + profile.credits.toLocaleString('en-US') + ' cr</p>' +
      '<p>' + TRACK.name + ' &nbsp;·&nbsp; best lap ' + fmt(best) +
      ' &nbsp;·&nbsp; your record ' + fmt(bestLap) + ' (' + carType.makeName + ' ' + carType.name + ', ' + difficulty + ')</p>' +
      medalResults(player.medalBefore) + (newLayoutsHTML(newLayouts(player.openBefore)) || clearHint()) + '<div class="results"><table>' + rows + '</table></div><div id="lbres"></div>' +
      '<button id="cont" type="button">Continue</button>' + lines;
    // online leaderboard: post the best counted lap (no R reset) of this run, then show the board
    const board = lbBoard();
    lbSubmit({ board, lap: best, car: carType.name, cid: carType.id, look: lbLookOut(custom), ghost: player.bestGhost?.lap === best ? player.bestGhost?.g : null }).catch(() => 'offline')
      .then(st => lbFill($('lbres'), board, 'Online leaderboard · ' + difficulty, st));
  } else {
    const order = standings();
    const place = order.indexOf(player) + 1;
    const opened = openLayouts();
    const unlockCandidate = difficulty === 'Hard' && place === 1 && !apexUnlocked(TRACK);
    const before = { level: profile.level, xp: profile.xp, credits: profile.credits, cv: profile.cv };
    const bk = TRACK.id + '|' + difficulty; if (!(profile.stats.best[bk] <= place)) profile.stats.best[bk] = place;   // track medals (championship races count too)
    const won = newLayouts(opened);
    const first = payFirstClears([TRACK]), daily = payDaily(place);             // first clears pay credits only, no XP
    const r = raceReward(place, player.startSlot, difficulty, LAPS * TRACK_LEN), cup = cupOn ? cupScore(order) : null;
    if (cup) { r.cup = cup.bonus; r.total += cup.bonus; }
    const welcome = guideOn() && !profile.replay ? FIRST_RACE_BONUS : 0;       // new player guide (menus/guide.js)
    r.total += daily + welcome;
    const up = earn(r.total);
    const st = profile.stats, tid = TRACK.id;
    st.races++; st.overtakes += Math.max(0, player.startSlot - place);
    if (place === 1) st.wins++;
    if (place <= 3) st.podiums++;
    st.byTrack[tid] = (st.byTrack[tid] || 0) + 1; st.byCar[carType.id] = (st.byCar[carType.id] || 0) + 1;
    if (difficulty === 'Hard' && place === 1) { st.hardWins[tid] = (st.hardWins[tid] || 0) + 1; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); }
    else if (difficulty === 'Hard') st.streak = 0;
    noteRace(place, order);
    guideRaced();
    if (cup) missionCup();
    saveProfile();
    const newAch = checkAch(), newMiles = checkMiles(), newTitles = checkTitles();
    const passed = Math.max(0, player.startSlot - place), rows = payRows([['Race distance', r.km.toFixed(1) + ' km', r.finish, true], ['Finished ' + ordinal(place), difficulty, r.bonus, true],
      [passed + (passed === 1 ? ' place gained' : ' places gained'), '', r.overtakes, true], ['Championship podium', cup ? cup.cup.name : '', r.cup, true], ['First race bonus', 'Welcome!', welcome, true], ['First clear bonus', TRACK.name, first, false], ['Daily race podium', ordinal(place) + ' place', daily, true]], newMiles);
    const pay = () => showRewards('Race rewards', rows, before, up, newAch, cup, newTitles);
    if (cup) { showPlacement(order, place, () => cupStandings(cup, pay), unlockCandidate && apexUnlocked(TRACK),
      '<p class="lineinfo"><b>+' + cup.me.gain + ' point' + (cup.me.gain > 1 ? 's' : '') + '</b></p>' + recordNote() + newLayoutsHTML(won)); startFinishShow(order, place); return; }
    showPlacement(order, place, pay, unlockCandidate && apexUnlocked(TRACK),
      recordNote() + (newLayoutsHTML(won) || (place > 3 ? dailyHint() || clearHint() : '')));
    startFinishShow(order, place);
    return;
  }
  if ($('export')) $('export').addEventListener('click', exportLines);
  if (mode === 'trial' && !sunsetDuel) {               // Time Trial has no finish line to cross: straight to the podium
    const { before, unlocked, ach, miles } = player.trialUp, n = player.trialLaps;
    resultStep = 1;
    resultNext = () => { resultNext = null; showRewards('Time Trial rewards', payRows([['Laps completed', n + (n === 1 ? ' lap' : ' laps'), player.trialCr, true]], miles), before, { unlocked }, ach, null, checkTitles()); };
    $('cont').addEventListener('click', () => resultNext?.());
    offerLighter($('cont'));
    startPodium(0);
    return;
  }
  bindEndButtons(null);
  if (timedOut) { startPodium(0, true); return; }
  if (sunsetDuel) { const order = standings(); startFinishShow(order, order.indexOf(player) + 1); }
}

