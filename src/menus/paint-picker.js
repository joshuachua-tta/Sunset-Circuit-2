// ---- paint picker: a hue/saturation wheel plus a brightness slider
function hexToHSV(hex) {
  const r = (hex >> 16 & 255) / 255, g = (hex >> 8 & 255) / 255, b = (hex & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [((h * 60) + 360) % 360, max ? d / max : 0, max];
}
function hsvToHex(h, s, v) {
  const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return (f(5) << 16) | (f(3) << 8) | f(1);
}
let paintH = null;
function paintHSV() { if (!paintH) paintH = hexToHSV(player.colour); return paintH; }
let wheelImage = null;
function drawWheel() {
  const c = $('wheel'), g = c.getContext('2d'), R = c.width / 2;
  if (!wheelImage) {
    wheelImage = g.createImageData(c.width, c.height);
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const dx = x - R, dy = y - R, r = Math.hypot(dx, dy) / R, k = (y * c.width + x) * 4;
      if (r > 1) { wheelImage.data[k + 3] = 0; continue; }
      const hex = hsvToHex((Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360, r, 1);
      wheelImage.data[k] = hex >> 16 & 255; wheelImage.data[k + 1] = hex >> 8 & 255; wheelImage.data[k + 2] = hex & 255; wheelImage.data[k + 3] = 255;
    }
  }
  g.putImageData(wheelImage, 0, 0);
  const [h, sat] = paintHSV(), a = h * Math.PI / 180;
  g.beginPath(); g.arc(R + Math.cos(a) * sat * R, R + Math.sin(a) * sat * R, 9, 0, Math.PI * 2);
  g.lineWidth = 4; g.strokeStyle = '#1a0e2c'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
  const hex = '#' + ('00000' + player.colour.toString(16)).slice(-6);
  $('swatch').style.background = hex;
  $('bright').style.background = 'linear-gradient(90deg, #000, ' + '#' + ('00000' + hsvToHex(h, sat, 1).toString(16)).slice(-6) + ')';
}
function setupPaintPicker() {
  const c = $('wheel');
  drawWheel();
  const pick = e => {
    const r = c.getBoundingClientRect(), R = r.width / 2;
    const dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
    const hsv = paintHSV();
    hsv[0] = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
    hsv[1] = Math.min(1, Math.hypot(dx, dy) / R);
    setPaint(hsvToHex(...hsv)); drawWheel();
  };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); pick(e); });
  c.addEventListener('pointermove', e => { if (e.buttons) pick(e); });
  $('bright').addEventListener('input', e => {
    const hsv = paintHSV(); hsv[2] = e.target.value / 100;
    setPaint(hsvToHex(...hsv)); drawWheel();
  });
}

