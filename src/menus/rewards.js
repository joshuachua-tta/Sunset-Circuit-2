// ---------------------------------------------------------------- rewards showcase
// 12-24: after the XP bar, a level-up and each new achievement get their own card on a stage, with your own car
// wearing the look you just opened. One card for all the levels gained. Use Continue:
// the first click finishes the card if it is still opening, the next one moves on, and after the last it is back to the podium.
// The buttons on a card only do their own job. They make no click sound, but new titles do, as they change your title (sound.js).
// Races where nothing was earned skip it. The race world is not drawn meanwhile, so it is light on weak laptops.
let rewardOn = null;                          // { cards, i, t, look, lookT, done }
const rewardEl = document.createElement('div');
rewardEl.id = 'rewards'; rewardEl.hidden = true;
document.body.appendChild(rewardEl);

// what a race (or a Time Trial session) earned, as cards; the achievements come last
function rewardCards(from, unlocked, ach, titles) {
  const cards = [], looks = unlocked.map(([, kind, id]) => ({ kind, id, price: presFor(kind, id) ? 0 : lookPrice(kind, id) }));
  if (profile.level > from) cards.push({ type: 'level', from, to: profile.level, looks });
  for (const a of ach) cards.push({ type: 'ach', a, looks: [{ kind: a.kind, id: a.item }] });
  if (titles && titles.titles.length + titles.banners.length) cards.push({ type: 'titles', titles: titles.titles, banners: titles.banners, looks: [] });   // one card for all of them
  return cards;
}
function rewardShow(cards, done) {
  if (!cards.length) { done(); return; }
  document.body.classList.add('rewarding');
  rewardEl.hidden = false;
  rewardOn = { cards, i: -1, done, pose: null, glow: [], spots: {} };
  rewardCard(0);
}
function rewardCard(i) {
  const r = rewardOn, card = r.cards[i], up = card.type === 'level', star = up && starsAt(card.to) > starsAt(card.from);
  Object.assign(r, { i, turn: 0, t: 0, look: -1, lookT: 0, shown: false, hands: false, over: null });
  const kind = k => KIND_NAMES[k][0].toUpperCase() + KIND_NAMES[k].slice(1);
  rewardEl.className = card.type;
  rewardEl.innerHTML = '<div class="rwCard" role="dialog" aria-live="polite"><small>' + (star ? 'Prestige ' + starsAt(card.to) + ' &#9733;' : up ? 'Level up' : card.type === 'titles' ? 'For your profile' : 'Achievement unlocked') + '</small>' +
    (card.type === 'titles' ? titlesCard(card) : up ? '<div class="rwBadge"><b id="rwNum">' + levelNo(card.from) + '</b></div><p>' + levelText(card.to) + (card.to >= LEVEL_MAX ? ' · the top level' : '') + '</p>'
        : '<h2>' + card.a.name + '</h2><p>' + card.a.desc + '</p>') +
    (card.looks.length ? '<div class="rwLooks"><em>' + (up && card.looks.some(l => l.price) ? 'New in the Garage shop' : 'Yours to use in the Garage') + '</em>' + card.looks.map((l, k) =>
      '<button type="button" class="rwLook" data-k="' + k + '">' + lookSlot(l.kind + ':' + l.id) + '<b>' + itemName(l.kind, l.id) + '</b><span>' + kind(l.kind) + (up ? '<br>' + (l.price ? cvText(l.price) : 'Free') : '') + '</span></button>').join('') + '</div>' : '') +
    continueButton(r.cards.length > 1 ? ' <b>' + (i + 1) + ' / ' + r.cards.length + '</b>' : '') + '</div>' + RW_PARTS.map(k => '<div class="rwDot off" data-part="' + k + '" aria-hidden="true"></div>').join('');
  rewardEl.querySelector('.rewardContinue').onclick = rewardNext;
  rewardEl.querySelectorAll('.rwLook').forEach((b, k) => { b.onfocus = b.onpointerenter = () => rwPick(k); b.onclick = () => { rwPick(k); b.blur(); }; });      // blur: the next Space, Enter or A moves on
  rewardEl.querySelectorAll('[data-wear]').forEach(b => { b.onclick = () => {      // titles and banners: tap to wear
    const [k, id] = b.dataset.wear.split(':');
    if (k === 't') wearTitle(id); else wearBanner(id);
    rewardEl.querySelectorAll('[data-wear^="' + k + ':"]').forEach(o => { o.classList.toggle('on', o === b); o.querySelector('em').textContent = o === b ? 'Wearing' : 'Wear'; });
    b.blur();
  }; });
  document.activeElement?.blur();
}
function titlesCard(card) {
  const row = (k, x, on, inner) => '<button type="button" class="rwWear' + (on ? ' on' : '') + '" data-wear="' + k + ':' + x.id + '">' + inner + '<em>' + (on ? 'Wearing' : 'Wear') + '</em></button>';
  const nt = card.titles.length, nb = card.banners.length;
  return '<h2>New ' + (nt ? 'title' + (nt > 1 ? 's' : '') : '') + (nt && nb ? ' and ' : '') + (nb ? 'banner' + (nb > 1 ? 's' : '') : '') + '</h2><div class="rwWears">' +
    card.banners.map(b => row('b', b, profile.banner === b.id, '<span class="bmini ' + banClass(bannerCode(b.id)) + '"></span><span><b>' + b.name + '</b><small>' + b.how + '</small></span>')).join('') +
    card.titles.map(t => row('t', t, profile.title === t.id, '<span>' + titleHTML(t.id + ':' + profile.titles[t.id]) + '<small>' + (t.ladder ? ladderText(t, t.count()) : t.how) + '</small></span>')).join('') + '</div>';
}
function rewardNext() {
  const r = rewardOn;
  if (!r) return;
  if (r.t < RW_OPEN) {                        // still opening: show all of it now, and wait for the next click
    r.t = RW_OPEN; r.lookT = Math.max(r.lookT, RW_DARK + 0.22);
    rewardEl.classList.add('now');
    return;
  }
  if (r.i < r.cards.length - 1) { rewardCard(r.i + 1); return; }
  closeRewards();
  r.done();
}
function closeRewards() {
  rwGlowOff(rewardOn);
  rewardOn = null;
  applyCustom(player.model, custom);          // back in your own looks
  for (const f of player.model.flames) f.visible = false;
  rewardEl.hidden = true; rewardEl.innerHTML = '';
  document.body.classList.remove('rewarding');
}

// ---- the parts of the car (Joshua 12-24): point at one, or tap it, and it says what it is and what you have on it.
// The part with the new look keeps its label and glows slowly. A dot marks each part, so phones need no hover.
const RW_PARTS = ['finish', 'vinyl', 'decal', 'glow', 'nitro', 'rim', 'spoiler', 'antenna'], RW_BLINK = 2.4;      // seconds for one slow blink
const rwAt = new THREE.Vector3();
// where a part is on this car, on the side the camera (at x, z) is on; null when it can't be seen from there
function rwSpot(m, kind, cx, cz) {
  const g = designGeo[m.design], side = cx < 0 ? -1 : 1, spots = decalSpots(m.design);
  if (kind === 'rim') return rwAt.set(side * (m.wheelX + 0.12), 0.36, (cz < 0 ? -1 : 1) * m.wheelZ);
  if (kind === 'glow') return rwAt.set(side * (m.wheelX + 0.1), 0.12, 0);
  if (kind === 'nitro') { const e = (g.exhaust || [])[0]; return e && cz < 0.5 ? rwAt.set(e[0], e[1], e[2]) : null; }
  if (kind === 'antenna') { const a = m.antenna && ANT_AT[m.design]; return a ? rwAt.set(a[2], a[1] + a[3] + 0.32, a[0]) : null; }
  if (kind === 'spoiler') { if (m.spoilerOn === 'stock' || !m.spoiler || cz > 0.5) return null; const c = spoilerSpot(m.design); return rwAt.set(0, c.top + 0.25 * c.h, c.zr); }
  const door = spots.find(s => s.n.x === side);
  if (kind === 'decal') return door ? rwAt.copy(door.p) : null;
  if (g.rwHood === undefined) {                 // the paint above a front wheel, and the bodywork just over a back wheel
    const z = m.wheelZ * 0.95, y = skinHit([g.paint], 1, 1, 0.25, z), zr = -m.wheelZ * 0.98, side = h => skinHit([g.paint], 0, 1, zr, h);
    const over = [0.72, 0.78, 0.84, 0.9, 0.96, 1.02].find(h => side(h) > 0.4);
    g.rwHood = y === null ? null : new THREE.Vector3(0.25, y, z); g.rwRear = over ? new THREE.Vector3(side(over), over, zr) : null;
  }
  const at = kind === 'finish' ? g.rwHood : g.rwRear;
  return at ? rwAt.set(at.x * side, at.y, at.z) : null;
}
// light laid over the new part. The shapes are shared with the car, so this costs almost nothing.
function rwGlowOn(kind) {
  const m = player.model, tone = rewardEl.classList.contains('level') ? 0x68eee3 : 0xffca73;
  const light = map => {
    const mat = new THREE.MeshBasicMaterial({ color: tone, map: map || null, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, ...onPaint(4) });
    // decals and vinyls: only the shape of the art, whatever its colours
    if (map) mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vUv).a;'); };
    return mat;
  };
  const list = [], add = (host, geo, mat, from) => { const o = new THREE.Mesh(geo, mat); if (from) { o.position.copy(from.position); o.quaternion.copy(from.quaternion); o.scale.copy(from.scale); } o.renderOrder = 3; host.add(o); list.push(o); };
  if (kind === 'finish') add(m.chassis, designGeo[m.design].paint, light());
  if (kind === 'rim') { const mat = light(); m.rims.forEach(r => add(r.parent, r.geometry, mat, r)); }
  if (kind === 'vinyl' && m.vinylMesh) add(m.chassis, m.vinylMesh.geometry, light(m.vinylMesh.material.map));
  if (kind === 'decal' && m.decals.length) { const mat = light(m.decals[0].material.map); m.decals.forEach(d => add(m.chassis, d.geometry, mat, d)); }
  return list;
}
function rwGlowOff(r) {
  for (const o of r.glow || []) { o.parent.remove(o); o.material.dispose(); }
  r.glow = [];
}
// put on one of the card's looks
function rwWear(r, k) {
  const card = r.cards[r.i], l = card.looks[k];
  rwGlowOff(r);
  r.look = k; r.worn = l ? Object.assign({}, custom, { [l.kind]: l.id }) : custom;
  applyCustom(player.model, r.worn);
  if (l) r.glow = rwGlowOn(l.kind);
  rewardEl.querySelectorAll('.rwLook').forEach((el, n) => { el.classList.toggle('on', n === k); el.setAttribute('aria-pressed', n === k); });
  rewardEl.querySelectorAll('.rwDot').forEach(el => {
    const kind = el.dataset.part, fresh = !!l && l.kind === kind, name = kind === 'vinyl' && r.worn.vinyl === 'none' && r.worn.stripes !== 'none' ? stripeName(r.worn.stripes) : itemName(kind, r.worn[kind]);
    el.classList.toggle('new', fresh);
    el.innerHTML = '<span>' + (fresh ? '<em>New</em>' : '') + '<small>' + KIND_NAMES[kind][0].toUpperCase() + KIND_NAMES[kind].slice(1) + '</small><b>' + name[0].toUpperCase() + name.slice(1) + '</b></span>';
  });
}
// your pick from the list: the looks stop taking turns
function rwPick(k) {
  const r = rewardOn;
  if (!r || !r.shown) return;
  r.hands = true;
  if (k !== r.look) { rwWear(r, k); r.lookT = RW_SWAP + 0.3; }
}
// Drag the exposed 3D area only. Buttons and scrollable cards own their gestures.
let resultDrag = null;
window.addEventListener('pointerdown', e => {
  const target = rewardOn || (pod?.on && pod);
  if (state !== 'finished' || !target || !e.isPrimary || e.button !== 0 ||
      e.target.closest('button, input, .rwCard, #panel')) return;
  resultDrag = { target, id:e.pointerId, x:e.clientX };
  e.target.setPointerCapture(e.pointerId);
});
window.addEventListener('pointermove', e => {
  const drag = resultDrag;
  if (!drag || drag.id !== e.pointerId || drag.target !== (rewardOn || pod)) return;
  const delta = e.clientX - drag.x;
  if (Math.abs(delta) < 2) return;
  drag.x = e.clientX;
  const turn = delta * 2 * Math.PI / canvas.clientWidth;
  if (rewardOn) {
    rewardOn.hands = true;
    rewardOn.turn -= turn;
  } else if (pod) {
    pod.angle -= turn;
    pod.manual = true;
  }
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  window.addEventListener(event, e => { if (resultDrag?.id === e.pointerId) resultDrag = null; });
}

// the nearest part to the pointer
function rwPoint(e) {
  const r = rewardOn;
  if (!r || !r.shown) return;
  let best = null, reach = Math.max(48, 0.085 * window.innerHeight);
  if (!e.target.closest('.rwCard')) for (const kind in r.spots) {
    const s = r.spots[kind], d = s ? Math.hypot(s[0] - e.clientX, s[1] - e.clientY) : 1e9;
    if (d < reach) { reach = d; best = kind; }
  }
  if (best) r.hands = true;                      // the view stays wide while you look round the car
  r.over = best;
}
rewardEl.addEventListener('pointermove', rwPoint);
rewardEl.addEventListener('pointerdown', rwPoint);
function drawParts(r, lit, w, h) {
  const m = player.model, cam = showroomCam, card = rewardEl.querySelector('.rwCard').getBoundingClientRect();
  r.spots = {};
  rewardEl.querySelectorAll('.rwDot').forEach(el => {
    const kind = el.dataset.part, at = r.shown && lit > 0.6 ? rwSpot(m, kind, cam.position.x, cam.position.z) : null;
    if (at) at.project(cam);
    const x = at ? (at.x + 1) / 2 * w : 0, y = at ? (1 - at.y) / 2 * h : 0, on = !!at && at.z < 1 && x > 0 && x < w && y > 0 && y < h && !(x > card.left - 12 && x < card.right + 12 && y > card.top - 12 && y < card.bottom + 12);
    r.spots[kind] = on ? [x, y] : null;
    el.classList.toggle('off', !on);
    if (on) el.style.transform = 'translate(' + (x / uiS).toFixed(1) + 'px,' + (y / uiS).toFixed(1) + 'px)';
    el.classList.toggle('over', on && r.over === kind);
  });
  rewardEl.classList.toggle('pointing', !!(r.over && r.spots[r.over]));
}

// ---- the stage: the showroom's lights, a dark hall with slow light rays, and a round platform
let rwStage = null;
function rewardStage() {
  if (rwStage) return rwStage;
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.5, 0.16, 64), new THREE.MeshPhongMaterial({ color: 0x2b2450, specular: 0x7a6ab8, shininess: 50 }));
  floor.position.y = -0.09;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.36, 0.035, 8, 80), new THREE.MeshBasicMaterial({ color: 0xffca73 }));
  ring.rotation.x = Math.PI / 2;
  const rays = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    map: canvasTexture(512, 512, (c, w) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.translate(w / 2, w / 2);
      const gr = c.createRadialGradient(0, 0, 10, 0, 0, w / 2); gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, '#777'); gr.addColorStop(1, '#000'); c.fillStyle = gr;
      for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, b = 0.09 + 0.05 * (i % 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - b) * w, Math.sin(a - b) * w); c.lineTo(Math.cos(a + b) * w, Math.sin(a + b) * w); c.fill(); }
    }) }));
  g.add(floor, ring, rays);
  const sky = canvasTexture(8, 512, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0d0a20'); s.addColorStop(0.55, '#3a2260'); s.addColorStop(0.72, '#1b1436'); s.addColorStop(1, '#0a0818'); c.fillStyle = s; c.fillRect(0, 0, w, h); });
  return rwStage = { g, ring, rays, sky, confetti: makeConfetti(g, 160), lights: showroom.children.filter(o => o.isLight).map(l => [l, l.intensity]) };
}
// where the camera stands for each kind of look: yaw (0 = in front), pitch, distance, and the point it looks at
function rewardView(look, wide) {
  const m = player.model, kind = wide ? (look && ['nitro', 'spoiler', 'antenna'].includes(look.kind) ? 'wideBack' : 'wide') : look ? look.kind : 'level';
  return { level: [0.75, 0.16, 7.4, 0, 0.62, 0], finish: [0.85, 0.2, 6.9, 0, 0.62, 0], vinyl: [1.25, 0.16, 7, 0, 0.62, 0], wide: [1.02, 0.2, 7.4, 0, 0.62, 0], wideBack: [2.2, 0.2, 7.4, 0, 0.62, 0], decal: [1.2, 0.34, 6.4, 0, 0.62, 0],
    glow: [0.95, 0.3, 6.6, 0, 0.3, 0], nitro: [1.95, 0.12, 5, 0, 0.5, -1.7], spoiler: [2.45, 0.27, 5.6, 0, 0.75, -0.9], antenna: [2.6, 0.22, 4.6, 0, 1.1, -0.5], speedo: [0.75, 0.16, 7.4, 0, 0.62, 0], rim: [1.12, 0.1, 3.3, m.wheelX, 0.42, m.wheelZ] }[kind] || null;
}
// the car changes looks in the dark, then the lights come on
const RW_DARK = 0.5, RW_SWAP = 0.22, RW_HOLD = 2.2, RW_OPEN = 1.15;      // RW_OPEN: everything on the card has come in
function drawRewards(dt) {
  const r = rewardOn, card = r.cards[r.i], s = rewardStage(), m = player.model, w = canvas.clientWidth, h = canvas.clientHeight, up = card.type === 'level';
  r.t += dt; r.lookT += dt;
  setTailLights(m, 0);                         // the podium may still have been braking when this opened
  const dark = r.look <= 0 ? RW_DARK : RW_SWAP;
  if (r.look < 0 || (card.looks.length > 1 && !r.hands && r.lookT > dark + RW_HOLD)) {   // several new looks take turns until you pick one
    rwWear(r, (r.look + 1) % Math.max(1, card.looks.length)); if (r.shown) r.lookT = 0;
  }
  const look = card.looks[r.look], lit = quietMenus.matches ? 1 : smooth01((r.lookT - dark) / 0.22);
  if (!r.shown && r.t >= RW_DARK) {                                          // the reveal
    r.shown = true; rewardEl.classList.add('lit'); levelChime();
    if (!quietMenus.matches) for (const x of [-2.9, 2.9]) s.confetti.burst(x, 0.7, -1.4, up ? 34 : 60, up ? CONFETTI[2].concat(0x68eee3) : CONFETTI[1]);
  }
  if (up) $('rwNum').textContent = levelNo(Math.round(lerp(card.from, card.to, smooth01((r.t - RW_DARK) / 0.35))));
  // the new part glows slowly: light over the paint, vinyl, number or rims; the underglow and the flames breathe
  const blink = quietMenus.matches ? 0.5 : 0.5 - 0.5 * Math.cos(Math.max(0, r.lookT - dark) * 2 * Math.PI / RW_BLINK);
  for (const o of r.glow) o.material.opacity = lit * blink * (look.kind === 'finish' ? 0.3 : 0.6);
  const boost = look && look.kind === 'nitro' && lit > 0.5;
  for (const f of m.flames) { f.visible = boost; if (boost) { const k = 0.8 + 0.4 * blink + Math.random() * 0.2; f.scale.set(k, k, 0.6 + 0.8 * blink + Math.random() * 0.25); } }
  if (boost && m.rainbow) m.flame.color.setHSL((clock * 0.8) % 1, 1, 0.55);
  if (m.ug.visible) { const k = 0.95 * lit * (look && look.kind === 'glow' ? 0.35 + 0.65 * blink : 1); m.ugPool.opacity = k; if (m.glowAnim) animGlow(m, clock, k); }
  // camera: close to the new part first, then back to show the whole car, in the free space beside the card
  const want = rewardView(look, r.hands || (card.looks.length === 1 && r.lookT > dark + RW_HOLD)), tall = w / h < 1.05, still = quietMenus.matches;
  if (!r.pose) { r.pose = want.slice(); if (!still) r.pose[0] -= 0.5; }
  r.pose = r.pose.map((v, k) => lerp(v, want[k], still ? 1 : 1 - Math.exp(-3.5 * dt)));
  const [yaw0, pitch, d0, x, y, z] = r.pose, yaw = yaw0 + r.turn + (still || r.turn ? 0 : 0.16 * Math.sin(r.t * 0.5)), dist = d0 * (tall ? 1.3 : 1.28) * Math.max(1, (tall ? 1.1 : 1.7) / (w / h));
  showroomCam.position.set(x + Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * Math.cos(pitch) * dist);
  showroomCam.lookAt(x, y, z);
  showroomCam.setViewOffset(w, h, tall ? 0 : -0.215 * w, tall ? 0.2 * h : 0, w, h);
  showroomCam.updateMatrixWorld();
  drawParts(r, lit, w, h);
  s.rays.quaternion.copy(showroomCam.quaternion); s.rays.position.set(x, y, z).addScaledVector(showroomCam.getWorldDirection(gcamL), 9); s.rays.rotateZ(clock * 0.07);
  s.rays.material.color.setHex(up ? 0x2a6f86 : 0x8a5a1c).multiplyScalar(0.25 + 0.75 * lit);
  s.ring.material.color.setHex(up ? 0x68eee3 : 0xffca73);
  s.confetti.update(dt);
  const dim = look && look.kind === 'glow' ? 0.45 : 1;                       // underglow shows best in a darker room
  for (const [l, power] of s.lights) l.intensity = power * lerp(0.05, dim, lit);
  const car = m.group, back = showroom.background;
  studioPos.copy(car.position); studioRot.copy(car.quaternion);
  showroom.add(car, s.g); car.position.set(0, 0, 0); car.quaternion.identity(); showroom.background = s.sky;
  try { renderer.render(showroom, showroomCam); } finally {
    showroom.remove(s.g); showroom.background = back;
    scene.add(car); car.position.copy(studioPos); car.quaternion.copy(studioRot); car.updateMatrixWorld(true);
    for (const [l, power] of s.lights) l.intensity = power;
  }
}

