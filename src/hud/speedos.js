// ---------------------------------------------------------------- speedometers (SPEEDO cosmetic, Joshua 12-24)
// Each style is one 380 x 112 rectangle holding speed, revs and nitro. The nitro always sits on the top or left,
// the side nearest the middle of the screen, so nobody has to look far away from the road (Joshua 12-24).
// back(g) = the parts that never change, painted once per size; live(g, s) = the parts that move.
// s = { kmh, revs 0..1, gear 1..5, nitro 0..1, low (under the 20% needed to fire), boost, t seconds, dist metres }
// A new style: add it here (name, back, live) and give it a price in CREDIT_LOOKS (career/career.js).
const SPEEDO_W = 380, SPEEDO_H = 112;
const SPEEDOS = (() => {
  const W = SPEEDO_W, H = SPEEDO_H, TAU = Math.PI * 2, MIN = 0.2;   // MIN = NITRO_MIN (input/keyboard.js loads later)
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ORB = 'Orbitron', TIT = '"Titillium Web"';
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function panel(g, fill, r = 14, edge, lw = 2) { rr(g, 0, 0, W, H, r); g.fillStyle = fill; g.fill(); if (edge) { rr(g, lw / 2, lw / 2, W - lw, H - lw, r - lw / 2); g.lineWidth = lw; g.strokeStyle = edge; g.stroke(); } }
  function txt(g, t, x, y, font, fill, align = 'left') { g.font = font; g.textAlign = align; g.fillStyle = fill; g.fillText(t, x, y); }
  // numbers sit in fixed cells so they never jiggle as they change
  function digits(g, n, right, y, cell, paint) { const t = String(Math.round(n)); for (let i = 0; i < t.length; i++) paint(t[i], right - (t.length - i - 0.5) * cell, y); }
  function num(g, n, right, y, cell, font, fill) { g.font = font; g.textAlign = 'center'; g.fillStyle = fill; digits(g, n, right, y, cell, (c, x, yy) => g.fillText(c, x, yy)); }
  function grad(g, x0, y0, x1, y1, ...st) { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => q.addColorStop(Array.isArray(c) ? c[0] : i / (st.length - 1), Array.isArray(c) ? c[1] : c)); return q; }
  const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const bolt = (g, x, y, k) => { g.beginPath(); [[2, -8], [-5, 1.5], [-0.5, 1.5], [-2, 8], [5, -1.5], [0.5, -1.5]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); g.closePath(); };

  // 1 ---------------------------------------------------------------- Motorsport (Joshua 12-26), everyone's first one, kept under the old id 'classic'
  // In races the page itself draws it (#gauge in styles/hud.css), so arc and bar move every frame. This copy is for the Garage: keep the two alike.
  const LEAN = Math.tan(Math.PI / 18), ARC0 = Math.PI * 0.75, ARC1 = Math.PI * 2.25;
  function leaning(g, x, y, w, h, r) { g.save(); g.transform(1, 0, -LEAN, 1, LEAN * (y + h / 2), 0); rr(g, x, y, w, h, r); g.restore(); }
  const arc = (g, a, b, c) => { g.beginPath(); g.arc(68, 56, 44, mix(ARC0, ARC1, a), mix(ARC0, ARC1, b)); g.lineWidth = 7; g.strokeStyle = c; g.stroke(); };
  const motorsport = {
    name: 'Motorsport', back(g) { leaning(g, 10.5, 0.5, 359, 111, 5); g.fillStyle = 'rgba(10,12,16,0.8)'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.2)'; g.stroke();
      arc(g, 0, 1, 'rgba(255,255,255,0.16)'); arc(g, 0.9, 1, 'rgba(255,77,109,0.6)'); leaning(g, 134, 12, 228, 20, 3); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill();
      txt(g, 'RPM', 68, 96, '600 13px ' + TIT, 'rgba(255,246,233,0.7)', 'center'); txt(g, 'KM/H', 354, 95, '600 13px ' + TIT, 'rgba(255,246,233,0.7)', 'right'); },
    live(g, s) { if (s.revs > 0.005) arc(g, 0, cl(s.revs), s.revs > 0.93 ? '#ff4d6d' : '#ffffff'); txt(g, s.gear, 68, 70, '900 42px ' + ORB, '#fff6e9', 'center');
      num(g, s.kmh, 308, 96, 45, '900 54px ' + ORB, '#fff6e9');
      g.save(); leaning(g, 134, 12, 228, 20, 3); g.clip(); g.transform(1, 0, -LEAN, 1, LEAN * 22, 0); g.globalAlpha = s.low ? 0.4 : 1; g.fillStyle = s.boost ? '#b8f6ff' : '#4de1ff'; g.fillRect(134, 12, 228 * cl(s.nitro), 20);
      g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(134 + 228 * MIN, 12, 2, 20); g.restore();
      g.save(); g.shadowColor = '#0a0c10'; g.shadowBlur = 3; txt(g, 'NITRO', 353, 26.5, '700 12px ' + TIT, '#fff', 'right'); g.restore(); } };

  // 1b --------------------------------------------------------------- Classic: the two bars of 12-24, free too
  const bars = {
    name: 'Classic', back(g) { panel(g, 'rgba(26,14,44,0.6)', 16); for (const y of [10, 36]) { rr(g, 10, y, 360, 20, 10); g.fillStyle = 'rgba(26,14,44,0.75)'; g.fill(); }
      txt(g, 'KM/H', 226, 100, '600 13px ' + TIT, 'rgba(255,246,233,0.75)', 'right'); txt(g, 'GEAR', 16, 100, '600 13px ' + TIT, 'rgba(255,246,233,0.75)'); },
    live(g, s) {
      num(g, s.kmh, 368, 101, 45, '900 50px ' + ORB, '#fff6e9'); txt(g, s.gear, 54, 100, '900 26px ' + ORB, '#fff6e9');
      const bar = (y, v, col, label, a) => { const w = 360 * cl(v); g.save(); rr(g, 10, y, 360, 20, 10); g.clip(); g.globalAlpha = a; g.fillStyle = col; g.fillRect(10, y, w, 20); g.globalAlpha = 1;
        for (const [x0, x1, c] of [[10, w, '#1a0e2c'], [10 + w, 360 - w, 'rgba(255,246,233,0.85)']]) { g.save(); g.beginPath(); g.rect(x0, y, x1, 20); g.clip(); txt(g, label, 22, y + 14.5, '700 12px ' + TIT, c); g.restore(); } g.restore(); };
      bar(36, s.revs, '#ffffff', 'RPM', 1); bar(10, s.nitro, '#4de1ff', 'NITRO', s.low ? 0.4 : 1);
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(10 + 360 * MIN, 10, 2, 20);
    } };

  // 2 ---------------------------------------------------------------- Twin Dials
  const A0 = Math.PI * 0.75, A1 = Math.PI * 2.25;
  function dial(g, cx, cy, r, marks, zones) {
    g.beginPath(); g.arc(cx, cy, r + 4, 0, TAU); g.fillStyle = grad(g, cx, cy - r, cx, cy + r, '#ffffff', '#8a8f9e', '#e6e8ee', '#6b6f7c'); g.fill();
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fillStyle = '#fbf1d9'; g.fill();
    for (const [a, b, c] of zones) { g.beginPath(); g.arc(cx, cy, r - 5, mix(A0, A1, a), mix(A0, A1, b)); g.lineWidth = 7; g.strokeStyle = c; g.stroke(); }
    marks.forEach((m, i) => { const q = mix(A0, A1, i / (marks.length - 1)), c = Math.cos(q), n = Math.sin(q); g.beginPath(); g.moveTo(cx + c * (r - 2), cy + n * (r - 2)); g.lineTo(cx + c * (r - 10), cy + n * (r - 10)); g.lineWidth = 2.2; g.strokeStyle = '#2a211c'; g.stroke(); if (m !== '') txt(g, m, cx + c * (r - 17), cy + n * (r - 17) + 4, '700 11px ' + ORB, '#2a211c', 'center'); });
  }
  function needle(g, cx, cy, r, v, col) { const q = mix(A0, A1, cl(v)); g.save(); g.translate(cx, cy); g.rotate(q); g.beginPath(); g.moveTo(-9, -3); g.lineTo(r - 6, -1); g.lineTo(r - 6, 1); g.lineTo(-9, 3); g.closePath(); g.fillStyle = col; g.fill(); g.restore(); g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fillStyle = '#2a211c'; g.fill(); }
  const dials = {
    name: 'Twin Dials', back(g) { panel(g, grad(g, 0, 0, 0, H, '#7b2a22', '#4b1512'), 16, '#d9b36a', 2.5);
      dial(g, 323, 56, 46, [0, 1, 2, 3, 4, 5, 6, 7, 8], [[0.86, 1, '#e23b2e']]); dial(g, 57, 56, 46, ['E', '', '', '', 'F'], [[0, MIN, '#e23b2e'], [MIN, 1, '#23a6d9']]);
      rr(g, 118, 16, 144, 62, 9); g.fillStyle = '#fbf1d9'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#d9b36a'; g.stroke();
      txt(g, 'KM/H', 190, 98, '700 14px ' + TIT, '#ffe7b0', 'center'); txt(g, 'RPM', 323, 92, '700 10px ' + TIT, '#2a211c', 'center'); txt(g, 'NITRO', 57, 92, '700 10px ' + TIT, '#2a211c', 'center'); },
    live(g, s) { const n = String(Math.round(s.kmh)).length; num(g, s.kmh, 190 + n * 22, 66, 44, '900 50px ' + ORB, '#2a211c');
      needle(g, 323, 56, 46, s.revs + (s.revs > 0.95 ? Math.sin(s.t * 60) * 0.01 : 0), '#d8281c'); g.globalAlpha = s.low ? 0.45 : 1; needle(g, 57, 56, 46, s.nitro, '#0b6f9b'); g.globalAlpha = 1; } };

  // 3 ---------------------------------------------------------------- Digital 86
  const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function seg7(g, ch, x, y, w, h, t, on, off) { const m = h / 2, k = t / 2, H_ = (yy) => [[x + k, yy], [x + t, yy - k], [x + w - t, yy - k], [x + w - k, yy], [x + w - t, yy + k], [x + t, yy + k]], V = (xx, a, b) => [[xx, a + 1], [xx + k, a + k + 1], [xx + k, b - k - 1], [xx, b - 1], [xx - k, b - k - 1], [xx - k, a + k + 1]];
    const S = { a: H_(y + k), g: H_(y + m), d: H_(y + h - k), f: V(x + k, y + k, y + m), b: V(x + w - k, y + k, y + m), e: V(x + k, y + m, y + h - k), c: V(x + w - k, y + m, y + h - k) };
    for (const q in S) { const lit = ch != null && SEG[ch].includes(q); if (!lit && !off) continue; g.beginPath(); S[q].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = lit ? on : off; g.fill(); } }
  const N86 = 26, step86 = i => 12 + 30 * Math.pow(i / (N86 - 1), 1.5);
  const digital = {
    name: 'Digital 86', back(g) { panel(g, '#06110f', 10, '#2c4a46', 3); g.save(); g.transform(1, 0, -0.12, 1, 14, 28); for (let i = 0; i < 3; i++) seg7(g, null, 232 + i * 45, 12, 38, 62, 8.5, '', 'rgba(70,255,200,0.07)'); g.restore();
      txt(g, 'KM/H', 222, 50, '700 13px ' + TIT, '#46ffc8', 'right'); txt(g, 'RPM', 14, 50, '700 12px ' + TIT, '#46ffc8'); txt(g, 'NITRO', 14, 22, '700 12px ' + TIT, '#ffb23e');
      for (let i = 0; i < N86; i++) { const h = step86(i); g.fillStyle = 'rgba(70,255,200,0.1)'; g.fillRect(14 + i * 8, 102 - h, 6, h); } for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(255,178,62,0.13)'; g.fillRect(64 + i * 15, 11, 12.5, 13); } g.fillStyle = '#fff'; g.fillRect(122.5, 8, 2, 19); },
    live(g, s) { g.save(); g.transform(1, 0, -0.12, 1, 14, 28); const t = String(Math.round(s.kmh)); for (let i = 0; i < t.length; i++) seg7(g, t[i], 232 + (3 - t.length + i) * 45, 12, 38, 62, 8.5, '#5cffd2'); g.restore();
      const n = Math.round(s.revs * N86); for (let i = 0; i < n; i++) { const h = step86(i); g.fillStyle = i > N86 * 0.86 ? '#ff4b4b' : '#46ffc8'; g.fillRect(14 + i * 8, 102 - h, 6, h); }
      g.globalAlpha = s.low ? 0.45 : 1; g.fillStyle = s.boost ? '#ffe08a' : '#ffb23e'; for (let i = 0; i < 20; i++) { const f = cl(s.nitro * 20 - i); if (f > 0.05) g.fillRect(64 + i * 15, 11, 12.5 * f, 13); } g.globalAlpha = 1; } };

  // 4 ---------------------------------------------------------------- Neon City
  const sky = (() => { const r = rand(77); return Array.from({ length: 17 }, (_, i) => ({ x: 12 + i * 11.6, w: 10, h: 12 + 28 * Math.pow(i / 16, 0.9) + r() * 7 - 3 })); })();
  function tube(g, x0, x1, y, col, w = 6) { if (x1 - x0 < 1) return; g.lineCap = 'round'; for (const [k, a] of [[3, 0.16], [2, 0.28], [1, 1]]) { g.globalAlpha *= a; g.lineWidth = w * k; g.strokeStyle = col; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.globalAlpha /= a; } g.lineWidth = w * 0.35; g.strokeStyle = '#fff'; g.stroke(); }
  const neon = {
    name: 'Neon City', back(g) { panel(g, grad(g, 0, 0, 0, H, '#1b0b45', '#5a1470', '#1a0836'), 14); g.save(); rr(g, 0, 0, W, H, 14); g.clip();
      g.beginPath(); g.arc(296, 98, 50, Math.PI, 0); g.fillStyle = grad(g, 0, 48, 0, 100, '#ffb347', '#ff2f8e'); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1; g.fillStyle = '#4a1064'; for (let i = 0; i < 5; i++) g.fillRect(240, 72 + i * 6, 112, 1 + i * 0.5);
      for (const b of sky) { g.fillStyle = '#12062e'; g.fillRect(b.x, 106 - b.h, b.w, b.h); g.fillStyle = 'rgba(255,255,255,0.13)'; for (let y = 109 - b.h; y < 103; y += 5) for (const dx of [2, 6]) g.fillRect(b.x + dx, y, 2, 2.4); }
      rr(g, 1.5, 1.5, W - 3, H - 3, 12.5); g.lineWidth = 3; g.strokeStyle = '#ff3fa8'; g.stroke(); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = '#1d0a3c'; g.beginPath(); g.moveTo(68, 19); g.lineTo(362, 19); g.stroke(); g.restore();
      txt(g, 'RPM', 12, 52, '700 11px ' + TIT, '#ff9bd6'); txt(g, 'NITRO', 14, 23, '700 12px ' + TIT, '#8ff0ff'); txt(g, 'KM/H', 208, 52, '700 11px ' + TIT, '#ffd3ee', 'right'); },
    live(g, s) { const n = s.revs * sky.length; sky.forEach((b, i) => { const f = cl(n - i); if (!f) return; const hot = i > 14, y0 = 106 - b.h; g.globalAlpha = f; g.fillStyle = hot ? '#ff3b5c' : grad(g, 0, y0, 0, 106, '#ff62c0', '#7a2bd6'); g.fillRect(b.x, y0, b.w, b.h); g.fillStyle = '#fff3b8'; for (let y = 109 - b.h, k = 0; y < 103; y += 5, k++) for (const dx of [2, 6]) if ((i * 7 + k * 3 + dx) % 5) g.fillRect(b.x + dx, y, 2, 2.4); g.globalAlpha = 1; });
      g.save(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(30,6,60,0.9)'; g.lineWidth = 7; g.font = '900 54px ' + ORB; g.textAlign = 'center'; digits(g, s.kmh, 364, 100, 48, (c, x, y) => g.strokeText(c, x, y)); g.restore(); num(g, s.kmh, 364, 100, 48, '900 54px ' + ORB, '#ffffff');
      g.globalAlpha = s.low ? 0.45 : 1; tube(g, 68, 68 + 294 * s.nitro, 19, '#2fe4ff', 7); g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(68 + 294 * MIN, 11, 2, 16); } };

  // 5 ---------------------------------------------------------------- 8-Bit
  const PX5 = { 0: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'], 1: ['00110', '01110', '00110', '00110', '00110', '00110', '01111'], 2: ['01110', '11011', '00011', '00110', '01100', '11000', '11111'], 3: ['11110', '00011', '00011', '01110', '00011', '00011', '11110'], 4: ['11011', '11011', '11011', '11111', '00011', '00011', '00011'], 5: ['11111', '11000', '11110', '00011', '00011', '11011', '01110'], 6: ['01110', '11000', '11000', '11110', '11011', '11011', '01110'], 7: ['11111', '00011', '00110', '00110', '01100', '01100', '01100'], 8: ['01110', '11011', '11011', '01110', '11011', '11011', '01110'], 9: ['01110', '11011', '11011', '01111', '00011', '00011', '01110'],
    K: ['10001', '10010', '11100', '10010', '10001'], M: ['10001', '11011', '10101', '10001', '10001'], H: ['10001', '10001', '11111', '10001', '10001'], '/': ['00001', '00010', '00100', '01000', '10000'], R: ['11110', '10001', '11110', '10010', '10001'], P: ['11110', '10001', '11110', '10000', '10000'], N: ['10001', '11001', '10101', '10011', '10001'], I: ['01110', '00100', '00100', '00100', '01110'], T: ['11111', '00100', '00100', '00100', '00100'], O: ['01110', '10001', '10001', '10001', '01110'] };
  const px = (g, rows, x, y, k, c) => { g.fillStyle = c; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') g.fillRect(x + i * k, y + j * k, k + 0.15, k + 0.15); }); };
  const word = (g, t, x, y, k, c) => [...t].forEach((ch, i) => px(g, PX5[ch], x + i * 6 * k, y, k, c));
  const PBOLT = ['000110', '001100', '011000', '111111', '000110', '001100', '011000'];
  const pixel = {
    name: '8-Bit', back(g) { g.fillStyle = '#fcfcfc'; g.fillRect(4, 0, W - 8, H); g.fillRect(0, 4, W, H - 8); g.fillStyle = '#101028'; g.fillRect(4, 4, W - 8, H - 8);
      word(g, 'RPM', 14, 44, 2, '#fcfcfc'); word(g, 'NITRO', 14, 16, 2, '#fcfcfc'); word(g, 'KM/H', 172, 44, 2, '#fcfcfc'); for (let i = 0; i < 16; i++) { g.fillStyle = '#2a2a50'; g.fillRect(14 + i * 13, 60, 10, 36); } for (let i = 0; i < 10; i++) px(g, PBOLT, 84 + i * 28, 11, 3, '#2a2a50'); },
    live(g, s) { digits(g, s.kmh, 366, 45, 42, (c, x, y) => { px(g, PX5[c], x - 14, y + 3, 7, '#b8281c'); px(g, PX5[c], x - 17, y, 7, '#fce03c'); });
      const n = Math.round(s.revs * 16); for (let i = 0; i < n; i++) { g.fillStyle = i > 13 ? '#f83800' : i > 9 ? '#fca044' : '#58d854'; g.fillRect(14 + i * 13, 60, 10, 36); }
      for (let i = 0; i < 10; i++) { const f = cl(s.nitro * 10 - i); if (f <= 0) continue; g.save(); g.beginPath(); g.rect(84 + i * 28, 5, 18 * Math.ceil(f * 6) / 6, 40); g.clip(); px(g, PBOLT, 84 + i * 28, 11 - (s.boost && !quietMenus.matches && (Math.floor(s.t * 12) + i) % 3 === 0 ? 3 : 0), 3, s.low ? '#2a7890' : '#3cdcfc'); g.restore(); } } };

  // 6 ---------------------------------------------------------------- Pit Wheel
  const pit = {
    name: 'Pit Wheel', back(g) { panel(g, '#17181d', 12); g.save(); rr(g, 0, 0, W, H, 12); g.clip(); for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) { g.fillStyle = (x + y) / 8 % 2 ? '#24262d' : '#1b1d23'; g.fillRect(x, y, 8, 8); g.fillStyle = 'rgba(255,255,255,0.03)'; g.fillRect(x, y, (x + y) / 8 % 2 ? 8 : 4, 4); } g.restore(); rr(g, 1, 1, W - 2, H - 2, 11); g.lineWidth = 2; g.strokeStyle = '#4b4f5c'; g.stroke();
      for (let i = 0; i < 15; i++) { g.beginPath(); g.arc(22 + i * 24, 15, 7.5, 0, TAU); g.fillStyle = '#08090b'; g.fill(); }
      rr(g, 10, 30, 360, 73, 6); g.fillStyle = '#04070c'; g.fill(); g.strokeStyle = '#2b3140'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#2b3140'; g.fillRect(154, 36, 1.5, 61); g.fillRect(216, 36, 1.5, 61);
      txt(g, 'KM/H', 226, 44, '700 11px ' + TIT, '#9fb0c8'); txt(g, 'GEAR', 185.5, 44, '700 11px ' + TIT, '#9fb0c8', 'center'); txt(g, 'NITRO', 20, 44, '700 11px ' + TIT, '#9fb0c8');
      rr(g, 20, 73, 124, 22, 4); g.fillStyle = '#17202e'; g.fill(); },
    live(g, s) { const n = Math.round(s.revs * 15), flash = s.revs > 0.95 && Math.floor(s.t * 14) % 2; for (let i = 0; i < n; i++) { const c = flash ? '#4d8dff' : i < 5 ? '#35e06a' : i < 10 ? '#ff3b3b' : '#4d8dff'; g.beginPath(); g.arc(22 + i * 24, 15, 10, 0, TAU); g.fillStyle = c; g.globalAlpha = 0.25; g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(22 + i * 24, 15, 6.8, 0, TAU); g.fill(); g.beginPath(); g.arc(20 + i * 24, 13, 2, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill(); }
      num(g, s.kmh, 364, 95, 46, '400 56px Russo', '#ffffff'); txt(g, s.gear, 185.5, 95, '400 56px Russo', '#ffd21f', 'center');
      const c = s.low ? '#27708a' : '#36d6ff'; txt(g, Math.round(s.nitro * 100) + '%', 144, 65, '400 24px Russo', s.low ? '#ff6a5c' : '#fff', 'right'); g.save(); rr(g, 20, 73, 124, 22, 4); g.clip(); g.fillStyle = c; g.fillRect(20, 73, 124 * s.nitro, 22); g.restore(); g.fillStyle = '#fff'; g.fillRect(20 + 124 * MIN, 71, 2, 26); } };

  // 7 ---------------------------------------------------------------- Comic Pop
  const boltBar = g => { g.beginPath(); [[14, 15], [120, 9], [114, 17], [236, 9], [229, 18], [366, 11], [250, 35], [257, 26], [130, 35], [137, 26], [14, 33]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); };
  const comic = {
    name: 'Comic Pop', back(g) { panel(g, '#ffd21f', 6); g.save(); rr(g, 0, 0, W, H, 6); g.clip(); g.fillStyle = '#ffe98a'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(290, 40); const a = i * TAU / 12; g.lineTo(290 + Math.cos(a) * 500, 40 + Math.sin(a) * 500); g.lineTo(290 + Math.cos(a + 0.26) * 500, 40 + Math.sin(a + 0.26) * 500); g.fill(); }
      g.fillStyle = '#ff8a1f'; for (let y = 0; y < 13; y++) for (let x = 0; x < 22; x++) { const r = 3.6 - (x * 0.13 + (12 - y) * 0.17); if (r > 0.3) { g.beginPath(); g.arc(x * 9 + (y % 2) * 4.5, y * 9 + 4, r, 0, TAU); g.fill(); } } g.restore(); rr(g, 2, 2, W - 4, H - 4, 5); g.lineWidth = 4; g.strokeStyle = '#14101c'; g.stroke();
      boltBar(g); g.fillStyle = '#fff'; g.fill(); txt(g, 'KM/H', 201, 102, 'italic 700 13px ' + TIT, '#14101c'); },
    live(g, s) { for (let i = 0; i < 11; i++) { const h = 16 + i * 2.7, x = 14 + i * 16.2, on = s.revs * 11 - i > 0.4; g.beginPath(); g.moveTo(x, 103); g.lineTo(x + 5, 103 - h); g.lineTo(x + 17, 103 - h); g.lineTo(x + 12, 103); g.closePath(); g.fillStyle = on ? i > 8 ? '#ff2f3f' : '#fff' : '#c98a12'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#14101c'; g.lineJoin = 'round'; g.stroke(); }
      txt(g, 'RPM', 14, 60, 'italic 700 13px ' + TIT, '#14101c');
      g.save(); g.transform(1, -0.05, -0.14, 1, 9, 51); g.lineJoin = 'round'; g.font = '400 62px Anton'; g.textAlign = 'center'; digits(g, s.kmh, 362, 60, 40, (c, x, y) => { g.lineWidth = 11; g.strokeStyle = '#14101c'; g.strokeText(c, x + 2, y + 2); }); digits(g, s.kmh, 362, 60, 40, (c, x, y) => { g.fillStyle = s.boost ? '#2fc6ff' : '#ff2f3f'; g.fillText(c, x, y); }); g.restore();
      g.save(); boltBar(g); g.clip(); g.fillStyle = s.low ? '#a9dcea' : '#19b9f2'; g.fillRect(14, 1, 352 * s.nitro, 40); g.restore(); boltBar(g); g.lineWidth = 3; g.strokeStyle = '#14101c'; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#14101c'; g.fillRect(14 + 352 * MIN, 12, 2.5, 21); txt(g, 'NITRO', 21, 29, 'italic 700 13px ' + TIT, '#14101c'); } };

  // 8 ---------------------------------------------------------------- Jet HUD
  const JG = '#7dff9a';
  const jet = {
    name: 'Jet HUD', back(g) { panel(g, 'rgba(4,22,14,0.62)', 4); g.strokeStyle = JG; g.lineWidth = 2.5; for (const [x, y, a, b] of [[2, 2, 1, 1], [W - 2, 2, -1, 1], [2, H - 2, 1, -1], [W - 2, H - 2, -1, -1]]) { g.beginPath(); g.moveTo(x + 18 * a, y); g.lineTo(x, y); g.lineTo(x, y + 18 * b); g.stroke(); }
      txt(g, 'RPM', 14, 65, '700 12px ' + TIT, JG); txt(g, 'NITRO', 14, 23, '700 12px ' + TIT, JG); txt(g, 'KM/H', 352, 100, '700 12px ' + TIT, JG, 'right'); g.lineWidth = 1.5; g.strokeRect(14, 29, 220, 18); g.beginPath(); g.moveTo(14, 96); g.lineTo(234, 96); g.stroke(); },
    live(g, s) { g.strokeStyle = JG; g.lineWidth = 1.5; for (let i = 0; i <= 40; i++) { const x = 14 + i * 5.5; g.beginPath(); g.moveTo(x, 96); g.lineTo(x, 96 - (i % 5 ? 5 : 9)); g.stroke(); }
      const rx = 14 + 220 * cl(s.revs); g.fillStyle = s.revs > 0.93 ? '#ff6a5c' : 'rgba(125,255,154,0.45)'; g.fillRect(14, 74, rx - 14, 12); g.fillStyle = JG; g.beginPath(); g.moveTo(rx, 87); g.lineTo(rx - 6, 72); g.lineTo(rx + 6, 72); g.fill();
      g.globalAlpha = s.low ? 0.4 : 1; g.fillStyle = JG; for (let i = 0; i < 20; i++) { const f = cl(s.nitro * 20 - i); if (f > 0) g.fillRect(16.5 + i * 10.85, 32, 8.6 * f, 12); } g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(14 + 220 * MIN, 25, 2, 25);
      // scrolling speed tape down the right edge
      g.save(); g.beginPath(); g.rect(358, 8, 20, 96); g.clip(); g.beginPath(); for (let k = Math.floor(s.kmh / 5) - 6; k < s.kmh / 5 + 7; k++) { const y = 52 - (k * 5 - s.kmh) * 1.9; g.moveTo(374, y); g.lineTo(k % 2 ? 367 : 361, y); } g.stroke(); g.restore();
      g.beginPath(); g.moveTo(248, 22); g.lineTo(348, 22); g.lineTo(358, 52); g.lineTo(348, 82); g.lineTo(248, 82); g.closePath(); g.lineWidth = 2; g.fillStyle = 'rgba(4,22,14,0.6)'; g.fill(); g.stroke();
      num(g, s.kmh, 348, 67, 33, '700 41px ' + ORB, '#eafff0'); } };

  // 9 ---------------------------------------------------------------- Soda Fizz
  const bottle = g => { g.beginPath(); g.moveTo(24, 8); g.lineTo(250, 8); g.bezierCurveTo(285, 8, 290, 16, 318, 16); g.lineTo(344, 16); g.lineTo(344, 32); g.lineTo(318, 32); g.bezierCurveTo(290, 32, 285, 40, 250, 40); g.lineTo(24, 40); g.quadraticCurveTo(14, 40, 14, 30); g.lineTo(14, 18); g.quadraticCurveTo(14, 8, 24, 8); g.closePath(); };
  const fizz = {
    name: 'Soda Fizz', back(g) { panel(g, grad(g, 0, 0, 0, H, '#fff4f6', '#ffd3dc'), 20, '#ff4d6d', 4); bottle(g); g.fillStyle = '#ffffff'; g.fill(); rr(g, 346, 13, 14, 22, 3); g.fillStyle = '#ff4d6d'; g.fill();
      rr(g, 14, 72, 214, 18, 9); g.fillStyle = '#fff'; g.fill(); txt(g, 'RPM', 16, 65, '900 13px ' + TIT, '#b0203e'); txt(g, 'KM/H', 227, 65, '900 13px ' + TIT, '#b0203e', 'right'); },
    live(g, s) { num(g, s.kmh, 366, 99, 43, '900 50px ' + ORB, '#8f1230');
      g.save(); rr(g, 14, 72, 214, 18, 9); g.clip(); g.beginPath(); g.rect(14, 72, 214 * s.revs, 18); g.clip(); g.fillStyle = '#fff'; g.fillRect(14, 72, 214, 18); g.fillStyle = s.revs > 0.93 ? '#ff2020' : '#ff4d6d'; for (let i = -1; i < 14; i++) { const x = 14 + i * 18 + (s.t * 20 % 18); g.beginPath(); g.moveTo(x, 90); g.lineTo(x + 9, 90); g.lineTo(x + 19, 72); g.lineTo(x + 10, 72); g.fill(); } g.restore(); rr(g, 14, 72, 214, 18, 9); g.lineWidth = 2.5; g.strokeStyle = '#b0203e'; g.stroke();
      const x1 = 14 + 330 * s.nitro; g.save(); bottle(g); g.clip(); g.beginPath(); g.moveTo(14, 8); g.lineTo(x1, 8); for (let y = 8; y <= 40; y += 2) g.lineTo(x1 + Math.sin(y * 0.28 + s.t * 7) * 3 * (s.boost ? 1.8 : 1), y); g.lineTo(14, 40); g.closePath(); g.fillStyle = s.low ? '#a5d8e6' : grad(g, 0, 8, 0, 40, '#34d3ff', '#0a93dd'); g.fill(); g.clip();
      g.fillStyle = 'rgba(255,255,255,0.75)'; const sp = s.boost ? 46 : 16; for (let i = 0; i < 26; i++) { const bx = 20 + (i * 73 % 320), by = 40 - ((s.t * sp * (0.7 + i % 5 * 0.15) + i * 17) % 34); g.beginPath(); g.arc(bx + Math.sin(s.t * 3 + i) * 2, by, 1.2 + i % 3, 0, TAU); g.fill(); } g.restore();
      bottle(g); g.lineWidth = 2.5; g.strokeStyle = '#0b5d8c'; g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; rr(g, 26, 12, 218, 4, 2); g.fill(); g.fillStyle = '#0b3f63'; g.fillRect(14 + 330 * MIN, 9, 2, 30); txt(g, 'NITRO', 23, 31, '900 15px ' + TIT, '#0b3f63'); } };

  // 10 --------------------------------------------------------------- Mixtape
  function reel(g, x, y, a, tape) { g.beginPath(); g.arc(x, y, tape, 0, TAU); g.fillStyle = '#4a2a1c'; g.fill(); g.beginPath(); g.arc(x, y, 11, 0, TAU); g.fillStyle = '#fff'; g.fill(); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#1c2230'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.fillRect(-1.8, 5, 3.6, 6); } g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.restore(); }
  const tape = {
    name: 'Mixtape', back(g) { panel(g, '#1fa79b', 12); for (const [x, y] of [[9, 9], [W - 9, 9], [9, H - 9], [W - 9, H - 9]]) { g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fillStyle = '#0c5c56'; g.fill(); }
      rr(g, 18, 9, 344, 94, 7); g.fillStyle = '#fff3d6'; g.fill(); g.save(); g.clip(); ['#ff5a4d', '#ff9a2e', '#ffd23e'].forEach((c, i) => { g.fillStyle = c; g.fillRect(18, 35 + i * 3, 344, 3); }); g.fillStyle = '#26304a'; g.fillRect(18, 9, 344, 26); g.restore();
      rr(g, 28, 51, 102, 46, 23); g.fillStyle = '#26304a'; g.fill(); txt(g, 'KM/H', 224, 61, '700 12px ' + TIT, '#26304a', 'right'); txt(g, 'NITRO', 28, 26, '700 12px ' + TIT, '#8fe9ff'); rr(g, 72, 14, 280, 13, 6.5); g.fillStyle = '#121829'; g.fill(); txt(g, 'RPM', 139, 61, '700 12px ' + TIT, '#26304a'); },
    live(g, s) { const a = s.dist != null ? s.dist * 0.12 : s.t * 6; g.save(); rr(g, 28, 51, 102, 46, 23); g.clip(); reel(g, 53, 74, a, 13 + 12 * s.nitro); reel(g, 105, 74, a, 13 + 12 * (1 - s.nitro)); g.restore();
      const n = 9; for (let i = 0; i < n; i++) { const on = s.revs * n - i > 0.35; g.fillStyle = on ? i > 7 ? '#ff3b30' : i > 4 ? '#ff9a2e' : '#1fa79b' : '#dccfae'; g.fillRect(139 + i * 9.6, 97 - 9 - i * 2.4, 7.6, 9 + i * 2.4); }
      num(g, s.kmh, 354, 97, 41, '900 48px ' + ORB, '#26304a');
      g.save(); rr(g, 72, 14, 280, 13, 6.5); g.clip(); g.fillStyle = s.low ? '#2b7488' : '#4de1ff'; g.fillRect(72, 14, 280 * s.nitro, 13); g.restore(); g.fillStyle = '#fff'; g.fillRect(72 + 280 * MIN, 12, 2, 17); } };

  // 11 --------------------------------------------------------------- Street Sweep
  // one long curve that climbs from the bottom left and runs flat along the top
  const sweepPt = u => { const a = cl(u / 0.42), b = cl((u - 0.42) / 0.58); return u < 0.42 ? [16 + 92 * (1 - Math.cos(a * Math.PI / 2)), 104 - 60 * Math.sin(a * Math.PI / 2)] : [108 + 258 * b, 44 - 5 * b]; };
  function sweep(g, u0, u1, dx, dy, w0, w1) { g.beginPath(); const N = 40, top = [], bot = []; for (let i = 0; i <= N; i++) { const u = mix(u0, u1, i / N), [x, y] = sweepPt(u), [x2, y2] = sweepPt(Math.min(1, u + 0.004)), [x3, y3] = sweepPt(Math.max(0, u - 0.004)), L = Math.hypot(x2 - x3, y2 - y3) || 1, nx = -(y2 - y3) / L, ny = (x2 - x3) / L, w = mix(w0, w1, u); top.push([x, y]); bot.push([x + nx * w, y + ny * w]); } top.concat(bot.reverse()).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] + dx, p[1] + dy)); g.closePath(); }
  const street = {
    name: 'Street Sweep', back(g) { panel(g, grad(g, 0, 0, W, 0, 'rgba(10,10,18,0.92)', 'rgba(34,10,20,0.92)'), 12, '#ff5a1f', 2); sweep(g, 0, 1, 0, 0, 7, 19); g.fillStyle = '#2c2c3a'; g.fill(); sweep(g, 0.86, 1, 0, 0, 7, 19); g.fillStyle = '#5c1620'; g.fill();
      for (let i = 1; i <= 8; i++) { const u = i / 8 * 0.985, [x, y] = sweepPt(u); txt(g, i, i < 3 ? x - 8 : x - (i === 8 ? 5 : 0), y - (i < 3 ? 0 : 6), '700 12px ' + ORB, i > 6 ? '#ff5a5a' : '#fff', 'center'); }
      txt(g, 'RPM', 62, 101, 'italic 700 13px ' + TIT, '#fff'); txt(g, 'KM/H', 366, 82, 'italic 700 13px ' + TIT, '#ffb08a', 'right'); txt(g, 'NITRO', 14, 20, 'italic 700 13px ' + TIT, '#6fe6ff');
      g.beginPath(); g.moveTo(64, 23); g.lineTo(68, 8); g.lineTo(368, 8); g.lineTo(364, 23); g.closePath(); g.fillStyle = '#1c3340'; g.fill(); },
    live(g, s) { sweep(g, 0, Math.max(0.01, s.revs), 0, 0, 7, 19); g.fillStyle = s.revs > 0.9 ? '#ff3344' : grad(g, 14, 0, 366, 0, '#ffd21f', '#ff8a1f', '#ff3b30'); g.fill();
      const [x, y] = sweepPt(cl(s.revs)); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'butt'; g.beginPath(); const flat = s.revs > 0.42; g.moveTo(x, y); g.lineTo(x + (flat ? 0 : mix(8, 2, s.revs / 0.42)), y + (flat ? mix(7, 19, s.revs) : mix(2, 12, s.revs / 0.42))); g.stroke();
      g.save(); g.transform(1, 0, -0.16, 1, 16, 0); num(g, s.kmh, 326, 103, 42, '900 46px ' + ORB, '#ffffff'); g.restore();
      g.save(); g.beginPath(); g.moveTo(64, 23); g.lineTo(68, 8); g.lineTo(368, 8); g.lineTo(364, 23); g.closePath(); g.clip(); g.fillStyle = s.low ? '#2a7488' : s.boost ? '#b8f6ff' : '#35dcff'; g.fillRect(64, 7, 304 * s.nitro, 18); g.restore(); g.fillStyle = '#fff'; g.fillRect(66 + 302 * MIN, 7, 2, 18); } };

  // 12 --------------------------------------------------------------- Doodle
  const HAND = { 0: [[[.5, 0], [.05, .25], [.05, .75], [.5, 1], [.95, .75], [.95, .25], [.5, 0]]], 1: [[[.2, .22], [.55, 0], [.55, 1]]], 2: [[[.05, .22], [.45, -.02], [.92, .22], [.75, .55], [.05, 1]], [[.05, 1], [.98, .97]]], 3: [[[.08, .1], [.55, -.02], [.9, .22], [.4, .46]], [[.4, .46], [.98, .6], [.75, .98], [.02, .92]]], 4: [[[.7, 1], [.72, 0]], [[.72, 0], [.02, .68]], [[.02, .68], [1, .66]]], 5: [[[.9, .02], [.18, .03]], [[.18, .03], [.12, .45]], [[.12, .45], [.7, .34], [1, .7], [.6, 1.02], [.03, .9]]], 6: [[[.82, .02], [.2, .35], [.05, .75], [.5, 1.02], [.93, .75], [.6, .46], [.08, .68]]], 7: [[[.03, .03], [.95, .02]], [[.95, .02], [.35, 1]]], 8: [[[.5, .46], [.08, .22], [.5, -.01], [.9, .22], [.5, .46], [.02, .76], [.5, 1.02], [.98, .76], [.5, .46]]], 9: [[[.9, .3], [.5, .52], [.08, .28], [.5, 0], [.92, .25], [.8, .7], [.4, 1.02]]] };
  function curve(g, p) { g.moveTo(...p[0]); if (p.length === 2) return g.lineTo(...p[1]); for (let i = 1; i < p.length - 1; i++) { const e = i === p.length - 2; g.quadraticCurveTo(p[i][0], p[i][1], e ? p[i + 1][0] : (p[i][0] + p[i + 1][0]) / 2, e ? p[i + 1][1] : (p[i][1] + p[i + 1][1]) / 2); } }
  const doodle = {
    name: 'Doodle', back(g) { panel(g, '#fffdf4', 8); g.save(); rr(g, 0, 0, W, H, 8); g.clip(); g.strokeStyle = '#bcd9f2'; g.lineWidth = 1.2; for (let y = 14; y < H; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.strokeStyle = '#ff9aa5'; g.beginPath(); g.moveTo(24, 0); g.lineTo(24, H); g.stroke(); for (const y of [20, 56, 92]) { g.beginPath(); g.arc(12, y, 4.5, 0, TAU); g.fillStyle = '#6b6f86'; g.fill(); } g.restore();
      // a school ruler for the revs
      rr(g, 32, 62, 200, 26, 3); g.fillStyle = '#ffcf4a'; g.fill(); g.strokeStyle = '#2b2d42'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#ff8b7a'; g.fillRect(206, 63, 25, 24); for (let i = 0; i <= 40; i++) { g.beginPath(); g.moveTo(36 + i * 4.8, 63); g.lineTo(36 + i * 4.8, 63 + (i % 5 ? 5 : 10)); g.lineWidth = 1.3; g.stroke(); } for (let i = 1; i < 8; i++) txt(g, i, 36 + i * 24, 85, '700 11px ' + TIT, '#2b2d42', 'center');
      txt(g, 'RPM', 32, 105, '700 13px ' + TIT, '#2b2d42'); txt(g, 'NITRO', 32, 26, '700 13px ' + TIT, '#2b2d42'); txt(g, 'KM/H', 232, 105, '700 13px ' + TIT, '#2b2d42', 'right'); },
    live(g, s) { const q = Math.floor(s.t * 7), j = (a, b) => (Math.sin(a * 12.9 + b * 78.2 + q * 37.7) * 43758.5 % 1) * 1.1; g.lineCap = 'round'; g.lineJoin = 'round';
      digits(g, s.kmh, 368, 51, 42, (c, x, y) => { for (const k of [0, 1]) { g.beginPath(); HAND[c].forEach((st, a) => curve(g, st.map((p, b) => [x - 15 + p[0] * 30 + j(a + k * 9, b) * 1.1, y + p[1] * 46 + j(b, a + k * 5) * 1.1]))); g.lineWidth = k ? 3 : 6.5; g.strokeStyle = '#2b2d42'; g.stroke(); } });
      const rx = 36 + 192 * cl(s.revs); g.beginPath(); g.moveTo(rx, 72); g.lineTo(rx - 8, 54); g.lineTo(rx + 8, 54); g.closePath(); g.fillStyle = '#e8283f'; g.fill(); g.strokeStyle = '#2b2d42'; g.lineWidth = 2; g.stroke();
      // highlighter strokes for the nitro, inside a pencilled box
      const w = 288 * s.nitro; g.save(); g.beginPath(); g.rect(78, 10, w, 22); g.clip(); g.fillStyle = s.low ? '#bfeaf3' : '#35d3f5'; g.fillRect(78, 10, w, 22); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 26; i++) { g.moveTo(74 + i * 14 + j(i, 1), 33); g.lineTo(86 + i * 14 + j(i, 2), 9); } g.stroke(); g.restore();
      g.strokeStyle = '#2b2d42'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(77 + j(1, 1), 10 + j(1, 2)); g.lineTo(367 + j(2, 1), 9 + j(2, 2)); g.lineTo(366 + j(3, 1), 32 + j(3, 2)); g.lineTo(78 + j(4, 1), 33 + j(4, 2)); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(78 + 288 * MIN, 8); g.lineTo(78 + 288 * MIN + 1, 34); g.stroke(); } };

  return { classic: motorsport, bars, dials, pixel, digital, doodle, tape, jet, pit, comic, street, fizz, neon };
})();
// Nitro fill bounds in the speedometer's own 380 x 112 coordinates.
const nitroBounds = {
  classic: [134,12,228,20], bars: [10,10,360,20], digital: [64,11,298,13],
  neon: [68,15,294,8], pixel: [84,11,270,30], pit: [20,73,124,22],
  comic: [14,12,352,19], jet: [16,32,216,12], fizz: [14,12,330,24],
  tape: [72,14,280,13], street: [66,9,300,13], doodle: [78,10,288,22]
};
function tankHighlight(g, id, s) {
  if (!gfx.boostFX || (s.boost ? quietMenus.matches : s.nitro < 1)) return;
  const phase = (s.t / .85) % 1;
  g.save();
  g.shadowColor = '#4de1ff'; g.shadowBlur = 7;
  if (id === 'dials') {
    const angle = Math.PI * (.75 + 1.5 * s.nitro);
    const start = s.boost ? .75 * Math.PI + (angle - .75 * Math.PI) * (1 - phase) : .75 * Math.PI;
    g.strokeStyle = '#32caee'; g.lineWidth = 3;
    g.beginPath(); g.arc(57, 56, 43, start, s.boost ? Math.min(angle, start + .7) : angle); g.stroke();
  } else {
    const [x,y,w,h] = nitroBounds[id], fill = w * s.nitro;
    if (s.boost) {
      const mid = x - 28 + (fill + 56) * phase;
      const shine = g.createLinearGradient(mid-28,y,mid+28,y+12);
      shine.addColorStop(0,'#ffffff00'); shine.addColorStop(.5,'#ffffffa8'); shine.addColorStop(1,'#ffffff00');
      g.fillStyle = shine; g.fillRect(x,y,fill,h);
    } else {
      g.fillStyle = '#72edffcc'; g.fillRect(x,y+h-2,w,2);
    }
  }
  g.restore();
}
const speedoBacks = new Map();
// paint a style into g, w pixels wide
function drawSpeedo(g, id, s, w) {
  const k = w / SPEEDO_W, h = Math.round(SPEEDO_H * k), key = id + w, style = SPEEDOS[id];
  let back = speedoBacks.get(key);
  if (!back) {
    back = document.createElement('canvas'); back.width = w; back.height = h;
    const b = back.getContext('2d'); b.scale(k, k); style.back(b);
    speedoBacks.set(key, back);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.drawImage(back, 0, 0);
  g.save(); g.scale(k, k); style.live(g, s); g.restore();
  g.save(); g.scale(k, k); tankHighlight(g, id, s); g.restore();
}
// a canvas only uses a font once it is loaded: load them all, then repaint the backs
Promise.all(['900 20px Orbitron', '700 20px Orbitron', '600 20px "Titillium Web"', '700 20px "Titillium Web"', '900 20px "Titillium Web"',
  'italic 700 20px "Titillium Web"', '20px Russo', '20px Anton'].map(f => document.fonts.load(f))).then(() => speedoBacks.clear(), () => {});
// a made-up run through the gears for the Garage pictures
function speedoDemo(t) {
  const u = t % 9, v = 62 * (1 - Math.exp(-u / 2.6)), boost = u > 5 && u < 7.5, gear = gearOf(v);
  return { kmh: v * 3.6, gear: gear + 1, revs: speedoRevs(v, gear, false), nitro: u < 5 ? 0.45 + u * 0.11 : boost ? 1 - (u - 5) * 0.36 : 0.1 + (u - 7.5) * 0.23, low: u >= 7.5 && u < 7.94, boost, t, dist: t * 45 };
}
// the revs you hear (same steps as the engine sound, audio/engines.js); speed in Medium m/s
function speedoRevs(v, gear, electric) {
  if (electric) return clamp(v / 72, 0, 1);
  const { FLOOR } = engineKit, lo = GEARS[gear], hi = gear === FLOOR.length - 1 ? 68 : GEARS[gear + 1];
  return clamp(Math.max(0.1, lerp(FLOOR[gear], 1, (v - lo) / (hi - lo))), 0, 1);
}
