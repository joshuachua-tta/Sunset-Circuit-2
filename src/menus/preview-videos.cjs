// Node-only. Records the 20-second track preview videos in assets/previews (track select and championships).
// Run it after changing a track, its scenery or its start line. It films the built index.html, so build first:
//   node src/menus/preview-videos.cjs                 every track, both directions
//   node src/menus/preview-videos.cjs sunset veil-rev only these
// Needs Edge or Chrome, and an ffmpeg with libx264: on PATH, in FFMPEG=<path>, or --ffmpeg=<path>.
// Other options: --out=<folder>, --game=<index.html to film>, --jobs=<videos at a time, 3>, --browser=<path>
//                --stills=<seconds,seconds> saves PNG pictures of those moments instead of the videos
// It films a copy of the game in a temporary folder and blocks the network, so nothing reaches the leaderboard.
//
// Each video: 10 s circling the whole track, then 10 s flying along its longer side, with a dissolve between them
// and back to the start, so it loops. The shots are Joshua's: ask before changing them.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), os = require('node:os');
const { spawn, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), W = 640, H = 360, FPS = 30;
const arg = (name, other) => { const a = process.argv.find(a => a.startsWith('--' + name + '=')); return a ? a.slice(name.length + 3) : other; };
const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const OUT = path.resolve(arg('out', path.join(ROOT, 'assets', 'previews'))), JOBS = +arg('jobs', 3);
const STILLS = arg('stills') ? arg('stills').split(',').map(Number) : null;
const FFMPEG = arg('ffmpeg', process.env.FFMPEG || 'ffmpeg');
const BROWSER = arg('browser') || ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => fs.existsSync(f));

// ---- runs inside the game's own script, so it can use everything in it
function filming(W, H, FPS) {
  const ORBIT = 10, PAN = 10, PAN_SPEED = 50, FADE = 0.65, PERIOD = ORBIT + PAN;      // seconds, metres per second
  const PAN_DROP = 20;                     // second shot: 20 m lower than first made, still aimed at the middle of the track (Joshua 12-24)
  const orbitCam = new THREE.PerspectiveCamera(52, W / H, 5, 6000), panCam = orbitCam.clone();
  const pic = document.createElement('canvas'); pic.width = W; pic.height = H;
  const g = pic.getContext('2d', { willReadFrequently: true });
  const fog = scene.fog;                  // off while filming from this high up; the game sets its colours for each track
  g.imageSmoothingQuality = 'high';
  let shots;
  function plan(def) {
    const x0 = Math.min(...PX), x1 = Math.max(...PX), z0 = Math.min(...PZ), z1 = Math.max(...PZ), top = Math.max(...H_());
    const centre = new THREE.Vector3((x0 + x1) / 2, (Math.min(...H_()) + top) / 2, (z0 + z1) / 2);
    let radius = 0;
    for (let i = 0; i < SAMPLES; i++) radius = Math.max(radius, Math.hypot(PX[i] - centre.x, H_()[i] - centre.y, PZ[i] - centre.z));
    // The second shot travels along the longer side, looking across it. Reverse films the other side, the other way.
    const alongX = x1 - x0 >= z1 - z0, sign = def.reversed ? -1 : 1, depth = alongX ? z1 - z0 : x1 - x0;
    const axis = new THREE.Vector3(alongX ? sign : 0, 0, alongX ? 0 : sign);
    const eye = centre.clone().addScaledVector(new THREE.Vector3(axis.z, 0, -axis.x), depth * 0.78);
    eye.y = top + Math.max(depth * 0.39, def.theme.scenery === 'city' ? 135 : 90);
    eye.y -= PAN_DROP; panCam.position.copy(eye); panCam.lookAt(centre);
    orbitCam.setViewOffset(16, 9, 0, 1.4, 16, 9); panCam.setViewOffset(16, 9, 0, 0.8, 16, 9);      // the track sits clear of the name along the bottom
    return { centre, distance: (radius + ROAD_HALF) * 1.48, start: eye.addScaledVector(axis, -PAN * PAN_SPEED / 2), axis, spin: def.reversed ? -10 : 10 };
  }
  const H_ = () => TRACK.data.H;
  function draw(cam, time, alpha) {
    const { centre, distance, start, axis, spin } = shots;
    if (cam === orbitCam) {
      const a = (30 + spin * time) * Math.PI / 180;
      cam.position.set(Math.sin(a) * 0.8, 0.6, Math.cos(a) * 0.8).multiplyScalar(distance).add(centre); cam.lookAt(centre);
    } else cam.position.copy(start).addScaledVector(axis, (time - ORBIT) * PAN_SPEED);
    clock = time + PERIOD;                  // never negative, and what moves by the clock carries on through the loop
    updateBackdrop();
    for (const ring of backdrops) ring.visible = false;               // painted for a driver's eyes: from up here the hills would hang in the sea or the snow
    if (typeof updateSkyLife === 'function') updateSkyLife();
    renderer.render(scene, cam);
    g.globalAlpha = alpha; g.drawImage(canvas, 0, 0, W, H); g.globalAlpha = 1;
  }
  function frameAt(time) {
    if (time < ORBIT) draw(orbitCam, time, 1); else draw(panCam, time, 1);
    const left = (time < ORBIT ? ORBIT : PERIOD) - time;
    if (left < FADE) draw(time < ORBIT ? panCam : orbitCam, time < ORBIT ? time : time - PERIOD, 1 - left / FADE);
  }
  function open(id) {
    let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;     // the same scenery every time
    scene.fog = fog;
    const def = ALL_TRACKS.find(t => t.id === id);
    reverseOn = !!def.reversed; loadTrack(def); if (world?.userData.trackId !== TRACK.id) buildWorld();
    menuGrid(); clock = 0; updateCamera(0);
    renderer.setPixelRatio(1); renderer.setSize(W * 2, H * 2, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, W * 2, H * 2);         // filmed at double size: the shrunk picture shimmers less
    scene.fog = null; shots = plan(TRACK);
  }
  window.previewFilm = {
    ids: () => ALL_TRACKS.map(t => t.id),
    gpu: () => { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; },
    async still(id, t) { open(id); frameAt(t); return pic.toDataURL('image/png').split(',')[1]; },
    async video(id) {
      open(id);
      const n = PERIOD * FPS, batch = 15, size = W * H * 4;
      let sent = Promise.resolve();
      for (let f = 0; f < n; f += batch) {
        const bytes = new Uint8Array(size * batch);
        for (let k = 0; k < batch; k++) { updateTunnel(1 / FPS); frameAt((f + k) / FPS); bytes.set(g.getImageData(0, 0, W, H).data, k * size); }
        await sent; sent = fetch('/frames/' + id, { method: 'POST', body: bytes }).then(r => { if (!r.ok) throw Error('frames refused'); });
      }
      await sent;
    }
  };
}

// ---- the copy of the game
let html = fs.readFileSync(arg('game', path.join(ROOT, 'index.html')), 'utf8');
const swap = (from, to) => { if (html.split(from).length !== 2) throw Error('index.html has changed, not found once: ' + from); html = html.replace(from, () => to); };
swap('requestAnimationFrame(frame);', 'if (!window.previewFilm) requestAnimationFrame(frame);');
swap('window.SunsetCircuit = {', '(' + filming + ')(' + [W, H, FPS] + ');\nwindow.SunsetCircuit = {');

const encoders = {};
const server = http.createServer((req, res) => {
  const id = req.url.split('/')[2];
  if (req.method === 'POST' && encoders[id]) {
    req.on('end', () => res.end('ok')); req.pipe(encoders[id].stdin, { end: false });
  } else if (req.url === '/') { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(html); }
  else { res.statusCode = 404; res.end(); }
});
const wait = ms => new Promise(r => setTimeout(r, ms));

async function openPage(n, address, temp) {
  const dir = path.join(temp, 'browser' + n), env = Object.assign({}, process.env); delete env.ELECTRON_RUN_AS_NODE;
  const app = spawn(BROWSER, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--mute-audio', '--no-first-run', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1', '--window-size=1280,720',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { env, stdio: 'ignore' });
  let port, page;
  for (let i = 0; i < 80 && !page; i++) {
    await wait(250);
    try { port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]; page = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(p => p.type === 'page'); } catch (err) {}
  }
  if (!page) { app.kill(); throw Error('the browser did not start'); }
  const ws = new WebSocket(page.webSocketDebuggerUrl), calls = {}, errors = []; await new Promise(r => { ws.onopen = r; });
  let last = 0;
  ws.onmessage = m => {
    const d = JSON.parse(m.data);
    if (d.id) { calls[d.id](d); delete calls[d.id]; }
    else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise(r => { calls[++last] = r; ws.send(JSON.stringify({ id: last, method, params })); });
  const run = async s => {
    const r = (await send('Runtime.evaluate', { expression: s, awaitPromise: true, returnByValue: true })).result;
    if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.navigate', { url: address });
  for (let i = 0; ; i++) { if (await run('!!window.previewFilm')) break; if (i > 120) throw Error('the game did not start: ' + errors.join('\n')); await wait(250); }
  return { run, errors, close: async () => { send('Browser.close'); await Promise.race([new Promise(r => app.once('exit', r)), wait(4000)]); app.kill(); } };
}

async function film(page, id) {
  const file = path.join(OUT, id + '.mp4'), part = file + '.part';
  const enc = encoders[id] = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-r', String(FPS), '-i', '-',
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_range', 'tv',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-movflags', '+faststart', '-f', 'mp4', part], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => { enc.on('error', no); enc.on('close', c => c ? no(Error('ffmpeg stopped: ' + c)) : ok()); });
  done.catch(() => {}); enc.stdin.on('error', () => {});
  await page.run('previewFilm.video(' + JSON.stringify(id) + ')'); enc.stdin.end(); await done; delete encoders[id];
  const was = fs.existsSync(file) ? fs.statSync(file).size : 0;
  fs.renameSync(part, file);
  console.log(id.padEnd(18), (fs.statSync(file).size / 1e6).toFixed(2) + ' MB' + (was ? ', was ' + (was / 1e6).toFixed(2) : ''));
}

(async () => {
  if (!BROWSER) throw Error('no Edge or Chrome found: use --browser=<path>');
  if (!STILLS && spawnSync(FFMPEG, ['-version']).status !== 0) throw Error('no ffmpeg found: use --ffmpeg=<path>');
  fs.mkdirSync(OUT, { recursive: true });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'sc2-previews-')), pages = [], start = Date.now(), failed = [];
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const address = 'http://127.0.0.1:' + server.address().port + '/';
  try {
    const first = await openPage(0, address, temp); pages.push(first);
    console.log('Filming with ' + await first.run('previewFilm.gpu()'));
    const all = await first.run('previewFilm.ids()'), wrong = only.filter(id => !all.includes(id));
    if (wrong.length) throw Error('no such track: ' + wrong.join(', '));
    const todo = only.length ? only.slice() : all;
    while (pages.length < Math.min(JOBS, todo.length)) pages.push(await openPage(pages.length, address, temp));
    await Promise.all(pages.map(async page => {
      for (let id; (id = todo.shift());) {
        try {
          if (STILLS) for (const t of STILLS) fs.writeFileSync(path.join(OUT, id + '-' + t + '.png'), Buffer.from(await page.run('previewFilm.still(' + JSON.stringify(id) + ',' + t + ')'), 'base64'));
          else await film(page, id);
        } catch (err) { failed.push(id); console.error(id + ' FAILED: ' + err.message); encoders[id]?.kill(); fs.rmSync(path.join(OUT, id + '.mp4.part'), { force: true }); }
      }
      if (page.errors.length) console.error('Errors in the game:\n' + [...new Set(page.errors)].join('\n'));
    }));
  } finally {
    for (const page of pages) await page.close();
    server.close(); server.closeAllConnections();
    try { fs.rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (err) {}
  }
  console.log((failed.length ? 'Failed: ' + failed.join(', ') : 'All done') + ' in ' + Math.round((Date.now() - start) / 1000) + ' s');
  process.exit(failed.length ? 1 : 0);
})().catch(err => { console.error(err.message); process.exit(1); });
