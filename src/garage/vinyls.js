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
// Prestige vinyls (12-11): hidden until a prestige (PRESTIGE_LOOKS), full colour
const GOLD = g => { const gr = g.createLinearGradient(0, 230, 0, 450); gr.addColorStop(0, '#fff3b8'); gr.addColorStop(0.45, '#ffc93a'); gr.addColorStop(1, '#a8670f'); return gr; };
function vStar(g, cx, cy, R) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? R * 0.42 : R; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); }
Object.assign(VINYLS, {
  laurel: { name: 'Laurel', fixed: true, side: g => {
    const P0 = [990, 420], P1 = [560, 440], P2 = [250, 320], at = t => [0, 1].map(k => (1 - t) * (1 - t) * P0[k] + 2 * (1 - t) * t * P1[k] + t * t * P2[k]);
    g.lineCap = 'round'; g.strokeStyle = V_OUT; g.lineWidth = 14; g.beginPath(); g.moveTo(...P0); g.quadraticCurveTo(...P1, ...P2); g.stroke();
    g.strokeStyle = GOLD(g); g.lineWidth = 7; g.stroke();
    for (let k = 0; k < 14; k++) {
      const t = 0.04 + k * 0.068, [x, y] = at(t), [x2, y2] = at(t + 0.01), ang = Math.atan2(y2 - y, x2 - x), side = k % 2 ? 1 : -1, s = 1 - t * 0.45;
      g.save(); g.translate(x, y); g.rotate(ang + side * 0.75); g.translate(42 * s, 0);
      g.beginPath(); g.ellipse(0, 0, 48 * s, 17 * s, 0, 0, Math.PI * 2);
      g.lineWidth = 6; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = GOLD(g); g.fill(); g.restore();
    }
    for (const [x, y, r] of [[200, 300, 22], [150, 260, 14], [140, 330, 11]]) { vStar(g, x, y, r); g.lineWidth = 5; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = '#fff3b8'; g.fill(); }
  }, top: g => { g.fillStyle = '#ffc93a'; g.fillRect(40, 210, 944, 10); g.fillRect(40, 272, 944, 10); } },
  crown: { name: 'Royal Crown', fixed: true, side: g => {
    for (let k = 0; k < 4; k++) { const x = 600 + k * 95;
      vPoly(g, [[x, 240], [x + 52, 240], [x + 112, 340], [x + 52, 440], [x, 440], [x + 60, 340]]);
      g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = k % 2 ? GOLD(g) : '#5b2a9a'; g.fill(); }
    vPoly(g, [[330, 400], [330, 310], [378, 350], [420, 286], [462, 350], [510, 310], [510, 400]]);
    g.lineWidth = 10; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = GOLD(g); g.fill();
    g.fillStyle = '#5b2a9a'; g.fillRect(330, 380, 180, 20);
    for (const [x, c] of [[372, '#e0203a'], [420, '#2a6bff'], [468, '#e0203a']]) { g.beginPath(); g.arc(x, 365, 9, 0, 7); g.fillStyle = c; g.fill(); }
  }, top: g => { g.fillStyle = '#5b2a9a'; g.fillRect(40, 190, 944, 112); g.fillStyle = '#ffc93a'; g.fillRect(40, 180, 944, 10); g.fillRect(40, 302, 944, 10); } },
  legend: { name: 'Legend', fixed: true, side: g => {
    const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#ffe066'); gr.addColorStop(0.5, '#ff4f9a'); gr.addColorStop(1, '#5a2bd6');
    g.beginPath(); g.moveTo(-10, 440); g.bezierCurveTo(300, 440, 600, 300, 1034, 250); g.lineTo(1034, 340); g.bezierCurveTo(620, 370, 340, 460, -10, 460); g.closePath();
    g.lineWidth = 10; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = gr; g.fill();
    const r = vRng(55);
    for (let k = 0; k < 5; k++) { const x = 260 + k * 150, y = 300 - k * 12 + (r() - 0.5) * 30, R = 30 - k * 3; vStar(g, x, y, R); g.lineWidth = 6; g.strokeStyle = V_OUT; g.stroke(); g.fillStyle = k ? '#fff3b8' : '#ffffff'; g.fill(); }
    g.fillStyle = 'rgba(255,240,200,0.8)'; for (let k = 0; k < 40; k++) g.fillRect(r() * 1024, 240 + r() * 60, 30 + r() * 60, 3);
  } }
});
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

// Garage stripes as paint (12-12): instead of ribbons floating 1.4 cm over the body,
// the stripes are painted into a texture on the same projected shell the vinyls use,
// so they follow every curve, stop cleanly at the arches and share the body's gloss.
// The stripe shell keeps only top faces and the outer side faces (not the hump inner walls).
function stripeShell(design) {
  const g = designGeo[design];
  if (g.stripeShell) return g.stripeShell;
  const src = liveryGeo(design), P = src.attributes.position, UV = src.attributes.uv;
  src.computeBoundingBox();
  const b = src.boundingBox, halfW = (b.max.x - b.min.x) / 2, pos = [], uv = [];
  const a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); c.fromBufferAttribute(P, i + 1); d.fromBufferAttribute(P, i + 2);
    n.copy(c).sub(a).cross(d.clone().sub(a)).normalize();
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    if (az > 0.82) continue;
    if (ax >= ay * 0.9 && Math.abs(a.x + c.x + d.x) / 3 < halfW * 0.75) continue;
    for (let k = i; k < i + 3; k++) { pos.push(P.getX(k), P.getY(k), P.getZ(k)); uv.push(UV.getX(k), UV.getY(k)); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return (g.stripeShell = geo);
}
function stripeTexture(design, style) {
  const g = designGeo[design];
  g.stripeTex = g.stripeTex || {};
  if (g.stripeTex[style]) return g.stripeTex[style];
  const b = liveryGeo(design).boundingBox, W = b.max.x - b.min.x, H = b.max.y - b.min.y, halfW = W / 2;
  const row = x => TOP_Y + (x - b.min.x) / W * TOP_H;
  const lanes = { twin: [[0.1, 0.27], [-0.27, -0.1]], wide: [[-0.24, 0.24]], both: [[0.1, 0.27], [-0.27, -0.1]] }[style] || [];
  const t = canvasTexture(VW, VH, x2 => {
    x2.clearRect(0, 0, VW, VH); x2.fillStyle = '#fff';
    for (const [l0, l1] of lanes) { const r0 = row(l0 * halfW / 0.95), r1 = row(l1 * halfW / 0.95); x2.fillRect(0, Math.min(r0, r1), VW, Math.abs(r1 - r0)); }
    if (style === 'side' || style === 'both') {
      const yA = 0.5, yB = 0.5 + 0.07 / H;                  // same band as the old ribbon: half height, 7 cm tall
      x2.fillRect(0, (1 - yB) * SIDE_H, VW, (yB - yA) * SIDE_H);
    }
  });
  t.generateMipmaps = true;
  return (g.stripeTex[style] = t);
}
const STRIPE_WHITE = new THREE.Color(0xf4ecdc);
function applyStripes(m, style) {
  if (m.stripeMesh) { m.chassis.remove(m.stripeMesh); m.stripeMesh.material.dispose(); m.stripeMesh = null; }
  if (!RIBBONS[style] || style === 'none') return;
  const mat = new THREE.MeshPhongMaterial({ map: stripeTexture(m.design, style), transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mesh = new THREE.Mesh(stripeShell(m.design), mat);
  // the Stripe colour, gloss and reflections follow the body paint and the Stripe part live,
  // so the Garage sliders (which set the part material) still work
  mesh.onBeforeRender = () => {
    const src = m.parts.stripe, p = m.paint;
    if (src) mat.color.copy(src.vertexColors ? STRIPE_WHITE : src.color);
    mat.specular.copy(p.specular); mat.shininess = p.shininess;
    if (mat.envMap !== p.envMap || mat.combine !== p.combine) { mat.envMap = p.envMap; mat.combine = p.combine; mat.needsUpdate = true; }
    mat.reflectivity = p.reflectivity;
  };
  m.stripeMesh = mesh;
  m.chassis.add(mesh);
}

for (const id in VINYLS) VINYL_NAMES[id] = VINYLS[id].name;
// where number decals go: found by firing rays at the body (both doors, roof)
function decalSpots(design) {
  const g = designGeo[design];
  if (g.decals) return g.decals;
  const mesh = new THREE.Mesh(g.paint, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  g.paint.computeBoundingBox(); g.glass.computeBoundingBox();
  const b = g.paint.boundingBox, gb = g.glass.boundingBox, ray = new THREE.Raycaster(), out = [];
  const yDoor = b.min.y + (b.max.y - b.min.y) * 0.36, zMid = (gb.min.z + gb.max.z) / 2;
  for (const sx of [-1, 1]) {
    ray.set(new THREE.Vector3(sx * 3, yDoor, zMid - 0.1), new THREE.Vector3(-sx, 0, 0));
    const hit = ray.intersectObject(mesh)[0];
    if (hit) out.push({ p: hit.point.clone(), n: new THREE.Vector3(sx, 0, 0), size: 0.5 });
  }
  ray.set(new THREE.Vector3(0, b.max.y + 2, zMid - 0.15), new THREE.Vector3(0, -1, 0));
  const top = ray.intersectObject(mesh)[0];
  if (top && top.face && top.face.normal.y > 0.6 && top.point.y > gb.max.y - 0.1) out.push({ p: top.point.clone(), n: new THREE.Vector3(0, 1, 0), size: 0.6, roof: true });
  return (g.decals = out);
}
// Side details (door lines, vents, number boards, sills, mirrors) are pulled
// onto the body surface so none of them float off the side of the car.
function snapToBody(parts, paintGeo) {
  const body = new THREE.Mesh(paintGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(), box = new THREE.Box3(), c = new THREE.Vector3();
  for (const [geo] of parts) {
    geo.computeBoundingBox(); box.copy(geo.boundingBox); box.getCenter(c);
    if (Math.abs(c.x) < 0.55) continue;
    const sx = Math.sign(c.x), inner = sx > 0 ? box.min.x : -box.max.x, outer = sx > 0 ? box.max.x : -box.min.x;
    let surf = null;
    for (const z of [c.z, box.min.z + 0.02, box.max.z - 0.02]) {
      ray.set(new THREE.Vector3(sx * 3, c.y, z), new THREE.Vector3(-sx, 0, 0));
      const h = ray.intersectObject(body)[0];
      if (h) surf = Math.max(surf == null ? -1 : surf, Math.abs(h.point.x));
    }
    if (surf == null) continue;
    let move = 0;
    if (inner - surf > 0.012) move = inner - surf - 0.004;                                        // floating: sit it on the body
    if (outer - move - surf > 0.06 && box.max.y - box.min.y < 0.2) move = outer - surf - 0.04;     // sills: no more than 4 cm proud
    if (move > 0) { geo.translate(-sx * move, 0, 0); geo.computeBoundingBox(); }
  }
}
// Parts that sat on the bonnet or deck where bodyShell raised a fender over a
// wheel are lifted back onto the new surface, so they don't sink into it.
function liftOntoFenders(P, parts, paintGeo) {
  if (!P.humps) return;
  const body = new THREE.Mesh(paintGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(), box = new THREE.Box3(), c = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  for (const [geo] of parts) {
    geo.computeBoundingBox(); box.copy(geo.boundingBox); box.getCenter(c);
    if (box.max.y - box.min.y > 0.25) continue;
    const ax = Math.min(Math.abs(box.min.x), Math.abs(box.max.x)) * (box.min.x * box.max.x > 0 ? 1 : 0);   // nearest |x| of the part
    const hit = P.humps.some(h => ax > h.inner - 0.05 && h.zones.some(([a, b]) => c.z > a && c.z < b));
    if (!hit) continue;
    let surf = -9;
    for (const [x, z] of [[c.x, c.z], [box.min.x, c.z], [box.max.x, c.z], [c.x, box.min.z], [c.x, box.max.z]]) {
      ray.set(new THREE.Vector3(x, 3, z), down);
      const h = ray.intersectObject(body)[0];
      if (h && h.point.y > surf) surf = h.point.y;
    }
    if (surf > box.max.y - 0.01) geo.translate(0, surf - box.max.y + 0.012, 0);
  }
}
// With a smoothed side profile (P.smooth) the nose and tail corners come down a
// little: lamps lying on those slopes are moved so they sit on the new surface.
function settleLamps(P, parts, paintGeo) {
  if (!P.smooth) return;
  const body = new THREE.Mesh(paintGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster(), box = new THREE.Box3(), c = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  for (const [geo] of parts) {
    geo.computeBoundingBox(); box.copy(geo.boundingBox); box.getCenter(c);
    if (box.max.y - box.min.y > 0.15 || box.max.x - box.min.x < 0.15 || Math.abs(c.z) < 1.3) continue;
    let gap = -9;
    for (const z of [box.min.z + 0.02, c.z, box.max.z - 0.02]) {
      ray.set(new THREE.Vector3(c.x, 3, z), down);
      const h = ray.intersectObject(body)[0];
      if (h && h.face.normal.y > 0.3) gap = Math.max(gap, h.point.y - c.y);   // the highest surface under the lamp
    }
    if (gap === -9) continue;
    if (Math.abs(gap) > 0.005 && Math.abs(gap) < 0.1) geo.translate(0, gap + 0.008, 0);
  }
}
const designLen = P => {
  const box = new THREE.Box3();
  [...P.paint, ...P.glass, ...P.detail.map(d => d[0]), ...P.light.map(d => d[0])].forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
  return box.max.z - box.min.z;
};
const squeezeOf = len => len > 4.3 ? (4.3 + (len - 4.3) * 0.32) / len : 1;
for (const [id, build] of Object.entries(DESIGNS)) {
  ARCH_KZ = 1;
  let P = { paint: [], glass: [], detail: [], light: [] };
  build(P);
  // a car that gets squeezed below is built again with its arches pre-stretched,
  // so they come out round (and wider than the tyre) after the squeeze
  { const k0 = squeezeOf(designLen(P)); if (k0 < 1) { ARCH_KZ = 1 / k0; P = { paint: [], glass: [], detail: [], light: [] }; build(P); } }
  ARCH_KZ = 1;
  { const bodyGeo = mergeGeos(P.paint.map(g => [g])); snapToBody(P.detail, bodyGeo); snapToBody(P.light, bodyGeo); liftOntoFenders(P, P.detail, bodyGeo); liftOntoFenders(P, P.light, bodyGeo); settleLamps(P, P.light, bodyGeo); }
  // Joshua (11-30): no car longer than 4.5 m. Anything over 4.3 m is squeezed
  // front-to-back so the longest (4.86 m) comes out at 4.48 m, keeping the order.
  {
    const all = [...P.paint, ...P.glass, ...P.detail.map(d => d[0]), ...P.light.map(d => d[0])];
    const len = designLen(P);
    if (len > 4.3) {
      const k = squeezeOf(len);
      // small parts (lamps, pipes, badges) slide with the body instead of being
      // squashed, so round tail lamps and exhausts stay round
      const small = new Set([...P.detail, ...P.light].map(d => d[0]).filter(g => g.boundingBox.max.z - g.boundingBox.min.z < 0.35));
      all.forEach(g => {
        if (small.has(g)) { const cz = (g.boundingBox.max.z + g.boundingBox.min.z) / 2; g.translate(0, 0, cz * (k - 1)); }
        else g.scale(1, 1, k);
        g.computeBoundingBox();
      });
      P.wheel.z *= k;
      if (P.exhaust) P.exhaust.forEach(e => { e[2] *= k; });
    }
  }
  const w = P.wheel;
  designGeo[id] = {
    wheel: w, wheels: {}, exhaust: P.exhaust,
    paint: mergeGeos(P.paint.map(g => [g])), glass: mergeGeos(P.glass.map(g => [g])),
    detail: mergeColoured(P.detail.filter(([, hex]) => !PART_OF[hex])),
    parts: Object.fromEntries(['trim', 'chrome', 'stripe'].map(k => [k, mergeColoured(P.detail.filter(([, hex]) => PART_OF[hex] === k))])),
    light: mergeColoured(P.light.filter(([, hex]) => hex !== COL.red)),
    // tail lamps are their own mesh so they can light up, with one glow per side
    brake: mergeColoured(P.light.filter(([, hex]) => hex === COL.red)), glowAt: brakeGlowSpots(P.light)
  };
}

const SUSP_UP = 0.04, SUSP_DOWN = 0.1;
function makeCarModel(colour, design, custom) {
  design = design || 'drifter';
  const g = designGeo[design], w = g.wheel;
  const group = new THREE.Group(), chassis = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color: colour, specular: 0x5a5a5a, shininess: 60 });
  const glass = glassMat.clone();
  const parts = {};
  chassis.add(new THREE.Mesh(g.paint, paint), new THREE.Mesh(g.glass, glass), new THREE.Mesh(g.detail, detailMat), new THREE.Mesh(g.light, lightMat));
  for (const [k, geo] of Object.entries(g.parts)) {
    parts[k] = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (geo.attributes.position.count) chassis.add(new THREE.Mesh(geo, parts[k]));
  }
  parts.rims = new THREE.MeshLambertMaterial({ vertexColors: true });
  // tail lamps: dim normally, bright red with a glow when braking, a faint
  // yellow glow on the handbrake
  const brakeMat = new THREE.MeshBasicMaterial({ vertexColors: true, color: BRAKE_DIM });
  chassis.add(new THREE.Mesh(g.brake, brakeMat));
  const glowMat = new THREE.SpriteMaterial({ map: softDot, color: 0xff2a3c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const glows = g.glowAt.map(p => { const sp = new THREE.Sprite(glowMat); sp.position.copy(p); sp.scale.set(0.8, 0.55, 1); sp.visible = false; chassis.add(sp); return sp; });
  group.add(chassis);
  const wheels = [], steerers = [], tyres = [], rims = [];
  const wg = wheelFor(design, 'stock');
  const wx = w.x - 0.1;                  // wheels tucked a little further under the body
  // Wheels hang from the body like suspension (12-12): each pivot is a child of the
  // chassis and only slides along the body's own up axis, re-solved every frame so the
  // tyre stays on the road. Body roll, pitch and the rally landing dip used to swing the
  // body sideways over fixed wheels and push the tyres out through the bodywork.
  // A tyre rises at most SUSP_UP into its arch (less than the arch gap) and drops at most SUSP_DOWN.
  const seatWheel = function () {
    const e = chassis.rotation, cx = Math.cos(e.x), sx = Math.sin(e.x), sz = Math.sin(e.z), cz = Math.cos(e.z);
    const y = (w.r - chassis.position.y - cx * sz * this.position.x + sx * this.position.z) / Math.max(0.5, cx * cz);
    this.position.y = clamp(y, w.r - SUSP_DOWN, w.r + SUSP_UP);
    THREE.Object3D.prototype.updateMatrix.call(this);
  };
  for (const z of [w.z, -w.z]) for (const x of [-wx, wx]) {
    const pivot = new THREE.Group();
    pivot.position.set(x, w.r, z);
    pivot.updateMatrix = seatWheel;
    const wheel = new THREE.Group(), tyre = new THREE.Mesh(wg.tyre, tyreMat), rim = new THREE.Mesh(wg.rim, parts.rims);
    wheel.add(tyre, rim); tyres.push(tyre); rims.push(rim);
    pivot.add(wheel); chassis.add(pivot); wheels.push(wheel);
    if (z > 0) steerers.push(pivot);
  }
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.1;
  group.add(shadow);
  chassis.traverse(o => { if (o.isMesh && !tyres.includes(o) && !rims.includes(o)) o.castShadow = true; });
  const beam = new THREE.Mesh(beamGeo, beamMat.clone());
  beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.16, w.z + w.r + 9.2);
  beam.visible = false;
  group.add(beam);
  // underglow: road pools front and back, and a strip under each bumper (hidden until chosen)
  const ugPool = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const ugStrip = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ug = new THREE.Group(); ug.visible = false;
  for (const sgn of [1, -1]) {
    const pool = new THREE.Mesh(glowPoolGeo, ugPool); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.15, sgn * (w.z + 0.45)); ug.add(pool);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(wx * 1.7, 0.035, 0.06), ugStrip); strip.position.set(0, 0.2, sgn * (w.z + w.r * 0.9)); ug.add(strip);
  }
  const midPool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4 * w.z), ugPool); midPool.rotation.x = -Math.PI / 2; midPool.position.y = 0.14; midPool.scale.set(1, 1, 1); ug.add(midPool);
  group.add(ug);
  const cast = new THREE.Mesh(shadowGeo, castMat);
  cast.rotation.x = -Math.PI / 2; cast.position.y = 0.09; cast.scale.set(0.9, 0.95, 1);
  const contact = new THREE.Mesh(contactGeo(wx, w.z, w.r), contactMat);
  contact.position.y = 0.12;
  cast.visible = gfx.shadows && !gfx.rtshadows; contact.visible = gfx.shadows;
  group.add(cast, contact);
  const flame = flameMat.clone(), flameCore = flameCoreMat.clone();
  const flames = [];
  for (const [x, y, z] of g.exhaust || []) {
    const f = new THREE.Group();
    f.add(new THREE.Mesh(flameGeo, flame), new THREE.Mesh(flameCoreGeo, flameCore));
    f.position.set(x, y, z); f.visible = false;
    chassis.add(f); flames.push(f);
  }
  scene.add(group);
  const model = { group, chassis, wheels, steerers, paint, glass, parts, tyres, rims, flame, flameCore, flames, brakeMat, glowMat, glows, lightMode: 0, design, decals: [], cast, contact, finish: 'gloss', beam, wheelX: wx, wheelZ: w.z, ug, ugPool, ugStrip };
  if (custom) applyCustom(model, custom); else reflectModel(model);
  return model;
}

