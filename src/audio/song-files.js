// ---------------------------------------------------------------- song files
// Joshua 12-26: songs are not inside index.html. An @song line in SONGS is the address of assets/music/name.ogg, which
// is downloaded the first time it plays and then kept in this browser, so it is only downloaded once. In the offline
// version the same line holds the song itself, and nothing is downloaded.
const SONG_STORE = 'sc2-songs';          // the browser's own storage for downloaded songs (Settings > Downloaded music)
const SONG_STALL = 15000;                // ms without any data before a download is given up
const inFile = file => file.startsWith('data:');
const songBytes = b => { const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
async function songStore() { try { return await caches.open(SONG_STORE); } catch (e) { return null; } }      // none on file:// pages
const songKept = async file => inFile(file) || !!await (await songStore())?.match(file);

// One job per file being fetched, shared by the race and the radio: `bytes` when it is all here, `far` as soon as it
// turns out to need a download, `part` 0..1 so far.
const songJobs = new Map();
function songJob(file) {
  let job = songJobs.get(file);
  if (job) return job;
  job = { part: 0 };
  job.far = new Promise(far => { job.bytes = fetchSong(file, job, far).finally(() => songJobs.delete(file)); });
  songJobs.set(file, job);
  return job;
}
async function fetchSong(file, job, far) {
  if (inFile(file)) return songBytes(file.slice(file.indexOf(',') + 1));
  const kept = await songStore(), had = kept && await kept.match(file);
  if (had) return had.arrayBuffer();
  far();
  let bytes;
  try { bytes = await downloadSong(file, job, kept); }
  catch (e) {                            // one more try, after a second
    if (!e.offline || location.protocol === 'file:') throw e;
    await new Promise(r => setTimeout(r, 1000));
    bytes = await downloadSong(file, job, kept);
  }
  if (kept) keepSong(kept, file, new Response(bytes, { headers: { 'Content-Type': 'audio/ogg' } }));
  return bytes;
}
async function downloadSong(file, job, kept) {
  const stop = new AbortController();
  let timer = 0, missing = false;
  const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), SONG_STALL); };
  try {
    alive(); job.part = 0;
    const r = await fetch(file, { signal: stop.signal, cache: kept ? 'no-store' : 'default' });      // no second copy in the browser's cache
    missing = r.status === 404;
    if (!r.ok || /text\/html/.test(r.headers.get('Content-Type'))) throw new Error('song not found');     // html: a Wi-Fi sign-in page
    const size = +r.headers.get('Content-Length'), reader = r.body.getReader(), parts = [];
    let n = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      alive(); parts.push(value); n += value.length;
      if (size) job.part = Math.min(1, n / size);
    }
    return await new Blob(parts).arrayBuffer();
  } catch (e) {
    throw Object.assign(new Error('song not downloaded: ' + file), { offline: !missing });
  } finally { clearTimeout(timer); }
}
let songsTidied = false;
async function keepSong(kept, file, copy) {
  try {
    await kept.put(file, copy);
    if (songsTidied) return;
    songsTidied = true;                  // once a visit: drop songs that were replaced or left the game
    const now = new Set(Object.values(SONGS).flatMap(s => [s.file, s.sting]).filter(Boolean).map(f => new URL(f, location.href).href));
    for (const key of await kept.keys()) if (!now.has(key.url)) await kept.delete(key);
  } catch (e) {}                         // storage full: the song still plays
}
async function songsKept() {
  const kept = await songStore(), keys = kept ? await kept.keys() : [];
  let bytes = 0;
  for (const key of keys) bytes += (await (await kept.match(key)).blob()).size;
  return { songs: keys.filter(k => !k.url.includes('-finish.')).length, bytes };
}
const clearSongs = () => caches.delete(SONG_STORE);
window.addEventListener('online', () => { radio.wait = 0; });

