// Each design is built from side profiles (extruded across the car, with
// rounded edges and cut-out wheel arches) plus small detail parts. Parts are
// merged by material, so a car is still only a handful of draw calls:
// paint, glass, details (vertex coloured), lamps, and four wheels.
const COL = { trim: 0x2a2238, carbon: 0x17151d, chrome: 0xc9ccd6, rubber: 0x141219, grille: 0x0d0b12,
              plate: 0xeeeae0, amber: 0xffa53a, white: 0xf4ecdc, lamp: 0xfff2b0, red: 0xff2a3c, lens: 0x3a3442 };
const glassMat = new THREE.MeshPhongMaterial({ color: 0x1a2030, specular: 0x8899aa, shininess: 90 });
const detailMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tyreMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const shadowGeo = new THREE.PlaneGeometry(4.2, 6.4);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: softDot, opacity: 0.5, transparent: true, depthWrite: false });
// Night headlights: a soft warm pool on the road ahead (additive, so it only
// brightens). Yours is brighter than the rivals'.
const beamTex = canvasTexture(128, 256, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  for (const cx of [w * 0.38, w * 0.62]) {         // two soft oval pools, brightest a few metres ahead
    g.save(); g.translate(cx, h * 0.62); g.scale(1, 2.4);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.34);
    gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, w * 0.34, 0, Math.PI * 2); g.fill(); g.restore();
  }
});
// Twin beams widen with distance. Plane UVs put the bumper at the bottom.
let sunsetBeam;
function sunsetHeadlights() {
  if (sunsetBeam) return sunsetBeam;
  return sunsetBeam = canvasTexture(128,256,(g,w,h) => {
    const pixels = g.createImageData(w,h);
    for (let y=0; y<h; y++) {
      const t = 1-y/(h-1), spread = .56+2.15*t;
      const fade = smooth01(Math.min(1,t*8)) * (1-smooth01(t));
      for (let x=0; x<w; x++) {
        const lateral = Math.abs((x/(w-1)-.5)*12);
        const a = (lateral-.78-.42*t)/spread, b = (lateral+.78+.42*t)/spread;
        const light = 205 * fade * (Math.exp(-a*a)+Math.exp(-b*b)) * (1-smooth01(lateral/6));
        const i = (y*w+x)*4;
        pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = light;
        pixels.data[i+3] = 255;
      }
    }
    g.putImageData(pixels,0,0);
  });
}
const beamGeo = new THREE.PlaneGeometry(7, 18);
const beamMat = new THREE.MeshBasicMaterial({ map: beamTex, color: 0xffd896, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending,
                                              depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
// sun shadow (offset away from the sun every frame) and dark patches under the tyres
const castMat = new THREE.MeshBasicMaterial({ color: 0x0a0414, alphaMap: softDot, opacity: 0.32, transparent: true, depthWrite: false });
const contactMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: softDot, opacity: 0.7, transparent: true, depthWrite: false });
const contactGeos = {};
function contactGeo(x, z, r) {
  const key = [x, z, r].map(v => v.toFixed(2)).join();
  if (contactGeos[key]) return contactGeos[key];
  const pos = [], uv = [], idx = [], hw = 0.42, hl = Math.max(0.55, r * 1.35);
  for (const zz of [z, -z]) for (const xx of [-x, x]) {
    const a = pos.length / 3;
    pos.push(xx - hw, 0, zz - hl, xx + hw, 0, zz - hl, xx + hw, 0, zz + hl, xx - hw, 0, zz + hl);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(a, a + 2, a + 1, a, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return (contactGeos[key] = g);
}

// a side profile [[z, y], ...] extruded across the car to the given width, centred on x
function profileGeo(pts, width, bevel, x) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
  const b = bevel || 0, depth = Math.max(0.005, width - 2 * b);
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2 + (x || 0), 0, 0);
  return g;
}
// Joshua (12-12): wheels 10% smaller across and tyres 20% narrower on every car. A
// design writes its wheel as before; R goes through WHEEL_SIZE and P.wheel through
// wheelSpec(), which keeps the outer tyre face where it was (rims stay nearly flush).
const WHEEL_SIZE = 0.9, TYRE_WIDTH = 0.8;
function wheelSpec(w) { w.x += w.w * (1 - TYRE_WIDTH) / 2; w.w *= TYRE_WIDTH; return w; }
// Chaikin corner cutting on an open side-profile line (ends kept): rounds the body in
// the side view only, crisp across the car (Joshua 12-12: two axes, never three)
function smoothLine(pts, n) {
  for (let it = 0; it < n; it++) {
    const out = [pts[0]];
    for (let k = 0; k + 1 < pts.length; k++) {
      const [z0, y0] = pts[k], [z1, y1] = pts[k + 1];
      if (k > 0) out.push([0.75 * z0 + 0.25 * z1, 0.75 * y0 + 0.25 * y1]);
      if (k + 2 < pts.length) out.push([0.25 * z0 + 0.75 * z1, 0.25 * y0 + 0.75 * y1]);
    }
    out.push(pts[pts.length - 1]); pts = out;
  }
  return pts;
}
// a thin panel lying along the line (z1,y1)-(z2,y2) of the side view, pushed
// `out` metres away from the car along that line's normal
function slabGeo(z1, y1, z2, y2, width, thick, out, x) {
  const len = Math.hypot(z2 - z1, y2 - y1), ang = Math.atan2(y2 - y1, z2 - z1);
  const g = new THREE.BoxGeometry(width, thick, len);
  g.rotateX(-ang);
  // normal pointing up/out of the slope
  let nz = -(y2 - y1) / len, ny = (z2 - z1) / len;
  if (ny < 0) { nz = -nz; ny = -ny; }
  g.translate(x || 0, (y1 + y2) / 2 + ny * (out || 0), (z1 + z2) / 2 + nz * (out || 0));
  return g;
}
const boxGeo = (w, h, l, x, y, z, rx) => { const g = new THREE.BoxGeometry(w, h, l); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
// a cylinder along 'x', 'y' or 'z'
function cylGeo(r, len, x, y, z, axis, seg) {
  const g = new THREE.CylinderGeometry(r, r, len, seg || 12);
  if (axis === 'x') g.rotateZ(Math.PI / 2); else if (axis === 'z') g.rotateX(Math.PI / 2);
  return g.translate(x, y, z);
}
// a strip that follows a top line (for racing stripes), sitting just above it
function stripGeo(line, lift, thick, width, x) {
  const pts = line.map(([z, y]) => [z, y + lift]).concat(line.slice().reverse().map(([z, y]) => [z, y + lift - thick]));
  return profileGeo(pts, width, 0, x);
}
function mergeColoured(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const [geo, hex] of parts) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    c.setHex(hex);
    const n = g.attributes.position.count;
    pos.push(...g.attributes.position.array);
    nor.push(...g.attributes.normal.array);
    for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const RIM_NAMES = { stock: 'Stock', split: 'Split Five', six: 'Six Sport', dial: 'Dial', threepiece: 'Three-Piece',
  lattice: 'Lattice', rally: 'Rally Three', spiral: 'Spiral', starmesh: 'Star Mesh',
  tenspoke: 'Ten Spoke', twinblade: 'Twin Blade', yspoke: 'Y-Spoke', fan: 'Turbo Fan', monoblock: 'Monoblock', aero: 'Aero Swirl' };
const RIM_STYLES = RIM_NAMES;

// One outward face per wheel, mirrored by the wheel meshes. Painted spokes
// and the fixed hardware share the two existing draw calls. All dimensions
// below are fractions of the rolling radius, measured in from the sidewall.
const STOCK_RIMS = {
  minos: 'petal', kuruma: 'forkFour', drifter: 'star', raijin: 'sprint',
  mallardo: 'port', zeno: 'scissor', donza: 'sweep', volta: 'trident',
  oasis: 'block', dune: 'steel', rally: 'gravel', scorpion: 'trail',
  buck: 'vintage', gt: 'muscle', eagle: 'fork', rocket: 'rotor',
  dyna: 'shield', watta: 'halo', ampera: 'wave', omega: 'evRing'
};

function wheelGeo(wheel, style, design) {
  const { r, w, rim: colour, trail } = wheel;
  const type = style === 'stock' ? STOCK_RIMS[design] || 'star' : style;
  const tyre = [], rim = [], tau = Math.PI * 2;
  const dark = 0x15151e, steel = 0x787f8b, bright = 0xc0c6cf;
  const face = depth => w / 2 - r * depth;
  const add = (g, hex) => (hex == null ? rim : tyre).push([g, hex == null ? colour : hex]);
  // Revolve a section between two radii. The barrel and rotor stay dark
  // even with bright custom paint. Off-road tyres keep a taller sidewall.
  const scale = trail ? .88 : 1;
  const lip = .723 * scale;
  function ring(inner, outer, d0, d1, hex, n = 32) {
    const g = new THREE.RingGeometry(inner * r, outer * r, n).rotateY(Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, face(i <= n ? d0 : d1));
    if (d0 !== d1) g.computeVertexNormals();
    add(g, hex);
  }
  function disc(radius, depth, hex, count = 1, distance = 0, segments = 16, phase = 0) {
    for (let k = 0; k < count; k++) {
      const a = k * tau / count + phase;
      add(new THREE.CircleGeometry(radius * r * scale, segments).rotateY(Math.PI / 2)
        .translate(face(depth), r * scale * distance * Math.cos(a), r * scale * distance * Math.sin(a)), hex);
    }
  }
  const tread = trail ? .961 : 1;
  const shoulder = tread - .061;
  add(new THREE.CylinderGeometry(r * tread, r * tread, w - .14 * r, 32, 1, true).rotateZ(Math.PI / 2), COL.rubber);
  // A simple inboard sidewall and two rounded shoulders on the outer face.
  add(new THREE.CircleGeometry(tread * r, 32).rotateY(-Math.PI / 2).translate(-face(.07), 0, 0), COL.rubber);
  ring(shoulder, tread, .011, .07, 0x1b1a22);
  ring(lip + .042, shoulder, 0, .011, 0x23212a);
  ring(lip, lip + .042, .024, 0, COL.rubber);
  if (trail) for (let k = 0; k < 24; k++) {
    const block = boxGeo(w * .968, r * .06, r * .167, 0, r * .966, 0);
    add(block.rotateX(k * tau / 24), 0x2e2b34);
  }
  // Brake rotor, hub, outer polished lip and the return into the barrel.
  disc(.708, .19, dark, 1, 0, 32);
  ring(.295 * scale, .536 * scale, .181, .181, 0x35353e);
  disc(.021, .18, dark, 12, .457, 6);
  ring(.501 * scale, .517 * scale, .18, .18, 0x51515b);
  ring(.629 * scale, .662 * scale, .156, .06, 0x282730);
  ring(.684 * scale, lip, .026, .018, bright);
  ring(.643 * scale, .691 * scale, .064, .023);
  // Spokes are strips through [radius, angle, half-width, inset] stations.
  // The centre web is recessed and the sides roll down into the barrel.
  const skin = skinMaker();
  function blade(angle, rows) {
    let prev;
    for (const [radius, turn, half, depth] of rows) {
      const a = angle + turn, c = Math.cos(a), s = Math.sin(a);
      const at = (offset, d) => [face(d), r * scale * (radius * c - offset * s), r * scale * (radius * s + offset * c)];
      const bevel = Math.min(half * .33, .021);
      const row = [at(-half, depth + .059), at(-half, depth + .019), at(-half + bevel, depth),
        at(half - bevel, depth), at(half, depth + .019), at(half, depth + .059)];
      if (prev) for (let j = 0; j < 5; j++) {
        const sign = Math.sign(j - 2);
        skin.quad('paint', prev[j], row[j], row[j + 1], prev[j + 1], [1, -sign * s, sign * c]);
      }
      prev = row;
    }
  }
  function repeat(n, rows, phase = 0) {
    for (let k = 0; k < n; k++) blade(k * tau / n + phase, rows);
  }
  // Extra sections keep the swept blades round without extruding a spline
  // separately for each one.
  function sweep(n, width, tip, turn) {
    const rows = [];
    for (let i = 0; i <= 7; i++) {
      const t = i / 7;
      rows.push([.164 + .509 * t, turn * t * (.39 + .61 * t),
        width + (tip - width) * t, .039 + .056 * (1 - t) ** 3]);
    }
    repeat(n, rows);
  }
  function pair(n, rows) {
    repeat(n, rows);
    repeat(n, rows.map(([q, a, b, d]) => [q, -a, b, d]));
  }
  // Solid rims have cut-through windows rather than painted dots.
  function plate(count, points, radius = .673) {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, radius, 0, tau, false);
    for (let k = 0; k < count; k++) {
      const a = k * tau / count;
      const v = points.map(([u, v]) => new THREE.Vector2(u * Math.cos(a) - v * Math.sin(a), v * Math.cos(a) + u * Math.sin(a)));
      sh.holes.push(new THREE.Path(v));
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelSize: .012, bevelThickness: .014, bevelSegments: 1, curveSegments: 16 });
    g.scale(r * scale, r * scale, r).rotateY(Math.PI / 2).translate(face(.112), 0, 0);
    add(g);
  }
  switch (type) {
    // Factory patterns use different spoke counts or cut-outs from the
    // purchasable wheels, even when wearing exactly the same paint.
    case 'port':
      plate(5, Array.from({length: 14}, (_, k) => [.445 + .151 * Math.cos(k * tau / 14), .176 * Math.sin(k * tau / 14)]));
      ring(.315, .339, .041, .04, steel);
      break;
    case 'forkFour': pair(4, [[.163,.282,.041,.094],[.388,.209,.044,.057],[.673,.175,.05,.039]]); break;
    case 'sprint': repeat(6, [[.157,0,.069,.083],[.369,.007,.059,.061],[.675,.144,.083,.025]]); break;
    case 'scissor': pair(5, [[.183,.25,.039,.086],[.448,.079,.032,.052],[.673,.187,.049,.035]]); break;
    case 'trident':
      repeat(5, [[.16,0,.035,.093],[.676,0,.029,.046]]);
      pair(5, [[.165,.25,.036,.095],[.439,.193,.024,.067],[.674,.353,.029,.035]]);
      break;
    case 'gravel':
      repeat(8, [[.158,0,.057,.088],[.467,0,.051,.063],[.656,0,.081,.042]]);
      ring(.514 * scale, .647 * scale, .058, .039);
      disc(.024,.028,dark,8,.578,8,Math.PI/8);
      break;
    case 'rotor': sweep(9, .04, .106, -.363); break;
    case 'wave': sweep(5, .072, .104, -.487); break;
    case 'evRing':
      sweep(10, .037, .06, .297);
      ring(.479, .658, .029, .025);
      ring(.49, .508, .025, .024, bright);
      break;
    case 'dial': case 'steel': case 'halo': {
      const count = type === 'steel' ? 10 : type === 'halo' ? 6 : 8;
      const size = type === 'halo' ? .155 : type === 'steel' ? .096 : .123;
      plate(count, Array.from({ length: 12 }, (_, k) => [.462 + size * Math.cos(k * tau / 12), size * Math.sin(k * tau / 12)]));
      if (type === 'halo') ring(.58 * scale, .625 * scale, .04, .04, bright);
      break;
    }
    case 'monoblock': case 'shield':
      plate(type === 'shield' ? 4 : 5, [[.297, 0], [.406, -.129], [.554, -.178], [.606, -.122],
        [.62, 0], [.606, .122], [.554, .178], [.406, .129]]);
      break;
    case 'split': pair(5, [[.167,.178,.036,.094],[.387,.117,.034,.074],[.677,.135,.036,.036]]); break;
    case 'six': repeat(6, [[.149,0,.088,.088],[.31,0,.081,.085],[.587,0,.056,.024],[.678,0,.077,.04]]); break;
    case 'threepiece':
      ring(.532 * scale, .65 * scale, .076, .043, steel);
      disc(.021, .045, bright, 16, .595, 6);
      repeat(10, [[.164,0,.048,.115],[.42,.035,.027,.084],[.562,.058,.046,.065]]);
      break;
    case 'lattice': pair(9, [[.173,0,.022,.09],[.406,.462,.021,.079],[.669,.611,.027,.047]]); break;
    case 'rally': repeat(3, [[.14,0,.148,.093],[.347,0,.132,.057],[.591,.04,.139,.026],[.646,.056,.187,.041]], .52); break;
    case 'spiral': sweep(5, .088, .038, .859); break;
    case 'starmesh':
      repeat(5, [[.146,0,.057,.091],[.402,0,.036,.074],[.674,0,.042,.039]]);
      pair(5, [[.334,0,.031,.086],[.488,.401,.024,.059],[.668,.628,.032,.042]]);
      break;
    case 'tenspoke': repeat(10, [[.164,0,.041,.095],[.457,0,.029,.05],[.673,0,.043,.035]]); break;
    case 'twinblade': pair(5, [[.173,.159,.033,.099],[.403,.196,.04,.047],[.672,.35,.052,.041]]); break;
    case 'yspoke': case 'fork':
      repeat(type === 'fork' ? 6 : 5, [[.155,0,.064,.098],[.413,0,.048,.062]]);
      pair(type === 'fork' ? 6 : 5, [[.372,0,.043,.072],[.524,.158,.037,.033],[.678,.284,.033,.04]]);
      break;
    case 'fan': sweep(12, .034, .078, .532); break;
    case 'aero': case 'sweep':
      sweep(7, .05, type === 'aero' ? .086 : .038, type === 'aero' ? .52 : -.397);
      if (type === 'aero') ring(.571 * scale, .664 * scale, .033, .026);
      break;
    case 'vintage': repeat(12, [[.152,0,.036,.102],[.493,0,.019,.039],[.664,0,.051,.057]]); break;
    case 'petal': repeat(8, [[.167,0,.048,.091],[.446,0,.079,.062],[.646,0,.054,.052],[.678,0,.068,.041]]); break;
    case 'trail': case 'block':
      repeat(type === 'trail' ? 6 : 5, [[.158,0,.09,.092],[.407,0,.079,.075],[.657,0,.119,.052]]);
      ring(.566 * scale, .665 * scale, .045, .032, dark);
      disc(.023, .025, bright, 14, .617, 6);
      break;
    case 'muscle': repeat(5, [[.17,0,.097,.094],[.407,0,.074,.036],[.653,0,.134,.05]]); break;
    case 'star': repeat(wheel.spokes, [[.15,0,.081,.099],[.291,0,.077,.076],[.568,0,.047,.021],[.668,0,.087,.04]]);
  }
  const spokes = skin.geo('paint');
  if (spokes.attributes.position.count) add(spokes);
  ring(.166 * scale, .229 * scale, .038, .082);
  disc(.168, .038);
  disc(.091, .032, dark);
  disc(.051, .027, bright, 1, 0, 8);
  disc(.032, .031, dark, 5, .135, 8);
  disc(.016, .025, bright, 5, .135, 6);
  return { tyre: mergeColoured(tyre), rim: mergeColoured(rim) };
}
