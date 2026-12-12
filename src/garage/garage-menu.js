// ---------------------------------------------------------------- garage menu
let garageFrom = 'title', garagePart = 'body';
const GARAGE_PARTS = [['body', 'Body'], ['vinylc', 'Vinyl'], ['stripe', 'Stripes'], ['trim', 'Trim'], ['chrome', 'Chrome'], ['rims', 'Rims'], ['glass', 'Windows']];
function profileStrip() {
  const need = xpToNext(profile.level);
  return '<div class="profile"><span><b>Driver level ' + profile.level + starsHTML() + '</b> · ' + profile.xp.toLocaleString('en-US') + ' / ' + need.toLocaleString('en-US') + ' XP</span>' +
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
// Preview before buying (Joshua 12-12): tapping a look you don't have puts it on the car as a preview (never
// saved); tapping it again buys it, if you have the level and the credits. Leaving the Garage, opening
// another section or picking anything else puts your own looks back.
let garagePeek = null;                 // 'kind:id' of the look being previewed
const peekParts = () => { if (!garagePeek) return null; const i = garagePeek.indexOf(':'); return [garagePeek.slice(0, i), garagePeek.slice(i + 1)]; };
function wearLooks() { const p = peekParts(); applyCustom(player.model, p ? Object.assign({}, custom, { [p[0]]: p[1] }) : custom); }
function endPeek() { peekTag(); if (!garagePeek) return; garagePeek = null; applyCustom(player.model, custom); }
// the label sits on the page (not in the menu panel) so it floats over the car
function peekTag(html) { const old = document.querySelector('body > .gpeek'); if (old) old.remove(); if (html) document.body.insertAdjacentHTML('beforeend', html); }
// can a second tap buy this look? ok + price, or why not
function peekBuy(kind, id) {
  const lv = unlockLevel(kind, id), a = achFor(kind, id), pr = presFor(kind, id);
  if (a) return { ok: false, why: 'Achievement look: ' + a.desc };
  if (pr) return { ok: false, why: 'Prestige look: reach prestige ' + pr.need };
  if (unlockLv() < lv) return { ok: false, why: 'Unlocks at driver level ' + lv };
  const price = cosPrice(lv);
  if (profile.credits < price) return { ok: false, poor: true, price, why: 'Need ' + money(price - profile.credits) + ' more' };
  return { ok: true, price };
}
// Purchase confirm (Joshua 12-12, like a mobile game): the second tap on something you can afford opens
// this card in front of a blurred screen, with your credits now and after. Cancel, Esc, gamepad B or a
// tap outside the card closes it and nothing is bought. Only shown when you have the credits.
let buyAsk = null;                     // { yes, back } while the card is open
function askBuy(name, kind, price, yes, back) {
  closeBuy();
  const c = '<i class="mcoin" aria-hidden="true">c</i>', n = v => v.toLocaleString('en-US');
  document.body.insertAdjacentHTML('beforeend', '<div id="buyask" class="buyask"><div class="bacard" role="dialog" aria-modal="true" aria-labelledby="baname">' +
    '<div class="bahead">CONFIRM PURCHASE</div><h2 id="baname">' + name + '</h2><p class="basub">' + kind + '</p>' +
    '<div class="barows"><div><span>Your credits</span><b>' + c + n(profile.credits) + '</b></div>' +
      '<div><span>Price</span><b class="neg">&minus; ' + n(price) + '</b></div>' +
      '<div class="bal"><span>After purchase</span><b>' + c + n(profile.credits - price) + '</b></div></div>' +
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
  beep(988, 0.07); setTimeout(() => beep(1480, 0.12), 110);
  setTimeout(() => { const el = $('buyok'); if (el) el.remove(); }, 1700);
}
// the label over the car while previewing
function peekBanner() {
  const p = peekParts();
  if (!p) return '';
  const b = peekBuy(p[0], p[1]);
  return '<div class="gpeek' + (b.ok ? '' : ' no') + '"><b>PREVIEW</b><span>' + itemName(p[0], p[1]) + ' ' + KIND_NAMES[p[0]] + '</span><em>' +
    (b.ok ? 'Tap it again to buy · ' + money(b.price) : b.why + (b.poor ? ' · costs ' + money(b.price) : '')) + '</em></div>';
}
function lockedChip(kind, id, attr, label, swatch) {
  const lv = unlockLevel(kind, id), on = custom[kind] === id, have = hasCos(kind, id), a = achFor(kind, id), peek = !have && garagePeek === kind + ':' + id;
  let cls = '', tip = '', tag = '';
  if (peek) {
    const b = peekBuy(kind, id);
    cls = ' peek' + (b.ok ? '' : ' poor'); tip = b.ok ? 'Tap again to buy for ' + money(b.price) : b.why;
    tag = ' <small>' + (b.ok ? 'Tap again: ' + b.price.toLocaleString('en-US') + ' cr' : b.poor ? 'Need ' + (b.price - profile.credits).toLocaleString('en-US') + ' more' : 'Preview') + '</small>';
  } else if (!have) {
    if (a) { const [d, t] = achProgress(a); cls = ' lockedchip achchip'; tip = a.name + ': ' + a.desc + ' (' + d + '/' + t + ')'; tag = ' <small>&#9733; ' + d + '/' + t + '</small>'; }
    else if (presFor(kind, id)) { const pr = presFor(kind, id); cls = ' lockedchip achchip'; tip = 'Prestige ' + pr.need + ' look'; tag = ' <small>&#9733;' + pr.need + '</small>'; }
    else if (unlockLv() < lv) { cls = ' lockedchip'; tip = 'Unlocks at driver level ' + lv; tag = ' <small>Lv ' + lv + '</small>'; }
    else {
      const price = cosPrice(lv);
      cls = ' buychip' + (profile.credits < price ? ' poor' : '');
      tip = 'Tap to preview, ' + money(price);
      tag = ' <small>' + price.toLocaleString('en-US') + ' cr</small>';
    }
  } else if (a || presFor(kind, id)) tag = ' <small>&#9733;</small>';
  return '<button type="button" class="chip' + (on && !garagePeek ? ' on' : '') + cls + '" data-' + attr + '="' + id + '"' + (tip ? ' title="' + tip + '"' : '') + ' aria-pressed="' + on + '">' +
    (swatch ? '<i class="dot" style="background:' + swatch + '"></i>' : '') + label + tag + '</button>';
}
// a stat bar: factory part in blue, upgrades in green (Joshua 12-11)
function statRow(c, key, label) {
  const b = c.base[key], v = c.stats[key];
  return '<div class="mst"><span>' + label + '</span><s><u style="width:' + b * 10 + '%"></u>' + (v > b ? '<i style="width:' + (v - b) * 10 + '%"></i>' : '') + '</s><em' + (v > b ? ' class="up"' : '') + '>' + v + '</em></div>';
}
const perfHead = () => 'PI ' + piOf(carType.stats) + (spFree(carType) ? ' · ' + spFree(carType) + ' SP free' : '');
// buying or spending a point redraws only the Performance box (Joshua 12-12: no full-screen refresh, scroll stays put)
function refreshPerf(sel) {
  const box = $('panel').querySelector('.perf');
  if (!box) { showMenu('garage'); focusSel(sel); return; }
  box.outerHTML = perfHTML();
  const h = $('panel').querySelector('[data-sec="perf"] span'); if (h) h.textContent = perfHead();
  const cr = $('panel').querySelector('.profile .credits'); if (cr) cr.textContent = money(profile.credits);
  bindPerf();
  const el = $('panel').querySelector(sel);
  (el && !el.disabled ? el : $('buysp') || $('panel').querySelector('[data-sec="perf"]')).focus();
}
function bindPerf() {
  $('panel').querySelectorAll('.perf [data-tune]').forEach(b => b.addEventListener('click', () => {
    if (tuneStat(carType, b.dataset.tune, +b.dataset.dir)) beep(+b.dataset.dir > 0 ? 1100 : 700, 0.05);
    refreshPerf('[data-tune="' + b.dataset.tune + '"][data-dir="' + b.dataset.dir + '"]');
  }));
  if ($('buysp')) $('buysp').addEventListener('click', () => {
    const price = spPrice(carType);
    if (profile.credits < price) { toast = 'Needs ' + money(price) + ' (you have ' + money(profile.credits) + ')'; toastTime = 2.5; return; }
    if (buySkillPoint(carType)) { toast = '+1 skill point for the ' + carType.name + ' (' + money(price) + ')'; toastTime = 2; beep(1320, 0.08); }
    refreshPerf('#buysp');
  });
}
// Performance section: buy skill points for this car and spend them on its stats
function perfHTML() {
  const c = carType, u = upOf(c), r = SKILL_PRICE[c.tier], price = spPrice(c), free = spFree(c);
  return '<div class="perf"><div class="perfhead"><span class="pi">PI <b>' + piOf(c.stats) + '</b>' + (piOf(c.stats) > TIER_RULES[c.tier].pi ? ' <small>(' + TIER_RULES[c.tier].pi + ' + ' + (piOf(c.stats) - TIER_RULES[c.tier].pi) + ')</small>' : '') + '</span>' +
    '<span class="sp">Skill points <b>' + free + '</b> free · ' + u.sp + ' / ' + r.max + ' bought</span></div>' +
    STAT_KEYS.map(([key, label]) => {
      const add = u.s[key] || 0, can = c.stats[key] < STAT_MAX && free >= PI_COST[key];
      return '<div class="prow">' + statRow(c, key, label) + '<small>' + PI_COST[key] + ' SP</small>' +
        '<button type="button" class="pbtn" data-tune="' + key + '" data-dir="-1"' + (add ? '' : ' disabled') + ' aria-label="Take back one ' + label + ' point">&minus;</button>' +
        '<button type="button" class="pbtn plus" data-tune="' + key + '" data-dir="1"' + (can ? '' : ' disabled') + ' aria-label="Add one ' + label + ' point">+</button></div>';
    }).join('') +
    '<div class="pbuy">' + (price ? '<button type="button" class="mbtn small' + (profile.credits < price ? ' poor' : '') + '" id="buysp">BUY SKILL POINT · ' + (price < spFull(c) ? '<s>' + spFull(c).toLocaleString('en-US') + '</s> ' : '') + price.toLocaleString('en-US') + ' cr</button>' +
        (price < spFull(c) ? '<span class="lineinfo phalf">Half price: another Tier ' + c.tier + ' car already bought point ' + (upOf(c).sp + 1) + '.</span>' : '')
      : '<span class="lineinfo">All ' + r.max + ' skill points bought for this car.</span>') +
    '<span class="lineinfo">Skill points are extra PI for this car only. Speed costs 3, Accel, Handling and Nitro 2, Drift and Braking 1, up to 10. Bought points stay with this car: tap &minus; to take a point off a stat and spend it somewhere else.</span></div></div>';
}
// Garage sections (Joshua 12-11): one open at a time, Vinyl first; the others show only a header with what you have on
let garageSec = 'vinyl';
const SEC_PART = { vinyl: 'vinylc', stripes: 'stripe', rim: 'rims', finish: 'body' };        // opening these points the colour bars at their part
// chips in level order (free first), achievement looks last (Joshua 12-11)
// prestige looks come after those, and stay hidden until your first prestige
const sortKey = (kind, id) => presFor(kind, id) ? 2e3 + presFor(kind, id).need : achFor(kind, id) ? 1e3 : unlockLevel(kind, id);
const byLevel = (kind, ids) => ids.filter(id => !presFor(kind, id) || prestiged()).map((id, i) => [id, i]).sort((a, b) => {
  const la = sortKey(kind, a[0]), lb = sortKey(kind, b[0]);
  return la - lb || a[1] - b[1];
}).map(x => x[0]);
function gsec(id, title, now, body) {
  const open = garageSec === id;
  return '<div class="gsec' + (open ? ' open' : '') + '"><button type="button" class="gsec-h" data-sec="' + id + '" aria-expanded="' + open + '"><b>' + title + '</b><span>' + now + '</span><i>' + (open ? '&#9662;' : '&#9656;') + '</i></button>' +
    (open ? '<div class="gsec-b">' + body() + '</div>' : '') + '</div>';
}
function garageHTML() {
  const [h, sat, l] = hexToHSL(partColour(garagePart));
  const factory = garagePart !== 'body' && custom[garagePart] != null;
  return '<div class="steps"><span class="on">Garage</span></div><h1>' + carType.makeName + ' ' + carType.name + '</h1>' + profileStrip() +
    '<div class="label">Colour</div><div class="chips wrap">' + GARAGE_PARTS.map(([k, label]) =>
      '<button type="button" class="chip' + (k === garagePart ? ' on' : '') + '" data-part="' + k + '" aria-pressed="' + (k === garagePart) + '"><i class="dot" style="background:' + hexCss(partColour(k)) + '"></i>' + label + '</button>').join('') + '</div>' +
    (fixedVinyl() ? '<div class="bars"><label><span>Hue</span><input type="range" id="c_vh" min="0" max="359" value="' + (custom.vhue || 0) + '" class="cbar hue" aria-label="Vinyl hue"></label>' +
      '<button type="button" class="ghost small" id="vhreset"' + (custom.vhue ? '' : ' disabled') + '>Original colours</button><span class="lineinfo">' + VINYL_NAMES[custom.vinyl] + ' is full colour: slide to shift all its colours.</span></div>' :
    '<div class="bars">' +
      '<label><span>Colour</span><input type="range" id="c_h" min="0" max="360" value="' + Math.round(h) + '" class="cbar hue" aria-label="Colour"></label>' +
      '<label><span>Vivid</span><input type="range" id="c_s" min="0" max="100" value="' + Math.round(sat * 100) + '" class="cbar" aria-label="Vividness"></label>' +
      '<label><span>Shade</span><input type="range" id="c_l" min="0" max="100" value="' + Math.round(l * 100) + '" class="cbar" aria-label="Shade, dark to light"></label>' +
      (garagePart === 'body' ? '' : '<button type="button" class="ghost small" id="factory"' + (factory ? '' : ' disabled') + '>Factory colour</button>') +
    '</div>') +
    gsec('perf', 'Performance', perfHead(), perfHTML) +
    gsec('vinyl', 'Vinyl', VINYL_NAMES[custom.vinyl], () => '<div class="chips wrap">' + byLevel('vinyl', Object.keys(VINYL_NAMES)).map(id => lockedChip('vinyl', id, 'vinyl', VINYL_NAMES[id] + (VINYLS[id] && VINYLS[id].fixed ? ' &#127912;' : ''))).join('') + '</div>') +
    gsec('stripes', 'Stripes', STRIPES[custom.stripes], () => '<div class="chips wrap">' + byLevel('stripes', Object.keys(STRIPES)).map(id => lockedChip('stripes', id, 'stripes', STRIPES[id])).join('') + '</div>') +
    gsec('finish', 'Paint finish', FINISHES[custom.finish].name, () => '<div class="chips wrap">' + byLevel('finish', Object.keys(FINISHES)).map(id => lockedChip('finish', id, 'finish', FINISHES[id].name)).join('') + '</div>') +
    gsec('rim', 'Rims', itemName('rim', custom.rim), () => '<div class="chips wrap">' + byLevel('rim', Object.keys(RIM_STYLES)).map(id => lockedChip('rim', id, 'rim', itemName('rim', id))).join('') + '</div>') +
    gsec('decal', 'Number decal', custom.decal === 'none' ? 'None' : DECALS[custom.decal] + ' #' + custom.num, () => '<div class="chips wrap">' + byLevel('decal', Object.keys(DECALS)).map(id => lockedChip('decal', id, 'decal', DECALS[id])).join('') +
      '<label class="num">No. <input type="number" id="c_num" min="1" max="' + maxNum() + '" value="' + custom.num + '" aria-label="Car number"> <small>up to ' + maxNum() + ' (your level)</small></label></div>') +
    gsec('nitro', 'Nitro colour', NITRO_COLOURS[custom.nitro].name, () => '<div class="chips wrap">' + byLevel('nitro', Object.keys(NITRO_COLOURS)).map(id => lockedChip('nitro', id, 'nitro', NITRO_COLOURS[id].name,
      id === 'rainbow' ? 'linear-gradient(90deg,#f44,#fd4,#4f6,#4cf,#a4f)' : hexCss(NITRO_COLOURS[id].outer))).join('') + '</div>') +
    gsec('glow', 'Underglow', UNDERGLOW[custom.glow].name, () => '<div class="chips wrap">' + byLevel('glow', Object.keys(UNDERGLOW)).map(id => id === 'none' ? lockedChip('glow', id, 'glow', 'Off') : lockedChip('glow', id, 'glow', UNDERGLOW[id].name,
      UNDERGLOW[id].css || hexCss(UNDERGLOW[id].c))).join('') + '</div>') +
    gsec('ach', 'Achievements', ACHIEVEMENTS.filter(a => profile.ach[a.id]).length + ' / ' + ACHIEVEMENTS.length, () => '<div class="achlist">' +
      ACHIEVEMENTS.map(a => { const [d, t] = achProgress(a), done = !!profile.ach[a.id];
        return '<div class="ach' + (done ? ' done' : '') + '"><b>' + (done ? '&#9733; ' : '') + a.name + '</b><span>' + a.desc + '</span><em>' + itemName(a.kind, a.item) + ' ' + KIND_NAMES[a.kind] +
          (done ? ' · earned' : ' · ' + d + ' / ' + t) + '</em><s><u style="width:' + Math.round(100 * Math.min(1, d / Math.max(1, t))) + '%"></u></s></div>'; }).join('') + '</div>') +
    '<div class="nav"><button id="back" type="button">Done</button><span class="lineinfo">Tap any look to preview it on your car, tap it again to buy it. Race to earn XP: driver levels open new looks to buy with credits. &#9733; looks are earned through achievements. Looks and upgrades are saved per car.</span></div>';
}
// the Vinyl part, when the vinyl is one of the full-colour ones, gets a single Hue slider instead
const fixedVinyl = () => garagePart === 'vinylc' && VINYLS[custom.vinyl] && VINYLS[custom.vinyl].fixed;
function paintBars() {
  if (!$('c_h')) return;
  const h = +$('c_h').value, sat = $('c_s').value / 100, l = $('c_l').value / 100;
  $('c_s').style.background = 'linear-gradient(90deg,' + hexCss(hslToHex(h, 0, l)) + ',' + hexCss(hslToHex(h, 1, l)) + ')';
  $('c_l').style.background = 'linear-gradient(90deg,#000,' + hexCss(hslToHex(h, sat, 0.5)) + ',#fff)';
}
let nitroPreview = 0;
function setupGarage() {
  if (garagePeek) wearLooks();
  peekTag(peekBanner());
  paintBars();
  const onBar = () => {
    const hex = hslToHex(+$('c_h').value, $('c_s').value / 100, $('c_l').value / 100);
    setCustom({ [garagePart]: hex });
    if (garagePeek) wearLooks();
    paintBars();
    const chip = $('panel').querySelector('[data-part="' + garagePart + '"] .dot');
    if (chip) chip.style.background = hexCss(hex);
    if ($('factory')) $('factory').disabled = false;
  };
  if ($('c_h')) for (const id of ['c_h', 'c_s', 'c_l']) $(id).addEventListener('input', onBar);
  if ($('c_vh')) {
    $('c_vh').addEventListener('input', e => { setCustom({ vhue: +e.target.value }); if (garagePeek) wearLooks(); $('vhreset').disabled = !+e.target.value; });
    $('vhreset').addEventListener('click', () => { setCustom({ vhue: 0 }); showMenu('garage'); focusSel('#c_vh'); });
  }
  const on = (sel, fn) => $('panel').querySelectorAll(sel).forEach(b => b.addEventListener('click', () => fn(b)));
  const redo = sel => { showMenu('garage'); focusSel(sel); };
  on('[data-part]', b => { garagePart = b.dataset.part; redo('[data-part="' + garagePart + '"]'); });
  on('[data-sec]', b => { const id = b.dataset.sec; garageSec = garageSec === id ? null : id; endPeek(); if (garageSec && SEC_PART[id]) garagePart = SEC_PART[id]; redo('[data-sec="' + id + '"]'); });
  on('#factory', () => { setCustom({ [garagePart]: null }); redo('[data-part="' + garagePart + '"]'); });
  // a look you have: wear it. A look you don't have: the first tap previews it on the car,
  // the second buys and wears it (only with the level and the credits; locked looks stay a preview).
  const pick = (kind, id, after) => {
    const sel = '[data-' + kind + '="' + id + '"]', key = kind + ':' + id;
    if (!hasCos(kind, id)) {
      if (garagePeek !== key) { garagePeek = key; if (after) after(); redo(sel); return; }
      const b = peekBuy(kind, id);
      if (!b.ok) { toast = b.why; toastTime = 2.5; beep(330, 0.08); redo(sel); return; }
      askBuy(itemName(kind, id), KIND_NAMES[kind].replace(/^./, ch => ch.toUpperCase()), b.price, () => {
        if (hasCos(kind, id) || profile.credits < b.price) return;
        profile.credits -= b.price; profile.cos.push(key); saveProfile();
        garagePeek = null; setCustom({ [kind]: id }); if (after) after(); redo(sel);
      }, () => focusSel(sel));
      return;
    }
    garagePeek = null;
    setCustom({ [kind]: id }); if (after) after(); redo(sel);
  };
  on('[data-stripes]', b => pick('stripes', b.dataset.stripes));
  on('[data-vinyl]', b => pick('vinyl', b.dataset.vinyl));
  on('[data-finish]', b => pick('finish', b.dataset.finish));
  on('[data-rim]', b => pick('rim', b.dataset.rim));
  on('[data-decal]', b => pick('decal', b.dataset.decal));
  on('[data-glow]', b => pick('glow', b.dataset.glow));
  on('[data-nitro]', b => pick('nitro', b.dataset.nitro, () => { nitroPreview = 2.5; }));
  bindPerf();
  if ($('c_num')) $('c_num').addEventListener('change', e => { const n = Math.max(1, Math.min(maxNum(), Math.round(+e.target.value) || 1)); e.target.value = n; setCustom({ num: n }); });
}

function focusSel(sel) { const el = $('panel').querySelector(sel); if (el) el.focus(); }

// Download every recorded line as one JSON file, ready to be built into a later version.
function exportLines() {
  const out = { game: 'Sunset Circuit 2', format: 1, exported: new Date().toISOString(),
                note: 'offset = metres from the centre line (+ is left), speed = m/s, one value per track sample', tracks: {} };
  for (const def of ALL_TRACKS) {
    const l = savedLine(def);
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
        if (t && t.offset && t.offset.length === def.data.n) {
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

function startRace() {
  LAPS = rolling() ? Infinity : RACE_LAPS[difficulty];
  player.trialCr = 0; player.trialLaps = 0; player.bestGhost = null; ghostRec = null;
  $('laps').textContent = LAPS === Infinity ? '' : ' / ' + LAPS;
  shuffleField();
  chooseField();
  gridReset();
  startRecording();
  player.laps = [];
  player.newLine = false;
  player.aiLaps = [];
  music.hold = true;                       // silent grid; the song starts on GO
  state = 'countdown'; countdown = 3.2; raceTime = 0; paused = false; lastBeep = 0;
  // TV-style start: a 2 s pan down the grid, then the countdown while the camera circles your car
  // (Track Test keeps its rolling start, no show)
  introLen = INTRO_BY_DIFF[difficulty] || 4; cineFrom = null;
  intro = rolling() ? 0 : introLen; setCine(!rolling());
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
  player.vx = player.vz = 0; player.air = false; player.gyPrev = null; player.vy = 0;
  if (player.rec && player.rec.clean && mode !== 'race' && player.timing) { toast = 'Lap invalid: track reset used'; toastTime = 2.5; }
  if (player.rec) player.rec.clean = false;      // this lap won't count
}

// leaving from the pause menu: an endless Time Trial ends on its results screen
function quitRace() {
  if (mode === 'trial' && state === 'race' && player.laps && player.laps.length) { paused = false; finishRace(); }
  else showMenu();
}
function finishRace() {
  state = 'finished'; resultStep = 0;
  const again = '<button id="go" type="button">' + (mode === 'trial' ? 'Go again' : 'Race again') + '</button> ' +
    '<button id="menu" class="ghost" type="button">Menu</button>' +
    (devTools ? ' <button id="export" class="ghost" type="button">Save my lines (.json)</button>' : '');
  const learnt = player.newLine ? '<p class="lineinfo">The rivals learned a new racing line from you.</p>' : '';
  $('panel').className = '';
  if (mode === 'trial') {
    const okLaps = player.laps.filter(l => l.clean), best = okLaps.length ? Math.min(...okLaps.map(l => l.t)) : null;
    const rows = player.laps.map((l, i) => '<tr' + (l.t === best ? ' class="me"' : '') + '><td>Lap ' + (i + 1) + '</td><td>' +
      (l.clean ? '' : 'reset used')  + '</td><td>' + fmt(l.t) + '</td></tr>').join('');
    const cr = player.trialCr || 0;
    $('panel').innerHTML = '<h1>Time trial done</h1>' +
      '<p class="lineinfo"><b>' + player.laps.length + ' lap' + (player.laps.length === 1 ? '' : 's') + ' · +' + cr.toLocaleString('en-US') + ' cr · +' + Math.round(cr / 5).toLocaleString('en-US') + ' XP</b> &nbsp;·&nbsp; Driver level ' + profile.level + ' &nbsp;·&nbsp; Bank ' + profile.credits.toLocaleString('en-US') + ' cr</p>' +
      '<p>' + TRACK.name + ' &nbsp;·&nbsp; best lap ' + fmt(best) +
      ' &nbsp;·&nbsp; your record ' + fmt(bestLap) + ' (' + carType.makeName + ' ' + carType.name + ', ' + difficulty + ')</p>' +
      '<div class="results"><table>' + rows + '</table></div><div id="lbres"></div>' + again;
    // online leaderboard: post the best counted lap (no R reset) of this run, then show the board
    const board = lbBoard();
    lbSubmit(best != null ? board : null, best, carType.name, carType.id, lbLookOut(custom), player.bestGhost && player.bestGhost.lap === best ? player.bestGhost.g : null).catch(() => 'offline')
      .then(st => lbFill($('lbres'), board, 'Online leaderboard · ' + difficulty, st));
  } else {
    const order = standings();
    const place = order.indexOf(player) + 1;
    const before = { level: profile.level, xp: profile.xp };
    const r = raceReward(place, cars.length, difficulty), up = earn(r.total);
    const st = profile.stats, tid = TRACK.id;
    st.races++; st.overtakes += Math.max(0, cars.length - place);
    if (place === 1) st.wins++;
    const bk = tid + '|' + difficulty; if (!(st.best[bk] <= place)) st.best[bk] = place;   // track medals
    if (place <= 3) st.podiums++;
    st.byTrack[tid] = (st.byTrack[tid] || 0) + 1; st.byCar[carType.id] = (st.byCar[carType.id] || 0) + 1;
    if (difficulty === 'Hard' && place === 1) { st.hardWins[tid] = (st.hardWins[tid] || 0) + 1; st.streak++; st.bestStreak = Math.max(st.bestStreak, st.streak); }
    else if (difficulty === 'Hard') st.streak = 0;
    saveProfile();
    const newAch = checkAch(), newMiles = checkMiles();
    if (newAch.length) setTimeout(levelChime, 300);
    showPlacement(order, place, () => showXpScreen(before, r, up, newAch, newMiles));
    return;
  }
  $('go').addEventListener('click', () => { startRace(); canvas.focus(); });
  $('menu').addEventListener('click', () => showMenu('title'));
  if ($('export')) $('export').addEventListener('click', exportLines);
  $('go').focus();
}

