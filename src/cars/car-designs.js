// Shared body modelling tools.
function bodyParts(P) {
  // Average coincident normals across the shallow facets of each bevel.
  // Keep sharp creases and separate panels independent.
  function soften(geo, flatSides = false) {
    const p = geo.attributes.position.array, normal = geo.attributes.normal.array, groups = new Map();
    for (let i = 0; i < p.length; i += 3) {
      const key = Math.round(p[i] * 1e5) + ',' + Math.round(p[i + 1] * 1e5) + ',' + Math.round(p[i + 2] * 1e5), list = groups.get(key);
      if (list) list.push(i); else groups.set(key, [i]);
    }
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    // On the car's skin a face counts by its angle at the corner, so the shine does not follow the triangles.
    const corner = i => {
      const f = i - i % 9, to = d => { const k = f + (i - f + d) % 9; return [p[k] - p[i], p[k + 1] - p[i + 1], p[k + 2] - p[i + 2]]; }, a = to(3), b = to(6);
      return Math.acos(clamp(dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b)), -1, 1)) || 0;
    };
    for (const list of groups.values()) {
      const n = list.map(i => [normal[i], normal[i + 1], normal[i + 2]]), share = [];
      // Keep the large flat door triangles from picking up arch highlights.
      const flat = n.map(v => flatSides && Math.abs(v[0]) > 0.9999);
      if (flat.every(Boolean)) continue;
      n.forEach((v, k) => { share[k] = flatSides ? corner(list[k]) : n.some((o, j) => j < k && share[j] && dot(o, v) > 0.99999) ? 0 : 1; });
      list.forEach((i, k) => {
        if (flat[k]) return;
        let x = 0, y = 0, z = 0;
        n.forEach((f, j) => { if (dot(n[k], f) > 0.6) { x += f[0] * share[j]; y += f[1] * share[j]; z += f[2] * share[j]; } });
        const l = Math.sqrt(x * x + y * y + z * z) || 1;
        normal[i] = x / l; normal[i + 1] = y / l; normal[i + 2] = z / l;
      });
    }
    return geo;
  }
  // Clip a small distance off each corner, preserving long straight edges.
  function roundCorners(pts, radius) {
    return pts.flatMap(([z, y], i) => {
      const towards = ([a, b]) => {
        const t = Math.min(0.4, radius / Math.hypot(a - z, b - y));
        return [z + (a - z) * t, y + (b - y) * t];
      };
      const a = towards(pts[(i + pts.length - 1) % pts.length]), b = towards(pts[(i + 1) % pts.length]);
      return [a, [(a[0] + 2 * z + b[0]) / 4, (a[1] + 2 * y + b[1]) / 4], b];
    });
  }
  // Rounded face in the XY plane, with a narrow highlight around its rim.
  function panel(w, h, depth, x, y, z, tilt = 0) {
    const b = Math.min(0.012, depth * 0.22), u = w / 2 - b, v = h / 2 - b;
    const pts = roundCorners([[-u, -v], [u, -v], [u, v], [-u, v]], Math.min(h * 0.22, 0.052));
    return soften(profileGeo(pts, depth, b)).rotateY(Math.PI / 2).rotateX(tilt).translate(x, y, z);
  }
  const detail = (geo, colour) => P.detail.push([geo, colour]);
  const lamp = (geo, colour) => P.light.push([geo, colour]);
  const trim = (colour, ...args) => detail(panel(...args), colour);
  const bar = (colour, ...args) => detail(boxGeo(...args), colour);
  const shape = (pts, width, x, bevel = 0.008) =>
    soften(profileGeo(roundCorners(pts, 0.035), width, bevel, x));
  function badge(y, z) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const len = 0.15 - 0.04 * i;
      bar(0xe4ae50, len, 0.016, 0.015, s * (len / 2 + 0.008), y + 0.025 * (1 - i), z);
    }
  }
  function pipe(x, y, z, r) {
    detail(cylGeo(r, 0.23, x, y, z + 0.115, 'z', 16), COL.chrome);
    detail(cylGeo(r * 0.78, 0.236, x, y, z + 0.115, 'z', 16), COL.grille);
  }
  function mirror(s, x, y, z) {
    const head = shape([[z + 0.09, y], [z, y + 0.06], [z - 0.07, y + 0.05],
      [z - 0.07, y - 0.04], [z + 0.05, y - 0.04]], 0.2, s * x, 0.012), glass = boxGeo(0.17, 0.065, 0.025, s * x, y, z - 0.078);
    glass.mate = head;                                // they move together (seatSides)
    P.paint.push(head);
    detail(glass, COL.carbon);
  }
  // On the body's own line: a panel let into the bonnet or deck, and a bar lying across it `lift` above it.
  const inlay = (colour, front, back, width, x = 0, lift = 0.007) => detail(deckPanel(P, front, back, width, x, lift), colour);
  const slat = (colour, w, h, l, x, z, lift, tilt = 0) =>
    bar(colour, w, h, l, x, P.deck(z) + lift, z, tilt - Math.atan2(P.deck(z + 0.02) - P.deck(z - 0.02), 0.04));
  return { soften, roundCorners, panel, detail, lamp, trim, bar, shape, badge, pipe, mirror, inlay, slat };
}

// Patriot coupes share a bevelled roof, inset brightwork and a three-bar crest.
function patriotParts(P) {
  const parts = bodyParts(P);
  const { soften, shape, bar, detail, lamp, trim } = parts;
  function cabin(width, roof, windows, ...over) {
    P.paint.forEach(g => soften(g, true));
    glazedCabin(P, roof, width, 0.046, 0.035, windows, over, soften);
  }
  function crest(y, z) {
    for (const [x, colour] of [[-0.053, 0xca3635], [0, 0xf3eee0], [0.053, 0x426994]])
      detail(new THREE.BoxGeometry(0.041, 0.074, 0.016).rotateZ(-0.28).translate(x, y, z), colour);
  }
  function projector(x, y, z, r) {
    detail(cylGeo(r, 0.066, x, y, z, 'z', 20), COL.chrome);
    detail(cylGeo(r * 0.89, 0.043, x, y, z + 0.022, 'z', 20), COL.grille);
    lamp(cylGeo(r * 0.734, 0.022, x, y, z + 0.04, 'z', 20), COL.lamp);
  }
  function plate(y, z) {
    trim(COL.carbon, 0.547, 0.161, 0.114, 0, y, z + 0.057);
    bar(COL.plate, 0.452, 0.107, 0.021, 0, y, z - 0.003);
    for (const x of [-0.185, 0.185]) bar(COL.lens, 0.015, 0.015, 0.014, x, y + 0.023, z - 0.015);
  }
  // half sunk into the sill, with its rings, as one piece
  function sidePipe(s, x, y, z) {
    const len = 0.567 - z, part = (geo, colour) => { geo.seated = true; detail(geo, colour); };
    part(cylGeo(0.066, len, s * x, y, z + len / 2, 'z', 16), COL.chrome);
    part(cylGeo(0.05, 0.04, s * x, y, z + 0.017, 'z', 16), COL.grille);
    for (const dz of [-0.469, 0.396])
      part(cylGeo(0.073, 0.046, s * x, y, dz, 'z', 12), COL.trim);
  }
  return { ...parts, cabin, crest, projector, plate, sidePipe };
}

// Sand Lover fittings share materials with the garage trim and lamp controls.
function sandParts(P) {
  const parts = bodyParts(P);
  const { detail, lamp, bar, trim } = parts;
  const steel = 0x777c82, amber = 0xff761e;
  function tube(a, b, r = 0.033, colour = COL.carbon) {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
    const axis = to.clone().sub(from), mid = from.lerp(to, 0.5);
    const geo = new THREE.CylinderGeometry(r, r, axis.length() + 0.018, 8);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
    geo.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
    detail(geo.translate(mid.x, mid.y, mid.z), colour);
    return geo;
  }
  function wiper(z, y, tilt) {
    bar(COL.carbon, 0.59, 0.029, 0.022, 0.244, y, z, tilt);
    bar(COL.carbon, 0.046, 0.102, 0.034, 0, y - 0.03 * Math.cos(tilt), z - 0.03 * Math.sin(tilt), tilt);
  }
  function spot(x, y, z, r) {
    detail(cylGeo(r, 0.114, x, y, z, 'z', 16), COL.carbon);
    detail(cylGeo(r * 0.87, 0.024, x, y, z + 0.054, 'z', 16), steel);
    lamp(cylGeo(r * 0.716, 0.027, x, y, z + 0.061, 'z', 16), COL.lamp);
  }
  function skid(width, y, z) {
    trim(steel, width, 0.133, 0.155, 0, y, z, -0.31);
    for (const x of [-0.23, 0, 0.23]) bar(COL.grille, 0.119, 0.035, 0.034, x * width, y, z + 0.075);
    for (const s of [-1, 1]) detail(new THREE.TorusGeometry(0.049, 0.016, 5, 10)
      .translate(s * (width / 2 + 0.094), y + 0.066, z + 0.042), amber);
  }
  // Arch mouldings follow the same longitudinal correction as the body cut-outs.
  function arches(x, rise, band) {
    const w = P.wheel, r = w.r + rise;
    for (const s of [-1, 1]) for (const z of [-w.z, w.z]) {
      const pts = [];
      for (const outer of [true, false]) for (let i = 0; i <= 12; i++) {
        const a = (outer ? i : 12 - i) * Math.PI / 12, rad = outer ? r + band : r;
        pts.push([z + Math.cos(a) * rad * ARCH_KZ, w.r + Math.sin(a) * rad]);
      }
      detail(profileGeo(pts, 0.082, 0.006, s * x), COL.carbon);
    }
  }
  return { ...parts, steel, amber, tube, spot, skid, arches, wiper };
}

// Tempo roof sections run from the nose to the tail. Each row gives z, height,
// roof half-width and sill half-width. An optional fifth value lowers the sill at the cowl. The first and last spans are glass,
// framed by the same rails as the side windows so the panes meet exactly.
function tempoCabin(P, sill, rows, rearStart, frontEnd = 1) {
  const { soften } = bodyParts(P);
  const paint = [], glass = [];
  const quad = (out, a, b, c, d) => out.push(...a, ...b, ...c, ...a, ...c, ...d);
  const last = rows.length - 1;
  const roof = ([z, y, w], t) => [w * t, y, z];
  const flank = ([z, y, w, base, bottom = sill], s, t) => [s * (base + (w - base) * t), bottom + (y - bottom) * t, z];
  for (let i = 0; i < last; i++) {
    const a = rows[i], b = rows[i + 1], pane = i < frontEnd || i >= rearStart;
    quad(pane ? glass : paint, roof(a, -0.89), roof(a, 0.89), roof(b, 0.89), roof(b, -0.89));
    for (const s of [-1, 1]) {
      const [u, v] = s > 0 ? [a, b] : [b, a];
      quad(paint, roof(u, s * 0.89), roof(u, s), roof(v, s), roof(v, s * 0.89));
      const strip = (out, lo, hi) => quad(out, flank(u, s, lo), flank(v, s, lo), flank(v, s, hi), flank(u, s, hi));
      strip(paint, 0, 0.085);
      strip(glass, 0.085, 0.88);
      strip(paint, 0.88, 1);
      quad(paint, [s * u[3], 0.65, u[0]], [s * v[3], 0.65, v[0]], flank(v, s, 0), flank(u, s, 0));
    }
  }
  for (const s of [-1, 1]) {
    const [z, y, w] = rows[s > 0 ? 0 : last];
    quad(paint, [-s * w, 0.65, z], [s * w, 0.65, z], [s * w, y, z], [-s * w, y, z]);
  }
  for (const [out, positions] of [[P.paint, paint], [P.glass, glass]]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(outsideWells(P, positions), 3));
    geo.computeVertexNormals();
    out.push(soften(geo));
  }
}

// Small enamel tricolour inset on the tail of each Tempo.
function tempoBadge(bar, y, z) {
  for (const [x, colour] of [[-0.052, 0x168354], [0, 0xf6f2de], [0.052, 0xe53731]])
    bar(colour, 0.049, 0.046, 0.016, x, y, z);
}

// Volta (EV make) accents: cyan glow parts and cool white lamps
const EV_CYAN = 0x3ff2ff, EV_LAMP = 0xe6f7ff;
// Volta's lit V and inset number plate sit on the same planes as the lamps.
function voltaParts(P) {
  const parts = bodyParts(P);
  const { lamp, trim, panel, soften, shape } = parts;
  function led(colour, ...args) { lamp(panel(...args), colour); }
  function mark(y, z, tilt = 0) {
    for (const s of [-1, 1])
      lamp(new THREE.BoxGeometry(0.026, 0.09, 0.018).rotateZ(-s * 0.57).translate(s * 0.024, 0, 0).rotateX(tilt).translate(0, y, z), EV_CYAN);
  }
  function plate(y, z) {
    trim(COL.carbon, 0.55, 0.164, 0.064, 0, y, z);
    trim(COL.plate, 0.46, 0.106, 0.018, 0, y, z - 0.038);
  }
  function cabin(width, roof, panes, ...over) {
    P.paint.forEach(g => soften(g, true));
    glazedCabin(P, roof, width, 0.05, 0.035, panes, over, soften);
  }
  return { ...parts, led, mark, plate, cabin };
}
const DESIGNS = {
  // ---- Volta (EV make, Joshua 12-13): closed or glossy-black noses, light bars, glass
  // roofs, cyan charge accents. No exhausts: nitro fires from a cyan thruster slot.
  // Volta Dyna (T1): an e-lorry (kei truck) after a student's brick-built model.
  // Joshua 12-13: cargo bed 20% shorter, body 10% taller.
  dyna(P) {
    const W = 1.9, R = 0.38 * WHEEL_SIZE, WZ = 1.12;
    const F = z => z - 0.16, B = z => -0.56 + (z + 0.4) * 0.805, H = y => y * 1.1;   // front shift, bed squeeze, height
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0xb8bcc4, spokes: 5 });
    P.exhaust = [[0, H(0.36), B(-2.06)]];
    // bed (Joshua 12-13): open on top, but the walls and tailgate are solid and sit flush with the body
    // sides and tail. They are part of the body itself, so no gap or tyre can show through them (12-24).
    const b0 = F(-0.42), b1 = B(-2.04), top1 = H(0.74) + 0.3, tail = b1 - 0.05, gate = top1 - 0.052, crisp = 0.02;
    const top = [[F(2.02), H(0.36)], [F(2.04), H(0.6)], [F(1.9), H(0.78)], [F(1.5), H(0.88)], [F(1.2), H(0.9)], [F(-0.4), H(0.9)], [F(-0.42), H(0.74)],
      [b1 + 0.12, H(0.74)], [b1 + 0.1, H(0.74)], [b1 + 0.1, H(0.74) + crisp], [b1 + 0.1, gate - crisp], [b1 + 0.1, gate], [b1 + 0.1 - crisp, gate], [b1 + crisp, gate], [b1, gate], [b1, gate - crisp], [b1, H(0.36)]];
    P.wings = [[[-0.53, 0.8], [-0.53, top1 - crisp], [-0.53, top1], [-0.53 - crisp, top1], [b1 + 0.02, top1], [b1 + 0.018, top1], [b1 + 0.018, top1 - 0.1]]];
    P.wingX = 0.76; P.edge = 0.05;
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    const { cabin, mirror, trim, led, plate, mark, bar } = voltaParts(P);
    cabin(1.76, [[1.06, 0.94], [0.8, 1.58], [0.62, 1.71], [-0.4, 1.71], [-0.5, 1.62], [-0.5, 0.94]],
      [[[0.92, 1.065], [0.722, 1.56], [0.17, 1.585], [0.17, 1.065]],
       [[0.105, 1.065], [0.105, 1.585], [-0.375, 1.585], [-0.375, 1.065]]],
      [1.035, 1, 0.815, 1.545, 1.55], [-0.5, 1.59, -0.5001, 1.16, 1.39]);
    trim(COL.carbon, 1.74, 0.066, 0.27, 0, 1.655, 0.8, 0.12);
    led(COL.red, 0.46, 0.034, 0.025, 0, 1.654, -0.545);
    P.detail.push([boxGeo(1.54, 0.02, b0 - tail - 0.16, 0, H(0.74) + 0.06, (b0 + tail) / 2 + 0.02), COL.trim]);
    for (const k of [0.25, 0.5, 0.75]) P.detail.push([boxGeo(1.5, 0.025, 0.05, 0, H(0.74) + 0.075, b0 - (b0 - tail) * k), COL.carbon]);
    // Protective bed rails, tailgate latch and paired vertical LEDs.
    for (const s of [-1, 1]) {
      bar(COL.trim, 0.096, 0.032, b0 - tail - 0.09, s * 0.83, top1 + 0.002, (b0 + tail) / 2 + 0.02);
      for (const z of [-1.76, -0.73]) bar(COL.carbon, 0.024, 0.06, 0.11, s * 0.9, 1.016, z);
      trim(COL.carbon, 0.212, 0.44, 0.07, s * 0.76, 0.8, tail);
      for (const y of [0.73, 0.9]) led(COL.red, 0.135, 0.126, 0.022, s * 0.76, y, tail - 0.046);
      trim(COL.trim, 0.23, 0.05, 0.04, s * 0.45, 0.57, tail - 0.01);
      mirror(s, 0.956, 1.153, 0.91);
      bar(COL.trim, 0.018, 0.54, 0.014, s * 0.9, 0.707, -0.51);
      bar(COL.carbon, 0.028, 0.04, 0.165, s * 0.9, 0.918, -0.25);
      bar(COL.carbon, 0.108, 0.1, 1.22, s * 0.917, 0.307, 0);
      trim(COL.grille, 0.416, 0.24, 0.083, s * 0.626, 0.672, 1.91);
      led(EV_LAMP, 0.32, 0.125, 0.022, s * 0.626, 0.69, 1.966);
      led(COL.amber, 0.165, 0.024, 0.022, s * 0.7, 0.59, 1.966);
    }
    trim(COL.trim, 0.39, 0.075, 0.045, 0, 0.987, tail);
    plate(0.732, tail);
    trim(COL.carbon, 1.84, 0.2, 0.135, 0, 0.417, tail);
    led(EV_CYAN, 0.52, 0.03, 0.02, 0, 0.417, tail - 0.074);
    trim(COL.carbon, 1.83, 0.19, 0.155, 0, 0.413, 1.887);
    trim(COL.trim, 1.06, 0.16, 0.066, 0, 0.68, 1.899);
    mark(0.68, 1.943);
  },
  // Volta Watta (T2): a cute, retro-modern electric city hatch. Short and upright,
  // round lamps set in a glossy black face, glossy black tail with round lamps
  watta(P) {
    const W = 1.88, R = 0.39 * WHEEL_SIZE, WZ = 1.18;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0x3a3d44, spokes: 8 });
    P.exhaust = [[0, 0.34, -1.9]];
    const top = [[1.84, 0.36], [1.86, 0.7], [1.72, 0.84], [1.2, 0.88], [0.95, 0.9], [-1.6, 0.94], [-1.82, 0.9], [-1.84, 0.36]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.06);
    const { cabin, mirror, trim, led, plate, mark, bar, detail, lamp, shape } = voltaParts(P);
    cabin(1.68, [[1, 0.872], [0.46, 1.38], [0.24, 1.477], [-1.03, 1.477], [-1.32, 1.405], [-1.687, 0.92]],
      [[[0.807, 0.983], [0.408, 1.345], [0.226, 1.398], [-0.193, 1.398], [-0.193, 0.993]],
       [[-0.254, 0.993], [-0.254, 1.398], [-1, 1.398], [-1.217, 1.33], [-1.433, 1.01]]],
      [0.979, 0.892, 0.471, 1.37, 1.473], [-1.343, 1.375, -1.63, 0.996, 1.45]);
    detail(shape([[0.415, 1.4], [0.41, 1.464], [0.262, 1.541], [-1.042, 1.541], [-1.2, 1.496], [-1.2, 1.42]], 1.584, 0, 0.012), 0xe2e7e9);
    P.spoiler(() => { trim(COL.carbon, 1.52, 0.056, 0.32, 0, 1.451, -1.31);
      led(COL.red, 0.42, 0.026, 0.022, 0, 1.447, -1.478); });
    // Matching circular optics inset into dark masks at both ends.
    for (const s of [-1, 1]) {
      for (const d of [-1, 1]) {
        const x = s * 0.569, y = d > 0 ? 0.655 : 0.727, z = d * 1.94;
        detail(cylGeo(0.152, 0.043, x, y, z, 'z', 24), COL.grille);
        lamp(new THREE.TorusGeometry(0.109, 0.022, 6, 24).translate(x, y, z + d * 0.026), d > 0 ? EV_LAMP : COL.red);
        if (d > 0) lamp(cylGeo(0.05, 0.03, x, y, 1.967, 'z', 16), EV_LAMP);
        else led(EV_LAMP, 0.102, 0.022, 0.02, x, y, -1.968);
      }
      mirror(s, 0.897, 1.036, 0.817);
      bar(COL.carbon, 0.065, 0.088, 1.34, s * 0.9, 0.31, 0);
      bar(COL.trim, 0.01, 0.568, 0.011, s * 0.89, 0.635, -0.225);
      for (const z of [-0.686, -0.047]) bar(COL.chrome, 0.021, 0.033, 0.138, s * 0.895, 0.859, z);
    }
    for (const d of [-1, 1]) {
      const y = d > 0 ? 0.655 : 0.727;
      trim(0x162034, 1.612, 0.355, 0.141, 0, y, d * 1.852);
      mark(y, d * 1.929);
      trim(COL.carbon, 1.66, 0.13, 0.165, 0, 0.339, d * 1.828);
    }
    plate(0.474, -1.902);
    led(EV_CYAN, 0.456, 0.028, 0.026, 0, 0.337, -1.927);
  },
  // Volta Ampera: compact electric sports coupe with a continuous roof arch.
  ampera(P) {
    const R = 0.39 * WHEEL_SIZE, WZ = 1.234;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.84, z: WZ, rim: 0xaab4c4, spokes: 5 });
    P.exhaust = [[0, 0.339, -2.057]];
    const top = [[1.94, 0.32], [2, 0.51], [1.947, 0.655], [1.74, 0.766], [1.24, 0.814],
      [0.79, 0.822], [-0.36, 0.825], [-1.16, 0.908], [-1.56, 0.928], [-1.862, 0.865],
      [-1.968, 0.715], [-1.965, 0.474], [-1.884, 0.31]];
    bodyShell(P, top, 0.31, WZ, R + 0.069, R, 1.802, 0.072);
    const { cabin, shape, trim, led, plate, mark, bar, detail, mirror, panel, lamp, soften, roundCorners } = voltaParts(P);
    cabin(1.582, [[0.987, 0.815], [0.321, 1.247], [0.14, 1.316], [-0.131, 1.352],
      [-0.435, 1.336], [-0.673, 1.272], [-1.553, 0.913]],
      [[[0.799, 0.902], [0.296, 1.211], [0.121, 1.273], [-0.138, 1.302], [-0.42, 1.281],
        [-0.577, 1.237], [-0.488, 0.931]],
       [[-0.538, 0.934], [-0.625, 1.213], [-1.084, 1.002]]],
      [0.961, 0.832, 0.328, 1.242, 1.419], [-0.694, 1.264, -1.409, 0.972, 1.307]);
    // Wrap the arch over the rear quarters, with the blade trailing the feet.
    const halfArch = [[0, 1.134], [0.578, 1.131], [0.715, 1.123], [0.784, 1.107],
      [0.835, 1.069], [0.869, 0.991], [0.899, 0.902], [0.915, 0.814],
      [0.862, 0.814], [0.835, 0.933], [0.787, 1.034], [0.726, 1.067],
      [0.57, 1.081], [0, 1.084]];
    const arch = halfArch.concat(halfArch.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
    const spoiler = profileGeo(roundCorners(arch, 0.018), 0.27, 0.007).rotateY(Math.PI / 2);
    const pos = spoiler.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i), y = pos.getY(i);
      const down = clamp((1.11 - y) / 0.32, 0, 1);
      const rake = 0.161 * (2 * down - down * down);
      pos.setXYZ(i, pos.getX(i), y + 0.059 * z, z - 1.955 + rake);
    }
    spoiler.computeVertexNormals();
    P.spoiler(() => { detail(soften(spoiler), COL.carbon);
      led(COL.red, 0.695, 0.026, 0.022, 0, 1.099, -2.093); });
    // Slim oval light housings follow the slope of the nose and rear shoulders.
    for (const s of [-1, 1]) {
      mirror(s, 0.864, 0.96, 0.739);
      bar(COL.trim, 0.012, 0.506, 0.012, s * 0.9, 0.646, -0.497);
      bar(COL.chrome, 0.02, 0.032, 0.147, s * 0.906, 0.805, -0.364);
      detail(shape([[0.726, 0.287], [0.48, 0.338], [-0.708, 0.413], [-0.664, 0.277]],
        0.049, s * 0.905), COL.carbon);
      const x = s * 0.612;
      trim(0x142034, 0.463, 0.181, 0.119, x, 0.675, 1.974, -0.519);
      lamp(panel(0.355, 0.043, 0.023, x, 0.739, 2.023, -0.519), EV_LAMP);
      for (const dx of [0.03, 0.133])
        lamp(cylGeo(0.036, 0.035, x + s * dx, 0.678, 2.053, 'z', 14), EV_LAMP);
      trim(0x35131f, 0.506, 0.164, 0.112, x, 0.738, -1.995, 0.25);
      led(COL.red, 0.423, 0.084, 0.025, x, 0.744, -2.066, 0.25);
      trim(0x53131d, 0.318, 0.032, 0.019, x, 0.744, -2.091, 0.25);
    }
    mark(0.617, 2.058);
    trim(COL.carbon, 1.164, 0.121, 0.104, 0, 0.416, 2.017);
    trim(COL.trim, 0.873, 0.03, 0.022, 0, 0.415, 2.081);
    mark(0.742, -2.038);
    plate(0.522, -2.044);
    trim(COL.carbon, 1.423, 0.141, 0.192, 0, 0.334, -1.942);
    led(EV_CYAN, 0.455, 0.03, 0.02, 0, 0.339, -2.046);
  },
  // Volta Omega (T4): electric hypercar. A very low centre body between separate front
  // fender pods and tall rear haunch pods, a wide glazed cockpit,
  // and venturi tunnels through each rear pod, framed in red light at the back
  omega(P) {
    const W = 2.0, R = 0.4 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.37, x: 0.89, z: WZ, rim: 0x1c1e24, spokes: 14 });
    P.exhaust = [[-0.72, 0.64, -2.36], [0.72, 0.64, -2.36]];
    const top = [[2.24, 0.3], [2.22, 0.4], [1.8, 0.48], [1.1, 0.58], [0.7, 0.62], [-0.8, 0.7], [-1.8, 0.74], [-2.2, 0.72], [-2.24, 0.5], [-2.18, 0.3]];
    P.wings = [[[2.15, 0.43], [1.91, 0.668], [1.62, 0.835], [1.24, 0.85], [0.66, 0.6]],
      [[-0.3, 0.5], [-0.7, 0.885], [-1.285, 1.01], [-1.893, 1.064], [-2.2, 1.005], [-2.262, 0.93], [-2.2, 0.62]]];
    P.wingX = 0.51; P.edge = 0.02;
    bodyShell(P, top, 0.26, WZ, R + 0.06, R, W - 0.1, 0.06);
    const { cabin, shape, trim, led, plate, mark, bar, detail, mirror, soften } = voltaParts(P);
    cabin(1.491, [[1.235, 0.57], [0.36, 1.133], [0.17, 1.187], [-0.394, 1.187], [-1.552, 0.763], [-1.64, 0.671]],
      [[[1.015, 0.669], [0.32, 1.079], [0.131, 1.124], [-0.365, 1.124], [-0.862, 0.912], [-0.48, 0.774]]],
      [1.19, 0.599, 0.38, 1.12, 1.292], [-0.456, 1.164, -1.507, 0.779, 1.019], [0.168, 1.187, -0.392, 1.187, 1.245]);
    for (const s of [-1, 1]) {
      const x = s * 0.746;
      // Raised wheel shoulders framing the canopy and a recessed tunnel in each tail pod: the wings above,
      // standing out from the body side round each arch.
      for (const pod of [P.wings[0].concat([[WZ, 0.6]]), P.wings[1].slice(0, -1).concat([[-2.29, 0.5], [-WZ, 0.6], [-1.02, 0.643]])])
        P.paint.push(soften(sidePanel(overArch(P, pod), s, P.sideX - 0.02, 0.985), true));
      mirror(s, 0.832, 0.82, 0.798);
      detail(shape([[0.555, 0.34], [-0.544, 0.618], [-0.989, 0.809], [-0.817, 0.348]], 0.067, s * 0.958), COL.grille);
      bar(COL.carbon, 0.092, 0.09, 1.737, s * 0.956, 0.284, 0);
      bar(EV_CYAN, 0.012, 0.024, 1.555, s * 1.003, 0.294, 0);
      trim(COL.carbon, 0.441, 0.478, 0.139, x, 0.683, -2.279);
      trim(COL.grille, 0.298, 0.303, 0.038, x, 0.683, -2.353);
      for (const d of [-1, 1]) {
        led(COL.red, 0.34, 0.033, 0.018, x, 0.683 + d * 0.185, -2.363);
        led(COL.red, 0.033, 0.367, 0.018, x + d * 0.166, 0.683, -2.363);
      }
      led(EV_CYAN, 0.174, 0.023, 0.02, x, 0.682, -2.386);
      detail(slabGeo(2.122, 0.425, 1.897, 0.636, 0.357, 0.026, 0.038, x), COL.carbon);
      for (const k of [0, 0.084])
        detail(slabGeo(2.075 - k, 0.469 + k * 0.94, 2.042 - k, 0.5 + k * 0.94, 0.284 - k, 0.022, 0.063, x), EV_LAMP);
    }
    trim(COL.carbon, 1.92, 0.052, 0.374, 0, 0.26, 2.095);
    trim(COL.trim, 0.91, 0.105, 0.067, 0, 0.342, 2.272);
    mark(P.deck(2.21) + 0.006, 2.212, -1.08);                           // lies on the slope of the nose
    trim(COL.carbon, 1.78, 0.152, 0.35, 0, 0.312, -2.143);
    for (const x of [-0.65, -0.398, 0.398, 0.65]) bar(COL.trim, 0.033, 0.184, 0.422, x, 0.284, -2.125);
    plate(0.536, -2.295);
    trim(COL.trim, 1.09, 0.082, 0.154, 0, 0.731, -2.218);
    led(COL.red, 1.066, 0.028, 0.02, 0, 0.732, -2.315);
  },
  // ---- Tier 4 (Joshua 12-04): one flagship per make
  // Shinobi Raijin: time-attack coupe. Bolt-on arch flares, swan-neck wing on
  // tall end plates, front canards, big splitter, roof scoop, slit lamps
  raijin(P) {
    const W = 1.92, R = 0.4 * WHEEL_SIZE, WZ = 1.36;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0xb08d57, spokes: 6 });
    P.exhaust = [[-0.455, 0.42, -2.34], [0.455, 0.42, -2.34]];
    const top = [[2.15, 0.38], [2.13, 0.58], [1.95, 0.67], [1.05, 0.8], [0.75, 0.84], [-1.3, 0.9], [-1.95, 0.95], [-2.15, 0.9], [-2.17, 0.5], [-2.1, 0.36]];
    const { soften, roundCorners, detail, lamp, trim, bar, shape, badge, pipe, mirror, inlay, slat } = bodyParts(P);
    P.archSkin = 0.085;
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    glazedCabin(P, [[0.8, 0.84], [0.12, 1.24], [-0.72, 1.26], [-1.5, 0.92], [-1.5, 0.84]], 1.46, 0.04, 0.082,
      [[[0.58, 0.92], [0.12, 1.19], [-0.28, 1.2], [-0.28, 0.92]], [[-0.4, 0.92], [-0.4, 1.2], [-0.72, 1.21], [-1.3, 0.96], [-1.3, 0.92]]],
      [[0.78, 0.87, 0.14, 1.27, 1.3], [-0.78, 1.28, -1.47, 0.95, 1.24]], soften);
    // Low roof duct, wide flares and a suspended airfoil.
    P.paint.push(shape([[0.03, 1.24], [0.03, 1.376], [-0.13, 1.38], [-0.56, 1.279]], 0.38, 0, 0.014));
    trim(COL.grille, 0.293, 0.062, 0.032, 0, 1.333, 0.043);
    P.spoiler(() => { detail(shape([[-1.71, 1.409], [-1.82, 1.455], [-2.255, 1.492], [-2.31, 1.54],
      [-2.32, 1.45], [-1.86, 1.382]], 2.012, 0), COL.carbon);
      bar(0x676375, 1.93, 0.015, 0.021, 0, 1.485, -2.316); });
    bar(COL.carbon, 2.02, 0.04, 0.42, 0, 0.262, 2.08);
    trim(COL.grille, 1.07, 0.21, 0.127, 0, 0.439, 2.153);
    for (const y of [0.39, 0.432, 0.474]) bar(0x545161, 0.97, 0.016, 0.015, 0, y, 2.216);
    for (const s of [-1, 1]) {
      for (const z of [WZ, -WZ]) {
        P.paint.push(soften(archFlare(P, s, z, 0.075, 0.965), true));
        flareBolts(P, s, z, 0.075, 0.965, COL.trim);
      }
      P.spoiler(() => { P.paint.push(shape([[-1.61, 1.34], [-1.79, 1.52], [-2.345, 1.605],
        [-2.342, 1.335], [-2.15, 1.153], [-1.784, 1.238]], 0.052, s));
        detail(shape([[-1.62, 0.944], [-1.53, 1.426], [-1.68, 1.533], [-2.024, 1.526],
        [-2.04, 1.451], [-1.709, 1.456], [-1.642, 1.393], [-1.796, 0.944]], 0.06, s * 0.42), COL.carbon);
        bar(COL.trim, 0.143, 0.046, 0.281, s * 0.42, 0.974, -1.709);
        for (const z of [-1.88, -2.187])
        detail(cylGeo(0.022, 0.062, s, 1.41, z, 'x', 8), COL.chrome); });
      // Blade lights and twin corner flicks.
      trim(COL.carbon, 0.518, 0.177, 0.066, s * 0.59, 0.681, 2.053, -1.19);
      for (const y of [-0.03, 0.03]) for (const x of [0.428, 0.59, 0.752])
        lamp(boxGeo(0.141, 0.036, 0.032, s * x, 0.698 + y * 0.93, 2.094 - y * 0.37, 0.38), COL.lamp);
      trim(COL.carbon, 0.268, 0.182, 0.128, s * 0.744, 0.427, 2.151);
      for (const y of [0.388, 0.453]) bar(COL.lens, 0.238, 0.019, 0.035, s * 0.744, y, 2.217);
      for (const y of [0.49, 0.584]) bar(COL.carbon, 0.214, 0.027, 0.35, s * 0.889, y, 2.021, 0.28);
      inlay(COL.grille, 1.64, 1.13, 0.365, s * 0.384, 0.012);
      for (let i = 0; i < 4; i++) slat(COL.trim, 0.352, 0.027, 0.045, s * 0.384, 1.56 - 0.11 * i, 0.016, 0.1);
    }
    // Retain the staggered rings and amber inner cores.
    trim(COL.carbon, 1.754, 0.283, 0.106, 0, 0.74, -2.176);
    badge(0.743, -2.235);
    trim(COL.grille, 0.579, 0.16, 0.113, 0, 0.507, -2.173);
    bar(COL.plate, 0.47, 0.108, 0.018, 0, 0.507, -2.235);
    // (Joshua 12-04: outer lamps full size, inner ones 80% of them, pairs close together, bottoms lined up)
    for (const [x, k] of [[-0.71, 1], [-0.455, 0.805], [0.455, 0.805], [0.71, 1]]) {
      const y = 0.625 + 0.125 * k;
      P.detail.push([cylGeo(0.125 * k, 0.04, x, y, -2.225, 'z', 20), COL.lens]);
      P.light.push([cylGeo(0.105 * k, 0.04, x, y, -2.24, 'z', 20), COL.red]);
      if (k < 1) P.light.push([cylGeo(0.058 * k, 0.04, x, y, -2.25, 'z', 18), 0xf08a24]);   // orange centre in the smaller lamps (Joshua 12-04)
      P.detail.push([new THREE.TorusGeometry(0.06 * k, 0.008, 4, 18).translate(x, y, -2.262), COL.lens]);
    }
    trim(COL.carbon, 1.763, 0.171, 0.308, 0, 0.313, -2.14);
    for (const s of [-1, 1]) {
      for (const x of [0.136, 0.298, 0.623, 0.81])
        detail(shape([[-1.956, 0.27], [-2.31, 0.399], [-2.311, 0.195], [-2.13, 0.215]], 0.027, s * x, 0), COL.trim);
      pipe(s * 0.455, 0.42, -2.34, 0.094);
      trim(COL.grille, 0.232, 0.106, 0.117, s * 0.739, 0.499, -2.159);
      bar(COL.lens, 0.21, 0.018, 0.018, s * 0.739, 0.494, -2.22);
      mirror(s, 0.829, 0.956, 0.445);
      detail(shape([[0.865, 0.275], [0.786, 0.41], [-0.463, 0.38], [-0.855, 0.488],
        [-0.858, 0.275]], 0.075, s * 0.949), COL.carbon);
      for (const z of [-0.46, 0.52]) bar(COL.trim, 0.013, 0.447, 0.014, s * 0.959, 0.649, z);
      bar(COL.chrome, 0.016, 0.027, 0.126, s * 0.961, 0.786, -0.318);
      for (let i = 0; i < 3; i++) {
        const z = -0.58 - i * 0.096;
        detail(shape([[z, 0.749], [z - 0.045, 0.749], [z + 0.024, 0.559],
          [z + 0.069, 0.559]], 0.019, s * 0.964, 0), COL.grille);
      }
    }
  },
  // Tempo Lambda: mid-engine hypercar. Cab-forward teardrop canopy, louvred
  // engine deck, huge side intakes, single rear wing on twin pylons, Y lamps
  volta(P) {
    const W = 1.98, R = 0.4 * WHEEL_SIZE, WZ = 1.4;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.88, z: WZ, rim: 0x26232c, spokes: 10 });
    P.exhaust = [[-0.12, 0.62, -2.18], [0.12, 0.62, -2.18]];
    const { soften, detail, lamp, trim, bar, shape, pipe, mirror, slat } = bodyParts(P);
    // Forward cockpit with a long glass spine, paired fins and one continuous wing.
    const top = [[2.2, 0.32], [2.18, 0.493], [1.8, 0.607], [1.0, 0.767], [0.5, 0.747],
      [-0.53, 0.719], [-1.71, 0.884], [-2.15, 0.818], [-2.2, 0.58], [-2.15, 0.32]];
    P.wingX = 0.595;
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.06);
    P.paint.forEach(geo => soften(geo, true));
    tempoCabin(P, 0.83, [[1.5, 0.728, 0.66, 0.66, 0.728], [0.709, 1.144, 0.532, 0.758],
      [0.239, 1.188, 0.515, 0.786], [-0.051, 1.166, 0.494, 0.746],
      [-1.531, 0.83, 0.429, 0.429]], 3);
    bar(COL.carbon, 1.947, 0.052, 0.338, 0, 0.267, 2.105);
    trim(COL.grille, 0.719, 0.141, 0.166, 0, 0.411, 2.168);
    trim(COL.carbon, 1.82, 0.368, 0.147, 0, 0.609, -2.201);
    tempoBadge(bar, 0.747, -2.279);
    trim(COL.grille, 1.689, 0.138, 0.29, 0, 0.312, -2.129);
    P.spoiler(() => { detail(shape([[-1.713, 1.162], [-1.852, 1.208], [-2.207, 1.242],
        [-2.183, 1.18], [-1.853, 1.15]], 1.919, 0), COL.carbon); });
    trim(COL.carbon, 0.46, 0.15, 0.1, 0, 0.376, -2.226);
    bar(COL.plate, 0.376, 0.092, 0.024, 0, 0.376, -2.276);
    for (const s of [-1, 1]) {
      P.paint.push(shape([[0.062, 1.146], [-0.921, 1.068], [-1.97, 0.888],
        [-1.631, 0.852], [-0.377, 0.804]], 0.087, s * 0.541, 0.013));
      for (let k = 0; k < 4; k++)
        slat(COL.grille, 0.269, 0.045, 0.088, s * 0.753, -1.036 - k * 0.171, 0.022, -0.365);
      P.spoiler(() => { P.paint.push(shape([[-1.573, 0.895], [-1.944, 1.198], [-2.113, 1.204],
        [-1.928, 0.887]], 0.086, s * 0.592));
        P.paint.push(shape([[-1.782, 1.158], [-2.216, 1.314], [-2.187, 1.122],
        [-2.028, 1.063]], 0.05, s * 0.96)); });
      // Forked daytime lights within the inclined nose pockets.
      trim(COL.carbon, 0.45, 0.254, 0.075, s * 0.585, 0.63, 1.986, -1.225);
      for (const sign of [-1, 1]) {
        const fork = new THREE.BoxGeometry(0.039, 0.024, 0.139);
        fork.rotateY(-sign * 0.871).rotateX(0.346).translate(s * 0.585 + sign * 0.052, 0.693, 1.958);
        lamp(fork, COL.lamp);
      }
      lamp(boxGeo(0.04, 0.024, 0.102, s * 0.585, 0.661, 2.047, 0.346), COL.lamp);
      trim(COL.grille, 0.41, 0.155, 0.149, s * 0.637, 0.408, 2.188);
      bar(0x514e60, 0.317, 0.018, 0.025, s * 0.637, 0.404, 2.261);
      for (const [y, len] of [[0.731, 0.625], [0.647, 0.445]])
        lamp(boxGeo(len, 0.037, 0.026, s * (0.848 - len / 2), y, -2.276), COL.red);
      for (const x of [0.423, 0.559, 0.694, 0.829])
        bar(COL.trim, 0.025, 0.126, 0.034, s * x, 0.529, -2.274);
      pipe(s * 0.12, 0.62, -2.317, 0.083);
      for (const x of [0.317, 0.578, 0.801]) bar(COL.trim, 0.026, 0.169, 0.262, s * x, 0.289, -2.159);
      detail(shape([[0.244, 0.708], [-0.63, 0.752], [-0.86, 0.696],
        [-0.746, 0.378], [-0.482, 0.385]], 0.028, s * 0.998), COL.grille);
      P.paint.push(shape([[0.603, 0.762], [-0.643, 0.798], [-0.893, 0.721],
        [-0.803, 0.384], [-0.67, 0.634]], 0.074, s * 0.991));
      for (const z of [-0.396, -0.531]) bar(COL.lens, 0.027, 0.244, 0.036, s * 1.008, 0.535, z, -0.41);
      bar(COL.carbon, 0.097, 0.063, 1.686, s * 0.966, 0.292, 0);
      mirror(s, 0.789, 0.931, 0.839);
    }
  },
  // Sand Lover Scorpion: full-length SUV with a roof basket and high air intake.
  scorpion(P) {
    const R = 0.492 * WHEEL_SIZE, WZ = 1.421;
    const { shape, soften, panel, lamp, detail, trim, bar, pipe, skid, arches, mirror, tube, steel, wiper } = sandParts(P);
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.41, x: 0.911, z: WZ, rim: 0x797e89, spokes: 6, trail: true });
    P.exhaust = [[0.685, 0.474, -2.289]];
    // One continuous roof-to-tailgate profile keeps the rear pillars flush.
    P.panes = {
      side: [[[0.762, 1.278], [0.411, 1.728], [-0.387, 1.747], [-0.387, 1.287]], [[-0.476, 1.293], [-0.476, 1.749], [-1.241, 1.755], [-1.241, 1.301]],
        [[-1.323, 1.301], [-1.323, 1.755], [-1.785, 1.755], [-1.986, 1.301]]],
      over: [[0.829, 1.289, 0.452, 1.747, 1.6], [-1.922, 1.7, -2.118, 1.258, 1.56]] };
    bodyShell(P, [[2.161, 0.509], [2.155, 0.972], [2.058, 1.125], [0.899, 1.218],
      [0.845, 1.269], [0.8195, 1.3], [0.4455, 1.755], [0.42, 1.786], [0.239, 1.836],
      [0.035, 1.849], [-1.439, 1.854], [-1.682, 1.842],
      [-1.817, 1.813], [-1.905, 1.738], [-1.9194, 1.7055], [-2.1306, 1.2295], [-2.145, 1.197], [-2.151, 1.098], [-2.155, 0.514]], 0.448, WZ, R + 0.083, R, 1.891, 0.054);
    // Widen the existing bevel above the glass only, leaving the arches and doors untouched.
    for (const geo of [...P.paint, ...P.glass, ...P.detail.map(d => d[0])]) {
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        if (y <= 1.77) continue;
        const blend = clamp((y - 1.77) / 0.075, 0, 1);
        const edge = clamp((Math.abs(x) - 0.8915) / 0.054, 0, 1);
        const arc = 1 - Math.sqrt(1 - edge * edge);
        pos.setX(i, x - Math.sign(x) * 0.067 * blend * (1 - edge));
        pos.setY(i, y - 0.052 * blend * arc);
      }
      geo.computeVertexNormals();
      const nor = geo.attributes.normal;
      for (let i = 0; i < pos.count; i++) if (Math.abs(nor.getX(i)) > 0.9999) nor.setX(i, Math.sign(pos.getX(i)));     // a sliver of the flat side may have turned over
      if (P.paint.includes(geo)) soften(geo, true);
    }
    arches(0.996, 0.082, 0.069);
    P.spoiler(() => { detail(shape([[-1.61, 1.878], [-1.754, 1.902], [-1.975, 1.889], [-2.108, 1.852],
      [-2.076, 1.814], [-1.804, 1.821]], 1.615, 0, 0.021), COL.carbon); });
    for (const z of [-1.543, -1.118, -0.711, -0.29, 0.097])
      bar(COL.carbon, 1.421, 0.047, 0.082, 0, 1.965, z);
    trim(COL.carbon, 1.381, 0.104, 0.126, 0, 2.014, 0.126);
    for (let i = -4; i <= 4; i++) lamp(boxGeo(0.109, 0.042, 0.026, i * 0.144, 2.017, 0.191), COL.lamp);
    // Snorkel routed along the passenger-side pillar.
    const snorkel = tube([0.987, 0.97, 0.939], [1.01, 1.294, 0.945], 0.061);
    tube([1.01, 1.294, 0.945], [1.012, 1.846, 0.498], 0.059).mate = snorkel;
    trim(COL.carbon, 0.177, 0.114, 0.193, 1.012, 1.858, 0.542);
    P.detail[P.detail.length - 1][0].mate = snorkel;
    trim(COL.grille, 1.005, 0.381, 0.147, 0, 0.914, 2.156);
    for (const y of [0.806, 0.913, 1.02]) bar(steel, 0.922, 0.033, 0.031, 0, y, 2.23);
    trim(COL.carbon, 1.947, 0.211, 0.234, 0, 0.627, 2.152);
    skid(1.129, 0.496, 2.24);
    wiper(-2.148, 1.345, 0.416);
    P.spoiler(() => { bar(0x9e2431, 0.612, 0.036, 0.022, 0, 1.842, -2.117); });
    trim(COL.carbon, 1.935, 0.195, 0.218, 0, 0.552, -2.148);
    trim(steel, 1.096, 0.114, 0.078, 0, 0.532, -2.225);
    trim(COL.grille, 0.579, 0.176, 0.134, 0, 0.886, -2.163);
    bar(COL.plate, 0.459, 0.112, 0.02, 0, 0.888, -2.235);
    pipe(0.685, 0.474, -2.277, 0.077);
    for (const s of [-1, 1]) {
      for (const z of [-1.513, 0.048]) bar(COL.trim, 0.09, 0.134, 0.136, s * 0.692, 1.932, z);
      detail(shape([[0.172, 1.959], [0.014, 2.069], [-1.624, 2.069],
        [-1.665, 1.952]], 0.071, s * 0.699), COL.carbon);
      trim(COL.carbon, 0.389, 0.239, 0.162, s * 0.717, 0.969, 2.14);
      for (const x of [0.637, 0.778])
        lamp(panel(0.112, 0.087, 0.024, s * x, 0.928, 2.222), COL.lamp);
      lamp(boxGeo(0.32, 0.034, 0.022, s * 0.716, 1.041, 2.224), COL.lamp);
      lamp(boxGeo(0.168, 0.044, 0.023, s * 0.801, 0.638, 2.271), COL.amber);
      trim(COL.carbon, 0.238, 0.402, 0.162, s * 0.809, 0.967, -2.143);
      for (const y of [0.886, 0.979, 1.072])
        lamp(panel(0.153, 0.059, 0.031, s * 0.809, y, -2.224), COL.red);
      bar(COL.carbon, 0.172, 0.085, 1.713, s * 0.975, 0.433, 0);
      bar(steel, 0.048, 0.025, 1.632, s * 1.028, 0.482, 0);
      for (const z of [0.765, -0.417, -1.245]) {
        const short = z < -1;
        bar(COL.trim, 0.016, short ? 0.152 : 0.685, 0.014, s * 1.001, short ? 1.138 : 0.874, z);
      }
      for (const z of [-0.243, -1.072]) bar(COL.chrome, 0.021, 0.039, 0.172, s * 1.005, 1.149, z);
      mirror(s, 1.044, 1.356, 0.571);
    }
  },
  // Futuristic Patriot Rocket: drag coupe with an exposed blower and wide arches.
  rocket(P) {
    const W = 2.0, R = 0.42 * WHEEL_SIZE, WZ = 1.38;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.38, x: 0.88, z: WZ, rim: 0xc9ccd6, spokes: 5 });
    P.exhaust = [[-0.962, 0.337, -0.722], [0.962, 0.337, -0.722]];
    const { cabin, shape, detail, bar, trim, lamp, crest, plate, sidePipe, mirror, soften } = patriotParts(P);
    const top = [[2.166, 0.385], [2.149, 0.787], [1.948, 0.917], [0.688, 0.989],
      [-0.563, 0.926], [-1.318, 1.143], [-2.127, 1.129], [-2.171, 0.949], [-2.16, 0.394]];
    bodyShell(P, top, 0.302, WZ, R + 0.077, R, W - 0.1, 0.05);
    cabin(1.714, [[0.624, 0.946], [-0.124, 1.391], [-0.719, 1.416],
      [-1.556, 1.113], [-1.614, 0.996]], [
      [[0.421, 1.041], [-0.124, 1.335], [-0.694, 1.357], [-1.205, 1.162], [-0.565, 1.025]]
    ], [0.532, 1.002, -0.091, 1.371, 1.561], [-0.754, 1.403, -1.401, 1.17, 1.438], [-0.166, 1.393, -0.686, 1.415, 1.397]);   // the last one is the black glass roof
    // Raised rear aero lip.
    P.spoiler(() => { P.paint.push(shape([[-1.827, 1.151], [-2.214, 1.292], [-2.214, 1.173],
      [-2.032, 1.105]], 1.881, 0, 0.016));
      bar(COL.carbon, 1.827, 0.04, 0.052, 0, 1.238, -2.217); });
    // Finned blower with three intake trumpets and an amber light strip.
    trim(COL.chrome, 0.575, 0.216, 0.556, 0, 1.057, 1.287);
    for (let i = 0; i < 4; i++) bar(COL.trim, 0.59, 0.022, 0.562, 0, 0.996 + i * 0.043, 1.293);
    detail(shape([[1.633, 1.14], [1.62, 1.354], [1.356, 1.366], [0.925, 1.21],
      [0.918, 1.124]], 0.672, 0, 0.018), COL.carbon);
    for (const x of [-0.198, 0, 0.198]) {
      detail(cylGeo(0.088, 0.061, x, 1.249, 1.646, 'z', 16), COL.chrome);
      detail(cylGeo(0.067, 0.043, x, 1.249, 1.665, 'z', 16), COL.grille);
    }
    lamp(boxGeo(0.528, 0.018, 0.024, 0, 1.355, 1.632), COL.amber);
    trim(COL.grille, 1.876, 0.303, 0.142, 0, 0.717, 2.167);
    trim(COL.carbon, 1.994, 0.094, 0.229, 0, 0.352, 2.16);
    trim(COL.grille, 1.258, 0.128, 0.129, 0, 0.481, 2.163);
    crest(0.701, 2.243);
    trim(COL.carbon, 1.872, 0.298, 0.16, 0, 0.854, -2.166);
    crest(0.856, -2.252);
    plate(0.579, -2.244);
    trim(COL.carbon, 1.905, 0.146, 0.206, 0, 0.355, -2.159);
    for (const s of [-1, 1]) {
      for (const x of [0.487, 0.757]) {
        detail(cylGeo(0.102, 0.035, s * x, 0.687, 2.233, 'z', 18), 0x484554);
        lamp(cylGeo(0.082, 0.028, s * x, 0.687, 2.246, 'z', 18), COL.lamp);
        detail(cylGeo(0.049, 0.024, s * x, 0.687, 2.257, 'z', 16), COL.grille);
      }
      lamp(boxGeo(0.797, 0.029, 0.021, s * 0.465, 0.824, 2.243), COL.lamp);
      // Each split red ring wraps a pair of pale inset bars.
      const x = s * 0.528;
      for (const e of [-1, 1]) {
        lamp(boxGeo(0.718, 0.033, 0.027, x, 0.854 + e * 0.094, -2.252), COL.red);
        lamp(boxGeo(0.033, 0.205, 0.027, x + e * 0.349, 0.854, -2.252), COL.red);
        bar(0xc6c9d6, 0.224, 0.026, 0.023, x + e * 0.175, 0.854, -2.25);
      }
      bar(COL.trim, 0.035, 0.184, 0.021, x, 0.854, -2.251);
      for (const dx of [0.411, 0.627, 0.839])
        bar(COL.trim, 0.034, 0.139, 0.231, s * dx, 0.328, -2.17);
      for (const z of [-WZ, WZ]) {
        detail(soften(archFlare(P, s, z, 0.115, 1.002), true), COL.carbon);
        flareBolts(P, s, z, 0.115, 1.002, 0x858493);
      }
      sidePipe(s, 0.962, 0.337, -0.718);
      detail(shape([[0.173, 0.476], [-0.806, 0.86], [-0.731, 0.473]], 0.018, s * 1.002, 0), COL.grille);
      for (const z of [-0.653, -0.52]) bar(COL.trim, 0.024, 0.174, 0.034, s * 1.011, 0.601, z, 0.212);
      bar(COL.trim, 0.016, 0.488, 0.015, s * 1.002, 0.708, 0.457);
      bar(COL.chrome, 0.021, 0.026, 0.149, s * 1.004, 0.896, -0.433);
      mirror(s, 0.948, 1.091, 0.279);
    }
  },
  // Pegasus: low wedge drift car with a big rear wing, gold rims
  drifter(P) {
    const W = 1.9, R = 0.4 * WHEEL_SIZE, WZ = 1.35;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.84, z: WZ, rim: 0xd9a441, spokes: 5 });
    P.exhaust = [[-0.35, 0.37, -2.32], [0.35, 0.37, -2.32]];
    const top = [[2.15, 0.42], [2.12, 0.62], [1.9, 0.72], [1.0, 0.86], [0.7, 0.9], [-1.2, 0.94], [-1.9, 0.98], [-2.15, 0.92], [-2.18, 0.55], [-2.12, 0.38]];
    const { soften, roundCorners, panel, mirror } = bodyParts(P);
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.074, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    // glass: side windows split by a pillar, windscreen, rear screen
    glazedCabin(P, [[0.85, 0.86], [0.15, 1.3], [-0.8, 1.32], [-1.5, 0.94], [-1.5, 0.86]], 1.5, 0.055, 0.105,
      [[[0.62, 0.95], [0.14, 1.24], [-0.25, 1.25], [-0.25, 0.95]], [[-0.38, 0.95], [-0.38, 1.25], [-0.76, 1.26], [-1.28, 0.99], [-1.28, 0.95]]],
      [[0.83, 0.9, 0.17, 1.32, 1.34], [-0.84, 1.34, -1.46, 0.98, 1.28]], soften);
    // Swept wing on two raked pylons. Keep the tips clear of the rear glass.
    const detail = (geo, colour) => P.detail.push([geo, colour]);
    const lamp = (geo, colour) => P.light.push([geo, colour]);
    const box = (colour, ...args) => detail(colour !== COL.plate && args[0] > 0.25 && args[1] > 0.09 ? panel(...args) : boxGeo(...args), colour);
    const gold = 0xe4ae50, steel = 0x687285;
    P.spoiler(() => { detail(soften(profileGeo([[-1.72, 1.32], [-1.79, 1.36], [-2.17, 1.405], [-2.2, 1.44],
      [-2.21, 1.36], [-1.85, 1.31]], 1.86, 0.009)), COL.carbon);
      box(steel, 1.82, 0.012, 0.018, 0, 1.414, -2.21); });
    // Rear fascia, number plate surround and stepped diffuser.
    box(COL.carbon, 1.77, 0.245, 0.105, 0, 0.733, -2.194);
    box(COL.lens, 1.68, 0.018, 0.02, 0, 0.844, -2.246);
    box(COL.grille, 0.56, 0.17, 0.12, 0, 0.524, -2.178);
    box(COL.plate, 0.46, 0.112, 0.014, 0, 0.53, -2.24);
    box(COL.carbon, 1.76, 0.155, 0.29, 0, 0.325, -2.106);
    box(COL.grille, 1.34, 0.12, 0.025, 0, 0.331, -2.25);
    // Front intercooler, splitter and slats.
    box(COL.carbon, 1.94, 0.048, 0.35, 0, 0.285, 2.075);
    box(COL.grille, 1.04, 0.205, 0.115, 0, 0.454, 2.15);
    for (const y of [0.398, 0.45, 0.502]) box(steel, 0.95, 0.02, 0.015, 0, y, 2.21);
    for (const s of [-1, 1]) {
      const side = (pts, w, x, b = 0) => soften(profileGeo(roundCorners(pts, 0.036), w, b, s * x));
      P.spoiler(() => { P.paint.push(side([[-1.68, 1.28], [-1.76, 1.37], [-2.22, 1.49],
        [-2.22, 1.28], [-2.1, 1.2], [-1.85, 1.2]], 0.055, 0.918, 0.008));
        detail(side([[-1.69, 0.96], [-1.88, 1.34], [-2.03, 1.35], [-1.91, 0.95]], 0.055, 0.49), COL.carbon);
        box(COL.trim, 0.132, 0.055, 0.29, s * 0.49, 0.992, -1.812);
        for (const z of [-1.84, -2.1]) detail(cylGeo(0.019, 0.062, s * 0.918, 1.32, z, 'x', 8), COL.chrome); });
      // Paired circular lamps with dark centres and a wing-shaped gold emblem.
      for (const x of [0.465, 0.704]) {
        detail(cylGeo(0.114, 0.05, s * x, 0.728, -2.24, 'z', 20), COL.grille);
        lamp(cylGeo(0.092, 0.024, s * x, 0.728, -2.264, 'z', 20), COL.red);
        detail(cylGeo(0.053, 0.018, s * x, 0.728, -2.274, 'z', 16), 0x450f24);
      }
      for (let i = 0; i < 3; i++) {
        const len = 0.19 - 0.048 * i;
        box(gold, len, 0.018, 0.015, s * (len / 2 + 0.009), 0.764 - i * 0.029, -2.25);
      }
      box(steel, 0.018, 0.018, 0.012, s * 0.198, 0.53, -2.249);
      box(COL.carbon, 0.42, 0.102, 0.135, s * 0.646, 0.506, -2.163);
      lamp(boxGeo(0.135, 0.031, 0.012, s * 0.765, 0.51, -2.235), COL.amber);
      for (const x of [0.14, 0.54, 0.78])
        detail(side([[-1.92, 0.28], [-2.27, 0.4], [-2.29, 0.216], [-2.1, 0.22]], 0.028, x), COL.trim);
      detail(cylGeo(0.108, 0.24, s * 0.35, 0.37, -2.15, 'z', 16), steel);
      detail(cylGeo(0.096, 0.07, s * 0.35, 0.37, -2.276, 'z', 16), COL.chrome);
      detail(cylGeo(0.075, 0.017, s * 0.35, 0.37, -2.306, 'z', 16), COL.grille);
      // Twin projector pods and louvred bonnet vents.
      detail(panel(0.51, 0.252, 0.064, s * 0.604, 0.715, 2.016, -1.146), COL.carbon);
      for (const x of [0.49, 0.706])
        lamp(panel(0.148, 0.143, 0.022, s * x, 0.745, 2.03, -1.146), COL.lamp);
      box(COL.grille, 0.297, 0.17, 0.128, s * 0.735, 0.444, 2.13);
      lamp(boxGeo(0.128, 0.034, 0.016, s * 0.788, 0.486, 2.2), COL.amber);
      box(steel, 0.255, 0.018, 0.018, s * 0.735, 0.416, 2.196);
      detail(slabGeo(1.58, 0.765, 1.08, 0.844, 0.32, 0.024, 0.05, s * 0.415), COL.grille);
      for (let i = 0; i < 3; i++)
        box(COL.trim, 0.315, 0.032, 0.066, s * 0.415, 0.842 + i * 0.02, 1.46 - i * 0.125, 0.31);
      // Tapered rocker and intake ahead of the rear arch.
      detail(side([[0.86, 0.295], [0.74, 0.388], [-0.48, 0.39], [-0.84, 0.57],
        [-0.86, 0.285]], 0.08, 0.946), COL.carbon);
      P.paint.push(side([[-0.24, 0.42], [-0.88, 0.82], [-0.98, 0.81],
        [-0.82, 0.45], [-0.72, 0.36]], 0.068, 0.956, 0.012));
      detail(side([[-0.395, 0.47], [-0.904, 0.768], [-0.778, 0.495]], 0.018, 0.991), COL.grille);
      box(COL.trim, 0.012, 0.47, 0.012, s * 0.951, 0.657, 0.56);
      box(COL.trim, 0.012, 0.34, 0.012, s * 0.951, 0.73, -0.48);
      box(COL.carbon, 0.016, 0.043, 0.166, s * 0.953, 0.804, -0.333);
      box(COL.chrome, 0.018, 0.019, 0.118, s * 0.962, 0.805, -0.333);
      mirror(s, 0.862, 1.008, 0.53);
    }
  },
  // Shinobi Minos: a compact 80s hatchback. Boxy body, pop-up headlamps
  // (raised), tall glasshouse with a big sloped rear glass, black lower band and
  // bumpers, full-width tail lamp strip, small roof spoiler, 8-spoke rims
  minos(P) {
    const W = 1.72, R = 0.34 * WHEEL_SIZE, WZ = 1.2;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.78, z: WZ, rim: 0xd5d8de, spokes: 8 });
    P.exhaust = [[0.5, 0.34, -2.1]];
    const top = [[2.0, 0.4], [2.0, 0.62], [1.9, 0.7], [0.75, 0.8], [0.55, 0.81], [-1.55, 0.86], [-1.95, 0.86], [-2.0, 0.8], [-2.0, 0.38]];
    const { soften, roundCorners, panel, detail, lamp, trim, bar, shape, badge, pipe, mirror } = bodyParts(P);
    bodyShell(P, top, 0.3, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.forEach(geo => soften(geo, true));
    // glass: thin pillars, big windows, and a large sloping rear glass
    glazedCabin(P, [[0.6, 0.81], [0.05, 1.3], [-0.85, 1.32], [-1.9, 0.9], [-1.9, 0.84]], 1.52, 0.03, 0.082,
      [[[0.42, 0.88], [0.05, 1.24], [-0.4, 1.25], [-0.4, 0.88]], [[-0.5, 0.88], [-0.5, 1.25], [-0.82, 1.26], [-1.45, 0.97], [-1.45, 0.88]]],
      [[0.58, 0.83, 0.03, 1.32, 1.4], [-0.9, 1.31, -1.86, 0.91, 1.46]], soften);
    P.spoiler(() => { P.paint.push(shape([[-0.77, 1.345], [-0.87, 1.384], [-1.035, 1.36], [-1.04, 1.334], [-0.88, 1.33]], 1.34, 0)); });   // little roof spoiler
    // Raised pop-ups with sloped backs and black lamp surrounds.
    trim(COL.grille, 0.94, 0.09, 0.08, 0, 0.58, 2.028);
    trim(COL.carbon, 1.74, 0.18, 0.14, 0, 0.42, 2.05);
    trim(COL.grille, 0.84, 0.12, 0.032, 0, 0.42, 2.118);
    for (const y of [0.398, 0.441]) bar(COL.lens, 0.8, 0.014, 0.02, 0, y, 2.132);
    // Two-tone hatch with a rear wiper, divided lenses and a single tip.
    trim(COL.lens, 1.64, 0.218, 0.075, 0, 0.685, -2.021);
    trim(COL.carbon, 1.74, 0.185, 0.14, 0, 0.421, -2.052);
    badge(0.685, -2.064);
    bar(COL.plate, 0.46, 0.11, 0.024, 0, 0.43, -2.132);
    pipe(0.5, 0.306, -2.14, 0.058);
    detail(slabGeo(-1.77, 0.952, -1.73, 0.968, 0.62, 0.018, 0.037, 0.27), COL.carbon);
    detail(slabGeo(-1.85, 0.92, -1.75, 0.96, 0.046, 0.026, 0.04), COL.carbon);
    for (const s of [-1, 1]) {
      const x = s * 0.5;
      P.paint.push(shape([[1.87, 0.712], [1.87, 0.91], [1.76, 0.91], [1.47, 0.755]], 0.405, x));
      trim(COL.carbon, 0.38, 0.16, 0.052, x, 0.822, 1.879);
      lamp(panel(0.306, 0.104, 0.024, x, 0.824, 1.906), COL.lamp);
      lamp(panel(0.19, 0.06, 0.028, s * 0.706, 0.453, 2.122), COL.amber);
      for (const dx of [0.459, 0.63]) for (const y of [0.649, 0.721])
        lamp(boxGeo(0.155, 0.052, 0.024, dx * s, y, -2.063), COL.red);
      lamp(panel(0.106, 0.13, 0.026, s * 0.298, 0.685, -2.064), COL.amber);
      bar(COL.chrome, 0.05, 0.127, 0.02, s * 0.753, 0.685, -2.064);
      bar(COL.carbon, 0.02, 0.2, 2 * (WZ - R) - 0.12, s * 0.857, 0.42, 0);
      bar(COL.lens, 0.022, 0.015, 1.56, s * 0.86, 0.48, 0);
      mirror(s, 0.83, 0.923, 0.39);
      for (const z of [0.5, -0.48]) bar(COL.trim, 0.012, 0.32, 0.012, s * 0.856, 0.68, z);
      bar(COL.chrome, 0.015, 0.03, 0.12, s * 0.858, 0.76, -0.36);
    }
  },
  // Shinobi Kuruma: a boxy, high-powered coupe. Square shoulders, box flares,
  // bonnet vent, mesh grille, quad round tail lamps, mini boot spoiler
  kuruma(P) {
    const W = 1.94, R = 0.39 * WHEEL_SIZE, WZ = 1.38;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x4a4752, spokes: 6 });
    P.exhaust = [[0.6, 0.36, -2.3]];
    const top = [[2.22, 0.42], [2.22, 0.66], [2.04, 0.75], [0.75, 0.84], [0.48, 0.86], [-1.6, 0.9], [-2.14, 0.95], [-2.22, 0.93], [-2.24, 0.6], [-2.2, 0.38]];
    const { soften, roundCorners, panel, detail, lamp, trim, bar, shape, badge, pipe, mirror } = bodyParts(P);
    // Box flares over all four wheels: a smooth hump over each, its outer face flush with the body side (Joshua 12-12).
    P.wings = [WZ, -WZ].map(z => Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, at = z + 0.56 - 1.12 * t;
      return [at, lineAt(top, at) + 0.02 + 0.075 * Math.pow(Math.sin(Math.PI * t), 0.8)];
    }));
    P.edge = 0.04;
    bodyShell(P, top, 0.31, WZ, R + 0.07, R, W - 0.12, 0.04);
    P.paint.forEach(geo => soften(geo, true));
    glazedCabin(P, [[0.62, 0.86], [0.02, 1.3], [-1.0, 1.32], [-1.62, 0.98], [-1.62, 0.9]], 1.52, 0.03, 0.082,
      [[[0.44, 0.94], [0.02, 1.25], [-0.42, 1.26], [-0.42, 0.94]], [[-0.54, 0.94], [-0.54, 1.26], [-0.98, 1.27], [-1.4, 1.0], [-1.4, 0.94]]],
      [[0.6, 0.88, 0.0, 1.32, 1.36], [-1.04, 1.32, -1.58, 0.98, 1.3]], soften);
    // Raised bonnet scoop and short, body-coloured boot spoiler.
    P.paint.push(shape([[1.81, 0.785], [1.65, 0.9], [0.93, 0.93], [0.85, 0.83]], 0.69, 0, 0.016));
    detail(slabGeo(1.56, 0.903, 1.19, 0.92, 0.53, 0.026, 0.017), COL.grille);
    for (let i = 0; i < 3; i++) bar(COL.trim, 0.51, 0.02, 0.047, 0, 0.938 + i * 0.005, 1.29 + i * 0.1, 0.21);
    P.spoiler(() => { P.paint.push(shape([[-1.81, 1.045], [-1.9, 1.1], [-2.15, 1.125], [-2.14, 1.067]], 1.64, 0));
      bar(COL.carbon, 1.46, 0.021, 0.023, 0, 1.084, -2.15); });
    trim(COL.grille, 0.84, 0.173, 0.084, 0, 0.61, 2.248);
    for (let i = -4; i <= 4; i++) bar(COL.lens, 0.023, 0.139, 0.019, i * 0.087, 0.61, 2.291);
    trim(COL.carbon, 1.53, 0.158, 0.109, 0, 0.414, 2.226);
    for (const y of [0.385, 0.428]) bar(0x707581, 0.952, 0.016, 0.024, 0, y, 2.28);
    bar(COL.carbon, 1.9, 0.05, 0.25, 0, 0.3, 2.16);
    // Chrome-ringed lamps, inset centre panel and asymmetric exhaust cutout.
    trim(COL.lens, 1.747, 0.252, 0.109, 0, 0.751, -2.238);
    badge(0.751, -2.295);
    trim(COL.carbon, 0.59, 0.172, 0.127, 0, 0.521, -2.217);
    bar(COL.plate, 0.473, 0.113, 0.018, 0, 0.521, -2.283);
    trim(COL.carbon, 1.76, 0.127, 0.256, 0, 0.318, -2.145);
    for (const x of [-0.51, -0.22, 0.07, 0.36]) bar(COL.trim, 0.023, 0.125, 0.245, x, 0.281, -2.17);
    pipe(0.6, 0.36, -2.341, 0.099);
    for (const s of [-1, 1]) {
      P.spoiler(() => { bar(COL.carbon, 0.098, 0.126, 0.135, s * 0.6, 1.016, -2.005); });
      trim(COL.carbon, 0.436, 0.17, 0.095, s * 0.664, 0.61, 2.242);
      for (const x of [0.541, 0.705])
        lamp(panel(0.14, 0.106, 0.022, s * x, 0.611, 2.293), COL.lamp);
      lamp(boxGeo(0.05, 0.103, 0.023, s * 0.828, 0.611, 2.291), COL.amber);
      bar(COL.trim, 0.043, 0.15, 0.073, s * 0.52, 0.414, 2.258);
      for (const x of [0.703, 0.428]) {
        detail(cylGeo(0.112, 0.03, s * x, 0.75, -2.293, 'z', 20), COL.chrome);
        lamp(cylGeo(0.094, 0.025, s * x, 0.75, -2.304, 'z', 20), COL.red);
        detail(cylGeo(0.041, 0.018, s * x, 0.75, -2.314, 'z', 16), 0x541628);
      }
      trim(COL.grille, 0.34, 0.078, 0.107, s * 0.625, 0.543, -2.229);
      bar(0x992333, 0.227, 0.031, 0.016, s * 0.643, 0.543, -2.284);
      mirror(s, 0.859, 0.993, 0.413);
      detail(shape([[0.9, 0.285], [0.82, 0.43], [0.53, 0.363], [-0.687, 0.39],
        [-0.88, 0.5], [-0.87, 0.285]], 0.069, s * 0.936), COL.carbon);
      for (const z of [-0.6, 0.52]) bar(COL.trim, 0.012, 0.476, 0.012, s * 0.95, 0.645, z);
      bar(COL.chrome, 0.018, 0.032, 0.137, s * 0.954, 0.8, -0.444);
    }
  },
  // Tempo Mallardo: a sharp, angular mid-engine wedge with a louvred engine
  // cover, big black side intakes, thin lamps and a small lip spoiler
  mallardo(P) {
    const W = 1.96, R = 0.37 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0x9a9ca6, spokes: 5 });
    P.exhaust = [[-0.3, 0.42, -2.27], [0.3, 0.42, -2.27]];
    const { soften, detail, lamp, trim, bar, shape, pipe, mirror } = bodyParts(P);
    // Broad flat roof, short backlight and three exposed engine slats.
    const top = [[2.15, 0.36], [2.13, 0.49], [1.82, 0.58], [0.84, 0.765],
      [-0.6, 0.845], [-1.89, 0.914], [-2.18, 0.91], [-2.2, 0.5], [-2.15, 0.32]];
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.forEach(geo => soften(geo, true));
    tempoCabin(P, 0.865, [[1.156, 0.725, 0.829, 0.829, 0.725],
      [0.94, 0.847, 0.79, 0.827, 0.82], [0.27, 1.226, 0.671, 0.832],
      [-0.48, 1.226, 0.665, 0.821], [-1.006, 0.865, 0.725, 0.725]], 3, 2);
    for (let i = 0; i < 3; i++)
      bar(COL.carbon, 1.165, 0.042, 0.104, 0, 0.928 + i * 0.013, -1.191 - i * 0.212, -0.22);
    P.spoiler(() => { P.paint.push(shape([[-1.88, 0.937], [-2.19, 1.015], [-2.19, 0.92]], 1.773, 0)); });
    trim(COL.grille, 0.523, 0.113, 0.103, 0, 0.398, 2.139);
    bar(COL.carbon, 1.91, 0.043, 0.326, 0, 0.282, 2.061);
    trim(COL.carbon, 1.786, 0.2, 0.136, 0, 0.751, -2.191);
    tempoBadge(bar, 0.751, -2.262);
    trim(COL.grille, 1.445, 0.134, 0.148, 0, 0.54, -2.168);
    bar(COL.carbon, 1.67, 0.085, 0.249, 0, 0.305, -2.121);
    for (const s of [-1, 1]) {
      // Sail panels frame the engine cover, clear of the centre glass.
      const sail = shape([[-0.455, 1.217], [-1.81, 0.947], [-1.61, 0.88], [-0.707, 0.869]], 0.082, s * 0.657), at = sail.attributes.position;
      for (let i = 0; i < at.count; i++) if (at.getX(i) * s > 0.657) at.setX(i, at.getX(i) - s * 0.034 * clamp((at.getZ(i) + 1) / 0.55, 0, 1));   // its tip runs into the edge of the roof
      P.paint.push(sail);
      trim(COL.grille, 0.509, 0.13, 0.121, s * 0.616, 0.408, 2.134);
      bar(0x595662, 0.446, 0.016, 0.021, s * 0.616, 0.402, 2.197);
      trim(COL.carbon, 0.424, 0.193, 0.076, s * 0.559, 0.619, 1.921, -1.267);
      for (const x of [0.43, 0.558, 0.686])
        lamp(boxGeo(0.107, 0.018, 0.097, s * x, 0.661, 1.932, 0.304), COL.lamp);
      for (const x of [0.374, 0.566, 0.758])
        lamp(boxGeo(0.164, 0.075, 0.026, s * x, 0.755, -2.26), COL.red);
      pipe(s * 0.3, 0.42, -2.319, 0.075);
      for (const x of [0.132, 0.523, 0.742]) bar(COL.trim, 0.022, 0.113, 0.229, s * x, 0.289, -2.15);
      detail(shape([[0.131, 0.735], [-0.873, 0.801], [-0.76, 0.451]], 0.022, s * 0.97, 0), COL.grille);
      for (const z of [-0.537, -0.657]) bar(COL.lens, 0.02, 0.188, 0.025, s * 0.98, 0.665, z, -0.24);
      detail(shape([[0.879, 0.29], [0.69, 0.393], [-0.785, 0.42], [-0.787, 0.29]], 0.056, s * 0.963), COL.carbon);
      bar(COL.trim, 0.014, 0.372, 0.012, s * 0.97, 0.59, 0.603);
      mirror(s, 0.867, 0.95, 0.585);
    }
  },
  // Tempo Zeno: a wind-tunnel hypercar. Race-car nose ridge between two hood
  // scoops, broad canopy, huge side intakes and four round tail lamps
  zeno(P) {
    const W = 2.0, R = 0.38 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x3a3742, spokes: 5 });
    P.exhaust = [[-0.2, 0.5, -2.45], [0.2, 0.5, -2.45]];
    const { soften, detail, lamp, trim, bar, shape, pipe, mirror, inlay } = bodyParts(P);
    // Two-seat cockpit between pronounced wheel pods and a high ducktail.
    const top = [[2.3, 0.34], [2.28, 0.473], [1.847, 0.569], [0.912, 0.721],
      [0.046, 0.686], [-0.773, 0.729], [-1.616, 0.879], [-2.314, 0.993], [-2.36, 0.55], [-2.3, 0.32]];
    P.wings = [[[2.21, 0.49], [1.83, 0.795], [1.46, 0.935], [1.14, 0.9], [0.56, 0.7]]];   // a painted ridge over each front tyre
    P.wingX = 0.57; P.edge = 0.02;
    P.lanes = 0.63;                                                      // stripes just fit the nose ridge
    bodyShell(P, top, 0.27, WZ, R + 0.06, R, W - 0.1, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    // Original Zeno roof profile with radiused corners and a glazed rear slope.
    glazedCabin(P, [[0.95, 0.74], [0.25, 1.14], [-0.5, 1.16], [-1.4, 0.94], [-1.4, 0.83]], 1.46, 0.05, 0.035,
      [[[0.75, 0.8], [0.25, 1.09], [-0.45, 1.1], [-0.85, 0.97], [-0.85, 0.8]]],
      [[0.93, 0.751, 0.25, 1.14, 1.22], [-0.51, 1.158, -1.39, 0.943, 1.213]], soften);
    P.paint.push(shape([[2.326, 0.343], [2.322, 0.564], [1.854, 0.691],
      [1.102, 0.817], [0.898, 0.653]], 0.447, 0, 0.032));
    bar(COL.carbon, 1.985, 0.046, 0.344, 0, 0.268, 2.185);
    trim(COL.carbon, 1.827, 0.386, 0.166, 0, 0.664, -2.345);
    for (const s of [-1, 1]) for (const x of [0.39, 0.51, 0.63, 0.75])
      bar(COL.trim, 0.025, 0.082, 0.021, s * x, 0.534, -2.428);
    tempoBadge(bar, 0.746, -2.433);
    trim(COL.grille, 1.507, 0.144, 0.31, 0, 0.304, -2.22);
    P.spoiler(() => { P.paint.push(shape([[-1.924, 0.941], [-2.335, 1.09], [-2.338, 0.908]], 1.859, 0)); });
    for (const s of [-1, 1]) {
      inlay(COL.grille, 2.104, 1.21, 0.287, s * 0.423);
      trim(COL.grille, 0.568, 0.143, 0.162, s * 0.629, 0.414, 2.268);
      for (const x of [0.541, 0.713]) bar(COL.lens, 0.022, 0.114, 0.033, s * x, 0.412, 2.345);
      trim(COL.carbon, 0.239, 0.296, 0.044, s * 0.778, 0.689, 1.997, -0.934);
      for (const x of [0.733, 0.824])
        lamp(boxGeo(0.047, 0.022, 0.219, s * x, 0.717, 2.018, 0.637), COL.lamp);
      for (const [x, r] of [[0.74, 0.118], [0.487, 0.083]]) {
        detail(cylGeo(r, 0.038, s * x, 0.709, -2.425, 'z', 20), COL.chrome);
        lamp(cylGeo(r * 0.83, 0.023, s * x, 0.709, -2.444, 'z', 20), COL.red);
        detail(cylGeo(r * 0.52, 0.025, s * x, 0.709, -2.45, 'z', 16), COL.grille);
      }
      pipe(s * 0.2, 0.5, -2.465, 0.088);
      for (const x of [0.366, 0.56, 0.727])
        bar(COL.trim, 0.027, 0.154, 0.259, s * x, 0.286, -2.272);
      detail(shape([[0.745, 0.413], [0.354, 0.649], [-0.947, 0.719],
        [-0.827, 0.381]], 0.02, s * 0.997, 0), COL.grille);
      P.paint.push(shape([[0.856, 0.328], [-0.328, 0.49], [-0.895, 0.743],
        [-0.749, 0.412], [-0.419, 0.315]], 0.082, s * 0.986));
      bar(COL.carbon, 0.095, 0.07, 1.762, s * 0.973, 0.291, 0);
      bar(COL.carbon, 0.307, 0.043, 0.049, s * 0.724, 0.892, 0.664);
      mirror(s, 0.86, 0.916, 0.669);
    }
  },
  // Tempo Donza: a bubble-canopy brute. Long tail, low rear wing, roof scoop,
  // clustered round headlamps, and twin centre exhausts
  donza(P) {
    const W = 1.98, R = 0.38 * WHEEL_SIZE, WZ = 1.45;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0xc9ccd6, spokes: 7 });
    P.exhaust = [[-0.119, 0.539, -2.552], [0.119, 0.539, -2.552]];
    const { soften, detail, lamp, trim, bar, shape, pipe, mirror, inlay } = bodyParts(P);
    // Low, wide bubble cabin and a long flat deck beneath the bridge wing.
    const top = [[2.25, 0.36], [2.24, 0.556], [2.0, 0.662], [1.3, 0.812],
      [0.542, 0.744], [-0.574, 0.74], [-1.338, 0.898], [-2.2, 0.886],
      [-2.42, 0.82], [-2.44, 0.5], [-2.38, 0.34]];
    P.ease = 0.13;
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    // Follow the original Donza bubble from the windscreen to the engine deck.
    glazedCabin(P, [[0.95, 0.74], [0.35, 1.08], [-0.3, 1.16], [-1.9, 0.86], [-1.9, 0.82]], 1.33, 0.06, 0.035,
      [[[0.8, 0.8], [0.35, 1.04], [-0.3, 1.12], [-0.95, 1.0], [-0.95, 0.82]]],
      [[0.93, 0.751, 0.35, 1.08, 1.1], [-0.347, 1.152, -1.64, 0.919, 1.077]], soften);
    P.paint.push(shape([[0.171, 1.12], [0.171, 1.291], [-0.001, 1.3],
      [-0.33, 1.204], [-0.279, 1.137]], 0.327, 0, 0.016));
    trim(COL.grille, 0.262, 0.069, 0.034, 0, 1.24, 0.187);
    trim(COL.grille, 0.691, 0.203, 0.134, 0, 0.446, 2.236);
    for (const y of [0.394, 0.445, 0.496]) bar(COL.lens, 0.614, 0.02, 0.018, 0, y, 2.306);
    bar(COL.carbon, 1.95, 0.04, 0.283, 0, 0.28, 2.155);
    P.spoiler(() => { detail(shape([[-1.93, 1.161], [-2.063, 1.209], [-2.37, 1.249],
      [-2.37, 1.186], [-2.082, 1.135]], 1.841, 0), COL.carbon); });
    trim(COL.carbon, 1.832, 0.376, 0.126, 0, 0.614, -2.441);
    for (const s of [-1, 1]) for (const x of [0.37, 0.505, 0.64, 0.775])
      bar(COL.trim, 0.025, 0.062, 0.021, s * x, 0.482, -2.504);
    tempoBadge(bar, 0.762, -2.509);
    for (const [x, y, z] of P.exhaust) pipe(x, y, z + 0.015, 0.072);
    trim(COL.carbon, 1.73, 0.114, 0.28, 0, 0.308, -2.323);
    for (const s of [-1, 1]) {
      trim(COL.carbon, 0.508, 0.214, 0.128, s * 0.636, 0.479, 2.235);
      for (const [x, r] of [[0.486, 0.061], [0.627, 0.08], [0.789, 0.071]]) {
        detail(cylGeo(r, 0.051, s * x, 0.478, 2.299, 'z', 16), COL.chrome);
        lamp(cylGeo(r * 0.775, 0.029, s * x, 0.478, 2.318, 'z', 16), COL.lamp);
      }
      inlay(COL.grille, 1.904, 1.427, 0.266, s * 0.43);
      P.spoiler(() => { P.paint.push(shape([[-1.85, 0.892], [-2.092, 1.208], [-2.297, 1.203],
        [-2.203, 0.893]], 0.089, s * 0.789, 0.018));
        P.paint.push(shape([[-1.923, 1.091], [-2.026, 1.218], [-2.393, 1.295],
        [-2.37, 1.068], [-2.219, 1.026]], 0.069, s * 0.916)); });
      for (const [x, y, r] of [[0.749, 0.642, 0.123], [0.519, 0.65, 0.089]]) {
        detail(cylGeo(r, 0.031, s * x, y, -2.503, 'z', 20), COL.grille);
        lamp(cylGeo(r * 0.806, 0.04, s * x, y, -2.509, 'z', 20), COL.red);
      }
      for (const x of [0.397, 0.612, 0.794]) bar(COL.trim, 0.024, 0.141, 0.244, s * x, 0.283, -2.366);
      detail(shape([[0.344, 0.607], [0.16, 0.732], [-0.653, 0.819],
        [-0.945, 0.72], [-0.817, 0.438], [-0.331, 0.403]], 0.022, s * 0.989), COL.grille);
      for (let k = 0; k < 3; k++) bar(COL.lens, 0.023, 0.023, 0.706, s * 1.002, 0.501 + k * 0.082, -0.419, 0.027);
      detail(shape([[0.919, 0.284], [0.703, 0.37], [-0.682, 0.393], [-0.92, 0.543],
        [-0.891, 0.278]], 0.053, s * 0.979), COL.carbon);
      mirror(s, 0.754, 0.909, 0.545);
    }
  },
  // Sand Lover Oasis: open two-seat buggy with a braced cage and exposed engine.
  oasis(P) {
    const R = 0.48 * WHEEL_SIZE, WZ = 1.25;
    P.wheel = wheelSpec({ r: R, w: 0.42, x: 0.92, z: WZ, rim: 0xe8e4da, spokes: 6, trail: true });
    P.exhaust = [[0.316, 0.966, -1.912]];
    const { shape, soften, tube, spot, steel, amber, detail, lamp, trim, bar, pipe, skid } = sandParts(P);
    // The nose is slimmer than the cockpit, so the front tyres clear it on full lock (12-24).
    P.paint.push(soften(taperWidth(shape([[1.924, 0.54], [1.835, 0.766], [0.938, 0.996], [0.68, 0.912],
      [0.38, 0.674], [-0.358, 0.668], [-0.739, 0.958], [-1.698, 0.792],
      [-1.799, 0.502], [-1.428, 0.401], [1.577, 0.401]], 1.207, 0, 0.039), [[0.95, 0.86], [0.89, 0.885], [0.81, 0.95], [0.75, 0.985], [0.7, 1]]), true));
    // Dash, steering wheel and a pair of high-backed buckets.
    trim(COL.carbon, 1.134, 0.194, 0.235, 0, 0.996, 0.634);
    detail(new THREE.TorusGeometry(0.132, 0.021, 5, 14).rotateX(0.432).translate(0.301, 1.098, 0.29), COL.carbon);
    tube([0.301, 1.098, 0.29], [0.301, 0.982, 0.639], 0.035, steel);
    bar(steel, 0.258, 0.028, 0.033, 0.301, 1.098, 0.29);
    for (const s of [-1, 1]) {
      const x = s * 0.313, rail = s * 0.61;
      detail(shape([[0.146, 0.727], [0.116, 0.836], [-0.285, 0.817], [-0.413, 1.366],
        [-0.521, 1.362], [-0.479, 0.705]], 0.464, x, 0.023), COL.carbon);
      trim(COL.trim, 0.286, 0.201, 0.146, x, 1.394, -0.457);
      for (const dx of [-0.1, 0.1]) tube([x + dx, 0.82, -0.252], [x + dx, 1.321, -0.387], 0.027, amber);
      tube([rail, 0.925, 0.806], [rail, 1.721, 0.266], 0.042);
      tube([rail, 1.721, 0.266], [rail, 1.767, -0.611], 0.044);
      tube([rail, 1.767, -0.611], [rail, 0.802, -0.596], 0.047);
      tube([rail, 1.767, -0.611], [s * 0.493, 0.803, -1.653], 0.04);
      tube([rail, 1.68, -0.61], [-rail, 0.863, -0.625], 0.024, steel);
      tube([rail, 0.948, 0.742], [rail, 0.692, -0.466]);
      tube([rail, 1.097, -0.605], [rail, 0.703, 0.29]);
      P.paint.push(shape([[0.709, 0.416], [0.686, 0.818], [0.244, 0.643],
        [-0.15, 0.575], [-0.675, 0.788], [-0.687, 0.418]], 0.182, s * 0.649, 0.016));
      tube([s * 0.741, 0.425, 0.692], [s * 0.741, 0.425, -0.691], 0.043);
      for (const z of [-WZ, WZ]) {
        tube([s * 0.426, 0.493, z], [s * 0.86, R, z], 0.065, steel);
        tube([s * (z > 0 ? 0.46 : 0.545), z > 0 ? 0.852 : 0.802, z], [s * 0.77, R, z], 0.038, amber);
      }
      spot(s * 0.446, 0.737, 1.881, 0.126);
      tube([s * 0.457, 0.55, 1.765], [s * 0.457, 0.55, 2.009]);
      tube([s * 0.452, 0.54, -1.679], [s * 0.452, 0.54, -1.923]);
      detail(cylGeo(0.107, 0.144, s * 0.454, 0.734, -1.788, 'z', 16), COL.carbon);
      lamp(cylGeo(0.079, 0.025, s * 0.454, 0.734, -1.867, 'z', 16), COL.red);
    }
    for (const [y, z] of [[1.721, 0.266], [1.767, -0.611], [0.55, 2.009], [0.54, -1.923]])
      tube([-0.649, y, z], [0.649, y, z], 0.045);
    for (const x of [-0.328, 0, 0.328]) spot(x, 1.833, 0.264, 0.108);
    skid(0.638, 0.452, 1.987);
    trim(COL.grille, 0.531, 0.137, 0.13, 0, 0.709, 1.863);
    for (const s of [-1, 1]) {
      tube([s * 0.526, 0.92, -0.796], [s * 0.502, 0.715, -1.843], 0.03, steel);
      tube([s * 0.502, 0.715, -1.843], [s * 0.452, 0.54, -1.923]);
    }
    trim(COL.lens, 0.783, 0.37, 0.689, 0, 1.001, -1.306);
    for (let i = 0; i < 5; i++) bar(steel, 0.68, 0.031, 0.063, 0, 0.901 + i * 0.06, -1.641);
    for (const x of [-0.213, 0.213]) {
      detail(cylGeo(0.102, 0.171, x, 1.242, -1.209, 'y', 12), COL.chrome);
      detail(cylGeo(0.128, 0.056, x, 1.319, -1.209, 'y', 12), COL.carbon);
    }
    pipe(0.316, 0.966, -1.906, 0.068);
    detail(cylGeo(0.081, 0.164, 0.316, 0.966, -1.628, 'z', 12), steel);
  },
  // Sand Lover Dune: two-door trail 4x4, contrasting hardtop and tailgate spare.
  dune(P) {
    const R = 0.488 * WHEEL_SIZE, WZ = 1.201;
    const { shape, soften, panel, spot, lamp, detail, trim, bar, pipe, skid, arches, steel, mirror } = sandParts(P);
    P.smooth = 2;
    P.wheel = wheelSpec({ r: R, w: 0.42, x: 0.878, z: WZ, rim: 0xd2c3a2, spokes: 5, trail: true });
    P.exhaust = [[0.567, 0.421, -2.106]];
    bodyShell(P, [[1.944, 0.547], [1.94, 1.06], [1.866, 1.139], [0.74, 1.166],
      [-1.877, 1.18], [-1.908, 1.08], [-1.908, 0.518]], 0.433, WZ, R + 0.078, R, 1.806, 0.047);
    P.paint.forEach(geo => soften(geo, true));
    arches(0.949, 0.074, 0.081);
    glazedCabin(P, [[0.784, 1.133], [0.489, 1.847], [-1.76, 1.852], [-1.879, 1.213], [-1.857, 1.107]], 1.731, 0.032, 0.035,
      [[[0.68, 1.236], [0.469, 1.788], [-0.483, 1.79], [-0.483, 1.236]], [[-0.677, 1.236], [-0.677, 1.782], [-1.593, 1.782], [-1.689, 1.236]]],
      [[0.747, 1.225, 0.506, 1.807, 1.541], [-1.779, 1.758, -1.868, 1.277, 1.497]], soften);
    detail(shape([[0.594, 1.832], [0.556, 1.926], [-1.84, 1.928], [-1.854, 1.82]], 1.818, 0, 0.018), 0x343338);
    for (const x of [-0.57, -0.285, 0, 0.285, 0.57])
      bar(0x48454c, 0.072, 0.028, 1.979, x, 1.951, -0.663);
    bar(COL.carbon, 0.19, 0.049, 0.047, 0.514, 1.1, -1.961);
    for (const y of [0.724, 1.094]) bar(steel, 0.117, 0.048, 0.052, -0.513, y, -1.959);
    // Round headlamps flanking four horizontal grille ribs.
    trim(COL.grille, 0.914, 0.367, 0.091, 0, 0.909, 1.971);
    for (let i = 0; i < 4; i++) bar(steel, 0.856, 0.026, 0.022, 0, 0.783 + i * 0.082, 2.017);
    trim(COL.carbon, 1.948, 0.212, 0.253, 0, 0.617, 1.964);
    trim(COL.carbon, 1.932, 0.186, 0.231, 0, 0.554, -1.941);
    skid(0.962, 0.496, 2.042);
    for (const s of [-1, 1]) {
      spot(s * 0.699, 0.927, 1.986, 0.157);
      lamp(panel(0.188, 0.055, 0.028, s * 0.735, 0.619, 2.091), COL.amber);
      trim(COL.carbon, 0.243, 0.326, 0.12, s * 0.742, 0.906, -1.942);
      lamp(boxGeo(0.171, 0.154, 0.035, s * 0.742, 0.939, -2.002), COL.red);
      bar(COL.chrome, 0.158, 0.044, 0.022, s * 0.742, 0.807, -2.004);
      bar(COL.carbon, 0.159, 0.089, 1.299, s * 0.951, 0.448, 0);
      bar(steel, 0.048, 0.024, 1.168, s * 1.004, 0.497, 0);
      for (const z of [0.563, -0.572]) bar(COL.trim, 0.012, 0.628, 0.013, s * 0.951, 0.841, z);
      for (const y of [0.684, 1.013]) bar(steel, 0.034, 0.076, 0.118, s * 0.958, y, 0.568);
      bar(COL.carbon, 0.034, 0.049, 0.168, s * 0.954, 1.087, -0.374);
      for (const z of [0.911, 1.059, 1.207]) bar(COL.grille, 0.02, 0.081, 0.054, s * 0.949, 1.081, z);
      mirror(s, 0.953, 1.362, 0.505);
    }
    // The spare sits against the tailgate, below the rear sightline.
    detail(cylGeo(0.39, 0.265, 0, 1.029, -2.051, 'z', 24), COL.rubber);
    for (let k = 0; k < 20; k++)
      detail(boxGeo(0.077, 0.031, 0.255, 0, 0.39, 0).rotateZ(k * Math.PI / 10).translate(0, 1.029, -2.051), 0x24212b);
    detail(cylGeo(0.259, 0.048, 0, 1.029, -2.186, 'z', 24), steel);
    detail(cylGeo(0.112, 0.058, 0, 1.029, -2.208, 'z', 12), COL.carbon);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4;
      detail(cylGeo(0.043, 0.019, 0.18 * Math.cos(a), 1.029 + 0.18 * Math.sin(a), -2.21, 'z', 8), COL.grille);
    }
    pipe(0.567, 0.421, -2.098, 0.068);
  },
  // Classic Patriot Buck: chrome bumpers, wire wheels and a 1960s fastback.
  buck(P) {
    const W = 1.84, R = 0.37 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.82, z: WZ, rim: 0xd5d8de, spokes: 12 });
    P.exhaust = [[-0.882, 0.324, -0.822], [0.882, 0.324, -0.822]];
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, projector, plate, sidePipe } = patriotParts(P);
    const top = [[2.146, 0.428], [2.114, 0.774], [1.873, 0.854], [0.592, 0.886],
      [-0.511, 0.861], [-1.36, 0.994], [-2.107, 0.945], [-2.158, 0.445]];
    bodyShell(P, top, 0.326, WZ, R + 0.07, R, W - 0.1, 0.058);
    cabin(1.553, [[0.551, 0.859], [0.079, 1.354], [-0.543, 1.373],
      [-1.699, 0.989], [-1.649, 0.888]], [
      [[0.392, 0.963], [0.075, 1.298], [-0.51, 1.306], [-0.575, 0.966]],
      [[-0.642, 0.979], [-0.585, 1.296], [-1.17, 1.072], [-1.149, 1.048]]
    ], [0.49, 0.923, 0.098, 1.334, 1.372], [-0.61, 1.351, -1.537, 1.043, 1.246]);
    // Raised scoop, bright grille surround and wraparound bumpers.
    P.paint.push(shape([[1.572, 0.892], [1.569, 1.034], [1.337, 1.043],
      [0.67, 0.928], [0.726, 0.878]], 0.521, 0, 0.016));
    trim(COL.grille, 0.419, 0.068, 0.026, 0, 0.982, 1.589);
    trim(COL.chrome, 1.109, 0.294, 0.133, 0, 0.682, 2.15);
    trim(COL.grille, 1.054, 0.239, 0.055, 0, 0.682, 2.203);
    for (const y of [0.618, 0.681, 0.744]) bar(0x66636c, 1.002, 0.018, 0.018, 0, y, 2.232);
    crest(0.684, 2.247);
    for (const z of [-2.194, 2.187]) trim(COL.chrome, 1.85, 0.096, 0.19, 0, 0.448, z);
    plate(0.611, -2.239);
    detail(cylGeo(0.093, 0.047, 0, 0.834, -2.194, 'z', 20), COL.chrome);
    detail(cylGeo(0.079, 0.032, 0, 0.834, -2.213, 'z', 20), COL.carbon);
    for (const s of [-1, 1]) {
      projector(s * 0.699, 0.683, 2.188, 0.142);
      lamp(panel(0.137, 0.039, 0.024, s * 0.673, 0.449, 2.29), COL.amber);
      // Three slim red blades per side in one chrome bezel.
      trim(COL.chrome, 0.411, 0.281, 0.117, s * 0.622, 0.741, -2.161);
      trim(COL.carbon, 0.372, 0.242, 0.042, s * 0.622, 0.741, -2.211);
      for (const x of [0.505, 0.622, 0.739])
        lamp(panel(0.073, 0.196, 0.026, s * x, 0.741, -2.234), COL.red);
      sidePipe(s, 0.882, 0.324, -0.818);
      bar(COL.chrome, 0.025, 0.024, 1.487, s * 0.929, 0.419, 0);
      for (const z of [0.466, -0.639]) bar(COL.trim, 0.013, 0.439, 0.012, s * 0.928, 0.661, z);
      bar(COL.chrome, 0.02, 0.034, 0.158, s * 0.934, 0.824, -0.501);
      const stalk = boxGeo(0.176, 0.027, 0.043, s * 0.838, 0.988, 0.352);
      detail(stalk, COL.chrome);
      for (const [geo, colour] of [[cylGeo(0.072, 0.062, s * 0.899, 1.043, 0.352, 'z', 16), COL.chrome],
        [cylGeo(0.055, 0.025, s * 0.899, 1.043, 0.328, 'z', 16), COL.lens]]) { geo.mate = stalk; detail(geo, colour); }
    }
  },
  // Modern Patriot Eagle: broad shoulders, vented bonnet and round LED tails.
  eagle(P) {
    const W = 2.0, R = 0.38 * WHEEL_SIZE, WZ = 1.4;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x3a3742, spokes: 6 });
    P.exhaust = [[-0.16, 0.469, -2.377], [0.16, 0.469, -2.377]];
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, plate, pipe, mirror } = patriotParts(P);
    // Modern front-engine coupe. Broad shoulders rise above a kicked-up beltline.
    const top = [[2.206, 0.419], [2.203, 0.768], [2.012, 0.888], [0.687, 0.976],
      [0.08, 0.95], [-0.622, 0.918], [-1.24, 1.066], [-2.095, 1.088],
      [-2.246, 1.004], [-2.274, 0.529], [-2.177, 0.368]];
    bodyShell(P, top, 0.302, WZ, R + 0.068, R, W - 0.1, 0.055);
    cabin(1.655, [[0.632, 0.955], [-0.031, 1.372], [-0.292, 1.405],
      [-0.785, 1.399], [-1.738, 1.053], [-1.718, 0.968]], [
      [[0.44, 1.04], [-0.057, 1.318], [-0.626, 1.334], [-0.712, 1.038]],
      [[-0.787, 1.049], [-0.698, 1.33], [-1.302, 1.13]]
    ], [0.561, 1, -0.024, 1.368, 1.481], [-0.82, 1.387, -1.565, 1.116, 1.384]);
    P.paint.push(shape([[1.958, 0.927], [1.611, 1.05], [0.871, 1.089],
      [0.652, 1.008], [0.733, 0.938]], 0.814, 0, 0.025));
    detail(slabGeo(1.546, 1.053, 1.051, 1.079, 0.614, 0.028, 0.028), COL.grille);
    for (let i = 0; i < 3; i++) bar(COL.trim, 0.578, 0.024, 0.058, 0, 1.101 + i * 0.007, 1.452 - i * 0.129, 0.186);
    trim(COL.carbon, 1.814, 0.187, 0.167, 0, 0.742, 2.186);
    crest(0.74, 2.275);
    trim(COL.grille, 1.184, 0.208, 0.148, 0, 0.498, 2.186);
    for (const y of [0.442, 0.501, 0.559]) bar(COL.trim, 1.137, 0.015, 0.018, 0, y, 2.258);
    bar(COL.carbon, 1.986, 0.059, 0.317, 0, 0.315, 2.145);
    // Retain the Eagle's two large circular lamps and centre outlets.
    P.spoiler(() => { detail(shape([[-1.941, 1.11], [-2.223, 1.194], [-2.265, 1.151],
      [-2.194, 1.068]], 1.856, 0), COL.carbon); });
    trim(COL.carbon, 1.847, 0.347, 0.172, 0, 0.822, -2.256);
    plate(0.819, -2.353);
    trim(COL.grille, 1.747, 0.203, 0.269, 0, 0.416, -2.188);
    for (const s of [-1, 1]) {
      lamp(panel(0.426, 0.047, 0.027, s * 0.649, 0.782, 2.276), COL.lamp);
      lamp(boxGeo(0.051, 0.095, 0.026, s * 0.832, 0.741, 2.276), COL.lamp);
      trim(COL.grille, 0.235, 0.176, 0.138, s * 0.776, 0.503, 2.203);
      bar(0x636578, 0.186, 0.018, 0.015, s * 0.775, 0.495, 2.274);
      const x = s * 0.682;
      detail(cylGeo(0.16, 0.036, x, 0.826, -2.342, 'z', 24), 0x56535f);
      lamp(cylGeo(0.138, 0.025, x, 0.826, -2.356, 'z', 24), COL.red);
      detail(cylGeo(0.087, 0.026, x, 0.826, -2.365, 'z', 20), COL.grille);
      pipe(s * 0.16, 0.469, -2.37, 0.101);
      for (const dx of [0.34, 0.583, 0.808])
        detail(shape([[-2.032, 0.289], [-2.331, 0.465], [-2.369, 0.246]], 0.036, s * dx, 0), COL.trim);
      detail(shape([[0.908, 0.293], [0.794, 0.423], [-0.514, 0.416],
        [-0.913, 0.604], [-0.88, 0.295]], 0.078, s * 0.988), COL.carbon);
      detail(shape([[0.826, 0.843], [0.637, 0.806], [0.552, 0.499],
        [0.761, 0.554]], 0.021, s * 1.006, 0), COL.grille);
      for (const z of [0.451, -0.669]) bar(COL.trim, 0.014, 0.505, 0.013, s * 1.006, 0.689, z);
      bar(COL.chrome, 0.018, 0.026, 0.163, s * 1.01, 0.879, -0.531);
      mirror(s, 0.913, 1.095, 0.324);
    }
  },
  // Sand Lover Mesa: short rally hatch with a lamp pod and high hatch wing.
  rally(P) {
    const R = 0.416 * WHEEL_SIZE, WZ = 1.298;
    const { shape, soften, panel, spot, lamp, detail, trim, bar, pipe, skid, arches, mirror, wiper } = sandParts(P);
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.39, x: 0.897, z: WZ, rim: 0xf2efe6, spokes: 6, trail: true });
    P.exhaust = [[0.55, 0.372, -2.114]];
    bodyShell(P, [[2.027, 0.411], [2.007, 0.742], [1.862, 0.87], [0.747, 0.984],
      [-1.674, 1.041], [-1.947, 1.011], [-1.987, 0.453]], 0.326, WZ, R + 0.073, R, 1.825, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    arches(0.959, 0.069, 0.051);
    glazedCabin(P, [[0.841, 0.948], [0.174, 1.478], [-0.381, 1.542], [-1.408, 1.528], [-1.812, 1.034], [-1.805, 0.976]], 1.638, 0.046, 0.035,
      [[[0.647, 1.043], [0.152, 1.433], [-0.572, 1.467], [-0.572, 1.068]], [[-0.673, 1.071], [-0.673, 1.468], [-1.365, 1.449], [-1.635, 1.129]]],
      [[0.794, 0.986, 0.19, 1.465, 1.456], [-1.434, 1.497, -1.75, 1.11, 1.424]], soften);
    P.paint.push(shape([[0.063, 1.534], [0.051, 1.656], [-0.081, 1.668],
      [-0.514, 1.565]], 0.451, 0, 0.014));
    trim(COL.carbon, 0.378, 0.064, 0.026, 0, 1.611, 0.068);
    P.spoiler(() => { detail(shape([[-1.435, 1.657], [-1.587, 1.699], [-1.95, 1.743],
      [-1.943, 1.687], [-1.603, 1.643]], 1.693, 0), COL.carbon); });
    trim(COL.carbon, 1.172, 0.183, 0.227, 0, 0.961, 1.789);
    for (const x of [-0.432, -0.144, 0.144, 0.432]) spot(x, 1.01, 1.919, 0.126);
    trim(COL.grille, 0.974, 0.299, 0.121, 0, 0.608, 2.018);
    for (const y of [0.529, 0.604, 0.679]) bar(COL.lens, 0.877, 0.019, 0.015, 0, y, 2.081);
    skid(0.916, 0.382, 2.025);
    trim(COL.carbon, 1.794, 0.143, 0.218, 0, 0.387, -1.949);
    trim(COL.grille, 0.568, 0.177, 0.115, 0, 0.69, -2.004);
    bar(COL.plate, 0.468, 0.116, 0.026, 0, 0.694, -2.061);
    wiper(-1.757, 1.187, 0.686);
    bar(COL.carbon, 0.306, 0.041, 0.055, 0, 0.922, -2.012);
    pipe(0.55, 0.372, -2.106, 0.083);
    for (const s of [-1, 1]) {
      P.spoiler(() => { P.paint.push(shape([[-1.304, 1.55], [-1.482, 1.652], [-1.86, 1.708],
        [-1.753, 1.583], [-1.522, 1.414]], 0.067, s * 0.791)); });
      trim(COL.carbon, 0.358, 0.148, 0.131, s * 0.689, 0.726, 1.998);
      lamp(panel(0.298, 0.076, 0.023, s * 0.689, 0.729, 2.069), COL.lamp);
      trim(COL.carbon, 0.372, 0.2, 0.136, s * 0.68, 0.885, -1.992);
      lamp(panel(0.299, 0.059, 0.028, s * 0.68, 0.923, -2.063), COL.red);
      lamp(panel(0.123, 0.063, 0.028, s * 0.768, 0.851, -2.063), COL.red);
      bar(COL.chrome, 0.143, 0.038, 0.026, s * 0.598, 0.851, -2.063);
      for (const z of [WZ - 0.536, -WZ - 0.536])
        bar(0xab2732, 0.329, 0.334, 0.037, s * 0.806, 0.31, z);
      bar(COL.carbon, 0.087, 0.099, 1.624, s * 0.945, 0.335, 0);
      for (const z of [0.667, -0.62]) bar(COL.trim, 0.015, 0.556, 0.013, s * 0.963, 0.682, z);
      bar(COL.chrome, 0.02, 0.032, 0.151, s * 0.968, 0.904, -0.478);
      mirror(s, 0.9, 1.117, 0.518);
    }
  },
  // Retro Patriot Stallion: long bonnet, square headlights and a notchback roof.
  gt(P) {
    const W = 1.92, R = 0.38 * WHEEL_SIZE, WZ = 1.45;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.84, z: WZ, rim: 0x6f6c78, spokes: 7 });
    P.exhaust = [[-0.5, 0.36, -2.41], [-0.33, 0.36, -2.41], [0.33, 0.36, -2.41], [0.5, 0.36, -2.41]];
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, plate, pipe, mirror } = patriotParts(P);
    // Retro notchback with a long nose and ribbed quarter-window trim.
    const top = [[2.28, 0.4], [2.264, 0.728], [2.025, 0.823], [0.622, 0.905],
      [-0.522, 0.861], [-1.571, 0.946], [-2.201, 0.984], [-2.299, 0.852], [-2.26, 0.38]];
    bodyShell(P, top, 0.294, WZ, R + 0.07, R, W - 0.1, 0.05);
    cabin(1.566, [[0.27, 0.878], [-0.272, 1.365], [-1.133, 1.368],
      [-1.515, 0.953], [-1.485, 0.878]], [
      [[0.076, 0.952], [-0.279, 1.308], [-0.852, 1.311], [-0.852, 0.974]],
      [[-0.928, 0.98], [-0.928, 1.307], [-1.093, 1.305], [-1.341, 1.0]]
    ], [0.216, 0.927, -0.251, 1.346, 1.391], [-1.156, 1.343, -1.471, 1.001, 1.327]);
    P.paint.push(shape([[2.016, 0.85], [1.562, 0.969], [0.502, 1.021],
      [0.339, 0.932], [0.512, 0.896]], 0.649, 0, 0.023));
    trim(COL.carbon, 0.963, 0.302, 0.149, 0, 0.577, 2.259);
    for (const y of [0.498, 0.565, 0.632]) bar(0x625f6a, 0.871, 0.016, 0.024, 0, y, 2.331);
    crest(0.579, 2.349);
    bar(COL.carbon, 1.883, 0.051, 0.269, 0, 0.305, 2.199);
    P.spoiler(() => { detail(shape([[-1.935, 0.991], [-2.204, 1.086], [-2.267, 1.081],
      [-2.237, 0.987]], 1.728, 0, 0.012), COL.carbon); });
    // A full-width brake strip with upswept ends, above paired chrome tips.
    trim(COL.carbon, 1.799, 0.197, 0.135, 0, 0.769, -2.289);
    plate(0.541, -2.349);
    trim(COL.carbon, 1.799, 0.144, 0.243, 0, 0.329, -2.224);
    for (const s of [-1, 1]) {
      trim(COL.grille, 0.414, 0.154, 0.15, s * 0.697, 0.678, 2.244);
      for (const x of [0.579, 0.729])
        lamp(panel(0.131, 0.088, 0.027, s * x, 0.679, 2.324), COL.lamp);
      lamp(boxGeo(0.044, 0.089, 0.026, s * 0.844, 0.679, 2.324), COL.amber);
      trim(COL.grille, 0.278, 0.092, 0.13, s * 0.737, 0.446, 2.274);
      lamp(boxGeo(0.815, 0.052, 0.024, s * 0.407, 0.762, -2.359), COL.red);
      lamp(panel(0.093, 0.113, 0.024, s * 0.808, 0.786, -2.36), COL.red);
      for (const x of [0.33, 0.5]) pipe(s * x, 0.36, -2.404, 0.068);
      for (const x of [0.184, 0.657]) bar(COL.trim, 0.027, 0.145, 0.259, s * x, 0.313, -2.247);
      for (const z of [0.554, 0.681, 0.808])
        detail(shape([[z, 0.535], [z - 0.104, 0.79], [z - 0.029, 0.79],
          [z + 0.064, 0.535]], 0.021, s * 0.961, 0), COL.grille);
      detail(shape([[0.91, 0.281], [0.728, 0.389], [-0.684, 0.383],
        [-0.936, 0.481], [-0.919, 0.279]], 0.071, s * 0.953), COL.carbon);
      for (const z of [0.247, -0.848]) bar(COL.trim, 0.012, 0.499, 0.014, s * 0.961, 0.652, z);
      bar(COL.chrome, 0.016, 0.031, 0.137, s * 0.966, 0.82, -0.713);
      for (let k = 0; k < 3; k++) {
        const len = 0.344 - k * 0.065;
        bar(COL.trim, 0.024, 0.023, len, s * 0.794, 1.064 + k * 0.076, -0.92 - len / 2);
      }
      mirror(s, 0.866, 1.016, 0.046);
    }
  }
};
