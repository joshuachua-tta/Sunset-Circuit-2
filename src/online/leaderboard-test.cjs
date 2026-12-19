// Offline regression test. Run with node src/online/leaderboard-test.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = file => fs.readFileSync(require.resolve(file), 'utf8');
const source = read('./leaderboard.js'), menus = read('../menus/menus.js');
const tab = new Function('store', 'navigator', 'lbFetch', 'SC2_VERSION',
  source.slice(0, source.indexOf('async function lbFetch')) +
  source.slice(source.indexOf('class LBStorageError'), source.indexOf('// top N,')) +
  menus.slice(menus.indexOf('function setDriverName'), menus.indexOf('// back one screen')) +
  'return { submit: lbSubmit, rename: setDriverName };');

async function test(shared) {
  const store = new Map([['lbName', 'driver']]), locks = new Map(), docs = new Map();
  let ids = 0, posts = 0, offline = false, refreshes = 0;
  const navigator = shared ? { locks: { request(key, fn) {
    const p = (locks.get(key) || Promise.resolve()).then(fn);
    locks.set(key, p.catch(() => {}));
    return p;
  } } } : {};
  const fetch = async (url, body) => {
    await new Promise(resolve => setImmediate(resolve));
    if (offline) throw Error('offline');
    if (url.includes('signUp')) return { localId: 'id' + ++ids, idToken: 'fake', refreshToken: 'fake' };
    if (url.includes('/token?')) {
      refreshes++;
      return { user_id: 'id1', id_token: 'updated', refresh_token: 'updated' };
    }
    const w = body.writes[0].update;
    posts++;
    docs.set(w.name, w.fields);
    return {};
  };
  const open = () => tab(store, navigator, fetch, { num: 'test' });
  const a = open(), b = shared ? open() : a;
  const lap = (page, time) => page.submit({ board: 'sunset_Medium', lap: time, car: 'Buck' });
  await Promise.all([lap(a, 31.9), lap(b, 31.9)]);
  assert.equal(ids, 1);
  assert.equal(posts, 1);
  await Promise.all([lap(a, 29.4), lap(b, 32)]);
  assert.equal(docs.size, 1);
  const record = () => [...docs.values()][0];
  assert.equal(record().lap.doubleValue, 29.4);
  assert.equal(posts, 2);
  const first = lap(a, 29);
  await new Promise(resolve => setImmediate(resolve));
  await Promise.all([first, lap(b, 28), b.rename('renamed')]);
  assert.equal(record().name.stringValue, 'renamed');
  assert.equal(record().lap.doubleValue, 28);
  offline = true;
  assert.equal(await lap(a, 27), 'offline');
  offline = false;
  store.set('lbAuth', JSON.stringify({ ...JSON.parse(store.get('lbAuth')), exp: 0 }));
  const reload = open();
  await Promise.all([reload.submit(), (shared ? b : reload).submit()]);
  assert.equal(refreshes, 1);
  assert.equal(record().lap.doubleValue, 27);
  assert.deepEqual(JSON.parse(store.get('lbPending')), {});
  store.delete('lbAuth');
  assert.equal(await lap(a, 26), 'storage');
  assert.equal(ids, 1);
  store.clear();
  assert.equal(await lap(a, 25), 'noname');
  store.set('lbName', 'new');
  const save = store.set.bind(store);
  store.set = (k, v) => { if (k !== 'lbAuth') save(k, v); };
  assert.equal(await a.submit(), 'storage');
  assert.equal(docs.size, 1);
  assert.equal(record().lap.doubleValue, 27);
  console.log(shared ? 'Two tabs passed' : 'Single tab fallback passed');
}
test(false).then(() => test(true));
