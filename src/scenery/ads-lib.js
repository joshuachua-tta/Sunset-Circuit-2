// ---------------------------------------------------------------- trackside ads (12-01)
// 16 made-up brands, each drawn into a 4:1 box. 'all' ads show on every track, the rest on their own biome.
const ADS_LIB = (() => {
// Fantasy ads for Sunset Circuit 2. Each draws into a 4:1 box (billboard) on a 2D canvas.
// drawAd(g, ad, w, h) with the origin at the box's top-left.
const R = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
function txt(g, s, x, y, font, fill, opt = {}) {
  g.font = font; g.textAlign = opt.align || 'left'; g.textBaseline = opt.base || 'alphabetic';
  if (opt.stroke) { g.lineJoin = 'round'; g.lineWidth = opt.sw || 6; g.strokeStyle = opt.stroke; g.strokeText(s, x, y, opt.max); }
  if (opt.shadow) { g.fillStyle = opt.shadow; g.fillText(s, x + (opt.sx || 3), y + (opt.sy || 3), opt.max); }
  g.fillStyle = fill; g.fillText(s, x, y, opt.max);
}
function grad(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([c, t]) => gr.addColorStop(t, c)); return gr; }
function star(g, x, y, r, n = 5, inner = 0.45) {
  g.beginPath();
  for (let k = 0; k < n * 2; k++) { const a = -Math.PI / 2 + k * Math.PI / n, rr = k % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath();
}
const ADS = [
  { id: 'nitrofizz', biome: 'all', name: 'Nitro Fizz', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, w, h, [['#ff2e5b', 0], ['#c4123f', 1]]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.12 + (i % 5) * 0.04) + ')'; g.beginPath(); g.arc((i * 97) % w, (i * 53) % h, 3 + (i % 4) * 3, 0, 7); g.fill(); }
    // can
    g.save(); g.translate(w * 0.13, h * 0.5); g.rotate(-0.18);
    R(g, -30, -50, 60, 100, 12); g.fillStyle = grad(g, -30, 0, 30, 0, [['#e8e8ee', 0], ['#ffffff', 0.35], ['#9aa0ad', 1]]); g.fill();
    g.fillStyle = '#ff2e5b'; g.fillRect(-30, -22, 60, 46); txt(g, 'NF', 0, 12, '700 30px Russo', '#fff', { align: 'center' });
    g.restore();
    txt(g, 'NITRO FIZZ', w * 0.27, h * 0.58, '88px Racing', '#fff', { stroke: '#7a0a26', sw: 10, max: w * 0.66 });
    txt(g, 'SHAKE IT.  FLOOR IT.', w * 0.28, h * 0.86, '700 26px "Titillium Web"', '#ffe3ea', { max: w * 0.6 });
  } },
  { id: 'sunsetoil', biome: 'all', name: 'Sunset Oil', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, 0, h, [['#2b1b5e', 0], ['#7a3f86', 0.45], ['#ff8a6a', 0.8], ['#ffb38a', 1]]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd36e'; g.beginPath(); g.arc(w * 0.82, h * 0.95, 70, Math.PI, 0); g.fill();
    for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(43,27,94,0.55)'; g.fillRect(w * 0.82 - 70, h * 0.95 - 12 - k * 14, 140, 5); }
    // oil drop
    g.save(); g.translate(w * 0.09, h * 0.52); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(30, -10, 34, 10, 30, 22); g.arc(0, 18, 30, 0.1, Math.PI - 0.1); g.bezierCurveTo(-34, 10, -30, -10, 0, -46); g.fillStyle = '#1a1030'; g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(-10, 12, 6, 12, -0.3, 0, 7); g.fill(); g.restore();
    txt(g, 'SUNSET OIL', w * 0.19, h * 0.56, '84px Bebas', '#fff6e9', { shadow: 'rgba(26,14,44,0.6)', max: w * 0.55 });
    txt(g, 'Smooth to the last lap', w * 0.195, h * 0.86, 'italic 700 26px Playfair', '#ffd9c2', { max: w * 0.47 });
  } },
  { id: 'gripking', biome: 'all', name: 'Grip King Tyres', draw(g, w, h) {
    g.fillStyle = '#1f9e7a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#17775c'; for (let x = -h; x < w; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 16, 0); g.lineTo(x + 16, h); g.fill(); }
    // tyre with crown
    const cx = w * 0.12, cy = h * 0.58;
    g.fillStyle = '#1b1b20'; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.fill();
    g.strokeStyle = '#3a3a44'; g.lineWidth = 4; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; g.beginPath(); g.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34); g.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44); g.stroke(); }
    g.fillStyle = '#c9ccd4'; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = '#ffd23e'; g.beginPath(); g.moveTo(cx - 30, cy - 46); g.lineTo(cx - 30, cy - 72); g.lineTo(cx - 15, cy - 58); g.lineTo(cx, cy - 78); g.lineTo(cx + 15, cy - 58); g.lineTo(cx + 30, cy - 72); g.lineTo(cx + 30, cy - 46); g.closePath(); g.fill();
    txt(g, 'GRIP KING', w * 0.24, h * 0.64, '88px Anton', '#fff6e9', { stroke: '#0c4a39', sw: 8, max: w * 0.5 });
    txt(g, 'TYRES', w * 0.76, h * 0.6, '52px Bebas', '#ffd23e');
    txt(g, 'STICK TO IT.', w * 0.245, h * 0.88, '700 26px "Titillium Web"', '#dff6ee');
  } },
  { id: 'radio888', biome: 'all', name: 'Radio 88.8', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, w, 0, [['#1e3c8a', 0], ['#3a7bd5', 1]]); g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,233,176,0.5)'; g.lineWidth = 5;
    for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(w * 0.1, h * 0.55, k * 22, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(w * 0.1, h * 0.55, k * 22, Math.PI - 0.9, Math.PI + 0.9); g.stroke(); }
    g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(w * 0.1, h * 0.55, 10, 0, 7); g.fill();
    txt(g, 'RADIO', w * 0.25, h * 0.5, '46px Audiowide', '#fff');
    txt(g, '88.8', w * 0.25, h * 0.9, '64px Audiowide', '#ffe9b0');
    // equaliser bars
    for (let k = 0; k < 14; k++) { const bh = 16 + ((k * 37) % 60); g.fillStyle = k % 2 ? '#ffe9b0' : '#ff86a8'; g.fillRect(w * 0.55 + k * 30, h * 0.82 - bh, 18, bh); }
    txt(g, 'DRIVE-TIME HITS', w * 0.63, h * 0.27, '28px Anton', '#fff');
  } },
  { id: 'shinobi', biome: 'all', name: 'Shinobi Motors', draw(g, w, h) {
    g.fillStyle = '#121216'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d7263d'; g.beginPath(); g.arc(w * 0.88, h * 0.5, 90, 0, 7); g.fill();
    // shuriken
    g.save(); g.translate(w * 0.1, h * 0.5); g.rotate(0.3); g.fillStyle = '#e8e8ee'; star(g, 0, 0, 44, 4, 0.3); g.fill(); g.fillStyle = '#121216'; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore();
    txt(g, 'SHINOBI', w * 0.2, h * 0.6, '86px Russo', '#fff', { max: w * 0.5 });
    txt(g, 'MOTORS', w * 0.2, h * 0.88, '700 26px "Titillium Web"', '#d7263d');
    txt(g, 'Silent. Swift.', w * 0.89, h * 0.56, 'italic 700 21px "Titillium Web"', '#fff', { align: 'center', max: 110 });
  } },
  { id: 'tempo', biome: 'all', name: 'Tempo', draw(g, w, h) {
    g.fillStyle = '#f5f1e8'; g.fillRect(0, 0, w, h);
    const s = [['#009246', 0], ['#ffffff', 1], ['#ce2b37', 2]];
    for (const [c, k] of s) { g.fillStyle = c; g.beginPath(); g.moveTo(w * 0.62 + k * 60, h); g.lineTo(w * 0.72 + k * 60, 0); g.lineTo(w * 0.72 + k * 60 + 60, 0); g.lineTo(w * 0.62 + k * 60 + 60, h); g.fill(); }
    // wedge car silhouette
    g.fillStyle = '#ce2b37'; g.beginPath(); g.moveTo(w * 0.03, h * 0.72); g.lineTo(w * 0.18, h * 0.42); g.lineTo(w * 0.24, h * 0.42); g.lineTo(w * 0.3, h * 0.62); g.lineTo(w * 0.3, h * 0.72); g.fill();
    g.fillStyle = '#121216'; for (const x of [0.08, 0.25]) { g.beginPath(); g.arc(w * x, h * 0.74, 12, 0, 7); g.fill(); }
    txt(g, 'TEMPO', w * 0.33, h * 0.62, 'italic 92px Racing', '#1a1a1a', { max: w * 0.3 });
    txt(g, 'Every second counts', w * 0.335, h * 0.89, 'italic 700 24px Playfair', '#ce2b37', { max: w * 0.27 });
  } },
  { id: 'sandlover', biome: 'all', name: 'Sand Lover 4x4', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, 0, h, [['#7fc3ee', 0], ['#f6d79a', 0.7]]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffcf4a'; g.beginPath(); g.arc(w * 0.88, h * 0.32, 36, 0, 7); g.fill();
    g.fillStyle = '#d9a55e'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.25, h * 0.45, w * 0.5, h * 0.8); g.quadraticCurveTo(w * 0.75, h * 0.5, w, h * 0.75); g.lineTo(w, h); g.fill();
    g.fillStyle = '#c58c47'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.35, h * 0.75, w * 0.7, h); g.fill();
    txt(g, 'SAND LOVER', w * 0.04, h * 0.5, '800 80px Kanit', '#6b3a1a', { max: w * 0.6 });
    txt(g, '4x4', w * 0.66, h * 0.5, '80px Bebas', '#e65f2b');
    txt(g, 'GO WHERE ROADS DON\'T', w * 0.045, h * 0.8, '700 24px "Titillium Web"', '#fff', { shadow: 'rgba(0,0,0,0.25)', sx: 2, sy: 2 });
  } },
  { id: 'patriot', biome: 'all', name: 'Patriot', draw(g, w, h) {
    g.fillStyle = '#16244d'; g.fillRect(0, 0, w, h);
    for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : '#c8202f'; g.fillRect(w * 0.68, k * h / 6, w * 0.32, h / 6); }
    g.fillStyle = '#16244d'; g.beginPath(); g.moveTo(w * 0.68, 0); g.lineTo(w * 0.76, 0); g.lineTo(w * 0.68, h); g.fill();
    for (let k = 0; k < 5; k++) { g.fillStyle = '#fff'; star(g, w * 0.04 + k * 28, h * 0.22, 9); g.fill(); }
    txt(g, 'PATRIOT', w * 0.03, h * 0.72, '84px Anton', '#fff', { shadow: '#c8202f', sx: 5, sy: 4, max: w * 0.6 });
    txt(g, 'BUILT BIG. BUILT LOUD.', w * 0.035, h * 0.92, '700 22px "Titillium Web"', '#9fb1e0');
  } },
  { id: 'templetours', biome: 'jungle', name: 'Temple Tours', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, 0, h, [['#2f6b2a', 0], ['#173d17', 1]]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#3d7d2e' : '#255a26'; g.beginPath(); g.ellipse((i * 131) % w, (i % 3) * 8, 50, 22, i, 0, 7); g.fill(); }
    // pyramid
    const px = w * 0.13, base = h * 0.9;
    for (let t = 0; t < 5; t++) { g.fillStyle = t % 2 ? '#a8a58e' : '#8d8a78'; const ww = 150 - t * 28; g.fillRect(px - ww / 2, base - (t + 1) * 16, ww, 16); }
    g.fillStyle = '#8d8a78'; g.fillRect(px - 12, base - 100, 24, 20);
    txt(g, 'Temple Tours', w * 0.27, h * 0.56, '900 64px Playfair', '#ffe9a8', { shadow: '#0c2a0c', max: w * 0.7 });
    txt(g, 'Explore the lost city · daily from the river dock', w * 0.275, h * 0.86, 'italic 700 22px Playfair', '#cfe8b8', { max: w * 0.7 });
  } },
  { id: 'bananarama', biome: 'jungle', name: 'Bananarama Energy', draw(g, w, h) {
    g.fillStyle = '#ffd23e'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffbf1a'; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(w * 0.15, h * 0.5); g.arc(w * 0.15, h * 0.5, 400, k * 0.52, k * 0.52 + 0.26); g.fill(); }
    // banana
    g.save(); g.translate(w * 0.13, h * 0.55); g.rotate(-0.4);
    g.beginPath(); g.arc(0, -60, 80, 0.6, 2.5); g.arc(0, -80, 78, 2.45, 0.65, true); g.closePath(); g.fillStyle = '#fff36b'; g.fill(); g.strokeStyle = '#8a6a1a'; g.lineWidth = 4; g.stroke();
    g.restore();
    txt(g, 'BANANARAMA', w * 0.28, h * 0.55, '78px Racing', '#2a1a00', { max: w * 0.62 });
    txt(g, 'ENERGY · GO BANANAS!', w * 0.285, h * 0.84, '700 26px "Titillium Web"', '#7a3b00');
  } },
  { id: 'frostbite', biome: 'snow', name: 'Frostbite Cocoa', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, w, 0, [['#5a3420', 0], ['#3a2014', 1]]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc((i * 89) % w, (i * 41) % h, 1 + (i % 3), 0, 7); g.fill(); }
    // mug
    const mx = w * 0.12, my = h * 0.62;
    R(g, mx - 34, my - 30, 68, 62, 10); g.fillStyle = '#f4f8fb'; g.fill();
    g.strokeStyle = '#f4f8fb'; g.lineWidth = 9; g.beginPath(); g.arc(mx + 38, my, 16, -1.3, 1.3); g.stroke();
    g.fillStyle = '#7a4a2a'; g.fillRect(mx - 28, my - 26, 56, 10);
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 4; for (const dx of [-14, 0, 14]) { g.beginPath(); g.moveTo(mx + dx, my - 38); g.bezierCurveTo(mx + dx + 10, my - 52, mx + dx - 10, my - 62, mx + dx, my - 78); g.stroke(); }
    txt(g, 'FROSTBITE', w * 0.25, h * 0.56, '800 78px Kanit', '#f4f8fb', { max: w * 0.47 });
    txt(g, 'COCOA', w * 0.75, h * 0.56, '56px Bebas', '#9fd8ff');
    txt(g, 'Warm hands, fast laps', w * 0.255, h * 0.87, 'italic 700 28px Playfair', '#e8c8a8');
  } },
  { id: 'peakpowder', biome: 'snow', name: 'Peak Powder Resort', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, 0, h, [['#6f8fc4', 0], ['#d8e2f2', 1]]); g.fillRect(0, 0, w, h);
    g.fillStyle = '#4d5f8a'; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.12, h * 0.2); g.lineTo(w * 0.2, h * 0.55); g.lineTo(w * 0.27, h * 0.35); g.lineTo(w * 0.36, h); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.085, h * 0.4); g.lineTo(w * 0.12, h * 0.2); g.lineTo(w * 0.155, h * 0.4); g.lineTo(w * 0.13, h * 0.36); g.lineTo(w * 0.11, h * 0.42); g.fill();
    txt(g, 'Peak Powder', w * 0.38, h * 0.56, '900 62px Playfair', '#1e2c52', { max: w * 0.58 });
    txt(g, 'SKI RESORT · 42 RUNS · OPEN ALL WINTER', w * 0.385, h * 0.84, '700 21px "Titillium Web"', '#33456e', { max: w * 0.58 });
  } },
  { id: 'harbourline', biome: 'city', name: 'Harbour Line', draw(g, w, h) {
    g.fillStyle = '#0d1b3d'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#15305e'; g.fillRect(0, h * 0.72, w, h * 0.28);
    // ship with containers
    g.fillStyle = '#e8e8ee'; g.beginPath(); g.moveTo(w * 0.02, h * 0.62); g.lineTo(w * 0.3, h * 0.62); g.lineTo(w * 0.27, h * 0.8); g.lineTo(w * 0.05, h * 0.8); g.fill();
    const cc = ['#c0392b', '#2e86c1', '#27ae60', '#d68910', '#7d3c98'];
    for (let k = 0; k < 10; k++) { g.fillStyle = cc[k % 5]; g.fillRect(w * 0.05 + (k % 5) * 30, h * 0.62 - 18 - Math.floor(k / 5) * 18, 28, 16); }
    txt(g, 'HARBOUR LINE', w * 0.35, h * 0.55, '72px Russo', '#7fe9ff', { max: w * 0.62 });
    txt(g, 'Shipping the world, one box at a time', w * 0.355, h * 0.84, '700 22px "Titillium Web"', '#bcd0ff', { max: w * 0.62 });
  } },
  { id: 'noodlenight', biome: 'city', name: 'Noodle Night', draw(g, w, h) {
    g.fillStyle = '#140a24'; g.fillRect(0, 0, w, h);
    g.shadowColor = '#ff4d9d'; g.shadowBlur = 18;
    // bowl
    g.fillStyle = '#ff4d9d'; g.beginPath(); g.arc(w * 0.12, h * 0.5, 50, 0, Math.PI); g.fill();
    g.strokeStyle = '#ffe36e'; g.lineWidth = 4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(w * 0.08 + k * 10, h * 0.5); g.bezierCurveTo(w * 0.08 + k * 10 + 10, h * 0.3, w * 0.08 + k * 10 - 8, h * 0.2, w * 0.1 + k * 10, h * 0.08); g.stroke(); }
    g.strokeStyle = '#7fe9ff'; g.lineWidth = 5; g.beginPath(); g.moveTo(w * 0.15, h * 0.1); g.lineTo(w * 0.2, h * 0.45); g.moveTo(w * 0.18, h * 0.08); g.lineTo(w * 0.22, h * 0.45); g.stroke();
    txt(g, 'NOODLE NIGHT', w * 0.27, h * 0.56, '74px Audiowide', '#ff86c8', { max: w * 0.7 });
    g.shadowColor = '#7fe9ff';
    txt(g, 'OPEN TILL 4 AM', w * 0.275, h * 0.86, '28px Audiowide', '#7fe9ff');
    g.shadowBlur = 0;
  } },
  { id: 'surfshack', biome: 'island', name: 'Surf Shack', draw(g, w, h) {
    g.fillStyle = '#2ec4b6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, h * 0.75);
    for (let x = 0; x <= w; x += 40) g.quadraticCurveTo(x + 20, h * (0.62 + 0.06 * Math.sin(x)), x + 40, h * 0.75);
    g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.fillStyle = '#1aa39a'; g.fillRect(0, h * 0.82, w, h * 0.18);
    // board
    g.save(); g.translate(w * 0.1, h * 0.48); g.rotate(0.5); g.beginPath(); g.ellipse(0, 0, 18, 62, 0, 0, 7); g.fillStyle = '#ff8a1e'; g.fill(); g.fillStyle = '#fff'; g.fillRect(-3, -60, 6, 120); g.restore();
    txt(g, 'SURF SHACK', w * 0.22, h * 0.55, '80px Racing', '#fff6e9', { stroke: '#0e6b66', sw: 8, max: w * 0.62 });
    txt(g, 'Boards · Wax · Shaved ice', w * 0.225, h * 0.78, '700 24px "Titillium Web"', '#0e4a46');
  } },
  { id: 'cactuscooler', biome: 'desert', name: 'Cactus Cooler', draw(g, w, h) {
    g.fillStyle = grad(g, 0, 0, w, h, [['#ff9a4a', 0], ['#e65f2b', 1]]); g.fillRect(0, 0, w, h);
    // bottle with cactus
    const bx = w * 0.1, by = h * 0.15;
    R(g, bx - 22, by + 26, 44, 84, 10); g.fillStyle = '#7fd36b'; g.fill();
    g.fillStyle = '#7fd36b'; g.fillRect(bx - 9, by, 18, 30); g.fillStyle = '#e8e8ee'; g.fillRect(bx - 11, by - 6, 22, 8);
    g.fillStyle = '#2f6b2a'; g.fillRect(bx - 5, by + 46, 10, 50); g.fillRect(bx - 16, by + 58, 8, 20); g.fillRect(bx + 8, by + 52, 8, 18);
    txt(g, 'CACTUS COOLER', w * 0.2, h * 0.6, '74px Anton', '#fff', { shadow: '#8a2f10', max: w * 0.76 });
    txt(g, 'Prickly outside. Ice cold inside.', w * 0.205, h * 0.88, 'italic 700 24px "Titillium Web"', '#fff1c2', { max: w * 0.76 });
  } }
];
function drawAd(g, ad, w, h) {
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  ad.draw(g, w, h);
  // a little weathering, and a frame
  for (let i = 0; i < 300; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; g.fillRect((i * 173) % w, (i * 71) % h, 3, 3); }
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
  g.restore();
}
return { ADS, drawAd };

})();
