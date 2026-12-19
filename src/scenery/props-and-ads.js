// ---------------------------------------------------------------- roadside props
// Rows of props just behind the stands, changing every quarter of the lap so
// each part of the circuit looks different. Every prop type is one instanced
// draw call. Nothing is placed where another stretch of track runs close.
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
const AD_BIOME = { jungle: 'jungle', snowpines: 'snow', city: 'city', beach: 'island', cactus: 'desert' };
let AD_CANVAS = null, AD_LIVE = null;
// all 16 ads stacked in one 512 x 2048 column; repainted once the ad fonts have loaded
function adAtlas() {
  const paint = () => { const g = AD_CANVAS.getContext('2d'); ADS_LIB.ADS.forEach((ad, k) => { g.save(); g.translate(0, k * 128); ADS_LIB.drawAd(g, ad, 512, 128); g.restore(); }); };
  if (!AD_CANVAS) {
    AD_CANVAS = document.createElement('canvas'); AD_CANVAS.width = 512; AD_CANVAS.height = 2048;
    paint();
    const fonts = ['80px Racing', '80px Bebas', '80px Russo', '800 80px Kanit', '80px Audiowide', '80px Anton', '900 80px Playfair',
                   'italic 700 80px Playfair', '700 20px "Titillium Web"', 'italic 700 20px "Titillium Web"'];
    Promise.all(fonts.map(f => document.fonts.load(f))).then(() => { paint(); if (AD_LIVE) AD_LIVE.needsUpdate = true; }).catch(() => {});
  }
  const t = new THREE.CanvasTexture(AD_CANVAS);
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return (AD_LIVE = t);
}
// the ads a track shows: every general ad, plus its biome's own ones twice as often
function adPool(th) {
  const b = AD_BIOME[th.scenery], out = [];
  ADS_LIB.ADS.forEach((ad, k) => { if (ad.biome === 'all') out.push(k); else if (ad.biome === b) out.push(k, k); });
  return out;
}
const adV = k => [1 - (k + 1) / 16, 1 - k / 16];
// Banners along the inside face of the barriers: down the start straight on both
// sides, and on the outside wall of the bigger corners where you brake.
function buildBanners(th, rng, atlas) {
  const pool = adPool(th), pos = [], uv = [], idx = [];
  const LEN = 4.4, GAP = 0.5, Y0 = 0.1, HGT = 1.0, PARTS = 4;
  const df = LEN / SEG, step = (LEN + GAP) / SEG;
  let next = Math.floor(rng() * pool.length);
  const at = (f, side) => {
    const i = Math.floor(f), t = f - i, a = wrap(i), b = wrap(i + 1);
    const oa = side * (wallAt(a) - 0.07), ob = side * (wallAt(b) - 0.07);
    return [lerp(PX[a] + NX[a] * oa, PX[b] + NX[b] * ob, t), lerp(H[a] + roadRise(a, oa), H[b] + roadRise(b, ob), t), lerp(PZ[a] + NZ[a] * oa, PZ[b] + NZ[b] * ob, t)];
  };
  const clear = (f0, f1) => { for (let k = Math.floor(f0); k <= Math.ceil(f1); k++) { const w = wrap(k); if (BR[w] || TUN[w] || WALLS[w] < WALL - 0.01) return false; } return true; };
  const banner = (f0, side) => {
    if (!clear(f0, f0 + df)) return;
    const [v0, v1] = adV(pool[next++ % pool.length]), base = pos.length / 3;
    for (let p = 0; p <= PARTS; p++) {
      const [x, y, z] = at(f0 + df * p / PARTS, side), u = side > 0 ? p / PARTS : 1 - p / PARTS;   // reads left to right from the road
      pos.push(x, y + Y0, z, x, y + Y0 + HGT, z); uv.push(u, v0, u, v1);
    }
    for (let p = 0; p < PARTS; p++) { const q = base + p * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  };
  const run = (f0, f1, side) => { for (let f = f0; f + df <= f1; f += step) banner(f, side); };
  // the start straight, from the back of the grid to just past the line
  for (const side of [-1, 1]) run(-130 / SEG, 50 / SEG, side);
  // the outside of the tighter corners, on the run in
  const apex = [];
  for (let i = 0; i < SAMPLES; i++) {
    const k = Math.abs(BEND[i]);
    if (k < 1 / 110) continue;
    let top = true;
    for (let d = -12; d <= 12 && top; d++) if (Math.abs(BEND[wrap(i + d)]) > k) top = false;
    if (top && !apex.some(a => Math.abs(loopDelta(a - i)) < 30) && Math.min(i, SAMPLES - i) > 200 / SEG) apex.push(i);
  }
  apex.sort((a, b) => Math.abs(BEND[b]) - Math.abs(BEND[a])).slice(0, 8)
    .forEach(i => run(i - 45 / SEG, i + 5 / SEG, -Math.sign(BEND[i])));
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const opts = { map: atlas, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  world.add(new THREE.Mesh(g, NEON(th) ? new THREE.MeshBasicMaterial(opts) : lambert(0xffffff, Object.assign(th.night ? { emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.55 } : { emissive: 0x222222 }, opts))));
}
// Corner chevrons (Joshua 12-05): raised red boards with white arrows on posts just behind the
// outside barrier of every real corner (radius under ~150 m), across the part of the bend that is
// at least 55% as tight as its apex. Arrows point the way the road goes. One draw call for the
// boards and one for the posts; boards glow on night tracks.
function buildChevrons(th) {
  const tex = canvasTexture(256, 128, (g, w, h) => {
    g.fillStyle = '#d8232a'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    for (const x0 of [40, 136]) {                 // two chevrons per board, pointing toward u = 1 (along the road)
      g.beginPath(); g.moveTo(x0, 14); g.lineTo(x0 + 34, 14); g.lineTo(x0 + 84, h / 2); g.lineTo(x0 + 34, h - 14);
      g.lineTo(x0, h - 14); g.lineTo(x0 + 50, h / 2); g.closePath(); g.fill();
    }
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
  });
  const LEN = 3, GAP = 0.6, Y0 = 1.5, HGT = 1.2, BACK = k => (onHw(k) ? 0.22 : 0.5);   // (highway: on top of the wall)
  const df = LEN / SEG, step = (LEN + GAP) / SEG, pos = [], uv = [], idx = [], posts = [];
  const post = new THREE.BoxGeometry(0.14, Y0 + HGT, 0.14);
  const at = (f, side) => {
    const i = Math.floor(f), t = f - i, a = wrap(i), b = wrap(i + 1);
    const oa = side * (wallAt(a) + BACK(a)), ob = side * (wallAt(b) + BACK(b));
    return [lerp(PX[a] + NX[a] * oa, PX[b] + NX[b] * ob, t), lerp(H[a] + roadRise(a, side * wallAt(a)), H[b] + roadRise(b, side * wallAt(b)), t), lerp(PZ[a] + NZ[a] * oa, PZ[b] + NZ[b] * ob, t)];
  };
  const board = (f0, side) => {
    for (let k = Math.floor(f0); k <= Math.ceil(f0 + df); k++) { const w = wrap(k); if (BR[w] || TUN[w]) return; }
    const base = pos.length / 3;
    for (let p = 0; p <= 2; p++) {
      const [x, y, z] = at(f0 + df * p / 2, side), u = p / 2;
      pos.push(x, y + Y0, z, x, y + Y0 + HGT, z); uv.push(u, 0, u, 1);
      if (p !== 1) posts.push([post, x, y + (Y0 + HGT) / 2 - 0.05, z]);
    }
    for (let p = 0; p < 2; p++) { const q = base + p * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  };
  // apexes of real corners
  const apex = [];
  for (let i = 0; i < SAMPLES; i++) {
    const k = Math.abs(BEND[i]);
    if (k < 1 / 150) continue;
    let top = true;
    for (let d = -12; d <= 12 && top; d++) if (Math.abs(BEND[wrap(i + d)]) > k) top = false;
    if (top && !apex.some(a => Math.abs(loopDelta(a - i)) < 25)) apex.push(i);
  }
  // each corner's stretch of boards; a long corner can have two apexes whose stretches overlap,
  // so overlapping stretches on the same side are merged (12-05: they were drawn twice)
  const runs = [];
  for (const i of apex) {
    const k = Math.abs(BEND[i]), side = -Math.sign(BEND[i]);
    let a = i, b = i;
    while (Math.abs(BEND[wrap(a - 1)]) > k * 0.55 && i - a < 80) a--;
    while (Math.abs(BEND[wrap(b + 1)]) > k * 0.55 && b - i < 80) b++;
    runs.push({ a, b, side });
  }
  runs.sort((p, q) => p.a - q.a);
  const merged = [];
  for (const r of runs) {
    const m = merged.find(m => m.side === r.side && r.a <= m.b + 1 && r.b >= m.a - 1);
    if (m) { m.a = Math.min(m.a, r.a); m.b = Math.max(m.b, r.b); } else merged.push(Object.assign({}, r));
  }
  for (const { a, b, side } of merged) for (let f = a; f + df <= b + 1; f += step) board(f, side);
  if (!idx.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const glow = NEON(th) || th.night;
  const opts = { map: tex, side: THREE.DoubleSide };
  world.add(new THREE.Mesh(g, glow ? new THREE.MeshBasicMaterial(opts) : lambert(0xffffff, Object.assign({ emissive: 0x331111 }, opts))));
  world.add(new THREE.Mesh(mergeGeos(posts), lambert(0x3a3d44)));
}
// Palm trees: a leaning trunk and a crown of fronds, two draw calls for all of them.
// Each spot is { x, y, z, r } (r: 0..1, sets size and lean).
function palmTrees(palms, instanced, up) {
  if (!palms.length) return;
  const trunk = new THREE.CylinderGeometry(0.28, 0.45, 9, 6).translate(0, 4.5, 0);
  instanced(trunk, lambert(0x7a5a3e), palms,
    (p, s, v, q) => { s.setScalar(0.8 + p.r * 0.5); v.set(p.x, p.y, p.z); q.setFromAxisAngle(new THREE.Vector3(Math.cos(p.r * 6), 0, Math.sin(p.r * 6)), 0.12); }, 'palm');
  const frond = new THREE.BoxGeometry(0.9, 0.12, 4.2).translate(0, 0, 2.1).rotateX(0.35);
  const crown = gfx.trees ? palmCrown() : mergeGeos([0, 1, 2, 3, 4, 5, 6].map(k => [frond.clone().rotateY(k / 7 * Math.PI * 2), 0, 9, 0]));
  instanced(crown, phongFlat(gfx.trees ? 0xffffff : 0x2f8f4e, { side: THREE.DoubleSide, vertexColors: gfx.trees }), palms,
    (p, s, v, q) => {
      // the crown sits exactly on the leaning trunk's top: tilting about the axis (cos a, 0, sin a)
      // moves the top towards (-sin a, cos a), and drops it a touch
      const k = 0.8 + p.r * 0.5, a = p.r * 6, L = 9 * k;
      s.setScalar(k); v.set(p.x - Math.sin(a) * Math.sin(0.12) * L, p.y - L * (1 - Math.cos(0.12)), p.z + Math.cos(a) * Math.sin(0.12) * L); q.setFromAxisAngle(up, p.r * 9); });
}
function buildProps(th, rng, instanced, up) {
  const sec = i => Math.floor(i / SAMPLES * 4);
  // spots along the lap at an offset outside the barrier, skipping crowded places
  const along = (every, offMin, offMax, keep, sides = [-1, 1]) => {
    const out = [];
    for (let i = 0; i < SAMPLES; i += every) {
      if (keep && !keep(sec(i), i)) continue;
      if (Math.min(i, SAMPLES - i) < 40) continue;        // leave the start area clear
      for (const side of sides) {
        const off = WALL + offMin + rng() * (offMax - offMin);
        const x = PX[i] + NX[i] * side * off, z = PZ[i] + NZ[i] * side * off;
        if (classicReserved(x,z,8) || distToTrack(x, z) < off - 2) continue;
        if (TUN[i] || hillAt(x, z) > -1e8) continue;      // nothing inside the cave hill
        out.push({ x, z, y: groundAt(x, z), i, side, h: Math.atan2(TX[i], TZ[i]), r: rng() });
      }
    }
    return out;
  };
  const tint = (mesh, colours) => {
    const c = new THREE.Color();
    for (let k = 0; k < mesh.count; k++) { c.setHex(colours[k % colours.length]); mesh.setColorAt(k, c); }
    mesh.instanceColor.needsUpdate = true;
  };
  // billboards facing the road, on two legs (used on every track)
  const boards = along(22, 10, 13, (sc, i) => th.scenery === 'city' ? sc % 2 === 1 : sc === 1 || (sc === 3 && i % 44 === 0));
  // (highway, 12-11: the boards stand on tall legs from the street so they face the drivers up on the deck)
  boards.forEach(b => { b.lift = onHw(b.i) ? Math.max(0, H[b.i] - 3 - b.y) : 0; });
  if (boards.length) {
    const atlas = adAtlas(), pool = adPool(th);
    // (Joshua 12-04: flat boards looked sunk into their legs) each board is now a solid
    // frame between two legs at its ends, with the ad on both faces
    const frameMat = lambert(0x3a3550);
    instanced(new THREE.BoxGeometry(0.4, 7.8, 0.4), frameMat, boards.flatMap(b => [[b, -6.85], [b, 6.85]]),
      ([b, k], s, v, q) => { s.set(1, (7.8 + b.lift) / 7.8, 1); v.set(b.x + Math.sin(b.h) * k, b.y + (7.8 + b.lift) / 2, b.z + Math.cos(b.h) * k); q.identity(); });
    instanced(new THREE.BoxGeometry(0.36, 3.6, 13.3), frameMat, boards,
      (b, s, v, q) => { s.setScalar(1); v.set(b.x, b.y + b.lift + 5.8, b.z); q.setFromAxisAngle(up, b.h); });
    // the ads themselves: one merged mesh so each can show a different ad
    const pos = [], uv = [], idx = [];
    let n = 0;
    boards.forEach(b => {
      const [v0, v1] = adV(pool[Math.floor(b.r * pool.length)]);
      const tx = Math.sin(b.h), tz = Math.cos(b.h), y0 = b.y + b.lift + 4.2, y1 = b.y + b.lift + 7.4, half = 6.4;
      const ox = -NX[b.i] * b.side * 0.19, oz = -NZ[b.i] * b.side * 0.19;   // towards the road
      for (const face of [1, -1]) {
        const L = [b.x - tx * half + ox * face, b.z - tz * half + oz * face], R = [b.x + tx * half + ox * face, b.z + tz * half + oz * face];
        // text reads left to right on both faces
        const [P0, P1] = (b.side > 0) === (face > 0) ? [L, R] : [R, L];
        pos.push(P0[0], y0, P0[1], P1[0], y0, P1[1], P1[0], y1, P1[1], P0[0], y1, P0[1]);
        uv.push(0, v0, 1, v0, 1, v1, 0, v1);
        const a = n++ * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mat = NEON(th) ? new THREE.MeshBasicMaterial({ map: atlas, side: THREE.DoubleSide })
                         : lambert(0xffffff, Object.assign({ map: atlas, side: THREE.DoubleSide }, th.night ? { emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: 0.55 } : { emissive: 0x222222 }));
    world.add(new THREE.Mesh(g, mat));
  }

  if (th.scenery === 'pines') {
    // Sunset: palm avenues on two quarters, flag poles on another
    palmTrees(along(7, 9, 15, sc => sc === 0 || sc === 2), instanced, up);
    const flags = along(9, 9, 11, sc => sc === 3);
    instanced(new THREE.CylinderGeometry(0.12, 0.12, 10, 5).translate(0, 5, 0), lambert(0xdedede), flags,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    tint(instanced(new THREE.BoxGeometry(0.06, 1.6, 2.6).translate(0, 8.9, 1.3), lambert(0xffffff), flags,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.r * 6.28); }), [0xff4d6d, 0xffb23e, 0x7a3f86, 0xfff0b8]);
  } else if (th.scenery === 'cactus') {
    // Red Rock: boulder piles on two quarters, a row of tall saguaros on another
    const piles = along(7, 12, 20, sc => sc === 0 || sc === 2);
    instanced(new THREE.DodecahedronGeometry(1.6, 0), phongFlat(0xa8613f), piles.flatMap(p => [[p, 0], [p, 1], [p, 2]]),
      ([p, k], s, v, q) => { const sz = (2.6 - k * 0.6) * (0.8 + p.r * 0.6); s.set(sz * 1.3, sz, sz * 1.1);
        v.set(p.x + (k - 1) * 3.6, p.y + sz * 0.7 + (k === 2 ? sz * 0.9 : 0), p.z + (k === 1 ? 2.8 : 0)); q.setFromAxisAngle(up, p.r * 7 + k); });
    const poles = along(5, 9, 9.5, sc => sc === 3);
    instanced(new THREE.CylinderGeometry(0.15, 0.18, 7, 5).translate(0, 3.5, 0), lambert(0x6b4a33), poles,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    instanced(new THREE.BoxGeometry(0.15, 0.15, 2.6).translate(0, 6.6, 0), lambert(0x6b4a33), poles,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.h + Math.PI / 2); });
  } else if (th.scenery === 'city') {
    // Docks: stacks of shipping containers on alternate quarters
    const stacks = along(8, 10, 16, sc => sc % 2 === 0);
    const boxes = stacks.flatMap(p => { const n = 2 + Math.floor(p.r * 3); return Array.from({ length: n }, (_, k) => [p, k]); });
    tint(instanced(new THREE.BoxGeometry(2.6, 2.6, 6.1), lambert(0xffffff), boxes,
      ([p, k], s, v, q) => { s.setScalar(1); v.set(p.x, p.y + 1.3 + k * 2.6, p.z); q.setFromAxisAngle(up, p.h + (k % 2) * 0.12); }),
      [0xc0392b, 0x2e86c1, 0x27ae60, 0xd68910, 0x7d3c98, 0x839192]);
  } else if (th.scenery === 'beach') {
    // Island: palm avenues, beach umbrellas, surfboard racks, tiki torches
    palmTrees(along(6, 9, 15, sc => sc === 0 || sc === 2), instanced, up);
    const brollies = along(6, 10, 18, sc => sc === 1);
    instanced(new THREE.CylinderGeometry(0.08, 0.08, 3, 5).translate(0, 1.5, 0), lambert(0xf2f2f2), brollies,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    tint(instanced(new THREE.ConeGeometry(2.2, 0.9, 8).translate(0, 3.1, 0), lambert(0xffffff), brollies,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.r * 6); }), [0xff4d6d, 0xffd23e, 0x2ec4b6, 0xff8a1e, 0x8f5bd8]);
    const racks = along(9, 9, 12, sc => sc === 3);
    const boards = racks.flatMap(p => [[p, -1], [p, 0], [p, 1]]);
    tint(instanced(new THREE.CylinderGeometry(0.45, 0.45, 2.6, 8).scale(1, 1, 0.18).translate(0, 1.3, 0), lambert(0xffffff), boards,
      ([p, k], s, v, q) => { s.setScalar(1); v.set(p.x + Math.sin(p.h) * k * 1.1, p.y, p.z + Math.cos(p.h) * k * 1.1); q.setFromAxisAngle(up, p.h + Math.PI / 2 + k * 0.1); }),
      [0xff4d6d, 0x2ec4b6, 0xffd23e, 0xffffff, 0x3a7bd5]);
    const torches = along(8, 0.7, 0.7, sc => sc === 3 || sc === 1);
    instanced(new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5).translate(0, 1.3, 0), lambert(0x7a5a3e), torches,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
    instanced(new THREE.ConeGeometry(0.28, 0.7, 6).translate(0, 2.95, 0), new THREE.MeshBasicMaterial({ color: 0xffa23a }), torches,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); });
  } else if (th.scenery === 'jungle') {
    // Jungle: thick undergrowth everywhere, palms, broken temple columns, and old step pyramids
    const bushes = along(3, 1.5, 9);
    tint(instanced(new THREE.IcosahedronGeometry(1, 0), phongFlat(0xffffff), bushes,
      (p, s, v, q) => { const k = 1.6 + p.r * 2.2; s.set(k * 1.3, k * 0.75, k); v.set(p.x, p.y + k * 0.3, p.z); q.setFromAxisAngle(up, p.r * 9); }),
      [0x2f6b2a, 0x467f2f, 0x2a5c25, 0x5a8f38]);
    palmTrees(along(9, 8, 15, sc => sc === 0 || sc === 2), instanced, up);
    const stoneMat = lambert(0x8d8a78);
    const cols = along(11, 7, 14, sc => sc === 1 || sc === 3);
    instanced(new THREE.CylinderGeometry(0.85, 1, 1, 8).translate(0, 0.5, 0), stoneMat, cols,
      (p, s, v, q) => { s.set(1, 2.5 + p.r * 7, 1); v.set(p.x, p.y - 0.3, p.z); q.setFromAxisAngle(new THREE.Vector3(Math.cos(p.r * 9), 0, Math.sin(p.r * 9)), (p.r - 0.5) * 0.25); });
    instanced(new THREE.BoxGeometry(2.4, 1.3, 1.6), stoneMat, cols,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x + 2.6, p.y + 0.4, p.z - 1.2); q.setFromAxisAngle(up, p.r * 5); });
    // step pyramids out in the trees
    const pyr = [];
    let tries = 0;
    while (pyr.length < 4 && tries++ < 3000) {
      const i = Math.floor(rng() * SAMPLES), side = rng() < 0.5 ? -1 : 1, off = WALL + 70 + rng() * 60;
      const x = PX[i] + NX[i] * side * off, z = PZ[i] + NZ[i] * side * off;
      if (classicReserved(x,z,25) || distToTrack(x, z) < WALL + 60 || hillAt(x, z) > -1e8 || pyr.some(p => Math.hypot(p.x - x, p.z - z) < 150)) continue;
      pyr.push({ x, z, y: groundAt(x, z), r: rng() });
    }
    const tiers = pyr.flatMap(p => [0, 1, 2, 3, 4, 5].map(t => [p, t]));
    instanced(new THREE.BoxGeometry(1, 1, 1), lambert(0x8a8a74), tiers,
      ([p, t], s, v, q) => { const w = t === 5 ? 7 : 34 - t * 6.5; s.set(w, t === 5 ? 6 : 5, w); v.set(p.x, p.y - 2 + t * 5 + (t === 5 ? 0.5 : 2.5), p.z); q.setFromAxisAngle(up, p.r * 3); });
    tint(instanced(new THREE.IcosahedronGeometry(1, 0), phongFlat(0xffffff), tiers.filter(([, t]) => t < 4),
      ([p, t], s, v, q) => { const w = 34 - t * 6.5; s.set(w * 0.2, 2.2, w * 0.16); v.set(p.x + Math.cos(p.r * 3 + t) * w * 0.45, p.y + t * 5 + 2.4, p.z - Math.sin(p.r * 3 + t) * w * 0.45); q.setFromAxisAngle(up, p.r * 3); }),
      [0x3d7d2e, 0x2f6b2a]);                                         // moss and creepers on the steps
  } else if (th.scenery === 'snowpines') {
    // Frostpeak: red and white marker poles on two quarters, snow banks on the rest
    const markers = along(5, 0.6, 0.6, sc => sc === 0 || sc === 2);
    tint(instanced(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 5).translate(0, 1.9, 0), lambert(0xffffff), markers,
      (p, s, v, q) => { s.setScalar(1); v.set(p.x, p.y, p.z); q.identity(); }), [0xe03b3b, 0xff8a1e]);
    const banks = along(5, 9, 14, sc => sc === 1 || sc === 3);
    instanced(new THREE.SphereGeometry(2, 7, 5), phongFlat(0xf4f8fb), banks,
      (p, s, v, q) => { const k = 1.4 + p.r * 1.2; s.set(k * 1.6, k * 0.6, k); v.set(p.x, p.y, p.z); q.setFromAxisAngle(up, p.h); });
  }
}

