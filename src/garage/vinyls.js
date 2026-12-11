// ---------------------------------------------------------------- vinyl liveries (12-11)
// Vinyls: art painted on a 1024x1024 canvas atlas and wrapped onto the paint body
// by projection. Top half of the canvas = the car's sides (x: nose -> tail,
// y: roof -> ground, same art on both sides). Bottom half = bonnet/roof/boot seen
// from above (x: nose -> tail, y: left -> right). Front/back faces stay clear.
// White pixels take the Vinyl colour, dark pixels stay dark (outlines); 'fixed'
// designs keep their own colours.
const VW = 1024, VH = 1024, SIDE_H = 500, TOP_Y = 532, TOP_H = 492;
function liveryGeo(design) {
  const g = designGeo[design];
  if (g.livery) return g.livery;
  const src = g.paint.index ? g.paint.toNonIndexed() : g.paint.clone();
  src.computeBoundingBox();
  const b = src.boundingBox, P = src.attributes.position, uv = [];
  const L = b.max.z - b.min.z, H = b.max.y - b.min.y, W = b.max.x - b.min.x;
  const a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); c.fromBufferAttribute(P, i + 1); d.fromBufferAttribute(P, i + 2);
    n.copy(c).sub(a).cross(d.clone().sub(a)).normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    for (const p of [a, c, d]) {
      const u = (b.max.z - p.z) / L;
      if (az > 0.82) uv.push(0.5, 1 - (SIDE_H + 16) / VH);                      // nose / tail faces: clear strip
      else if (ax >= ay * 0.9) uv.push(u, 1 - (1 - (p.y - b.min.y) / H) * SIDE_H / VH);
      else uv.push(u, 1 - (TOP_Y + (p.x - b.min.x) / W * TOP_H) / VH);
    }
  }
  src.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return (g.livery = src);
}
// ---- drawing helpers (side art: x 0..1024 nose->tail, y 0..500 roof->ground; door band is about y 230..440)
const vSide = (g, fn) => { g.save(); g.beginPath(); g.rect(0, 0, VW, SIDE_H); g.clip(); fn(g); g.restore(); };
const vTop = (g, fn) => { g.save(); g.beginPath(); g.rect(0, TOP_Y, VW, TOP_H); g.clip(); g.translate(0, TOP_Y); fn(g); g.restore(); };
const vRng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const V_OUT = 'rgba(16,12,24,0.95)';
// one flame tongue from the nose: fat at the root, wavy edges, sharp tip
function tongue(g, x0, yTop, yBot, len, yTip) {
  const mid = (yTop + yBot) / 2;
  g.beginPath(); g.moveTo(x0, yTop);
  g.bezierCurveTo(x0 + len * 0.35, yTop - 18, x0 + len * 0.55, yTip - 40, x0 + len, yTip - 6);
  g.bezierCurveTo(x0 + len * 0.7, yTip + 6, x0 + len * 0.6, mid + 4, x0 + len * 0.45, mid + 10);
  g.bezierCurveTo(x0 + len * 0.3, yBot + 6, x0 + len * 0.15, yBot, x0, yBot); g.closePath();
}
function flameSet(g, k, col, outline) {
  const T = [[262, 360, 250], [292, 560, 282], [322, 720, 318], [356, 520, 352], [392, 380, 392], [424, 250, 430]];
  for (const pass of outline ? [0, 1] : [1]) T.forEach(([y, len, tip]) => {
    tongue(g, -10, y - 30, y + 34, len * k, tip);
    if (pass) { g.fillStyle = col; g.fill(); } else { g.lineWidth = 16; g.strokeStyle = V_OUT; g.stroke(); }
  });
}
function vPoly(g, pts) { g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
function fillOut(g, w) { g.lineJoin = 'round'; g.lineWidth = w || 8; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = '#fff'; g.fill(); }
const VINYLS = {
  pinstripe: { name: 'Pinstripe', side: g => {
    g.strokeStyle = '#fff'; g.lineCap = 'round';
    for (const [y, w] of [[300, 9], [320, 5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(120, y + 30); g.bezierCurveTo(60, y + 30, 60, y - 20, 120, y - 6); g.lineTo(980, y); g.stroke(); }
  } },
  hash: { name: 'Hash Marks', side: g => {
    for (let k = 0; k < 3; k++) { const x = 300 + k * 46; vPoly(g, [[x, 250], [x + 26, 250], [x - 34, 430], [x - 60, 430]]); fillOut(g, 6); }
  } },
  speed: { name: 'Speed Lines', side: g => {
    [[255, 18, 140], [300, 26, 60], [345, 18, 200], [385, 12, 110]].forEach(([y, h, x0]) => {
      g.beginPath(); g.moveTo(x0, y); g.lineTo(1024, y - 4); g.lineTo(1024, y + h + 4); g.lineTo(x0 + 60, y + h); g.closePath(); fillOut(g, 5);
    });
  } },
  lightning: { name: 'Lightning', side: g => {
    vPoly(g, [[70, 300], [330, 250], [300, 300], [560, 262], [520, 322], [840, 282], [1010, 300], [760, 330], [800, 300], [520, 360], [560, 312], [300, 352], [340, 308]]);
    fillOut(g, 9);
  }, top: g => { vPoly(g, [[0, 236], [300, 200], [280, 236], [600, 196], [570, 246], [1024, 220], [1024, 256], [560, 286], [590, 246], [270, 290], [290, 256], [0, 262]]); fillOut(g, 7); } },
  flames: { name: 'Flames', side: g => flameSet(g, 1, '#fff', true), top: g => {
    const T = [[120, 40], [200, 160], [260, 246], [200, 332], [120, 452]];
    for (const pass of [0, 1]) T.forEach(([y, len]) => { tongue(g, 0, y - 60, y + 60, len + 120, y); if (pass) { g.fillStyle = '#fff'; g.fill(); } else { g.lineWidth = 16; g.strokeStyle = V_OUT; g.stroke(); } });
  } },
  twotone: { name: 'Two-Tone', side: g => { vPoly(g, [[0, 330], [1024, 290], [1024, 500], [0, 500]]); fillOut(g, 0); g.fillStyle = V_OUT; g.fillRect(0, 0, 0, 0);
    g.strokeStyle = V_OUT; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 330); g.lineTo(1024, 290); g.stroke(); } },
  dots: { name: 'Halftone', side: g => {
    g.fillStyle = '#fff';
    for (let x = 1004; x > 300; x -= 26) for (let y = 236; y < 450; y += 26) { const r = 11 * Math.pow((x - 300) / 704, 0.8); if (r > 1.2) { g.beginPath(); g.arc(x + (y / 26 % 2) * 13, y, r, 0, 7); g.fill(); } }
  } },
  chequer: { name: 'Chequer Fade', side: g => {
    for (let x = 0; x < 1024; x += 32) for (let y = 236; y < 450; y += 32) if (((x + y) / 32) % 2 === 0) {
      const t = 1 - x / 1024, s = 32 * Math.min(1, t * 1.5); if (s > 3) { g.fillStyle = '#fff'; g.fillRect(x + (32 - s) / 2, y + (32 - s) / 2, s, s); }
    }
  }, top: g => { for (let x = 0; x < 320; x += 36) for (let y = 0; y < 492; y += 36) if (((x + y) / 36) % 2 === 0) { const s = 36 * Math.min(1, (1 - x / 320) * 1.6); g.fillStyle = '#fff'; g.fillRect(x + (36 - s) / 2, y + (36 - s) / 2, s, s); } } },
  tiger: { name: 'Tiger', side: g => {
    const r = vRng(7);
    for (let x = 60; x < 1000; x += 70 + r() * 30) { g.beginPath(); g.moveTo(x, 230); g.quadraticCurveTo(x + 40, 300, x + 10 + r() * 30, 360 + r() * 60); g.quadraticCurveTo(x + 20, 300, x - 14, 232); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  }, top: g => {
    const r = vRng(11);
    for (let x = 40; x < 1000; x += 80 + r() * 30) for (const s of [1, -1]) { const y0 = s > 0 ? 0 : 492; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 40, y0 + s * 100, x + 10, y0 + s * (140 + r() * 70)); g.quadraticCurveTo(x + 14, y0 + s * 80, x - 18, y0); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  } },
  shark: { name: 'Shark', side: g => {
    vPoly(g, [[0, 330], [60, 300], [210, 330], [60, 360]]); g.fillStyle = '#fff'; g.fill();   // mouth line
    g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { const x = 20 + k * 30; vPoly(g, [[x, 318 + k * 2], [x + 15, 344], [x + 30, 318 + k * 2]]); g.fill(); }
    g.strokeStyle = V_OUT; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 330); g.lineTo(210, 330); g.stroke();
    for (let k = 0; k < 3; k++) { const x = 360 + k * 34; g.beginPath(); g.moveTo(x, 270); g.quadraticCurveTo(x + 24, 330, x, 400); g.lineWidth = 12; g.strokeStyle = V_OUT; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); }
  } },
  circuit: { name: 'Circuit', side: g => {
    const r = vRng(23); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 6; g.lineJoin = 'round';
    for (let k = 0; k < 9; k++) {
      let x = 1024, y = 250 + k * 22; g.beginPath(); g.moveTo(x, y);
      while (x > 200 + r() * 300) { x -= 60 + r() * 90; g.lineTo(x, y); if (r() < 0.5) { y += (r() < 0.5 ? -1 : 1) * 22; y = Math.max(240, Math.min(430, y)); g.lineTo(x - 22, y); x -= 22; } }
      g.stroke(); g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); g.fillStyle = '#fff';
    }
  } },
  splatter: { name: 'Splatter', side: g => {
    const r = vRng(41); g.fillStyle = '#fff';
    for (let k = 0; k < 9; k++) {
      const cx = 120 + r() * 800, cy = 260 + r() * 160, R = 26 + r() * 40;
      g.beginPath(); for (let a = 0; a < 6.3; a += 0.3) { const rr = R * (0.7 + r() * 0.6); g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill();
      for (let j = 0; j < 7; j++) { const a = r() * 6.3, d = R * (1.3 + r()); g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3 + r() * 7, 0, 7); g.fill(); }
      g.fillRect(cx - 5, cy, 10, 40 + r() * 50); g.beginPath(); g.arc(cx, cy + 90, 8, 0, 7);
    }
  } },
  camo: { name: 'Digital Camo', side: g => vCamo(g, 500, 3), top: g => vCamo(g, 492, 5) },
  retro: { name: 'Retro Wave', fixed: true, side: g => {
    [['#ffcf3a', 270], ['#ff7a2a', 300], ['#ff2d7a', 330], ['#9b3dff', 360]].forEach(([c, y], k) => {
      g.fillStyle = c; vPoly(g, [[160 + k * 50, y + 18], [300 + k * 50, y], [1024, y], [1024, y + 22], [300 + k * 50, y + 22]]); g.fill();
    });
  } },
  comet: { name: 'Comet', side: g => {
    const gr = g.createLinearGradient(240, 0, 1024, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; vPoly(g, [[240, 280], [1024, 240], [1024, 400], [240, 340]]); g.fill(); g.fillStyle = '#fff'; vPoly(g, [[240, 298], [900, 290], [240, 322]]); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 22 : 54; g.lineTo(230 + Math.cos(a) * rr, 310 + Math.sin(a) * rr); } g.closePath(); fillOut(g, 7);
  } },
  claws: { name: 'Claws', side: g => {
    for (let k = 0; k < 3; k++) { const x = 420 + k * 70; g.beginPath(); g.moveTo(x, 236); g.quadraticCurveTo(x + 40, 330, x - 20, 440); g.quadraticCurveTo(x + 14, 330, x - 22, 238); g.closePath(); g.fillStyle = '#000'; g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke(); }
  } },
  wings: { name: 'Wings', side: g => {
    for (let k = 0; k < 6; k++) { const y = 250 + k * 30; g.beginPath(); g.moveTo(560, 280 + k * 8); g.quadraticCurveTo(760, y - 30, 980 - k * 60, y); g.quadraticCurveTo(760, y + 10, 560, 300 + k * 8); g.closePath(); fillOut(g, 5); }
  } },
  hex: { name: 'Hex Fade', side: g => {
    for (let x = 1000, i = 0; x > 260; x -= 40, i++) for (let y = 236 + (i % 2) * 23; y < 450; y += 46) {
      const s = 20 * Math.min(1, (x - 260) / 500); if (s < 3) continue;
      g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(x + Math.cos(a * Math.PI / 3) * s, y + Math.sin(a * Math.PI / 3) * s); g.closePath(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.stroke();
    }
  } },
  tribal: { name: 'Tribal', side: g => {
    g.beginPath(); g.moveTo(80, 320);
    g.bezierCurveTo(200, 230, 330, 300, 420, 250); g.lineTo(380, 300); g.bezierCurveTo(520, 260, 600, 330, 760, 270); g.lineTo(700, 330);
    g.bezierCurveTo(820, 320, 900, 360, 1000, 330); g.bezierCurveTo(880, 400, 760, 360, 640, 390); g.lineTo(680, 350);
    g.bezierCurveTo(540, 380, 470, 330, 330, 380); g.lineTo(360, 330); g.bezierCurveTo(240, 330, 160, 380, 80, 320); g.closePath(); fillOut(g, 8);
  } },
  pixels: { name: 'Pixel Rush', side: g => {
    const r = vRng(5); g.fillStyle = '#fff';
    for (let x = 0; x < 1024; x += 28) for (let y = 252; y < 420; y += 28) if (r() < Math.pow(x / 1024, 1.6) * 1.2) g.fillRect(x, y, 24, 24);
  } },
  waves: { name: 'Waves', side: g => {
    g.beginPath(); g.moveTo(0, 500); g.lineTo(0, 400);
    for (let x = 0; x < 1024; x += 170) { g.quadraticCurveTo(x + 60, 300, x + 130, 330); g.quadraticCurveTo(x + 100, 370, x + 170, 400); }
    g.lineTo(1024, 500); g.closePath(); fillOut(g, 8);
  } },
  stars: { name: 'Starfield', side: g => {
    const r = vRng(77); g.fillStyle = '#fff';
    for (let k = 0; k < 34; k++) { const cx = r() * 1024, cy = 250 + r() * 180, R = 9 + r() * 22; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * Math.PI / 4, rr = j % 2 ? R * 0.3 : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.fill(); }
  } },
  swoosh: { name: 'Swoosh', side: g => {
    g.beginPath(); g.moveTo(40, 400); g.bezierCurveTo(300, 400, 520, 250, 1010, 250); g.lineTo(1010, 290); g.bezierCurveTo(560, 300, 380, 450, 40, 450); g.closePath(); fillOut(g, 8);
  } },
  zebra: { name: 'Zebra', side: g => {
    const r = vRng(91);
    for (let x = 40; x < 1000; x += 46 + r() * 20) { g.beginPath(); g.moveTo(x, 230); g.bezierCurveTo(x + 30, 290, x - 20, 360, x + 16, 450); g.lineTo(x + 34, 450); g.bezierCurveTo(x + 4, 360, x + 54, 290, x + 24, 230); g.closePath(); g.fillStyle = '#fff'; g.fill(); }
  } },
  inferno: { name: 'Inferno', fixed: true, side: g => { flameSet(g, 1.12, '#e0201a', true); flameSet(g, 0.85, '#ff7a1a', false); flameSet(g, 0.58, '#ffdb3a', false); } },
  galaxy: { name: 'Galaxy', fixed: true, side: g => {
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, 'rgba(40,10,90,0)'); gr.addColorStop(0.3, '#2a0f5a'); gr.addColorStop(0.6, '#7a1f8a'); gr.addColorStop(1, '#1a2a7a');
    g.fillStyle = gr; g.fillRect(0, 230, 1024, 230);
    const r = vRng(3); for (let k = 0; k < 220; k++) { const x = r() * 1024; g.fillStyle = 'rgba(255,255,255,' + (x / 1024) + ')'; g.fillRect(x, 230 + r() * 230, 2 + r() * 3, 2 + r() * 3); }
    g.fillStyle = 'rgba(255,120,220,0.35)'; g.beginPath(); g.ellipse(640, 330, 180, 50, -0.15, 0, 7); g.fill();
  } },
  sundown: { name: 'Sundown', fixed: true, side: g => {
    const cx = 700, cy = 360;
    const gr = g.createLinearGradient(0, 240, 0, 440); gr.addColorStop(0, '#ffd23a'); gr.addColorStop(1, '#ff2d7a');
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 110, Math.PI, 0); g.fill();
    g.fillStyle = 'rgba(0,0,0,0)'; g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 5; k++) g.fillRect(cx - 120, cy - 70 + k * 16, 240, 4 + k * 2);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#1a1030'; g.fillRect(0, cy, 1024, 14);
    g.fillStyle = '#ff2d7a'; vPoly(g, [[0, 400], [1024, 380], [1024, 392], [0, 414]]); g.fill();
  } }
};
function vCamo(g, h, seed) {
  const r = vRng(seed), cols = ['#fff', '#000', 'rgba(255,255,255,0.55)'];
  for (let x = 0; x < 1024; x += 16) for (let y = 0; y < h; y += 16) {
    const v = Math.sin(x * 0.013 + r() * 0.3) + Math.cos(y * 0.021 + x * 0.004) + Math.sin((x + y) * 0.03) * 0.6;
    if (v > 0.9) { g.fillStyle = cols[0]; g.fillRect(x, y, 16, 16); } else if (v < -1.1) { g.fillStyle = cols[1]; g.fillRect(x, y, 16, 16); } else if (v > 0.2 && v < 0.45) { g.fillStyle = cols[2]; g.fillRect(x, y, 16, 16); }
  }
}
const vinylTex = {};
function vinylTexture(id) {
  if (vinylTex[id]) return vinylTex[id];
  const v = VINYLS[id];
  const t = canvasTexture(VW, VH, g => { g.clearRect(0, 0, VW, VH); if (v.side) vSide(g, v.side); if (v.top) vTop(g, v.top); });
  return (vinylTex[id] = t);
}
function applyVinyl(m, id, colour, hue) {
  if (m.vinylMesh) { m.chassis.remove(m.vinylMesh); m.vinylMesh = null; }
  if (!VINYLS[id]) return;
  const v = VINYLS[id];
  const mat = new THREE.MeshPhongMaterial({ map: vinylTexture(id), color: v.fixed ? 0xffffff : colour, transparent: true, depthWrite: false, specular: 0x404040, shininess: 50,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  if (v.fixed) {               // full-colour vinyls (Joshua 12-11): one Hue slider turns the whole palette round the colour wheel
    mat.userData.hue = { value: (hue || 0) * Math.PI / 180 };
    mat.onBeforeCompile = sh => {
      sh.uniforms.uHue = mat.userData.hue;
      sh.fragmentShader = 'uniform float uHue;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' +
        '{ const vec3 k = vec3(0.57735); float ca = cos(uHue); vec3 c = diffuseColor.rgb; diffuseColor.rgb = max(c * ca + cross(k, c) * sin(uHue) + k * dot(k, c) * (1.0 - ca), 0.0); }');
    };
  }
  m.vinylMesh = new THREE.Mesh(liveryGeo(m.design), mat);
  m.chassis.add(m.vinylMesh);
}

for (const id in VINYLS) VINYL_NAMES[id] = VINYLS[id].name;
