// ---------------------------------------------------------------- online leaderboard
// Time Trial best clean laps, one board per track (+ direction) and difficulty,
// stored in Joshua's Firebase project (Cloud Firestore) through its REST API, so
// no extra scripts are loaded. Each copy of the game signs in anonymously and
// owns one entry per board (its best). Offline: times wait in localStorage and
// post the next time the game is online. Security rules: see sc2-firebase-rules.txt.
const LB = {
  key: 'AIzaSyCun4cbi1HaHyk-dFYFQMgAF70oekCQ43I',      // web API key: a public project id, not a secret
  project: 'sunset-circuit-2',
  top: 10
};
LB.docs = 'https://firestore.googleapis.com/v1/projects/' + LB.project + '/databases/(default)/documents';
const lbBoard = (def, diff) => (def || TRACK).id + '_' + (diff || difficulty);
const lbEsc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const lbJSON = k => { try { return JSON.parse(store.get(k) || 'null'); } catch (err) { return null; } };
function lbName() { return store.get('lbName') || ''; }
// Name filter (Joshua 12-04): blocks slurs, Nazi terms and swearing, including
// l33t spellings (n1gg4, sh1t) and stretched letters (fuuuck). The list is
// base64 so it doesn't show up as plain text in the page source.
const LB_BLOCK = atob('bmlnZyxuaWdyLG5pZ2dhLG5pZ2VyLG5lZ3JvLGZhZ2dvdCxmYWcscmV0YXJkLHRyYW5ueSxjaGluayxnb29rLGtpa2UscGFraSxjb29uLHdldGJhY2ssbmF6aSxoaXRsZXIsc2llZ2hlaWwsc3dhc3Rpa2Esa2trLGhvbG9jYXVzdCxyZWljaCxzczg4LDE0ODgsd2hpdGVwb3dlcixnYXNjaGFtYmVyLGZ1Y2ssZmNrLHNoaXQsYml0Y2gsY3VudCxkaWNrLGNvY2sscHVzc3kscGVuaXMsdmFnaW5hLHdob3JlLHNsdXQsYmFzdGFyZCxhc3Nob2xlLGFyc2Vob2xlLHBvcm4sc2V4LHJhcGlzdCx3YW5rLHR3YXQsYm9sbG9jayxqaXp6LGRpbGRvLGJvb2IsdGl0cyxtaWxmLGhvcm55LG51ZGUsbmFrZWQsa2lsbHlvdXJzZWxmLGthbmluYSxjaGliYWksY2hlZWJ5ZSxsYW5qaWFvLGxhbmppbyxwdWtpbWFrLG5hYmVpLGNjYixrYW5uaW5hLGJhYmk=').split(',');
function lbBad(name) {
  const raw = String(name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const leet = raw.replace(/[0134578@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' })[c]);
  const squash = t => t.replace(/(.)\1+/g, '$1');
  return LB_BLOCK.some(w => raw.includes(w) || leet.includes(w) || (squash(w) === w && squash(leet).includes(w)));
}
function lbCleanName(s) { return String(s || '').replace(/[^A-Za-z0-9 ._-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
// Car looks on the board (Joshua 12-04): each record keeps the car id and its
// customisation at the moment it was set. Anyone can write to the board, so a
// look read back is rebuilt from known values only (anything else = default).
const LB_COLOUR_KEYS = ['body', 'stripe', 'trim', 'chrome', 'rims', 'glass', 'vinylc'];
const LB_PICK_KEYS = { stripes: () => STRIPES, vinyl: () => VINYL_NAMES, finish: () => FINISHES, rim: () => RIM_STYLES, decal: () => DECALS, nitro: () => NITRO_COLOURS, glow: () => UNDERGLOW };
function lbLookOut(c) {
  const out = {};
  for (const k of LB_COLOUR_KEYS) out[k] = c[k] == null ? null : c[k];
  for (const k in LB_PICK_KEYS) out[k] = c[k];
  out.num = c.num; out.vhue = c.vhue || 0;
  return JSON.stringify(out);
}
function lbLookIn(str) {
  let c = null;
  try { c = JSON.parse(String(str || '').slice(0, 600)); } catch (err) {}
  const out = Object.assign({}, DEFAULT_CUSTOM);
  if (!c || typeof c !== 'object') return out;
  const okCol = v => Number.isInteger(v) && v >= 0 && v <= 0xffffff;
  for (const k of LB_COLOUR_KEYS) if (okCol(c[k]) || (c[k] === null && k !== 'body')) out[k] = c[k];
  for (const k in LB_PICK_KEYS) if (typeof c[k] === 'string' && Object.prototype.hasOwnProperty.call(LB_PICK_KEYS[k](), c[k])) out[k] = c[k];
  if (Number.isInteger(c.num) && c.num >= 0 && c.num <= 99) out.num = c.num;
  if (Number.isInteger(c.vhue) && c.vhue >= 0 && c.vhue < 360) out.vhue = c.vhue;
  return out;
}
const lbCarId = (cid, name) => (BUILT_CARS.find(t => t.id === cid) || BUILT_CARS.find(t => t.name === name) || BUILT_CARS.find(t => t.id === 'drifter')).id;
async function lbFetch(url, body, token) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return j;
}
// anonymous sign-in; the refresh token keeps the same player id on this device
async function lbToken() {
  const a = lbJSON('lbAuth');
  if (a && a.id && a.exp > Date.now() + 60000) return a;
  let j, uid;
  if (a && a.refresh) {
    j = await lbFetch('https://securetoken.googleapis.com/v1/token?key=' + LB.key, { grant_type: 'refresh_token', refresh_token: a.refresh });
    j = { idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, localId: j.user_id };
  } else j = await lbFetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + LB.key, { returnSecureToken: true });
  uid = j.localId;
  const auth = { id: j.idToken, refresh: j.refreshToken, uid, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
  store.set('lbAuth', JSON.stringify(auth));
  return auth;
}
// post (or improve) this device's entry on one board
async function lbPost(board, e) {
  const auth = await lbToken();
  const doc = 'projects/' + LB.project + '/databases/(default)/documents/boards/' + board + '/times/' + auth.uid;
  const fields = { name: { stringValue: e.name }, lap: { doubleValue: e.lap }, car: { stringValue: e.car }, ver: { stringValue: e.ver } };
  const write = f => lbFetch(LB.docs + ':commit', { writes: [{ update: { name: doc, fields: f },
    updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }] }, auth.id);
  if (e.cid && e.look) {
    try { await write(Object.assign({ cid: { stringValue: e.cid }, look: { stringValue: e.look } }, fields)); }
    catch (err) { if (err.status === 403) await write(fields); else throw err; }   // older rules without car looks: post the time anyway
  } else await write(fields);
  const mine = lbJSON('lbMine') || {}; mine[board] = e.lap; store.set('lbMine', JSON.stringify(mine));
  const cars = lbJSON('lbCars') || {}; cars[board] = e.car; store.set('lbCars', JSON.stringify(cars));
  const looks = lbJSON('lbLooks') || {}; looks[board] = { cid: e.cid || '', look: e.look || '' }; store.set('lbLooks', JSON.stringify(looks));
}
// keep a time to post; sends everything waiting, returns 'posted', 'offline' or 'noname'
async function lbSubmit(board, lap, car, cid, look) {
  const pend = lbJSON('lbPending') || {};
  const mine = (lbJSON('lbMine') || {})[board];
  if (board && lap && (mine == null || lap < mine) && (!pend[board] || lap < pend[board].lap)) pend[board] = { lap, car, cid: cid || '', look: look || '' };
  store.set('lbPending', JSON.stringify(pend));
  const name = lbName();
  if (!Object.keys(pend).length) return 'posted';
  if (!name) return 'noname';
  let ok = true;
  for (const b of Object.keys(pend)) {
    try { await lbPost(b, { name, lap: pend[b].lap, car: pend[b].car, cid: pend[b].cid, look: pend[b].look, ver: SC2_VERSION.num }); delete pend[b]; }
    catch (err) {
      if (err.status === 400) delete pend[b];   // a malformed time is dropped; anything else waits and retries later
      else ok = false;
    }
  }
  store.set('lbPending', JSON.stringify(pend));
  return ok ? 'posted' : 'offline';
}
// top N, plus this device's own rank when it is outside them
async function lbLoad(board) {
  const parent = LB.docs + '/boards/' + board;
  const rows = await lbFetch(parent + ':runQuery', { structuredQuery: { from: [{ collectionId: 'times' }], orderBy: [{ field: { fieldPath: 'lap' }, direction: 'ASCENDING' }], limit: LB.top } });
  const auth = lbJSON('lbAuth'), uid = auth && auth.uid;
  const list = rows.filter(r => r.document).map(r => {
    const f = r.document.fields || {};
    const nm = f.name ? f.name.stringValue : '?';
    return { name: lbBad(nm) ? 'Driver' : nm, lap: f.lap ? +(f.lap.doubleValue != null ? f.lap.doubleValue : f.lap.integerValue) : null,
      car: f.car ? f.car.stringValue.replace(new RegExp('^(' + MAKES.map(m => m.name).join('|') + ') '), '') : '', me: !!uid && r.document.name.endsWith('/' + uid),
      cid: f.cid ? f.cid.stringValue : '', look: f.look ? f.look.stringValue : '' };
  });
  let me = null;
  const myLap = (lbJSON('lbMine') || {})[board];
  if (myLap != null && !list.some(r => r.me)) {
    try {
      const c = await lbFetch(parent + ':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'times' }],
        where: { fieldFilter: { field: { fieldPath: 'lap' }, op: 'LESS_THAN', value: { doubleValue: myLap } } } }, aggregations: [{ alias: 'n', count: {} }] } });
      const n = c[0] && c[0].result && c[0].result.aggregateFields && c[0].result.aggregateFields.n;
      if (n) me = { rank: +n.integerValue + 1, name: lbName() || 'You', lap: myLap, me: true };
    } catch (err) {}
  }
  return { list, me };
}
// the setup screen redraws on every click: reuse a board fetched in the last 30 s
const lbCache = {};
async function lbLoadCached(board) {
  const c = lbCache[board];
  if (c && performance.now() - c.at < 30000) return c.res;
  const res = await lbLoad(board);
  lbCache[board] = { at: performance.now(), res };
  return res;
}
function lbTable(res) {
  if (!res.list.length) return '<p class="lineinfo">No times yet. Set the first one!</p>';
  const row = (r, i) => '<tr' + (r.me ? ' class="me"' : '') + '><td>' + ordinal(i) + '</td><td>' + lbEsc(r.name) + '</td><td class="lbcar">' + lbEsc(r.car) + '</td><td>' + fmt(r.lap) + '</td></tr>';
  return '<table class="lbt">' + res.list.map((r, i) => row(r, i + 1)).join('') +
    (res.me ? '<tr class="gap"><td colspan="4">···</td></tr>' + row(res.me, res.me.rank) : '') + '</table>';
}
// fills a box with the board, the name form if needed, and the post status
async function lbFill(box, board, title, status) {
  if (!box) return;
  const nameForm = lbName() ? '<p class="lineinfo">Posting as <b>' + lbEsc(lbName()) + '</b> <button type="button" class="link" data-lbrename>Change name</button></p>' : '';
  const ask = '<div class="lbname"><input id="lbNameIn" maxlength="14" placeholder="Your driver name" autocomplete="off" value="' + lbEsc(lbName()) + '">' +
    '<button type="button" class="chip on" data-lbsave>' + (status === 'noname' ? 'Post my time' : 'Save name') + '</button></div>';
  const msg = status === 'offline' ? '<p class="lineinfo">Couldn\'t reach the leaderboard. Your time will post the next time you play online.</p>'
    : status === 'noname' ? '<p class="lineinfo">Add a driver name to post your time.</p>' : '';
  box.innerHTML = '<div class="label">' + title + '</div><p class="lineinfo">Loading…</p>';
  let body;
  let res = null;
  try { res = await (box.id === 'lbsetup' ? lbLoadCached(board) : lbLoad(board)); body = lbTable(res); }
  catch (err) { body = '<p class="lineinfo">The leaderboard is offline right now.</p>'; }
  const top3 = res ? res.list.slice(0, 3) : [];
  const pod = top3.length ? '<div class="lbpod"><div class="pn">' + [1, 0, 2].map(k => top3[k]
    ? '<div class="p' + (k + 1) + '"><b>' + ordinal(k + 1) + ' ' + lbEsc(top3[k].name) + '</b><span>' + lbEsc(top3[k].car) + '</span></div>' : '<div></div>').join('') + '</div></div>' : '';
  box.innerHTML = '<div class="label">' + title + '</div>' + pod + body + msg + (status === 'noname' || box.dataset.rename ? ask : nameForm);
  if (top3.length) lbPodium(box.querySelector('.lbpod'), top3);
  const save = box.querySelector('[data-lbsave]');
  if (save) save.addEventListener('click', async () => {
    const n = lbCleanName($('lbNameIn').value);
    if (n.length < 2) { $('lbNameIn').focus(); return; }
    if (lbBad(n)) {
      $('lbNameIn').value = ''; $('lbNameIn').placeholder = 'Please pick a different name'; $('lbNameIn').focus();
      return;
    }
    const renamed = lbName() && n !== lbName();
    store.set('lbName', n); delete box.dataset.rename;
    if (renamed) {                                   // re-post your best everywhere under the new name
      const mine = lbJSON('lbMine') || {}, cars = lbJSON('lbCars') || {}, looks = lbJSON('lbLooks') || {}, pend = lbJSON('lbPending') || {};
      for (const b in mine) if (!pend[b]) pend[b] = { lap: mine[b], car: cars[b] || '', cid: (looks[b] || {}).cid || '', look: (looks[b] || {}).look || '' };
      store.set('lbPending', JSON.stringify(pend));
    }
    lbFill(box, board, title, await lbSubmit());
  });
  const ren = box.querySelector('[data-lbrename]');
  if (ren) ren.addEventListener('click', () => { box.dataset.rename = '1'; lbFill(box, board, title); });
}
// Podium: one small renderer (made once, reused) showing the top 3 cars turning slowly
// on gold, silver and bronze blocks, each in the look saved with its record.
const lbPod = { r: null, scene: null, cam: null, cars: [], host: null };
// pull the camera back on narrow cards so all three blocks (about 15 m wide) always fit (Joshua 12-11: 2nd and 3rd were cut off)
function lbPodFit() {
  const half = 7.8, z = Math.max(12, half / (Math.tan(THREE.MathUtils.degToRad(lbPod.cam.fov / 2)) * lbPod.cam.aspect));
  lbPod.cam.position.set(0, 3.6 * z / 12, z); lbPod.cam.lookAt(0, 1.1, 0);
}
function lbPodium(host, top3) {
  if (!lbPod.r) {
    lbPod.r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    lbPod.r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    lbPod.scene = new THREE.Scene();
    lbPod.scene.add(new THREE.HemisphereLight(0xfff4e6, 0x3a2850, 1.0));
    const sun = new THREE.DirectionalLight(0xffe2c0, 0.85); sun.position.set(4, 9, 7); lbPod.scene.add(sun);
    lbPod.cam = new THREE.PerspectiveCamera(28, 2.5, 0.5, 100);
    [[0, 0.9, 0xe8b33a], [-4.8, 0.55, 0xc3c7d2], [4.8, 0.3, 0xc07a43]].forEach(([x, h, col]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.45, h, 28), new THREE.MeshLambertMaterial({ color: col }));
      b.position.set(x, h / 2, 0); lbPod.scene.add(b);
    });
    const tick = () => {
      if (!lbPod.host || !lbPod.host.isConnected || lbPod.host.offsetParent === null) { lbPod.running = false; return; }
      const w = lbPod.host.clientWidth, h = lbPod.r.domElement.clientHeight || 190;
      if (lbPod.r.domElement.width !== Math.round(w * lbPod.r.getPixelRatio()) || lbPod.r.domElement.height !== Math.round(h * lbPod.r.getPixelRatio())) { lbPod.r.setSize(w, h, false); lbPod.cam.aspect = w / h; lbPod.cam.updateProjectionMatrix(); lbPodFit(); }
      const t = performance.now() / 1000;
      lbPod.cars.forEach((m, k) => { m.group.rotation.y = t * 0.45 + k * 2.1; });
      lbPod.r.render(lbPod.scene, lbPod.cam);
      requestAnimationFrame(tick);
    };
    lbPod.tick = tick;
  }
  for (const m of lbPod.cars) lbPod.scene.remove(m.group);
  lbPod.cars = top3.map((row, k) => {
    const m = makeCarModel(0xffffff, lbCarId(row.cid, row.car), lbLookIn(row.look));
    scene.remove(m.group);
    m.cast.visible = false; m.beam.visible = false;
    const [x, h] = [[0, 0.9], [-4.8, 0.55], [4.8, 0.3]][k];
    m.group.position.set(x, h, 0); m.group.scale.setScalar(0.92);
    lbPod.scene.add(m.group);
    return m;
  });
  lbPodFit();
  host.insertBefore(lbPod.r.domElement, host.firstChild);
  lbPod.host = host;
  if (!lbPod.running) { lbPod.running = true; requestAnimationFrame(lbPod.tick); }
}
// Leaderboard card from the Time Trial setup screen
function lbOpen() {
  const el = $('lbview');
  el.innerHTML = '<div class="lbcard"><h2>Leaderboard</h2><p class="sub">' + lbEsc(TRACK.name) + ' · ' + difficulty + ' · best lap</p><div id="lbbox"></div>' +
    '<div class="nav"><button type="button" id="lbclose">Close</button></div></div>';
  el.classList.remove('hidden');
  $('lbclose').addEventListener('click', lbClose);
  $('lbclose').focus();
  lbFill($('lbbox'), lbBoard(), 'Top ' + LB.top);
}
function lbClose() { $('lbview').classList.add('hidden'); const b = $('lbbtn'); if (b) b.focus(); }
window.addEventListener('keydown', e => { if (e.code === 'Escape' && !$('lbview').classList.contains('hidden')) { e.stopImmediatePropagation(); lbClose(); } }, true);
setTimeout(() => { if (Object.keys(lbJSON('lbPending') || {}).length) lbSubmit().catch(() => {}); }, 3000);   // post any times left from an offline session

