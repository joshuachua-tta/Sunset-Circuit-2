// ---------------------------------------------------------------- menus
function miniMap(def, size) {
  const T = def.data, c = document.createElement('canvas');
  c.width = c.height = size * 2;
  const g = c.getContext('2d');
  const minX = Math.min(...T.PX), maxX = Math.max(...T.PX), minZ = Math.min(...T.PZ), maxZ = Math.max(...T.PZ);
  const k = size * 1.6 / Math.max(maxX - minX, maxZ - minZ);
  const pt = i => [size - (T.PX[i] - (minX + maxX) / 2) * k, size - (T.PZ[i] - (minZ + maxZ) / 2) * k];
  g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff6e9';
  g.beginPath();
  for (let i = 0; i <= T.n; i += 4) { const [x, y] = pt(i % T.n); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.stroke();
  if (T.cross) {                                    // the bridge passes over: a gap either side of it
    for (const [wd, col] of [[9, '#1a0e2c'], [5, '#fff6e9']]) {
      g.lineWidth = wd; g.strokeStyle = col; g.lineCap = 'butt'; g.beginPath();
      let pen = false;
      for (let i = 0; i < T.n; i++) { if (!T.BR[i]) { pen = false; continue; } const [x, y] = pt(i); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; }
      g.stroke();
    }
  }
  const [sx, sy] = pt(0);
  g.fillStyle = '#ffb23e'; g.beginPath(); g.arc(sx, sy, 7, 0, Math.PI * 2); g.fill();
  return c.toDataURL();
}
const MINI = TRACKS.map(def => miniMap(def, 60));

