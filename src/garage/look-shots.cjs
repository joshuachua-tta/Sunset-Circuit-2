// Node-only. Takes the still pictures of every Garage look (Joshua 12-24): matte black cars, so only the look
// stands out. Run it after adding or changing a look, then node build.js:
//   node src/garage/look-shots.cjs       opens a page in your browser; it saves the pictures and stops by itself
//   add --cars to retake only the car pictures of the Cars tab
// It uses the built index.html, so build first. Writes assets/looks/<kind>.webp (all looks of a kind on one sheet)
// and garage/look-sheets.js, which says where each look is on its sheet. Never edit those by hand.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const ROOT = path.join(__dirname, '..', '..'), OUT = path.join(ROOT, 'assets', 'looks'), COLS = 5, PORT = 47832;

// The Cars tab uses a separate transparent sheet in BUILT_CARS order, four tiers per row.
// runs inside the game's own script, so it can use everything in it
function shots(COLS, CARS_ONLY) {
  const DAY = ['#9fabc6', '#eef1f6'], NIGHT = ['#3d4470', '#1a1e36'], ORANGE = 0xffa02e, W = 1280, H = 800;
  const stage = new THREE.Scene(), cam = new THREE.PerspectiveCamera(29, W / H, 0.05, 40);
  showroom.children.filter(o => o.isLight).forEach(l => stage.add(l.clone()));
  const black = new THREE.MeshPhongMaterial({ color: 0x17181c, specular: 0x222226, shininess: 12 }), dark = new THREE.MeshPhongMaterial({ color: 0x0a0b0f, specular: 0x666a78, shininess: 70 });
  const lit = new THREE.MeshPhongMaterial({ color: ORANGE, specular: 0x888888, shininess: 60 });
  const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; return g; };
  const sky = pair => canvasTexture(8, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, pair[0]); gr.addColorStop(1, pair[1]); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const skies = { day: sky(DAY), night: sky(NIGHT) };
  // The view: yaw (0 = in front), pitch, distance, and the point it looks at. keep: the part of the car that is not black.
    const SETS = {
    part: id => ({ car: id === 'chrome' ? 'buck' : 'rally', keep: id, looks: { body: ORANGE, trim: ORANGE, chrome: ORANGE }, view: [0.85, 0.22, 6, 0, 0.75, 0] }),
    finish: id => ({ car: 'gt', keep: 'body', looks: { finish: id, body: 0xb0101c }, view: [0.85, 0.28, 4.1, 0.1, 0.6, 0.85] }),
    vinyl: id => ({ car: 'gt', looks: { vinyl: id, vinylc: 0xff7a1e }, view: [1.18, 0.24, 6.2, 0, 0.55, 0.03] }),
    stripes: id => ({ car: 'gt', looks: { stripes: id, stripe: 0xffffff }, view: [0.6, 0.6, 6.7, 0, 0.35, 0] }),
    rim: id => ({ car: 'gt', keep: 'rims', looks: { rim: id, rims: 0xa4aab6 }, view: [1.32, 0.08, 1.81, 0.86, 0.39, 1.362] }),
    spoiler: id => ({ car: 'drifter', looks: { spoiler: id, trim: 0xaeb4c2 }, view: [2.5, 0.3, 3.7, 0, 1.0, -1.6], paint: ORANGE }),
    antenna: id => ({ car: 'minos', looks: { antenna: id }, view: [3.75, 0.1, 1.95, -0.46, 1.76, -0.67] }),
    decal: id => ({ car: 'gt', looks: { decal: id, num: 7 }, view: [1.35, 0.12, 1.5, 0.89, 0.61, -0.056] }),
    nitro: id => ({ car: 'raijin', looks: { nitro: id }, view: [2.4, 0.2, 1.75, 0.08, 0.42, -2.45], sky: 'night', flames: true }),
    glow: id => ({ car: 'kuruma', looks: { glow: id }, view: [0.8, 0.28, 6.2, 0, 0.4, 0.15], sky: 'night' })
  };
  // looks that change colour show their colours side by side: x = 0 (left) to 1
  const hsl = h => new THREE.Color().setHSL(h, 1, 0.55), mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k);
  const SWEEP = { rainbow: x => hsl(x * 0.85), prism: x => hsl((x * 1.7) % 1), police: x => new THREE.Color(x < 0.5 ? 0xff2030 : 0x2050ff), fire: x => mix(0xff3a00, 0xffc020, 0.5 + 0.5 * Math.sin(x * 22)),
    aurora: x => mix(0x30ff90, 0x9040ff, x), ocean: x => mix(0x00e0ff, 0x2040ff, x), halo: x => mix(0xffc93a, 0xfffbe8, x), legend: x => x < 0.5 ? mix(0xffe066, 0xff4f9a, x * 2) : mix(0xff4f9a, 0x5a2bd6, x * 2 - 1) };
  function shot(kind, id) {
    const o = SETS[kind](id), m = makeCarModel(0x17181c, o.car), own = [], glows = new Set();
    stage.add(m.group); m.group.position.set(0, 0, 0); m.group.rotation.set(0, 0, 0);
    m.group.traverse(x => { if (x.isMesh) own.push(x); });
    for (const f of [m.ug, ...m.flames]) f.traverse(x => glows.add(x));
    applyCustom(m, Object.assign({}, DEFAULT_CUSTOM, { body: 0x17181c, finish: 'matte' }, o.looks));
    const kept = { body: x => x.material === m.paint, trim: x => x.material === m.parts.trim, chrome: x => x.material === m.parts.chrome, rims: x => m.rims.includes(x) || m.tyres.includes(x) }[o.keep] || (() => false);
    for (const x of own) {
      if (glows.has(x) || kept(x)) continue;
      if (x.material === m.glass) x.material = o.keep === 'glass' ? lit : dark;
      else if (x.material.transparent) x.visible = false;
      else x.material = black;
    }
    if (o.paint) m.paint.color.setHex(o.paint);               // a new spoiler wears the body paint
    m.flames.forEach(f => { f.visible = !!o.flames; f.scale.set(1.15, 1.15, 1.3); });
    if (kind === 'glow') { m.ugPool.opacity = 1; for (let i = 0; i < 2; i++) m.group.add(m.ug.clone()); }     // brighter, to read at this size
    const [yaw, pitch, dist, x, y, z] = o.view, r = dist * Math.cos(pitch);
    cam.position.set(x + Math.sin(yaw) * r, y + dist * Math.sin(pitch), z + Math.cos(yaw) * r); cam.lookAt(x, y, z);
    stage.background = skies[o.sky || 'day'];
    const take = () => { renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H); renderer.render(stage, cam); };
    const g = canvasOf(640, 400), sweep = kind === 'glow' ? SWEEP[id] : kind === 'nitro' && id === 'rainbow' ? SWEEP.rainbow : null, n = sweep ? 160 : 1;
    for (let i = 0; i < n; i++) {
      if (sweep) for (const mat of kind === 'glow' ? [m.ugPool] : [m.flame]) mat.color.copy(sweep(i / (n - 1)));
      take(); g.drawImage(canvas, W * i / n, 0, W / n, H, 640 * i / n, 0, 640 / n, 400);
    }
    stage.remove(m.group); applyAntenna(m, 'none');
    return g.canvas;
  }
  const looks = { part: BODY_PARTS.map(p => p[0]), finish: Object.keys(FINISHES), vinyl: Object.keys(VINYL_NAMES), stripes: Object.keys(STRIPES).filter(k => k !== 'none'), rim: Object.keys(RIM_STYLES), spoiler: Object.keys(SPOILERS),
    antenna: Object.keys(ANTENNAS), decal: Object.keys(DECALS), nitro: Object.keys(NITRO_COLOURS), glow: Object.keys(UNDERGLOW), speedo: Object.keys(SPEEDOS) };
  async function carSprites() {
    const sheet = canvasOf(4 * 320, Math.ceil(BUILT_CARS.length / 4) * 160);
    const camera = new THREE.PerspectiveCamera(26, 2, .05, 50);
    const view = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    view.setSize(640, 320);
    const colours = [0xf05234, 0xffb01a, 0x4387f5, 0xefefef, 0x39ccb4];
    BUILT_CARS.forEach((c, i) => {
      const row = Math.floor(i / 4), body = colours[(i + row * 2) % colours.length];
      const m = makeCarModel(body, c.id);
      applyCustom(m, { ...DEFAULT_CUSTOM, body });
      stage.add(m.group);
      const h = designGeo[c.id].body.max.y * .54;
      camera.position.set(5.4, h + 1.75, 3.55);
      camera.lookAt(0, h, 0);
      // tall cars (Dune, Scorpion, Mesa, Dyna) touched the edge: move the frame, then widen it, until the whole car shows with a margin
      const probe = canvasOf(640, 320), edge = 14;
      const room = () => {                 // free rows above and below the solid parts of the car
        camera.updateProjectionMatrix(); view.render(stage, camera);
        probe.clearRect(0, 0, 640, 320); probe.drawImage(view.domElement, 0, 0);
        const px = probe.getImageData(0, 0, 640, 320).data, solid = y => { for (let x = 0; x < 640; x++) if (px[(y * 640 + x) * 4 + 3] > 240) return true; return false; };
        let top = 0, low = 0; while (top < 320 && !solid(top)) top++; while (low < 320 && !solid(319 - low)) low++;
        return [top, low];
      };
      camera.fov = 26; camera.clearViewOffset();
      for (let n = 0, down = 0, [top, low] = room(); n < 80 && (low < 6 || n && Math.min(top, low) < edge); n++, [top, low] = room()) {
        if (low < edge && top > edge + 2) camera.setViewOffset(640, 320, 0, down += 2, 640, 320); else camera.fov += 0.5;
      }
      sheet.drawImage(view.domElement, i % 4 * 320, row * 160, 320, 160);
      stage.remove(m.group);
    });
    view.dispose();
    const blob = await new Promise(resolve => sheet.canvas.toBlob(resolve, 'image/webp', .93));
    if (blob.type !== 'image/webp') throw Error('Use Edge or Chrome to save Garage sprites.');
    await fetch('/cars', { method: 'POST', body: blob });
  }
  (async () => {
    await carSprites();
    for (const kind in CARS_ONLY ? {} : looks) {
      const ids = looks[kind], speedo = kind === 'speedo', w = speedo ? SPEEDO_W : 320, h = speedo ? SPEEDO_H : 200, sheet = canvasOf(w * COLS, h * Math.ceil(ids.length / COLS));
      ids.forEach((id, i) => {
        let pic;
        if (speedo) { const g = canvasOf(w * 2, h * 2); drawSpeedo(g, id, speedoDemo(4), w * 2); pic = g.canvas; } else pic = shot(kind, id);
        sheet.drawImage(pic, (i % COLS) * w, Math.floor(i / COLS) * h, w, h);
      });
      const blob = await new Promise(r => sheet.canvas.toBlob(r, 'image/webp', 0.85));
      if (blob.type !== 'image/webp') { document.title = 'This browser cannot save WebP: use Chrome or Edge'; return; }
      await fetch('/' + kind, { method: 'POST', body: blob });
    }
    await fetch('/done', { method: 'POST', body: JSON.stringify(looks) });
    document.title = 'Garage pictures saved';
  })();
}

const page = () => fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('window.SunsetCircuit = {', () => 'setTimeout(() => (' + shots + ')(' + COLS + ', ' + process.argv.includes('--cars') + '), 3000);\nwindow.SunsetCircuit = {');
const server = http.createServer((req, res) => {
  if (req.method !== 'POST') { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(req.url === '/' ? page() : ''); return; }
  const parts = [];
  req.on('data', d => parts.push(d));
  req.on('end', () => {
    const body = Buffer.concat(parts), name = req.url.slice(1);
    res.end('ok');
    if (name !== 'done') { if (!/^[a-z]+$/.test(name)) return; fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, name + '.webp'), body); console.log(name + '.webp', (body.length / 1024).toFixed(0) + ' KB'); return; }
    const looks = JSON.parse(body);
    fs.writeFileSync(path.join(__dirname, 'look-sheets.js'), ('// Made by garage/look-shots.cjs: never edit by hand. Which looks are on each picture sheet, ' + COLS + ' to a row.\n' +
      'const LOOK_COLS = ' + COLS + ', LOOK_SHEETS = {\n' + Object.keys(looks).map(k => '  ' + k + ": { ids: '" + looks[k].join(' ') + "'.split(' '), src: '@asset(looks/" + k + ".webp)' }").join(',\n') + '\n};\n').replace(/\n/g, '\r\n'));
    console.log('Saved. Now run: node build.js');
    server.close(); server.closeAllConnections();
  });
});
server.listen(PORT, '127.0.0.1', () => {
  const url = 'http://localhost:' + PORT + '/';
  console.log('Taking the pictures on ' + url);
  if (!process.argv.includes('--no-open')) require('node:child_process').exec((process.platform === 'win32' ? 'start "" ' : process.platform === 'darwin' ? 'open ' : 'xdg-open ') + url);
});
