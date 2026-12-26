// ---------------------------------------------------------------- online leaderboard
// Time Trial best clean laps, one board per track (+ direction) and difficulty,
// stored in Joshua's Firebase project (Cloud Firestore) through its REST API, so
// no extra scripts are loaded. Each copy of the game signs in anonymously and
// owns one entry per board (its best). Offline: times wait in localStorage and
// post the next time the game is online. Security rules: see sc2-firebase-rules.txt.
const LB = {
  key: 'AIzaSyCun4cbi1HaHyk-dFYFQMgAF70oekCQ43I',      // web API key: a public project id, not a secret
  project: 'sunset-circuit-2',
  top: 10,
  era: 'e2-'            // in front of every board's name; a new one starts all boards and ghosts empty (Joshua 12-24)
};
LB.docs = 'https://firestore.googleapis.com/v1/projects/' + LB.project + '/databases/(default)/documents';
const lbBoard = (def, diff) => LB.era + trialId((def || TRACK).id) + '_' + (diff || difficulty);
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
const LB_PICK_KEYS = { stripes: () => STRIPES, vinyl: () => VINYL_NAMES, finish: () => FINISHES, rim: () => RIM_STYLES, spoiler: () => SPOILERS, decal: () => DECALS, nitro: () => NITRO_COLOURS, glow: () => UNDERGLOW, antenna: () => ANTENNAS };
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
// Your worn title and banner travel inside the look (t and b), so the online rules stay as they are and older versions
// of the game simply skip them. Added at the moment of posting; readTitle / readBanner check them when they come back.
function lbStamp(look) {
  try { const out = JSON.stringify(Object.assign(JSON.parse(look), { t: wornTitle(), b: wornBanner() })); return out.length <= 600 ? out : look; } catch (err) { return look; }
}
function lbBadge(look) {
  try { const c = JSON.parse(look); return { title: String(c.t || ''), banner: readBanner(c.b) }; } catch (err) { return {}; }
}
// after a change of title, rank or banner: post your entries again with it, once
async function lbBadgeSync() {
  const now = wornTitle() + '|' + wornBanner();
  if (store.get('lbBadge') === now || !lbName() || !Object.keys(lbJSON('lbMine') || {}).length) return;
  if (await lbSubmit({ rename: true }) !== 'posted') return;
  store.set('lbBadge', now);
  for (const b in lbCache) delete lbCache[b];
}
async function lbFetch(url, body, token) {
  const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error((j.error && j.error.message) || ('HTTP ' + r.status)); e.status = r.status; throw e; }
  return j;
}
// anonymous sign-in; the refresh token keeps the same player id on this device
class LBStorageError extends Error {}
async function lbToken() {
  const a = lbJSON('lbAuth');
  // Never replace a damaged login or a missing login with existing posted times.
  // A new anonymous ID would strand the old leaderboard records.
  if (!a && (store.get('lbAuth') != null || Object.keys(lbJSON('lbMine') || {}).length))
    throw new LBStorageError();
  if (a && (!a.uid || !a.refresh)) throw new LBStorageError();
  if (a && a.id && a.exp > Date.now() + 60000) return a;
  let j, uid;
  if (a && a.refresh) {
    j = await lbFetch('https://securetoken.googleapis.com/v1/token?key=' + LB.key, { grant_type: 'refresh_token', refresh_token: a.refresh });
    j = { idToken: j.id_token, refreshToken: j.refresh_token, expiresIn: j.expires_in, localId: j.user_id };
  } else j = await lbFetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + LB.key, { returnSecureToken: true });
  uid = j.localId;
  if (!uid || !j.idToken || !j.refreshToken || (a && a.uid !== uid)) throw new Error('Invalid leaderboard identity');
  // Another tab may have signed in while this browser was waiting for Firebase.
  const current = lbJSON('lbAuth');
  if (!a && current?.uid) return lbToken();
  if (a && current?.uid !== uid) throw new LBStorageError();
  const auth = { id: j.idToken, refresh: j.refreshToken, uid, exp: Date.now() + (+j.expiresIn || 3600) * 1000 };
  const saved = JSON.stringify(auth);
  store.set('lbAuth', saved);
  // Storage may be blocked or full. Never post with an ID we cannot retain.
  if (store.get('lbAuth') !== saved) throw new LBStorageError();
  return auth;
}
// post (or improve) this device's entry on one board
async function lbPost(board, e) {
  const auth = await lbToken();
  const doc = 'projects/' + LB.project + '/databases/(default)/documents/boards/' + board + '/times/' + auth.uid;
  const fields = { name: { stringValue: e.name }, lap: { doubleValue: e.lap }, car: { stringValue: e.car }, ver: { stringValue: e.ver } };
  const write = (f, extra) => lbFetch(LB.docs + ':commit', { writes: [{ update: { name: doc, fields: f },
    updateTransforms: [{ fieldPath: 'at', setToServerValue: 'REQUEST_TIME' }] }].concat(extra || []) }, auth.id);
  const withLook = e.cid && e.look ? Object.assign({ cid: { stringValue: e.cid }, look: { stringValue: lbStamp(e.look) } }, fields) : fields;
  // ghosts (12-12): the lap's recording goes in boards/{board}/ghosts/{uid}, written in the same commit, and the
  // time gets gh = the ghost's lap so the setup screen knows which rows have one. A re-post of the same lap
  // (new name) keeps gh, since its ghost doc is still there.
  const ghostLaps = lbJSON('lbGhostLap') || {};
  const gh = e.ghost ? e.lap : ghostLaps[board] === e.lap ? e.lap : null;
  const ghostWrite = e.ghost ? [{ update: { name: 'projects/' + LB.project + '/databases/(default)/documents/boards/' + board + '/ghosts/' + auth.uid,
    fields: { lap: { doubleValue: e.lap }, g: { stringValue: e.ghost }, v: { integerValue: '1' } } } }] : null;
  let posted = false;
  if (gh != null) {
    try { await write(Object.assign({ gh: { doubleValue: gh } }, withLook), ghostWrite); posted = true; }
    catch (err) { if (err.status !== 403) throw err; }        // older rules without ghosts: post the time anyway
    if (posted && e.ghost) { ghostLaps[board] = e.lap; store.set('lbGhostLap', JSON.stringify(ghostLaps)); }
  }
  if (!posted && withLook !== fields) {
    try { await write(withLook); posted = true; }
    catch (err) { if (err.status !== 403) throw err; }        // older rules without car looks
  }
  if (!posted) await write(fields);
  const mine = lbJSON('lbMine') || {}; mine[board] = e.lap; store.set('lbMine', JSON.stringify(mine));
  const cars = lbJSON('lbCars') || {}; cars[board] = e.car; store.set('lbCars', JSON.stringify(cars));
  const looks = lbJSON('lbLooks') || {}; looks[board] = { cid: e.cid || '', look: e.look || '' }; store.set('lbLooks', JSON.stringify(looks));
}
// Serialise login and posting across tabs on the same origin. Older browsers
// still queue calls in this tab. Keep local edits independent of network waits.
let lbUploads = Promise.resolve();
function lbLock(key, work) {
  if (navigator.locks) return navigator.locks.request('sunset-circuit-v2-' + key, work);
  if (key === 'pending') return work(); // synchronous storage transaction
  const next = lbUploads.then(work);
  lbUploads = next.catch(() => {});
  return next;
}

function lbSavePending(pend) {
  const value = JSON.stringify(pend);
  store.set('lbPending', value);
  if (store.get('lbPending') !== value) throw new LBStorageError();
}

async function lbSubmit({ board, lap, car, cid, look, ghost, rename } = {}) {
  if (testMode) return 'test';                         // nothing from test mode goes online
  try {
    await lbLock('pending', () => {
      const pend = lbJSON('lbPending') || {}, mine = lbJSON('lbMine') || {};
      if (rename) {
        const cars = lbJSON('lbCars') || {}, looks = lbJSON('lbLooks') || {};
        for (const b in mine) if (!pend[b] || mine[b] < pend[b].lap)
          pend[b] = { lap: mine[b], car: cars[b] || '', cid: looks[b]?.cid || '', look: looks[b]?.look || '' };
      }
      if (board && lap && (mine[board] == null || lap < mine[board]) && (!pend[board] || lap < pend[board].lap))
        pend[board] = { lap, car, cid: cid || '', look: look || '', ghost: ghost || '' };
      if (Object.keys(pend).length) lbSavePending(pend);
    });
    return await lbLock('upload', lbFlush);
  } catch (err) { return err instanceof LBStorageError ? 'storage' : 'offline'; }
}

async function lbFlush() {
  const pend = lbJSON('lbPending') || {};
  if (!Object.keys(pend).length) return 'posted';
  const name = lbName();
  if (!name) return 'noname';
  let ok = true;
  for (const [b, entry] of Object.entries(pend)) {
    const best = (lbJSON('lbMine') || {})[b];
    try {
      if (best == null || entry.lap <= best)
        await lbPost(b, { ...entry, name, ver: SC2_VERSION.num });
    } catch (err) {
      if (err instanceof LBStorageError) return 'storage';
      if (err.status !== 400) { ok = false; continue; } // only discard malformed laps
    }
    // A faster lap or a rename may have arrived while the request was in flight.
    await lbLock('pending', () => {
      const latest = lbJSON('lbPending') || {};
      if (latest[b]?.lap === entry.lap && lbName() === name) {
        delete latest[b];
        lbSavePending(latest);
      }
    });
  }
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
      cid: f.cid ? f.cid.stringValue : '', look: f.look ? f.look.stringValue : '', ...lbBadge(f.look && f.look.stringValue), uid: r.document.name.split('/').pop(),
      ghost: !!f.gh && Math.abs(+(f.gh.doubleValue != null ? f.gh.doubleValue : f.gh.integerValue) - (f.lap ? +(f.lap.doubleValue != null ? f.lap.doubleValue : f.lap.integerValue) : -1)) < 0.002 };
  });
  let me = null;
  const myLap = (lbJSON('lbMine') || {})[board];
  if (myLap != null && !list.some(r => r.me)) {
    try {
      const c = await lbFetch(parent + ':runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'times' }],
        where: { fieldFilter: { field: { fieldPath: 'lap' }, op: 'LESS_THAN', value: { doubleValue: myLap } } } }, aggregations: [{ alias: 'n', count: {} }] } });
      const n = c[0] && c[0].result && c[0].result.aggregateFields && c[0].result.aggregateFields.n;
      if (n) me = { rank: +n.integerValue + 1, name: lbName() || 'You', lap: myLap, me: true, title: wornTitle(), banner: wornBanner() };
    } catch (err) {}
  }
  return { list, me };
}
// the setup screen redraws on every click: reuse a board fetched in the last 30 s
const lbCache = {};
const pendingBoards = new Map();
async function lbLoadCached(board) {
  const c = lbCache[board];
  if (c && performance.now() - c.at < 30000) return c.res;
  if (pendingBoards.has(board)) return pendingBoards.get(board);
  const request = lbLoad(board).then(res => {
    lbCache[board] = { at: performance.now(), res };
    return res;
  }).finally(() => pendingBoards.delete(board));
  pendingBoards.set(board, request);
  return request;
}
function ghostButton(r, i) {
  return r.ghost ? '<button type="button" class="gbtn" data-ghost="' + i + '" aria-label="Race ghost of ' +
    lbEsc(r.name) + '" title="Race this ghost">' + GHOST_ICON + '</button>' :
    '<span class="gnone" title="No ghost saved with this time">' + GHOST_ICON + '</span>';
}
function lbTable(res, offset = 0) {
  if (!res.list.length) return '<p class="lineinfo">No times yet. Set the first one!</p>';
  const row = (r, rank) => '<tr class="' + (r.me ? 'me' : '') + (r.banner ? ' ban ' + banClass(r.banner) : '') + '"><td>' + ordinal(rank) + '</td><td>' + titleHTML(r.title) + '<span>' + lbEsc(r.name) + '</span>' +
    '</td><td class="lbcar">' + lbEsc(r.car || '') + '</td><td>' + fmt(r.lap) + '</td>' +
    (offset ? '<td class="lbg">' + ghostButton(r, rank - 1) + '</td>' : '') + '</tr>';
  return '<table class="lbt' + (offset ? ' pick' : '') + '">' + res.list.map((r, i) => row(r, i + 1 + offset)).join('') +
    (res.me ? '<tr class="gap"><td colspan="4">···</td></tr>' + row(res.me, res.me.rank) : '') + '</table>';
}
const GHOST_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V10a7 7 0 0 1 14 0v11l-2.4-1.8L14.3 21 12 19.2 9.7 21l-2.3-1.8Z"/><circle cx="9.5" cy="10.5" r="1.4"/><circle cx="14.5" cy="10.5" r="1.4"/></svg>';
// The setup card and expanded picker share the same board snapshot.
function rivalCard(p) {
  return '<div class="rivalCard"><img alt="" src="' + p.preview + '"><div><small>YOUR RIVAL</small><b>' + lbEsc(p.name) +
    '</b><span>' + lbEsc(p.car) + ' · ' + fmt(p.lap) + '</span></div></div>';
}
function rivalStatus() {
  if (!ghostBoardOk()) return '';
  if (ghostPick.status === 'ready') return rivalCard(ghostPick);
  return '<span class="rivalStatus">' + (ghostPick.status === 'loading' ? 'Loading rival…' : 'Ghost unavailable. Choose another lap.') + '</span>';
}
async function trialSummary(box, board) {
  box.innerHTML = '<div id="setupMedals">' + medalRow() + '</div><div class="trialHead">TOP 3 <button type="button" id="expandBoard">Leaderboard ' + mi('full') + '</button></div>' +
    '<div class="quickTimes">Loading…</div><div id="pickedRival">' + rivalStatus() + '</div>';
  box.querySelector('#expandBoard').onclick = lbOpen;
  bindMedalRow(box);
  const times = box.querySelector('.quickTimes');
  try {
    const res = await lbLoadCached(board);
    if (times.isConnected) times.innerHTML = lbTable({ list: res.list.slice(0, 3) });
  } catch (err) { times.textContent = 'Leaderboard offline'; }
}

// Take one transparent snapshot using the podium renderer, then resume its animation.
function rivalPreview(row) {
  lbPodInit();
  const r = lbPod.r, stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(25, 2, 0.1, 50);
  const m = makeCarModel(0xffffff, lbCarId(row.cid, row.car), lbLookIn(row.look));
  stage.add(m.group); m.beam.visible = false;
  const sun = new THREE.DirectionalLight(0xfff2df, 0.88);
  sun.position.set(4, 7, 3); stage.add(sun, new THREE.HemisphereLight(0xfffaff, 0x9992b1, 1));
  cam.position.set(5.1, 2.25, 4.5); cam.lookAt(0, 0.79, 0);
  const size = r.getSize(new THREE.Vector2());
  r.setSize(320 / r.getPixelRatio(), 160 / r.getPixelRatio(), false);
  r.render(stage, cam);
  const img = r.domElement.toDataURL();
  r.setSize(size.x, size.y, false); r.render(lbPod.scene, lbPod.cam);
  m.paint.dispose(); m.glass.dispose(); applyAntenna(m, 'none');
  Object.values(m.parts).forEach(mat => mat.dispose());
  return img;
}
function refreshRival() {
  const p = ghostBoardOk() && ghostPick;
  if (p && !p.preview) p.preview = rivalPreview(p);
  const mini = $('pickedRival');
  if (mini) mini.innerHTML = rivalStatus();
  const medals = $('setupMedals');
  if (medals) { medals.innerHTML = medalRow(); bindMedalRow(medals); }
  const picker = $('trialPicker');
  if (!picker) return;
  picker.querySelectorAll('[data-ghost]').forEach(b => {
    const on = !!p && p.uid === b.dataset.uid;
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    b.closest('tr, .podChoice').toggleAttribute('data-gon', on);
  });
  $('rivalSelection').innerHTML = rivalStatus() || 'Choose a ghost to race its recorded lap.';
  $('clearRival').disabled = !p;
}
async function lbOpen() {
  const el = $('lbview'), board = lbBoard();
  el.innerHTML = '<div class="lbcard" id="trialPicker" role="dialog" aria-modal="true" aria-label="Time Trial leaderboard">' +
    '<div class="trialHead"><div><h2>Leaderboard</h2><div class="sub">' + lbEsc(TRACK.name) + ' · ' + difficulty + '</div></div>' +
    '<button type="button" class="mround" id="lbclose" aria-label="Close leaderboard">' + mi('back') + '</button></div>' +
    '<div id="trialTimes">Loading…</div><div class="trialFoot"><div id="rivalSelection" aria-live="polite"></div>' +
    '<button type="button" class="chip" id="clearRival">No ghost</button></div></div>';
  el.classList.remove('hidden'); $('panel').inert = true;
  $('lbclose').onclick = lbClose; $('lbclose').focus();
  $('clearRival').onclick = () => { ghostChoose(null); refreshRival(); $('lbclose').focus(); };
  refreshRival();
  const host = $('trialTimes');
  let res;
  try { res = await lbLoadCached(board); }
  catch (err) { host.textContent = 'The leaderboard is offline right now.'; return; }
  if (!host.isConnected || el.classList.contains('hidden')) return;
  const top = res.list.slice(0, 3);
  if (!top.length) { host.textContent = 'No times yet. Set the first one!'; return; }
  host.innerHTML = '<div class="lbpod"><div class="pn">' + [1, 0, 2].map(i => {
    const r = top[i];
    return r ? '<div class="podChoice p' + (i + 1) + '"><b>' + ordinal(i + 1) + ' ' + lbEsc(r.name) + '</b>' + titleHTML(r.title) + '<span>' +
      lbEsc(r.car) + '</span><strong>' + fmt(r.lap) + '</strong>' + ghostButton(r, i) + '</div>' : '<div></div>';
  }).join('') + '</div></div>' + (res.list.length > 3 ? lbTable({ list: res.list.slice(3, 10) }, 3) : '');
  lbPodium(host.querySelector('.lbpod'), top);
  host.querySelectorAll('[data-ghost]').forEach(b => {
    const row = res.list[+b.dataset.ghost];
    b.dataset.uid = row.uid;
    b.onclick = () => {
      const clear = ghostBoardOk() && ghostPick.uid === row.uid && ghostPick.status !== 'failed';
      const request = ghostChoose(clear ? null : row, board);
      refreshRival();
      request.then(refreshRival);
    };
  });
  refreshRival();
}

async function lbFill(box, board, title, status) {
  if (!box) return;
  const nameForm = lbName() ? '<p class="lineinfo">Posting as <b>' + lbEsc(lbName()) + '</b> <button type="button" class="link" data-lbrename>Change name</button></p>' : '';
  const ask = '<div class="lbname"><input id="lbNameIn" maxlength="14" placeholder="Your driver name" autocomplete="off" value="' + lbEsc(lbName()) + '">' +
    '<button type="button" class="chip on" data-lbsave>' + (status === 'noname' ? 'Post my time' : 'Save name') + '</button></div>';
  const msg = status === 'storage' ? '<p class="lineinfo">Upload paused. Check your browser storage and use your original player profile.</p>'
    : status === 'offline' ? '<p class="lineinfo">Couldn\'t reach the leaderboard. Your time will post the next time you play online.</p>'
    : status === 'test' ? '<p class="lineinfo">Test mode: these laps were not posted.</p>'
    : status === 'noname' ? '<p class="lineinfo">Add a driver name to post your time.</p>' : '';
  box.innerHTML = '<div class="label">' + title + '</div><p class="lineinfo">Loading…</p>';
  let body;
  let res = null;
  try { res = await lbLoad(board); body = lbTable(res); }
  catch (err) { body = '<p class="lineinfo">The leaderboard is offline right now.</p>'; }
  if (!box.isConnected) return;
  const top3 = res ? res.list.slice(0, 3) : [];
  const pod = top3.length ? '<div class="lbpod"><div class="pn">' + [1, 0, 2].map(k => top3[k]
    ? '<div class="p' + (k + 1) + '"><b>' + ordinal(k + 1) + ' ' + lbEsc(top3[k].name) + '</b>' + titleHTML(top3[k].title) + '<span>' + lbEsc(top3[k].car) + '</span></div>' : '<div></div>').join('') + '</div></div>' : '';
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
    delete box.dataset.rename;
    lbFill(box, board, title, await setDriverName(n));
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
// the podium renderer, made on first use (also takes the rival snapshots)
function lbPodInit() {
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
      const pr = Math.min(2, window.devicePixelRatio || 1) * uiS; if (lbPod.r.getPixelRatio() !== pr) lbPod.r.setPixelRatio(pr);   // stay sharp under the --ui zoom
      if (lbPod.r.domElement.width !== Math.round(w * lbPod.r.getPixelRatio()) || lbPod.r.domElement.height !== Math.round(h * lbPod.r.getPixelRatio())) { lbPod.r.setSize(w, h, false); lbPod.cam.aspect = w / h; lbPod.cam.updateProjectionMatrix(); lbPodFit(); }
      const t = performance.now() / 1000;
      lbPod.cars.forEach((m, k) => { m.group.rotation.y = t * 0.45 + k * 2.1; });
      lbPod.r.render(lbPod.scene, lbPod.cam);
      requestAnimationFrame(tick);
    };
    lbPod.tick = tick;
  }
}
function lbPodium(host, top3) {
  lbPodInit();
  for (const m of lbPod.cars) { lbPod.scene.remove(m.group); applyAntenna(m, 'none'); }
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
function lbClose() {
  const target = $('trialPicker') ? $('expandBoard') : $('lbbtn');
  $('lbview').classList.add('hidden'); $('lbview').replaceChildren();
  $('panel').inert = false;
  if (target) target.focus();
}
window.addEventListener('keydown', e => { if (e.code === 'Escape' && !$('lbview').classList.contains('hidden')) { e.stopImmediatePropagation(); lbClose(); } }, true);
setTimeout(() => { if (Object.keys(lbJSON('lbPending') || {}).length) lbSubmit().catch(() => {}); }, 3000);   // post any times left from an offline session
setTimeout(() => lbBadgeSync().catch(() => {}), 6000);        // a title that went up a rank since your last post
