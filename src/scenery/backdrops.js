// ---------------------------------------------------------------- backdrops
// Three painted bands around the horizon (far, middle, near), each a single
// textured ring that travels with the camera. In corners the far band slides
// slower than the near one, which gives a cheap parallax depth. Each band is
// tinted toward the fog colour by how far away it is meant to be.
const backdrops = [];
let backdropYaw = null;
function mixHex(a, b, t) {
  const A = new THREE.Color(a), B = new THREE.Color(b);
  return A.lerp(B, t);
}
function buildBackdrop(th, rng) {
  backdrops.length = 0; backdropYaw = null;
  const kind = th.far;
  // [radius, height, fog mix, how much it turns with the camera]
  // two fixed rings (the outer, turning layer was removed: it slid the wrong way)
  const layers = [[2250, 420, 0.38, 0], [1850, 300, 0.16, 0]];
  layers.forEach(([radius, height, fogMix, follow], li0) => {
    const li = li0 + 1;          // keeps each ring's old look (0 was the removed outer ring)
    const col = mixHex(th.farColour, th.fog[0], fogMix);
    const dark = '#' + col.getHexString();
    const fogCss = '#' + new THREE.Color(th.fog[0]).getHexString();
    const seed = [];
    for (let k = 0; k < 12; k++) seed.push(rng() * 6.283);
    const W = 2048, Hh = 256;
    const tex = canvasTexture(W, Hh, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      // a seamless skyline: only whole-number waves round the ring
      const wave = (u, f, p) => Math.sin(u * Math.PI * 2 * f + p);
      const prof = u => {
        if (kind === 'mesas') {
          const n = 0.5 + 0.3 * wave(u, 3 + li, seed[0]) + 0.2 * wave(u, 7 + li, seed[1]);
          return n > 0.5 ? 0.62 + 0.08 * wave(u, 2, seed[2]) + 0.06 * (li === 2 ? 1 : 0) : 0.15 + n * 0.3;
        }
        if (kind === 'towers') return 0;   // drawn as blocks below
        if (kind === 'islands') {
          // a few low islands on the sea, and one old volcano far out
          let v = 0;
          for (let k = 0; k < 5; k++) {
            const c = (seed[k] / 6.283 + k * 0.21) % 1, wdt = 0.02 + (seed[k + 5] / 6.283) * 0.05;
            let du = Math.abs(u - c); du = Math.min(du, 1 - du);
            v = Math.max(v, (0.12 + 0.18 * (seed[(k + 3) % 12] / 6.283)) * Math.max(0, 1 - (du / wdt) ** 2));
          }
          if (li === 1) { let du = Math.abs(u - 0.3); du = Math.min(du, 1 - du); v = Math.max(v, Math.min(0.62, 0.75 * Math.max(0, 1 - du / 0.07))); }
          return v;
        }
        const ridge = (f, p) => 1 - Math.abs(wave(u, f, p));
        const sharp = kind === 'peaks' ? 1.6 : 1;
        let v = 0.35 * Math.pow(ridge(4 + li * 2, seed[3]), sharp) + 0.3 * Math.pow(ridge(9 + li * 3, seed[4]), sharp)
              + 0.15 * ridge(23, seed[5]) + 0.2 * (0.5 + 0.5 * wave(u, 2, seed[6]));
        return 0.12 + v * (kind === 'peaks' ? 0.85 : 0.7);
      };
      if (kind === 'towers') {
        // city skyline with lit windows
        let x = 0;
        while (x < w) {
          const bw = 18 + Math.floor(rng() * 50), bh = (0.2 + rng() * rng() * 0.7) * h;
          g.fillStyle = dark; g.fillRect(x, h - bh, bw, bh);
          if (li > 0 && !th.day) for (let yy = h - bh + 6; yy < h - 6; yy += 9) for (let xx = x + 4; xx < x + bw - 4; xx += 8) {
            if (rng() < 0.3) { g.fillStyle = ['#ffd36e', '#7fe9ff', '#ff86a8'][Math.floor(rng() * 3)]; g.globalAlpha = li === 2 ? 0.9 : 0.5; g.fillRect(xx, yy, 3, 3); g.globalAlpha = 1; }
          }
          x += bw + Math.floor(rng() * 6);
        }
      } else {
        for (let x = 0; x < w; x++) {
          const top = h * (1 - prof(x / w));
          g.fillStyle = dark; g.fillRect(x, top, 1, h - top);
          if (kind === 'peaks' && prof(x / w) > 0.55) {
            g.fillStyle = '#' + mixHex(0xf6f8fc, th.fog[0], fogMix * 0.7).getHexString();
            g.fillRect(x, top, 1, (prof(x / w) - 0.55) * h * 0.9 + 2);
          }
        }
      }
      // haze: the bottom of each band fades into the fog colour
      g.globalCompositeOperation = 'source-atop';
      const haze = g.createLinearGradient(0, 0, 0, h);
      haze.addColorStop(0, 'rgba(0,0,0,0)'); haze.addColorStop(0.55, 'rgba(0,0,0,0)'); haze.addColorStop(1, fogCss);
      g.fillStyle = haze; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-over';
    });
    tex.wrapS = THREE.RepeatWrapping;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, side: THREE.BackSide });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 48, 1, true), mat);
    ring.renderOrder = -3 + li;
    ring.userData = { follow, height };
    world.add(ring);
    backdrops.push(ring);
  });
}
function updateBackdrop() {
  if (!backdrops.length) return;
  camera.getWorldDirection(plateDir);
  const yaw = Math.atan2(plateDir.x, plateDir.z);
  let d = backdropYaw == null ? 0 : yaw - backdropYaw;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  backdropYaw = yaw;
  for (const r of backdrops) {
    r.position.set(camera.position.x, camera.position.y + r.userData.height / 2 - 45, camera.position.z);
    r.rotation.y += d * r.userData.follow;
  }
}
const plateDir = new THREE.Vector3();

