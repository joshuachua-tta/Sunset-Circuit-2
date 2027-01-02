// Bow the corners in plan view, including the lamps and lower lip. Slice only
// triangles crossing the curved region. This runs once when building each model.
function roundBumpers(P, corner, radius) {
  const parts = [...P.paint, ...P.detail.map(d => d[0]), ...P.light.map(d => d[0])], inward = far => {
    const d = Math.max(0, far - corner), t = Math.min(0.41, 0.34 * d / radius);
    return t * (d - radius * t / 0.68);
  };
  // Lamps and exhausts slide in with the corner, keeping their shape.
  parts.forEach(geo => geo.computeBoundingBox());
  const lamps = new Set(lampGroups(P, parts).flatMap(({ geos }) => {
    const mid = geos.reduce((b, g) => b.union(g.boundingBox), new THREE.Box3()).getCenter(new THREE.Vector3()), inset = inward(Math.abs(mid.x) + Math.abs(mid.z));
    geos.forEach(geo => geo.translate(-Math.sign(mid.x) * inset, 0, -Math.sign(mid.z) * inset));
    return geos;
  }));
  for (const geo of parts) {
    if (lamps.has(geo)) { geo.computeBoundingBox(); continue; }
    // Cut 10 cm off the lower tail, tapering the underside back to the rear arch.
    if (geo.skin) {
      const pos = geo.attributes.position, floor = P.wells.floor;
      const arch = P.wells.wz + P.wells.r * ARCH_KZ;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i), rear = clamp((-pos.getZ(i) - arch) / 0.22, 0, 1);
        pos.setY(i, y + 0.10 * rear * clamp((floor + 0.17 - y) / 0.15, 0, 1));
      }
    }
    geo.computeBoundingBox();
    const b = geo.boundingBox, extent = k => Math.max(-b.min[k], b.max[k]);
    if (extent('x') + extent('z') <= corner) continue;
    const { position, normal } = (geo.index ? geo.toNonIndexed() : geo).attributes;
    const pos = [], nor = [];
    function emit([x, y, z, nx, ny, nz]) {
      const d = Math.max(0, Math.abs(x) + Math.abs(z) - corner);
      const t = Math.min(0.41, 0.34 * d / radius);
      const inset = t * (d - radius * t / 0.68);
      const sx = Math.sign(x), sz = Math.sign(z);
      pos.push(x - sx * inset, y, z - sz * inset);
      // Inverse transpose of the bend keeps highlights smooth across slices.
      const k = t * (sx * nx + sz * nz) / (1 - 2 * t);
      nx += sx * k; nz += sz * k;
      const length = Math.hypot(nx, ny, nz) || 1;
      nor.push(nx / length, ny / length, nz / length);
    }
    for (let i = 0; i < position.count; i += 3) {
      let faces = [[i, i + 1, i + 2].map(j => [position.getX(j), position.getY(j), position.getZ(j),
        normal.getX(j), normal.getY(j), normal.getZ(j)])];
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const distance = v => sx * v[0] + sz * v[2] - corner;
        if (faces.every(f => f.every(v => distance(v) <= 0))) continue;
        for (let step = 0; step <= 4; step++) {
          const cut = step * radius / 4;
          faces = faces.flatMap(face => {
            if (!face.some(v => distance(v) < cut) || !face.some(v => distance(v) > cut)) return [face];
            const low = [], high = [];
            let a = face[face.length - 1], da = distance(a) - cut;
            for (const v of face) {
              const dv = distance(v) - cut;
              if (dv * da < 0) {
                const point = a.map((value, j) => value + (v[j] - value) * da / (da - dv));
                low.push(point); high.push(point);
              }
              if (dv <= 0) low.push(v);
              if (dv >= 0) high.push(v);
              a = v; da = dv;
            }
            return [low, high];
          });
        }
      }
      for (const f of faces) for (let j = 2; j < f.length; j++) {
        emit(f[0]); emit(f[j - 1]); emit(f[j]);
      }
    }
    geo.setIndex(null);
    geo.deleteAttribute('uv');
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.computeBoundingBox();
  }
}

// The lip turns inward at the corners of the bumper and up the sides.
function chin(P, width, y, front, back, notch = 0) {
  const { shape, detail } = bodyParts(P);
  const half = [[0, front - notch], [width * .57, front], [width * .88, front - .02],
    [width, front - .112], [width, back], [width * .71, back + .047]];
  const lip = shape(half.concat(half.slice(1).reverse().map(([x,z]) => [-x,z])), .046, 0);
  detail(lip.rotateY(Math.PI / 2).rotateX(Math.PI / 2).translate(0, y, 0), COL.carbon);
}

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
  const logo = (geo, colour, to = P.detail, kind = 'logo') => { geo.logo = kind; to.push([geo, colour]); };                   // lies flat on the bodywork (flattenDrawings)
  const shape = (pts, width, x, bevel = 0.008) =>
    soften(profileGeo(roundCorners(pts, 0.035), width, bevel, x));
  function badge(y, z) {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const len = 0.15 - 0.04 * i;
      logo(boxGeo(len, 0.016, 0.015, s * (len / 2 + 0.008), y + 0.025 * (1 - i), z), 0xe4ae50);
    }
  }
  function pipe(x, y, z, r) {                        // an exhaust: the nitro flame finds its mouth by itself (P.tips)
    const tip = cylGeo(r, 0.23, x, y, z + 0.115, 'z', 16);
    P.tips.push({ geo: tip });
    detail(tip, COL.chrome);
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
  return { soften, roundCorners, panel, detail, lamp, trim, bar, logo, shape, badge, pipe, mirror, inlay, slat };
}

// Side pipes end just ahead of the back wheel, so their flames turn outwards (radians) to clear it.
const SIDE_FLAME = 0.7;
// Patriot coupes share a bevelled roof, inset brightwork and a three-bar crest.
function patriotParts(P) {
  const parts = bodyParts(P);
  const { soften, shape, bar, logo, detail, lamp, trim } = parts;
  function cabin(width, roof, windows, ...over) {
    P.paint.forEach(g => soften(g, true));
    glazedCabin(P, roof, width, 0.046, 0.035, windows, over, soften);
  }
  function crest(y, z) {
    for (const [x, colour] of [[-0.053, 0xca3635], [0, 0xf3eee0], [0.053, 0x426994]])
      logo(new THREE.BoxGeometry(0.041, 0.074, 0.016).rotateZ(-0.28).translate(x, y, z), colour);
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
    const tip = cylGeo(0.066, len, s * x, y, z + len / 2, 'z', 16);
    P.tips.push({ geo: tip, turn: -s * SIDE_FLAME });
    part(tip, COL.chrome);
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
  // pod: a spotlight of its own, which stays solid
  function spot(x, y, z, r, pod) {
    const part = (to, colour, ...args) => { const geo = cylGeo(...args, 'z', 16); geo.pod = pod; to(geo, colour); };
    part(detail, COL.carbon, r, 0.114, x, y, z);
    part(detail, steel, r * 0.87, 0.024, x, y, z + 0.054);
    part(lamp, COL.lamp, r * 0.716, 0.027, x, y, z + 0.061);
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

// Small enamel tricolour inset on the tail of each Tempo.
function tempoBadge(logo, y, z) {
  for (const [x, colour] of [[-0.052, 0x168354], [0, 0xf6f2de], [0.052, 0xe53731]])
    logo(boxGeo(0.049, 0.046, 0.016, x, y, z), colour);
}

// Volta (EV make) accents: cyan glow parts and cool white lamps
const EV_CYAN = 0x3ff2ff, EV_LAMP = 0xe6f7ff;
// Volta's lit V and inset number plate sit on the same planes as the lamps.
function voltaParts(P) {
  const parts = bodyParts(P);
  const { lamp, logo, trim, panel, soften, shape } = parts;
  function led(colour, ...args) { lamp(panel(...args), colour); }
  // the cyan slot nitro fires from, one flame at its middle
  function thruster(...args) { led(EV_CYAN, ...args); P.tips.push({ geo: P.light[P.light.length - 1][0] }); }
  function mark(y, z, tilt = 0) {
    for (const s of [-1, 1])
      logo(new THREE.BoxGeometry(0.026, 0.09, 0.018).rotateZ(-s * 0.57).translate(s * 0.024, 0, 0).rotateX(tilt).translate(0, y, z), EV_CYAN, P.light);
  }
  function plate(y, z) {
    trim(COL.carbon, 0.55, 0.164, 0.064, 0, y, z);
    trim(COL.plate, 0.46, 0.106, 0.018, 0, y, z - 0.038);
  }
  function cabin(width, roof, panes, ...over) {
    P.paint.forEach(g => soften(g, true));
    glazedCabin(P, roof, width, 0.05, 0.035, panes, over, soften);
  }
  return { ...parts, led, thruster, mark, plate, cabin };
}
const DESIGNS = {
  // ---- Volta (EV make, Joshua 12-13): closed or glossy-black noses, light bars, glass
  // roofs, cyan charge accents. No exhausts: nitro fires from a cyan thruster slot.
  // Volta Dyna (T1): an e-lorry (kei truck) after a student's brick-built model.
  // Joshua 12-13: cargo bed 20% shorter, body 10% taller.
  dyna(P) {
    P.doors = [[[.555,.981], [.55,.392], [.472,.346], [-.438,.346], [-.51,.43], [-.51,.99]]];
    const W = 1.9, R = 0.402 * WHEEL_SIZE, WZ = 1.12;
    const F = z => z - 0.16, B = z => -0.56 + (z + 0.4) * 0.805, H = y => y * 1.1;   // front shift, bed squeeze, height
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.898, z: WZ, rim: 0xb8bcc4, spokes: 5, rearIn: 0.05 });
    // bed (Joshua 12-13): open on top, but the walls and tailgate are solid and sit flush with the body
    // sides and tail. They are part of the body itself, so no gap or tyre can show through them (12-24).
    const b0 = F(-0.42), b1 = B(-2.04), top1 = H(0.74) + 0.3, tail = b1 - 0.05, gate = top1 - 0.052, crisp = 0.02;
    const top = [[F(2.02), H(0.36)], [F(2.04), H(0.6)], [F(1.9), H(0.78)], [F(1.5), H(0.88)], [F(1.2), H(0.9)], [F(-0.4), H(0.9)], [F(-0.42), H(0.74)],
      [b1 + 0.12, H(0.74)], [b1 + 0.1, H(0.74)], [b1 + 0.1, H(0.74) + crisp], [b1 + 0.1, gate - crisp], [b1 + 0.1, gate], [b1 + 0.1 - crisp, gate], [b1 + crisp, gate], [b1, gate], [b1, gate - crisp], [b1, H(0.36)]];
    P.wings = [[[-0.53, 0.8], [-0.53, top1 - crisp], [-0.53, top1], [-0.53 - crisp, top1], [b1 + 0.02, top1], [b1 + 0.018, top1], [b1 + 0.018, top1 - 0.1]]];
    P.wingX = 0.76; P.edge = 0.05;
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    const { cabin, mirror, trim, led, thruster, plate, mark, bar } = voltaParts(P);
    cabin(1.76, [[1.06, 0.94], [0.8, 1.58], [0.62, 1.71], [-0.4, 1.71], [-0.5, 1.62], [-0.5, 0.94]],
      [[[0.92, 1.065], [0.722, 1.56], [0.17, 1.585], [0.17, 1.065]],
       [[0.105, 1.065], [0.105, 1.585], [-0.375, 1.585], [-0.375, 1.065]]],
      [1.011, 1.06, 0.815, 1.545, 1.55], [-0.5, 1.59, -0.5001, 1.16, 1.39]);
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
      bar(COL.carbon, 0.028, 0.04, 0.165, s * 0.9, 0.918, -0.25);
      bar(COL.carbon, 0.108, 0.1, 1.22, s * 0.917, 0.307, 0);
      trim(COL.grille, 0.416, 0.24, 0.083, s * 0.626, 0.672, 1.91);
      for (const dx of [-.104, 0, .104]) led(EV_LAMP, .081, .077, .022, s * (.626 + dx), .676, 1.966);
      led(EV_LAMP, .331, .027, .022, s * .626, .757, 1.966);
      bar(EV_CYAN, .018, .022, 1.09, s * .966, .311, 0);
      led(COL.amber, 0.165, 0.024, 0.022, s * 0.7, 0.59, 1.966);
    }
    trim(COL.trim, 0.39, 0.075, 0.045, 0, 0.987, tail);
    plate(0.732, tail);
    trim(COL.carbon, 1.84, 0.2, 0.135, 0, 0.417, tail);
    thruster(0.52, 0.03, 0.02, 0, 0.417, tail - 0.074);
    for (const s of [-1, 1]) for (const z of [-WZ, WZ])
      P.detail.push([archFlare(P, s, z, .057, .933), COL.carbon]);
    trim(COL.carbon, 1.83, 0.19, 0.155, 0, 0.413, 1.887);
    trim(COL.trim, 0.85, 0.16, 0.066, 0, 0.68, 1.899);
    mark(0.68, 1.943);
  },
  // Volta Watta (T2): a cute, retro-modern electric city hatch. Short and upright,
  // round lamps set in a glossy black face, glossy black tail with round lamps
  watta(P) {
    P.doors = [[[.613,.912], [.63,.539], [.581,.368], [.529,.354], [-.57,.354], [-.69,.57], [-.868,.847], [-.884,.959]], [[-.225,.354], [-.225,.978]]];
    const W = 1.88, R = 0.406 * WHEEL_SIZE, WZ = 1.18;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.838, z: WZ, rim: 0x3a3d44, spokes: 8 });
    const top = [[1.84, 0.36], [1.86, 0.7], [1.72, 0.84], [1.2, 0.88], [0.95, 0.9], [-1.6, 0.94], [-1.82, 0.9], [-1.84, 0.36]];
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.06);
    const { cabin, mirror, trim, led, thruster, plate, mark, bar, detail, lamp, shape } = voltaParts(P);
    cabin(1.68, [[1, 0.872], [0.42, 1.418], [0.24, 1.477], [-1.03, 1.477], [-1.32, 1.405], [-1.687, 0.92]],
      [[[0.807, 0.983], [0.408, 1.345], [0.226, 1.398], [-0.193, 1.398], [-0.193, 0.993]],
       [[-0.254, 0.993], [-0.254, 1.398], [-1, 1.398], [-1.217, 1.33], [-1.433, 1.01]]],
      [0.917, 0.95, 0.44, 1.4, 1.473], [-1.343, 1.375, -1.63, 0.996, 1.45]);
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
      for (const z of [-0.686, -0.047]) bar(COL.chrome, 0.021, 0.033, 0.138, s * 0.895, 0.859, z);
    }
    for (const d of [-1, 1]) {
      const y = d > 0 ? 0.655 : 0.727;
      trim(0x162034, 1.612, 0.355, 0.141, 0, y, d * 1.852);
      mark(y, d * 1.929);
      trim(COL.carbon, 1.66, 0.13, 0.165, 0, 0.339, d * 1.828);
    }
    for (const s of [-1, 1]) {
      detail(shape([[.771,.297],[.497,.388],[-.395,.378],[-.739,.454],[-.729,.29]],.047,s*.899), COL.carbon);
      bar(COL.chrome, .021, .024, 1.097, s * .93, .346, 0);
    }
    plate(0.474, -1.902);
    thruster(0.456, 0.028, 0.026, 0, 0.337, -1.927);
  },
  // Volta Ampera: compact electric sports coupe with a continuous roof arch.
  ampera(P) {
    P.doors = [[[.626,.835], [.666,.607], [.613,.354], [.529,.308], [-.417,.367], [-.483,.412], [-.525,.677], [-.497,.864]]];
    const R = 0.375 * WHEEL_SIZE, WZ = 1.234;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.85, z: WZ, rim: 0xaab4c4, spokes: 5 });
    const top = [[1.94, 0.32], [2, 0.51], [1.947, 0.655], [1.74, 0.766], [1.24, 0.814],
      [0.79, 0.822], [-0.36, 0.825], [-1.16, 0.908], [-1.56, 0.928], [-1.862, 0.865],
      [-1.968, 0.715], [-1.965, 0.474], [-1.884, 0.31]];
    bodyShell(P, top, 0.31, WZ, R + 0.069, R, 1.802, 0.072);
    const { cabin, shape, trim, led, thruster, plate, mark, bar, detail, mirror, panel, lamp, soften, roundCorners } = voltaParts(P);
    cabin(1.582, [[0.987, 0.815], [0.27, 1.28], [0.14, 1.318], [-0.131, 1.352],
      [-0.435, 1.336], [-0.673, 1.272], [-1.553, 0.913]],
      [[[0.799, 0.902], [0.296, 1.211], [0.121, 1.273], [-0.138, 1.302], [-0.42, 1.281],
        [-0.577, 1.237], [-0.488, 0.931]],
       [[-0.538, 0.934], [-0.625, 1.213], [-1.084, 1.002]]],
      [0.865, 0.894, 0.275, 1.277, 1.419], [-0.694, 1.264, -1.409, 0.972, 1.307]);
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
      bar(COL.chrome, 0.02, 0.032, 0.147, s * 0.906, 0.805, -0.364);
      detail(shape([[0.726, 0.287], [0.48, 0.338], [-0.708, 0.413], [-0.664, 0.277]],
        0.049, s * 0.905), COL.carbon);
      const x = s * 0.612;
      trim(COL.grille, .119, .128, .097, s * .729, .439, 2.022, -.26);
      led(EV_LAMP, .032, .089, .023, s * .736, .453, 2.074, -.26);
      trim(0x142034, 0.463, 0.181, 0.119, x, 0.675, 1.974, -0.519);
      lamp(panel(0.355, 0.043, 0.023, x, 0.739, 2.023, -0.519), EV_LAMP);
      for (const dx of [0.03, 0.133])
        lamp(cylGeo(0.036, 0.035, x + s * dx, 0.678, 2.053, 'z', 14), EV_LAMP);
      trim(0x35131f, 0.506, 0.164, 0.112, x, 0.738, -1.995, 0.25);
      led(COL.red, 0.423, 0.084, 0.025, x, 0.744, -2.066, 0.25);
      trim(0x53131d, 0.318, 0.032, 0.019, x, 0.744, -2.091, 0.25);
    }
    chin(P, .889, .241, 2.082, 1.699, .016);
    mark(0.617, 2.058);
    trim(COL.carbon, 1.164, 0.121, 0.104, 0, 0.416, 2.017);
    trim(COL.trim, 0.873, 0.03, 0.022, 0, 0.415, 2.081);
    mark(0.742, -2.038);
    plate(0.522, -2.044);
    trim(COL.carbon, 1.423, 0.141, 0.192, 0, 0.334, -1.942);
    thruster(0.455, 0.03, 0.02, 0, 0.339, -2.046);
  },
  // Volta Omega (T4): electric hypercar. A very low centre body between separate front
  // fender pods and tall rear haunch pods, a wide glazed cockpit,
  // and venturi tunnels through each rear pod, framed in red light at the back
  omega(P) {
    const W = 2.0, R = 0.414 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.37, x: 0.924, z: WZ, rim: 0x1c1e24, spokes: 14 });
    const top = [[2.24, 0.3], [2.22, 0.4], [1.8, 0.48], [1.1, 0.58], [0.7, 0.62], [-0.8, 0.7], [-1.8, 0.74], [-2.2, 0.72], [-2.24, 0.5], [-2.18, 0.3]];
    P.wings = [[[2.15, 0.43], [1.91, 0.668], [1.62, 0.835], [1.24, 0.85], [0.66, 0.6]],
      [[-0.3, 0.5], [-0.7, 0.885], [-1.285, 1.01], [-1.893, 1.064], [-2.2, 1.005], [-2.262, 0.93], [-2.285, 0.7], [-2.18, 0.45]]];
    P.wingX = 0.51; P.edge = 0.02;
    bodyShell(P, top, 0.26, WZ, R + 0.06, R, W - 0.1, 0.06);
    for (const [part] of P.detail) part.fine = true;      // the wheel wells bend exactly with the fenders
    P.wells.room = 0.1;
    const { cabin, shape, trim, led, thruster, plate, mark, bar, detail, mirror, soften, lamp } = voltaParts(P);
    cabin(1.491, [[1.235, 0.57], [0.36, 1.133], [0.17, 1.187], [-0.394, 1.187], [-1.552, 0.763], [-1.64, 0.671]],
      [[[0.735, 0.775], [0.32, 1.079], [0.131, 1.124], [-0.365, 1.124], [-0.63, 0.966], [-0.395, 0.824]]],
      [0.932, 0.765, 0.38, 1.12, 1.292], [-0.456, 1.164, -1.313, 0.85, 0.87], [0.168, 1.187, -0.392, 1.187, 1.245]);
    for (const s of [-1, 1]) {
      const x = s * 0.722, lx = s * 0.727;
      // Raised wheel shoulders framing the canopy and a recessed tunnel in each tail pod: the wings above,
      // standing out from the body side round each arch.
      // Each one runs on down the side of the bumper to the floor in one piece, so no dent shows between them (Joshua 01-02).
      // Their outline is the body's own, so the two meet without a crease.
      const nose = P.side.filter(p => p[0] > 1), tail = P.side.filter(p => p[0] < -1), floor = P.side[0][1];
      for (const pod of [nose.concat(P.wings[0].filter(p => p[0] <= 1), [[WZ, 0.6], [WZ, floor]]),
        P.wings[1].filter(p => p[0] >= -1).concat(tail, [[-WZ, floor], [-0.8, floor]])]) {
        const side = soften(sidePanel(overArch(P, pod), s, P.sideX - 0.02, 0.985), true);
        side.fine = true;
        P.paint.push(side);
      }
      // a dark lining inside each arch, so no gap shows above the tyre
      for (const z of [-WZ, WZ]) {
        const lining = archFlare(P, s, z, 0.025, 0.965, 0.85);
        lining.fine = true;
        P.detail.push([lining, COL.grille]);
      }
      mirror(s, 0.832, 0.82, 0.798);
      // A thin return along the inside of the intake.
      detail(shape([[-.335,.453],[-.89,.737],[-.85,.641],[-.6,.502]], .033, s*1.001), COL.trim);
      detail(shape([[0.555, 0.34], [-0.544, 0.618], [-0.915, 0.782], [-0.945, 0.74], [-0.817, 0.348]], 0.067, s * 0.964), COL.grille);
      for (const [geo] of P.detail.slice(-2)) geo.fine = true;
      bar(COL.carbon, 0.092, 0.09, 1.737, s * 0.956, 0.284, 0);
      bar(EV_CYAN, 0.012, 0.024, 1.555, s * 1.003, 0.294, 0);
      trim(COL.carbon, 0.42, 0.456, 0.139, x, 0.683, -2.279);
      P.detail[P.detail.length - 1][0].solid = true;
      trim(COL.grille, 0.284, 0.289, 0.038, x, 0.683, -2.353);
      for (const d of [-1, 1]) {
        led(COL.red, 0.324, 0.033, 0.018, x, 0.683 + d * 0.176, -2.363);
        led(COL.red, 0.033, 0.35, 0.018, x + d * 0.158, 0.683, -2.363);
      }
      thruster(0.174, 0.023, 0.02, x, 0.682, -2.386);
      detail(slabGeo(2.122, 0.425, 1.897, 0.636, 0.35, 0.026, 0.038, lx), COL.carbon);
      for (const k of [0, 0.084])
        lamp(slabGeo(2.075 - k, 0.469 + k * 0.94, 2.042 - k, 0.5 + k * 0.94, 0.278 - k, 0.022, 0.063, lx), EV_LAMP);
    }
    trim(COL.trim, 0.91, 0.105, 0.067, 0, 0.342, 2.282);
    mark(P.deck(2.21) + 0.006, 2.212, -1.08);                           // lies on the slope of the nose
    trim(COL.carbon, 1.84, 0.152, 0.35, 0, 0.312, -2.143);
    for (const x of [-0.65, -0.398, 0.398, 0.65]) bar(COL.trim, 0.033, 0.184, 0.422, x, 0.284, -2.125);
    plate(0.536, -2.295);
    trim(COL.trim, 1.09, 0.082, 0.154, 0, 0.731, -2.218);
    led(COL.red, 1.066, 0.028, 0.02, 0, 0.732, -2.315);
  },
  // ---- Tier 4 (Joshua 12-04): one flagship per make
  // Shinobi Raijin: time-attack coupe. Bolt-on arch flares, swan-neck wing on
  // tall end plates, front canards, big splitter, slit lamps
  raijin(P) {
    P.doors = [[[.52,.858], [.547,.58], [.495,.367], [-.361,.348], [-.46,.415], [-.46,.883]]];
    const W = 1.92, R = 0.414 * WHEEL_SIZE, WZ = 1.36;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.872, z: WZ, rim: 0xb08d57, spokes: 6 });
    const top = [[2.15, 0.38], [2.13, 0.58], [1.95, 0.67], [1.05, 0.765], [0.78, 0.782], [0.35, 0.852], [-1.3, 0.9], [-1.95, 0.95], [-2.15, 0.9], [-2.17, 0.5], [-2.1, 0.36]];
    const { soften, roundCorners, panel, detail, lamp, trim, bar, shape, badge, pipe, mirror, inlay, slat } = bodyParts(P);
    P.archSkin = 0.085;
    bodyShell(P, top, 0.3, WZ, R + 0.07, R, W - 0.1, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    glazedCabin(P, [[0.8, 0.84], [0.094, 1.255], [-0.72, 1.26], [-1.5, 0.92], [-1.5, 0.84]], 1.46, 0.04, 0.082,
      [[[0.58, 0.92], [0.12, 1.19], [-0.28, 1.2], [-0.28, 0.92]], [[-0.4, 0.94], [-0.4, 1.2], [-0.72, 1.21], [-1.22, 0.99]]],
      [[0.795, 0.86, 0.11, 1.275, 1.3], [-0.78, 1.28, -1.47, 0.95, 1.24]], soften);
    // Paired aero fences along the rear glass are fixed to the hatch.
    for (const s of [-1, 1]) {
      detail(shape([[-0.742, 1.273], [-1.435, 1.152], [-1.548, 0.927], [-1.352, 0.942]], 0.045, s * 0.643), COL.carbon);
    }
    P.spoiler(() => { detail(shape([[-1.71, 1.409], [-1.82, 1.455], [-2.255, 1.492], [-2.31, 1.54],
      [-2.32, 1.45], [-1.86, 1.382]], 2.012, 0), COL.carbon);
      bar(0x676375, 1.93, 0.015, 0.021, 0, 1.485, -2.316); });
    chin(P, 1.016, .262, 2.29, 1.87, .045);
    trim(COL.grille, 1.07, 0.21, 0.127, 0, 0.439, 2.153);
    for (const y of [0.39, 0.432, 0.474]) bar(0x545161, 0.97, 0.016, 0.015, 0, y, 2.228);
    for (const s of [-1, 1]) {
      for (const z of [WZ, -WZ]) {
        P.paint.push(soften(archFlare(P, s, z, 0.045, 0.935), true));
        flareBolts(P, s, z, 0.045, 0.935, COL.trim);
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
      for (const x of [0.433, 0.59, 0.747]) lamp(panel(0.137, 0.088, 0.03, s * x, 0.698, 2.094, -1.19), COL.lamp);
      trim(COL.carbon, 0.268, 0.182, 0.128, s * 0.744, 0.427, 2.151);
      for (const y of [0.388, 0.453]) bar(COL.lens, 0.238, 0.019, 0.035, s * 0.744, y, 2.217);
      for (const y of [0.49, 0.584]) bar(COL.carbon, 0.19, 0.027, 0.35, s * 0.845, y, 2.021, 0.28);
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
    const W = 1.98, R = 0.415 * WHEEL_SIZE, WZ = 1.4;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.885, z: WZ, rim: 0x26232c, spokes: 10 });
    const { soften, detail, lamp, trim, bar, logo, shape, pipe, mirror, slat } = bodyParts(P);
    // Forward cockpit with a long glass spine, paired fins and one continuous wing.
    const top = [[2.2, 0.32], [2.18, 0.493], [1.8, 0.607], [1.0, 0.767], [0.5, 0.747],
      [-0.53, 0.719], [-1.71, 0.884], [-2.15, 0.818], [-2.2, 0.58], [-2.15, 0.32]];
    P.wingX = 0.595;
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.06);
    P.paint.forEach(geo => soften(geo, true));
    P.flatCabin = [1, 0.74];
    glazedCabin(P, [[1.3, 0.76], [0.5, 1.16], [0.3, 1.172], [-0.12, 1.145], [-0.72, 0.8], [-0.7, 0.72]], 1.5, 0.03, 0.05,
      [[[0.98, 0.855], [0.54, 1.088], [0.24, 1.118], [0.1, 1.112], [0.1, 0.855]], [[0.03, 0.855], [0.03, 1.108], [-0.11, 1.1], [-0.535, 0.855]]],
      [[1.165, 0.838, 0.515, 1.165, 1.36]], soften);
    glazedCabin(P, [[0.1, 1.08], [0, 1.13], [-1.5, 0.82], [-1.5, 0.76]], 1.04, 0.03, 0.03, [], [[-0.32, 1.094, -1.45, 0.85, 0.9]], soften);
    chin(P, .981, .216, 2.274, 1.956, .038);
    trim(COL.grille, 0.719, 0.141, 0.166, 0, 0.411, 2.168);
    trim(COL.carbon, 1.82, 0.368, 0.147, 0, 0.609, -2.201);
    tempoBadge(logo, 0.747, -2.279);
    trim(COL.grille, 1.689, 0.138, 0.29, 0, 0.312, -2.129);
    P.spoiler(() => { detail(shape([[-1.713, 1.162], [-1.852, 1.208], [-2.207, 1.242],
        [-2.183, 1.18], [-1.853, 1.15]], 1.919, 0), COL.carbon); });
    trim(COL.carbon, 0.46, 0.15, 0.1, 0, 0.376, -2.252);
    bar(COL.plate, 0.376, 0.092, 0.024, 0, 0.376, -2.302);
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
        lamp(boxGeo(len, 0.037, 0.026, s * (0.848 - len / 2), y, -2.288), COL.red);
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
      mirror(s, 0.742, 0.931, 0.79);
    }
  },
  // Sand Lover Scorpion: full-length SUV with a roof basket and high air intake.
  scorpion(P) {
    P.doors = [[[.765,1.194], [.765,.583], [.7,.535], [-.695,.535], [-.83,.891], [-1.245,1.066], [-1.245,1.208]], [[-.417,.535], [-.417,1.2]]];
    const R = 0.492 * WHEEL_SIZE, WZ = 1.421;
    const { shape, soften, panel, lamp, detail, trim, bar, pipe, skid, arches, mirror, tube, steel, wiper } = sandParts(P);
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.41, x: 0.882, z: WZ, rim: 0x797e89, spokes: 6, trail: true });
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
    arches(0.945, 0.082, 0.069);
    // Armoured sill and bright tread blocks along the running boards.
    for (const s of [-1, 1]) {
      for (const z of [WZ, -WZ]) flareBolts(P, s, z, .069, .933, steel);
      for (let i = -3; i <= 3; i++) bar(COL.carbon, .062, .029, .051, s * 1.03, .493, i * .206);
    }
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
    trim(COL.carbon, 1.86, 0.211, 0.234, 0, 0.627, 2.152);
    skid(1.129, 0.496, 2.24);
    wiper(-2.148, 1.345, 0.416);
    P.spoiler(() => { bar(0x9e2431, 0.612, 0.036, 0.022, 0, 1.842, -2.117); });
    trim(COL.carbon, 1.84, 0.195, 0.218, 0, 0.552, -2.148);
    trim(steel, 1.096, 0.114, 0.078, 0, 0.532, -2.243);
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
      for (const z of [-0.243, -1.072]) bar(COL.chrome, 0.021, 0.039, 0.172, s * 1.005, 1.149, z);
      mirror(s, 1.044, 1.356, 0.571);
    }
  },
  // Rocket: cab-forward endurance racer with a low nose and long engine cover.
  rocket(P) {
    P.doors = [[[.707,.696], [.717,.488], [.616,.338], [-.244,.346], [-.306,.424], [-.306,.75]]];
    const R = 0.385 * WHEEL_SIZE, WZ = 1.345;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.385, x: 0.89, z: WZ, rim: 0x94939e, spokes: 8 });
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, plate, pipe, mirror, inlay, slat, projector } = patriotParts(P);
    P.wingX = 0.59;
    P.wings = [[[2.102, 0.392], [1.736, 0.756], [1.385, 0.832], [0.981, 0.7], [0.229, 0.589]],
      [[-0.376, 0.647], [-0.894, 0.908], [-1.379, 1.021], [-1.898, 0.979], [-2.124, 0.867]]];
    bodyShell(P, [[2.113, 0.315], [1.997, 0.522], [1.449, 0.606], [0.885, 0.733], [-0.517, 0.727],
      [-0.962, 0.833], [-2.119, 0.891], [-2.128, 0.679], [-2.096, 0.332]], 0.226, WZ, R + 0.065, R, 1.922, 0.047);
    cabin(1.49, [[1.181, 0.659], [0.355, 1.115], [0.21, 1.127], [-0.468, 1.115],
      [-0.897, 0.804], [-0.892, 0.712]], [
      [[0.916, 0.774], [0.348, 1.039], [-0.411, 1.049], [-0.529, 0.786]]
    ], [1.02, 0.748, 0.365, 1.11, 1.356], [-0.506, 1.088, -0.84, 0.845, 1.022]);
    trim(COL.grille, 1.161, 0.201, 0.186, 0, 0.383, 2.085);
    chin(P, .973, .178, 2.21, 1.895, .029);
    trim(COL.grille, 1.803, 0.322, 0.153, 0, 0.656, -2.112);
    trim(COL.carbon, 1.735, 0.153, 0.224, 0, 0.321, -2.095);
    plate(0.629, -2.207);
    crest(0.827, -2.177);
    P.spoiler(() => detail(shape([[-1.978, 0.872], [-2.184, 0.978], [-2.153, 0.854]], 1.765, 0), COL.trim));
    for (const s of [-1, 1]) {
      P.paint.push(shape([[-0.383, 1.097], [-0.544, 1.122], [-1.698, 0.934], [-1.315, 0.791], [-0.422, 0.724]], 0.128, s * 0.661));
      inlay(COL.grille, -0.962, -1.886, 0.356, s * 0.352);
      for (let k = 0; k < 7; k++) slat(COL.trim, 0.367, 0.028, 0.067, s * 0.352, -1.03 - k * 0.13, 0.027, 0.19);
      inlay(COL.grille, 1.826, 1.254, 0.268, s * 0.364, 0.016);
      trim(COL.lens, 0.28, 0.383, 0.088, s * 0.75, 0.601, 1.918, -0.89);
      for (const x of [0.69, 0.81]) lamp(panel(0.08, 0.209, 0.023, s * x, 0.646, 1.954, -0.89), COL.lamp);
      for (let k = 0; k < 3; k++) bar(COL.lens, .031, .021, .273, s * .985, .51 + k * .087, -.578);
      projector(s * 0.748, 0.36, 2.15, 0.077);
      detail(cylGeo(0.138, 0.103, s * 0.689, 0.67, -2.166, 'z', 24), COL.chrome);
      lamp(cylGeo(0.12, 0.027, s * 0.689, 0.67, -2.222, 'z', 24), COL.red);
      detail(cylGeo(0.053, 0.02, s * 0.689, 0.67, -2.232, 'z', 16), COL.lens);
      pipe(s * 0.119, 0.371, -2.229, 0.092);
      for (const x of [0.326, 0.608]) bar(COL.trim, 0.032, 0.148, 0.288, s * x, 0.259, -2.102);
      detail(shape([[-0.355, 0.724], [-0.831, 0.861], [-0.758, 0.417], [-0.396, 0.393]], 0.035, s * 0.978), COL.grille);
      P.paint.push(shape([[-0.678, 0.375], [-0.807, 0.88], [-0.961, 0.901], [-0.828, 0.341]], 0.096, s * 0.954));
      bar(COL.trim, 0.057, 0.08, 1.743, s * 0.974, 0.289, 0);
      mirror(s, 0.877, 0.819, 0.621);
    }
  },
  // Pegasus. Loft the paint from nose to tail. Each station has independent
  // deck, shoulder and sill heights so the wings rise either side of the bonnet.
  drifter(P) {
    const R = .401 * WHEEL_SIZE, axle = 1.365, arch = R + .061;
    P.wheel = wheelSpec({ r: R, w: .35, x: .862, z: axle, rim: 0xd9a441, spokes: 5 });
    const { soften, panel, detail, lamp, trim, bar, shape, pipe, mirror } = bodyParts(P);
    const skin = skinMaker();
    // z, half width, centre height, outer ridge height, floor
    const sections = [
      [-2.15,.839,.889,.879,.264], [-2.13,.882,.915,.908,.233],
      [-2.04,.922,.929,.934,.204], [-1.82,.95,.928,.957,.19],
      [-1.45,.963,.909,.97,.178], [-1.16,.96,.891,.946,.171],
      [-.92,.955,.867,.905,.169], [-.62,.945,.843,.857,.167],
      [-.29,.935,.818,.812,.165], [.13,.931,.799,.789,.165],
      [.63,.934,.778,.79,.165], [.92,.941,.761,.775,.165],
      [1.24,.95,.72,.886,.165], [1.43,.95,.681,.884,.165],
      [1.62,.938,.632,.833,.165], [1.81,.923,.582,.739,.165],
      [2,.903,.534,.611,.165], [2.105,.865,.512,.54,.165],
      [2.15,.796,.49,.49,.18]
    ];
    const section = z => {
      let k = 1;
      while (k < sections.length - 1 && sections[k][0] < z) k++;
      const a = sections[k-1], b = sections[k];
      return a.map((v,i) => lerp(v, b[i], clamp((z-a[0])/(b[0]-a[0]),0,1)));
    };
    P.deck = z => section(z)[2];
    // Sample round openings by angle to keep triangles small at the vertical ends.
    const stations = sections.map(r => r[0]).concat([-.865,-.83,-.77,-.66,-.52,-.4,-.35,-.12,.38,.77]);
    for (const centre of [-axle, axle]) for (let n=0; n<=20; n++)
      stations.push(centre + arch * ARCH_KZ * Math.cos(Math.PI*n/20));
    for (const centre of [-axle, axle]) for (const side of [-1,1])
      stations.push(centre + side * (arch * ARCH_KZ + .012));
    stations.sort((a,b) => a-b);
    for (const s of [-1,1]) {
      let prev;
      for (const z of stations) {
        const [,w,h,r,floor] = section(z);
        const dz = (Math.abs(z)-axle)/ARCH_KZ;
        const well = Math.abs(dz) <= arch + 1e-6;
        const lip = well ? R + Math.sqrt(Math.max(0, arch*arch-dz*dz)) : floor;
        const at = (x,y) => [s*x,y,z];
        const bulge = Math.max(0,r-h);
        const crest = r-.055;
        const flank = t => lerp(lip,crest,t);
        // The door crease rises into a recessed, tapered intake behind the door.
        const scoop = z >= -.865 && z <= -.35;
        const u = clamp((-z-.35)/.515,0,1);
        const bottom = scoop ? .337 + .067*u + .238*smooth01((u-.69)/.38) : flank(.27);
        const top = scoop ? .353 + .449*u - .04*smooth01((u-.91)/.09) : flank(.65);
        const recess = scoop ? .115 * Math.sin(Math.PI*u) : 0;
        // Cross-section runs from the centre of the deck over the shoulder,
        // down the door to the arch lip, then back underneath to the centre.
        const ring = [
          at(0,h), at(.36,h-.004), at(.46,h-.005+.12*bulge),
          at(.61,Math.max(lip+.024,h-.005+.54*bulge)),
          at(Math.max(.625,w-.213),lerp(h,r,.85)), at(w-.13,r),
          at(w-.085,r-.007), at(w-.05,r-.023), at(w-.03,crest),
          // the side widens very slightly in one smooth curve down to the sill (Joshua 01-02)
          at(w-.018,lerp(crest,top,.38)), at(w-.008,top),
          at(w-.005-recess,lerp(top,bottom,.16)), at(w+.002-recess,lerp(top,bottom,.84)),
          at(w+.004,bottom), at(w+.005,flank(.105)), at(w+.003,lip+.012),
          at(w-.026,lip), at(.61,lip), at(.61,floor), at(0,floor)
        ];
        if (prev) {
          for (let k=0; k<ring.length-1; k++) {
            const intake = scoop && prev.scoop && k >= 10 && k <= 12;
            const kind = k >= 16 || intake ? 'dark' : 'paint';
            const ref = k < 6 ? [0,1,0] : k >= 15 && k !== 17 ? [0,-1,0] : [s,0,0];
            skin.quad(kind,prev.ring[k],ring[k],ring[k+1],prev.ring[k+1],ref);
          }
        }
        if (z === -2.15 || z === 2.15) {
          const face = ring.slice(0,-3).concat([ring[ring.length-1]]);
          skin.face(face.map(([x,y])=>[x,y]),[],(x,y)=>[x,y,z],[0,0,z]);
        }
        prev = {ring,scoop};
      }
    }
    skin.done(P);
    soften(P.paint[0]);
    glazedCabin(P, [[1.15,.676],[.285,1.17],[.164,1.182],[-.325,1.178],
      [-.493,1.148],[-1.645,.803],[-1.61,.74]],1.53,.051,.06,
      [[[.881,.815],[.286,1.115],[.167,1.137],[-.318,1.137],[-.402,.845]],
       [[-.448,.85],[-.374,1.128],[-.533,1.102],[-1.126,.915]]],
      [[.96,.785,.292,1.168,1.388],[-.536,1.137,-1.322,.9,1.16]],soften);

    // Trim the buried feet only. Splitting the whole cabin at the wheel
    // wells would add seams across the curved glass.
    P.wells = { wz: axle, R, r: arch, floor: .165, zones: [
      { x: .61, lines: [-axle,axle].map(c => archLine(c,R,arch+.006,R)) }
    ] };
    function clearWells(g) {
      const pos = outsideWells(P, Array.from(g.attributes.position.array));
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      g.deleteAttribute('normal'); g.computeVertexNormals();
      soften(g);
      return g;
    }
    clearWells(P.shell[1]);

    // Profiled fascias. The lip follows the nose and turns back under the wings.
    const fascia = (points,z,depth,colour) => {
      const geo = shape(points,depth,0).rotateY(Math.PI/2).translate(0,0,z);
      if (colour === COL.red) lamp(geo,colour); else detail(geo,colour);
    };
    fascia([[-.611,.198],[-.509,.414],[.509,.414],[.611,.198]],2.149,.028,COL.carbon);
    fascia([[-.573,.21],[-.475,.386],[.475,.386],[.573,.21]],2.166,.012,COL.grille);
    const splitter = shape([[-.917,1.824],[-.924,2.073],[-.802,2.195],[.802,2.195],
      [.924,2.073],[.917,1.824]],.052,0).rotateY(Math.PI/2).rotateX(Math.PI/2).translate(0,.165,0);
    detail(splitter,COL.carbon);
    trim(COL.grille,1.61,.236,.043,0,.719,-2.151);
    lamp(panel(.986,.041,.024,0,.725,-2.179),COL.red);
    trim(COL.carbon,.49,.153,.037,0,.466,-2.154);
    trim(COL.plate,.419,.102,.017,0,.466,-2.181);
    fascia([[-.82,.27],[-.798,.431],[-.532,.431],[-.431,.337],[.431,.337],
      [.532,.431],[.798,.431],[.82,.27],[.71,.204],[-.71,.204]],-2.125,.112,COL.carbon);
    for (const s of [-1,1]) {
      // Pop-up headlamp buckets, two warm projectors under one painted brow.
      const x=s*.501;
      const bucket = shape([[2.124,.464],[2.025,.685],[1.755,.594],[1.743,.514]],.393,x);
      const housing = clearWells(bucket);
      housing.solid = true;
      detail(housing,COL.grille);
      P.paint.push(clearWells(shape([[2.061,.669],[2.036,.716],[1.739,.628],[1.718,.583]],.408,x)));
      for (const dx of [-.084,.084]) lamp(panel(.128,.107,.023,x+dx,.577,2.081,-.42),COL.lamp);
      trim(COL.grille,.207,.089,.032,s*.665,.406,2.146);
      lamp(panel(.166,.048,.018,s*.665,.406,2.167),COL.amber);
      for (const y of [.671,.772]) {
        const a = y>.7 ? .704 : .737;
        fascia([[s*.49,y-.035],[s*.473,y+.035],[s*(a-.027),y+.035],[s*a,y-.035]],-2.178,.022,COL.red);
      }
      pipe(s*.658,.323,-2.223,.087);
      for (const q of [.155,.369]) bar(COL.carbon,.028,.123,.237,s*q,.223,-2.079);
      detail(shape([[.903,.146],[.89,.232],[.228,.209],[-.89,.265],[-.902,.146]],.173,s*.908),COL.carbon);
      // Lay the shut line against the actual door skin, including its lower fold.
      const seam = skinMaker();
      const path = [[.745,.786],[.772,.68],[.754,.39],[.69,.259],[-.153,.265],[-.239,.31],[-.323,.694],[-.323,.81]];
      for (let i=1; i<path.length; i++) {
        const [az,ay] = path[i-1], [bz,by] = path[i], len = Math.hypot(bz-az,by-ay);
        const point = (t,k) => {
          const z = lerp(az,bz,t) + k*(by-ay)/len, y = lerp(ay,by,t) - k*(bz-az)/len;
          return [skinHit(P.shell,0,s,z,y) + s*.003,y,z];
        };
        const n = Math.ceil(len/.022);
        for (let j=0;j<n;j++) seam.quad('dark',point(j/n,-.004),point(j/n,.004),
          point((j+1)/n,.004),point((j+1)/n,-.004),[s,0,0]);
      }
      detail(seam.geo('dark'),COL.trim);
      bar(COL.trim,.043,.032,.143,s*.917,.726,-.168);
      bar(COL.trim,.119,.041,.075,s*.774,.857,.592);
      mirror(s,.883,.888,.59);
    }
    // Blade, uprights and centre light leave together. The deck beneath is complete.
    P.spoiler(() => {
      P.paint.push(shape([[-1.894,1.104],[-1.963,1.127],[-2.167,1.148],
        [-2.179,1.082],[-1.984,1.059]],1.765,0,.015));
      for (const s of [-1,1]) P.paint.push(shape([[-1.481,.913],[-1.726,1.018],
        [-1.96,1.119],[-2.168,1.142],[-2.096,1.019],[-2.057,.935],[-2.055,.913]],.122,s*.821,.014));
      lamp(panel(.55,.021,.02,0,1.104,-2.186),COL.red);
    });
    // All lateral offsets are authored on these cross-sections.
    for (const g of [...P.paint,...P.detail.map(d=>d[0]),...P.light.map(d=>d[0])]) g.seated = true;
  },
  // Shinobi Minos: a compact 80s hatchback. Boxy body, pop-up headlamps
  // (raised), tall glasshouse with a big sloped rear glass, black lower band and
  // front bumper, 8-spoke rims. The rear follows the 80s Trueno hatch (Joshua 12-31): long quarter
  // windows on slim rear pillars, a wide hatch glass, a tail lip, and tall smoked lamps with a red top band
  minos(P) {
    P.doors = [[[.5,.828], [.51,.672], [.461,.402]], [[-.48,.844], [-.48,.402]]];
    const W = 1.72, R = 0.368 * WHEEL_SIZE, WZ = 1.2;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.775, z: WZ, rim: 0xd5d8de, spokes: 8 });
    const top = [[2.0, 0.4], [2.0, 0.62], [1.9, 0.7], [0.75, 0.8], [0.55, 0.81], [-1.55, 0.86], [-1.9, 0.8745], [-1.96, 0.877], [-1.99, 0.8785], [-2.01, 0.879], [-2.01, 0.859], [-2.0105, 0.83], [-2.01, 0.77], [-2.0, 0.76], [-2.0, 0.38]];
    const { soften, roundCorners, panel, detail, lamp, trim, bar, shape, badge, pipe, mirror } = bodyParts(P);
    bodyShell(P, top, 0.3, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.forEach(geo => soften(geo, true));
    // glass: thin pillars, big windows, and a large sloping rear glass, all flat panes
    P.flatCabin = [1.05, 0.85];
    glazedCabin(P, [[0.6, 0.81], [0.0, 1.3], [-0.85, 1.32], [-1.9, 0.9], [-1.9, 0.84]], 1.52, 0.03, 0.082,
      [[[0.4, 0.9], [0.0, 1.244], [-0.4, 1.254], [-0.4, 0.9]], [[-0.49, 0.9], [-0.49, 1.258], [-0.86, 1.264], [-1.545, 0.99], [-1.6, 0.912]]],
      [[0.58, 0.83, -0.02, 1.32, 1.4], [-0.87, 1.325, -1.86, 0.91, 1.47]], soften);
    // Raised pop-ups with sloped backs and black lamp surrounds.
    chin(P, .875, .284, 2.14, 1.739);
    trim(COL.grille, 0.94, 0.09, 0.08, 0, 0.58, 2.028);
    trim(COL.carbon, 1.69, 0.18, 0.14, 0, 0.42, 2.05);
    trim(COL.grille, 0.84, 0.12, 0.032, 0, 0.42, 2.118);
    for (const y of [0.398, 0.441]) bar(COL.lens, 0.8, 0.014, 0.02, 0, y, 2.132);
    // Two-tone tail: a smoked lamp panel with the plate in the middle, a painted bumper with a rub strip and
    // a black valance, a rear wiper and a single tip.
    trim(COL.carbon, 1.66, 0.246, 0.075, 0, 0.675, -2.021);
    P.paint.push(panel(1.665, 0.16, 0.14, 0, 0.468, -2.05));
    trim(COL.carbon, 1.63, 0.13, 0.12, 0, 0.335, -2.035);
    trim(COL.carbon, 1.68, 0.03, 0.147, 0, 0.5, -2.05);
    badge(0.752, -2.064);
    bar(COL.plate, 0.44, 0.112, 0.02, 0, 0.645, -2.064);
    pipe(0.5, 0.306, -2.14, 0.058);
    detail(slabGeo(-1.77, 0.952, -1.73, 0.968, 0.62, 0.018, 0.037, 0.27), COL.carbon);
    detail(slabGeo(-1.85, 0.92, -1.75, 0.96, 0.046, 0.026, 0.04), COL.carbon);
    for (const s of [-1, 1]) {
      const x = s * 0.5;
      P.paint.push(shape([[1.87, 0.712], [1.87, 0.91], [1.76, 0.91], [1.47, 0.755]], 0.405, x));
      trim(COL.carbon, 0.38, 0.16, 0.052, x, 0.822, 1.879);
      lamp(panel(0.306, 0.104, 0.024, x, 0.824, 1.906), COL.lamp);
      lamp(panel(0.19, 0.06, 0.028, s * 0.69, 0.453, 2.122), COL.amber);
      lamp(panel(0.53, 0.078, 0.026, s * 0.54, 0.744, -2.062), COL.red);
      trim(0x4a1520, 0.35, 0.104, 0.022, s * 0.63, 0.633, -2.062);
      trim(0x5c3218, 0.15, 0.104, 0.022, s * 0.36, 0.633, -2.062);
      // the skirt: one flat panel down to the floor
      for (const [colour, ...at] of [[COL.carbon, 0.025, 0.1075, 2 * (WZ - R) - 0.16, s * 0.853, 0.33175, 0], [COL.lens, 0.022, 0.015, 1.56, s * 0.856, 0.3725, 0]]) {
        const g = boxGeo(...at); g.seated = true; detail(g, colour);
      }
      mirror(s, 0.83, 0.923, 0.39);
      bar(COL.chrome, 0.015, 0.03, 0.12, s * 0.858, 0.76, -0.36);
    }
    // fuel flap on the right rear quarter
    for (const y of [0.61, 0.74]) bar(COL.lens, 0.012, 0.007, 0.13, -0.858, y, -1.745);
    for (const z of [-1.81, -1.68]) bar(COL.lens, 0.012, 0.137, 0.007, -0.858, 0.675, z);
  },
  // Kuruma: rounded front-engine coupe with a wraparound hatch.
  kuruma(P) {
    P.doors = [[[.428,.735], [.44,.496], [.38,.337], [.287,.3], [-.527,.302], [-.604,.365], [-.645,.58], [-.624,.825]]];
    const R = 0.394 * WHEEL_SIZE, WZ = 1.28;
    P.smooth = 4;
    P.wheel = wheelSpec({ r: R, w: 0.33, x: 0.846, z: WZ, rim: 0xaeb6c8, spokes: 5 });
    const { soften, panel, detail, lamp, trim, bar, logo, shape, badge, pipe, mirror } = bodyParts(P);
    P.wingX = 0.516;
    P.wings = [[[2.01, 0.475], [1.7, 0.761], [1.33, 0.895], [0.94, 0.75], [0.36, 0.66]],
      [[-0.39, 0.684], [-0.9, 0.916], [-1.32, 0.989], [-1.84, 0.943], [-2.047, 0.695]]];
    bodyShell(P, [[2.045, 0.348], [2.024, 0.547], [1.765, 0.631], [0.72, 0.72], [0.25, 0.775],
      [-0.46, 0.766], [-1.41, 0.862], [-1.97, 0.88], [-2.064, 0.68], [-2.022, 0.365]],
      0.26, WZ, R + 0.07, R, 1.747, 0.084);
    glazedCabin(P, [[0.647, 0.78], [-0.14, 1.25], [-0.307, 1.275], [-0.639, 1.267],
      [-0.866, 1.216], [-1.672, 0.861], [-1.627, 0.775]], 1.361, 0.052, 0.081,
      [[[0.423, 0.864], [-0.107, 1.16], [-0.304, 1.207], [-0.598, 1.206], [-0.701, 0.887]],
       [[-0.759, 0.915], [-0.659, 1.193], [-0.848, 1.152], [-1.19, 0.997]]],
      [[0.585, 0.816, -0.122, 1.24, 1.206], [-0.887, 1.206, -1.52, 0.928, 1.12]], soften);
    trim(COL.grille, 0.941, 0.195, 0.143, 0, 0.426, 2.067);
    for (const y of [0.397, 0.448]) bar(COL.trim, 0.85, 0.013, 0.021, 0, y, 2.14);
    chin(P, .894, .239, 2.117, 1.762, .026);
    for (const s of [-1, 1]) {
      detail(shape([[.83,.226],[.617,.302],[-.469,.318],[-.81,.382],[-.818,.222]],.082,s*.876),COL.carbon);
      P.paint.push(shape([[.722,.334],[-.577,.351],[-.802,.453],[-.776,.329],[-.56,.298]],.079,s*.868));
    }
    trim(COL.carbon, 1.53, .09, .167, 0, .322, -2.015);
    trim(COL.lens, 1.66, 0.25, 0.161, 0, 0.709, -2.072);
    badge(0.72, -2.16);
    logo(panel(0.547, 0.159, 0.118, 0, 0.475, -2.066), COL.trim, P.detail, 'plate');
    logo(boxGeo(0.445, 0.109, 0.019, 0, 0.467, -2.131), COL.plate, P.detail, 'plate');
    pipe(0.547, 0.392, -2.178, 0.105);
    P.spoiler(() => P.paint.push(shape([[-1.791, 0.918], [-2.038, 1.015],
      [-2.085, 0.954], [-1.993, 0.875]], 1.516, 0, 0.019)));
    for (const s of [-1, 1]) {
      P.paint.push(shape([[1.455, 0.722], [1.839, 0.92], [1.892, 0.662]], 0.369, s * 0.532, 0.017));
      trim(COL.lens, 0.354, 0.161, 0.042, s * 0.532, 0.808, 1.876, -0.177);
      lamp(panel(0.271, 0.102, 0.021, s * 0.532, 0.816, 1.905, -0.177), COL.lamp);
      trim(COL.grille, 0.246, 0.119, 0.112, s * 0.671, 0.421, 2.081);
      lamp(panel(0.213, 0.039, 0.025, s * 0.674, 0.538, 2.119), COL.amber);
      for (const x of [0.384, 0.622]) {
        lamp(cylGeo(0.087, 0.029, s * x, 0.706, -2.157, 'z', 20), COL.red);
        detail(cylGeo(0.039, 0.014, s * x, 0.706, -2.172, 'z', 16), 0x6e1429);
      }
      detail(shape([[0.806, 0.681], [0.531, 0.422], [0.693, 0.409]], 0.026, s * 0.899), COL.grille);
      bar(COL.trim, 0.018, 0.093, 0.039, s * 0.892, 0.745, -0.57);
      mirror(s, 0.796, 0.919, 0.347);
    }
    roundBumpers(P, 2.435, 0.52);
  },
  // Tempo Mallardo: a sharp, angular mid-engine wedge with a louvred engine
  // cover, big black side intakes, thin lamps and a small lip spoiler
  mallardo(P) {
    P.doors = [[[.62,.776], [.63,.496], [.557,.377], [-.215,.39], [-.378,.535]]];
    const W = 1.96, R = 0.394 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.34, x: 0.862, z: WZ, rim: 0x9a9ca6, spokes: 5 });
    const { soften, detail, lamp, trim, bar, logo, shape, pipe, mirror } = bodyParts(P);
    // Broad flat roof, short backlight and three exposed engine slats.
    const top = [[2.15, 0.36], [2.13, 0.49], [1.82, 0.58], [0.84, 0.765],
      [-0.6, 0.845], [-1.89, 0.914], [-2.18, 0.91], [-2.2, 0.5], [-2.15, 0.32]];
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.04);
    P.paint.forEach(geo => soften(geo, true));
    P.flatCabin = [1, 0.82];
    glazedCabin(P, [[1.06, 0.78], [0.27, 1.19], [-0.48, 1.19], [-1.006, 0.83], [-1, 0.76]], 1.66, 0.036, 0.05,
      [[[0.79, 0.885], [0.262, 1.158], [-0.17, 1.158], [-0.17, 0.885]], [[-0.24, 0.885], [-0.24, 1.158], [-0.462, 1.158], [-0.86, 0.885]]],
      [[1, 0.81, 0.3, 1.21, 1.5], [-0.5, 1.21, -1.006, 0.865, 1.22]], soften);
    for (let i = 0; i < 3; i++)
      bar(COL.carbon, 1.165, 0.042, 0.104, 0, 0.928 + i * 0.013, -1.191 - i * 0.212, -0.22);
    P.spoiler(() => { P.paint.push(shape([[-1.88, 0.937], [-2.19, 1.015], [-2.19, 0.92]], 1.773, 0)); });
    trim(COL.grille, 0.523, 0.113, 0.103, 0, 0.398, 2.139);
    chin(P, .964, .235, 2.236, 1.898, .031);
    trim(COL.carbon, 1.786, 0.2, 0.136, 0, 0.751, -2.191);
    tempoBadge(logo, 0.751, -2.262);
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
      for (const z of [-0.429, -0.547, -0.665]) bar(COL.lens, 0.02, 0.188, 0.025, s * 0.98, 0.665, z, -0.24);
      detail(shape([[0.879, 0.29], [0.69, 0.393], [-0.785, 0.42], [-0.787, 0.29]], 0.056, s * 0.963), COL.carbon);
      mirror(s, 0.867, 0.95, 0.585);
    }
  },
  // Tempo Zeno: a wind-tunnel hypercar. Race-car nose ridge between two hood
  // scoops, broad canopy, huge side intakes and four round tail lamps
  zeno(P) {
    const W = 2.0, R = 0.397 * WHEEL_SIZE, WZ = 1.42;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.86, z: WZ, rim: 0x3a3742, spokes: 5 });
    const { soften, detail, lamp, trim, bar, logo, shape, pipe, mirror, inlay } = bodyParts(P);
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
      [[0.809, 0.82, 0.25, 1.14, 1.22], [-0.51, 1.158, -1.39, 0.943, 1.213]], soften);
    P.paint.push(shape([[2.326, 0.343], [2.322, 0.564], [1.854, 0.691],
      [1.102, 0.817], [0.898, 0.653]], 0.447, 0, 0.032));
    chin(P, .993, .229, 2.357, 1.967, .016);
    trim(COL.carbon, 1.827, 0.386, 0.166, 0, 0.664, -2.345);
    for (const s of [-1, 1]) for (const x of [0.39, 0.51, 0.63, 0.75])
      bar(COL.trim, 0.025, 0.082, 0.021, s * x, 0.534, -2.428);
    tempoBadge(logo, 0.746, -2.433);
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
    const W = 1.98, R = 0.4 * WHEEL_SIZE, WZ = 1.45;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.36, x: 0.872, z: WZ, rim: 0xc9ccd6, spokes: 7 });
    const { soften, detail, lamp, trim, bar, logo, shape, pipe, mirror, inlay, slat } = bodyParts(P);
    // Low, wide bubble cabin and a long flat deck beneath the bridge wing.
    const top = [[2.25, 0.36], [2.24, 0.556], [2.0, 0.662], [1.3, 0.812],
      [0.542, 0.744], [-0.574, 0.74], [-1.338, 0.898], [-2.2, 0.886],
      [-2.42, 0.82], [-2.44, 0.5], [-2.38, 0.34]];
    P.ease = 0.13;
    bodyShell(P, top, 0.28, WZ, R + 0.06, R, W - 0.1, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    // Follow the original Donza bubble from the windscreen to the engine deck.
    glazedCabin(P, [[0.95, 0.74], [0.35, 1.08], [-0.3, 1.16], [-1.9, 0.86], [-1.9, 0.82]], 1.33, 0.06, 0.035,
      [[[0.72, 0.84], [0.35, 1.04], [-0.3, 1.12], [-0.95, 1.0], [-0.95, 0.855]]],
      [[0.93, 0.751, 0.35, 1.08, 1.1], [-0.347, 1.152, -1.64, 0.919, 1.077]], soften);
    P.paint.push(shape([[0.171, 1.12], [0.171, 1.291], [-0.001, 1.3],
      [-0.33, 1.204], [-0.279, 1.137]], 0.327, 0, 0.016));
    trim(COL.grille, 0.262, 0.069, 0.034, 0, 1.24, 0.187);
    trim(COL.grille, 0.691, 0.203, 0.134, 0, 0.446, 2.236);
    for (const y of [0.394, 0.445, 0.496]) bar(COL.lens, 0.614, 0.02, 0.018, 0, y, 2.306);
    chin(P, .982, .225, 2.316, 1.994, .012);
    P.spoiler(() => { detail(shape([[-1.93, 1.161], [-2.063, 1.209], [-2.37, 1.249],
      [-2.37, 1.186], [-2.082, 1.135]], 1.841, 0), COL.carbon); });
    trim(COL.carbon, 1.832, 0.376, 0.126, 0, 0.614, -2.441);
    for (const s of [-1, 1]) for (const x of [0.37, 0.505, 0.64, 0.775])
      bar(COL.trim, 0.025, 0.062, 0.021, s * x, 0.482, -2.504);
    tempoBadge(logo, 0.762, -2.509);
    for (const s of [-1, 1]) pipe(s * 0.119, 0.539, -2.537, 0.072);
    trim(COL.carbon, 1.73, 0.114, 0.28, 0, 0.308, -2.323);
    for (const s of [-1, 1]) {
      trim(COL.carbon, 0.508, 0.214, 0.128, s * 0.636, 0.479, 2.235);
      for (const [x, r] of [[0.486, 0.061], [0.627, 0.08], [0.789, 0.071]]) {
        detail(cylGeo(r, 0.051, s * x, 0.478, 2.299, 'z', 16), COL.chrome);
        lamp(cylGeo(r * 0.775, 0.029, s * x, 0.478, 2.318, 'z', 16), COL.lamp);
      }
      inlay(COL.grille, 1.904, 1.427, 0.266, s * 0.43);
      for (let k = 0; k < 3; k++) slat(COL.trim, .247, .023, .054, s * .43, 1.523 + k * .14, .019, -.16);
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
    const { shape, soften, tube, spot, steel, amber, detail, lamp, trim, bar, pipe, skid } = sandParts(P);
    // The nose is slimmer than the cockpit, so the front tyres clear it on full lock (12-24).
    P.paint.push(soften(taperWidth(shape([[1.924, 0.54], [1.835, 0.766], [0.938, 0.996], [0.68, 0.912],
      [0.38, 0.674], [-0.358, 0.668], [-0.739, 0.958], [-1.698, 0.792],
      [-1.799, 0.502], [-1.428, 0.401], [1.577, 0.401]], 1.207, 0, 0.039), [[0.95, 0.86], [0.89, 0.885], [0.81, 0.95], [0.75, 0.985], [0.7, 1]]), true));
    // Frame-mounted mudguards leave an open gap to the tub.
    // The fronts cover only the top of the tread so the steering stays visible.
    for (const s of [-1, 1]) {
      for (const z of [WZ, -WZ]) {
        const front = z > 0, x = s * (front ? .845 : .866);
        const arc = [];
        for (const outer of [true, false]) for (let i = 0; i <= 12; i++) {
          const a = lerp(front ? .91 : .66, front ? 2.39 : 2.65, (outer ? i : 12 - i) / 12);
          const r = R + (outer ? .144 : .086);
          arc.push([z + r * Math.cos(a), R + r * Math.sin(a)]);
        }
        P.paint.push(soften(profileGeo(arc, front ? .331 : .392, .012, x)));
        for (const d of [-1, 1]) tube([s * .442, .632, z + d * .114],
          [s * .694, .918, z + d * .248], .03, steel);
      }
      // Side air boxes, cage gussets and a pair of hood ribs.
      detail(shape([[.258,.52],[-.458,.67],[-.59,.522],[-.37,.477]],.042,s*.747),COL.grille);
      for (let k = 0; k < 3; k++) bar(steel,.027,.077,.024,s*.777,.545 + k*.012,-.22 - k*.09,-.28);
      detail(shape([[.262,1.712],[-.005,1.727],[.391,1.484]],.037,s*.61),COL.carbon);
      P.paint.push(shape([[1.795,.748],[1.644,.872],[.942,1.066],[.806,.957]],.118,s*.334,.015));
    }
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
      spot(s * 0.446, 0.737, 1.881, 0.126, true);
      tube([s * 0.457, 0.55, 1.765], [s * 0.457, 0.55, 2.009]);
      tube([s * 0.452, 0.54, -1.679], [s * 0.452, 0.54, -1.923]);
      const housing = cylGeo(0.107, 0.144, s * 0.454, 0.734, -1.788, 'z', 16);
      const lens = cylGeo(0.079, 0.025, s * 0.454, 0.734, -1.867, 'z', 16);
      housing.pod = lens.pod = true;
      detail(housing, COL.carbon);
      lamp(lens, COL.red);
    }
    for (const [y, z] of [[1.721, 0.266], [1.767, -0.611], [0.55, 2.009], [0.54, -1.923]])
      tube([-0.649, y, z], [0.649, y, z], 0.045);
    for (const x of [-0.328, 0, 0.328]) spot(x, 1.833, 0.264, 0.108, true);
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
    P.doors = [[[.562,1.148], [.562,.56], [.52,.525], [-.52,.525], [-.572,.58], [-.572,1.155]]];
    const R = 0.488 * WHEEL_SIZE, WZ = 1.201;
    const { shape, soften, panel, spot, lamp, detail, trim, bar, pipe, skid, arches, steel, mirror } = sandParts(P);
    P.smooth = 2;
    P.wheel = wheelSpec({ r: R, w: 0.42, x: 0.868, z: WZ, rim: 0xd2c3a2, spokes: 5, trail: true });
    bodyShell(P, [[1.944, 0.547], [1.94, 1.06], [1.866, 1.139], [0.74, 1.166],
      [-1.877, 1.18], [-1.908, 1.08], [-1.908, 0.518]], 0.433, WZ, R + 0.078, R, 1.806, 0.047);
    P.paint.forEach(geo => soften(geo, true));
    arches(0.935, 0.074, 0.081);
    glazedCabin(P, [[0.784, 1.133], [0.489, 1.847], [-1.76, 1.852], [-1.879, 1.213], [-1.857, 1.107]], 1.731, 0.032, 0.035,
      [[[0.68, 1.236], [0.469, 1.788], [-0.483, 1.79], [-0.483, 1.236]], [[-0.677, 1.236], [-0.677, 1.782], [-1.593, 1.782], [-1.689, 1.236]]],
      [[0.722, 1.285, 0.506, 1.807, 1.541], [-1.779, 1.758, -1.868, 1.277, 1.497]], soften);
    detail(shape([[0.594, 1.832], [0.556, 1.926], [-1.84, 1.928], [-1.854, 1.82]], 1.818, 0, 0.018), 0x343338);
    for (const x of [-0.57, -0.285, 0, 0.285, 0.57])
      bar(0x48454c, 0.072, 0.028, 1.979, x, 1.951, -0.663);
    bar(COL.carbon, 0.19, 0.049, 0.047, 0.514, 1.1, -1.961);
    for (const y of [0.724, 1.094]) bar(steel, 0.117, 0.048, 0.052, -0.513, y, -1.959);
    // A raised centre stamping between the two hood catches.
    P.paint.push(shape([[1.829,1.163],[1.695,1.231],[.825,1.257],[.757,1.176]], .927, 0, .019));
    for (const s of [-1, 1]) {
      bar(COL.carbon, .056, .119, .045, s * .542, 1.104, 1.958);
      bar(steel, .08, .023, .058, s * .542, 1.12, 1.975);
    }
    // Round headlamps flanking four horizontal grille ribs.
    trim(COL.grille, 0.914, 0.367, 0.091, 0, 0.909, 1.971);
    for (let i = 0; i < 4; i++) bar(steel, 0.856, 0.026, 0.022, 0, 0.783 + i * 0.082, 2.017);
    trim(COL.carbon, 1.88, 0.212, 0.253, 0, 0.617, 1.964);
    trim(COL.carbon, 1.83, 0.186, 0.231, 0, 0.554, -1.941);
    skid(0.962, 0.496, 2.042);
    for (const s of [-1, 1]) {
      spot(s * 0.699, 0.927, 1.986, 0.157);
      lamp(panel(0.188, 0.055, 0.028, s * 0.735, 0.619, 2.091), COL.amber);
      trim(COL.carbon, 0.243, 0.326, 0.12, s * 0.742, 0.906, -1.942);
      lamp(boxGeo(0.171, 0.154, 0.035, s * 0.742, 0.939, -2.002), COL.red);
      bar(COL.chrome, 0.158, 0.044, 0.022, s * 0.742, 0.807, -2.004);
      bar(COL.carbon, 0.159, 0.089, 1.299, s * 0.951, 0.448, 0);
      bar(steel, 0.048, 0.024, 1.168, s * 1.004, 0.497, 0);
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
    P.doors = [[[.466,.898], [.466,.554], [.391,.399], [-.59,.399], [-.639,.473], [-.639,.92]]];
    const W = 1.84, R = 0.4 * WHEEL_SIZE, WZ = 1.32;
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.3, x: 0.838, z: WZ, rim: 0xd5d8de, spokes: 12 });
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, projector, plate, sidePipe } = patriotParts(P);
    const top = [[2.146, 0.428], [2.114, 0.774], [1.873, 0.854], [0.592, 0.886],
      [-0.511, 0.861], [-1.36, 0.994], [-2.107, 0.945], [-2.158, 0.445]];
    bodyShell(P, top, 0.326, WZ, R + 0.07, R, W - 0.1, 0.058);
    cabin(1.553, [[0.551, 0.859], [0.079, 1.354], [-0.543, 1.373],
      [-1.699, 0.989], [-1.649, 0.888]], [
      [[0.392, 0.963], [0.075, 1.298], [-0.51, 1.306], [-0.575, 0.966]],
      [[-0.642, 0.979], [-0.585, 1.296], [-1.17, 1.072], [-1.149, 1.048]]
    ], [0.469, 0.945, 0.098, 1.334, 1.372], [-0.61, 1.351, -1.537, 1.043, 1.246]);
    // Recessed lower mouth beneath the chrome bumper.
    trim(COL.grille, .991, .087, .104, 0, .346, 2.18);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const z = .627 + .062 * i;
        detail(shape([[z,.754],[z+.024,.776],[z+.089,.653],[z+.058,.644]],.022,s*.938,.003),COL.trim);
      }
    }
    // Raised scoop, bright grille surround and wraparound bumpers.
    P.paint.push(shape([[1.572, 0.892], [1.569, 1.034], [1.337, 1.043],
      [0.67, 0.928], [0.726, 0.878]], 0.521, 0, 0.016));
    trim(COL.grille, 0.419, 0.068, 0.026, 0, 0.982, 1.589);
    trim(COL.chrome, 1.109, 0.294, 0.133, 0, 0.682, 2.15);
    trim(COL.grille, 1.054, 0.239, 0.055, 0, 0.682, 2.203);
    for (const y of [0.618, 0.681, 0.744]) bar(0x66636c, 1.002, 0.018, 0.018, 0, y, 2.232);
    crest(0.684, 2.247);
    for (const z of [-2.194, 2.187]) trim(COL.chrome, 1.77, 0.096, 0.19, 0, 0.448, z);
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
      bar(COL.chrome, 0.02, 0.034, 0.158, s * 0.934, 0.824, -0.501);
      const stalk = boxGeo(0.176, 0.027, 0.043, s * 0.838, 0.988, 0.352);
      detail(stalk, COL.chrome);
      for (const [geo, colour] of [[cylGeo(0.072, 0.062, s * 0.899, 1.043, 0.352, 'z', 16), COL.chrome],
        [cylGeo(0.055, 0.025, s * 0.899, 1.043, 0.328, 'z', 16), COL.lens]]) { geo.mate = stalk; detail(geo, colour); }
    }
  },
  // Eagle: front-engine sports coupe. The cockpit sits just ahead of the rear axle.
  eagle(P) {
    P.doors = [[[.183,.446], [-.564,.449], [-.667,.513], [-.706,.828]]];
    const R = 0.397 * WHEEL_SIZE, WZ = 1.403;
    P.smooth = 4;
    P.wheel = wheelSpec({ r: R, w: 0.38, x: 0.864, z: WZ, rim: 0xb1b4bf, spokes: 5 });
    const { cabin, shape, panel, detail, bar, trim, lamp, crest, plate, sidePipe, mirror, inlay, slat } = patriotParts(P);
    P.wingX = 0.567;
    P.wings = [[[2.146, 0.485], [1.785, 0.83], [1.374, 0.925], [0.91, 0.83], [0.353, 0.672]],
      [[-0.346, 0.686], [-0.905, 0.925], [-1.408, 1.001], [-1.876, 0.944], [-2.135, 0.766]]];
    bodyShell(P, [[2.103, 0.377], [2.022, 0.598], [1.687, 0.713], [0.35, 0.831], [-0.526, 0.778],
      [-1.579, 0.868], [-2.005, 0.909], [-2.076, 0.627], [-2.042, 0.373]], 0.254, WZ, R + 0.068, R, 1.897, 0.079);
    cabin(1.379, [[0.308, 0.793], [-0.383, 1.236], [-0.532, 1.273], [-0.953, 1.265],
      [-1.71, 0.861], [-1.634, 0.754]], [
      [[0.116, 0.861], [-0.416, 1.183], [-0.569, 1.21], [-0.875, 1.199], [-0.998, 0.975], [-0.604, 0.862]]
    ], [0.241, 0.836, -0.347, 1.213, 1.236], [-0.99, 1.245, -1.589, 0.926, 1.121]);
    trim(COL.grille, 1.239, 0.223, 0.15, 0, 0.415, 2.137);
    chin(P, .955, .181, 2.223, 1.871, .026);
    for (const y of [.363, .433, .503]) bar(COL.trim, 1.183, .014, .022, 0, y, 2.211);
    trim(COL.carbon, 1.746, 0.209, 0.213, 0, 0.355, -2.095);
    plate(0.634, -2.191);
    crest(0.77, -2.143);
    P.spoiler(() => P.paint.push(shape([[-1.814, 0.868], [-2.154, 1.01], [-2.128, 0.837]], 1.735, 0, 0.024)));
    for (const s of [-1, 1]) {
      inlay(COL.grille, 1.375, 0.643, 0.243, s * 0.358);
      for (let k = 0; k < 5; k++) slat(COL.trim, 0.251, 0.032, 0.062, s * 0.358, 0.72 + k * 0.141, 0.022, 0.18);
      trim(COL.grille, 0.191, 0.11, 0.166, s * 0.772, 0.376, 2.102);
      bar(COL.trim, 0.027, 0.165, 0.044, s * 0.255, 0.419, 2.203);
      trim(COL.lens, 0.458, 0.125, 0.193, s * 0.636, 0.629, 2.061, -0.49);
      lamp(panel(0.361, 0.054, 0.028, s * 0.636, 0.676, 2.159, -0.49), COL.lamp);
      trim(COL.lens, 0.509, 0.209, 0.16, s * 0.647, 0.648, -2.113);
      lamp(panel(0.466, 0.102, 0.024, s * 0.647, 0.685, -2.204), COL.red);
      bar(COL.chrome, 0.402, 0.027, 0.02, s * 0.647, 0.586, -2.197);
      for (const x of [0.196, 0.433]) bar(COL.trim, 0.032, 0.151, 0.301, s * x, 0.285, -2.091);
      detail(shape([[0.926, 0.774], [0.461, 0.714], [0.294, 0.422], [0.759, 0.454]], 0.034, s * 0.979), COL.grille);
      P.paint.push(shape([[0.825, 0.46], [0.375, 0.372], [-0.825, 0.42], [-0.847, 0.245], [0.816, 0.247]], 0.136, s * 0.936));
      sidePipe(s, 0.988, 0.327, -0.738);
      bar(COL.chrome, 0.024, 0.024, 0.131, s * 0.981, 0.749, -0.561);
      mirror(s, 0.866, 0.918, 0.054);
    }
  },
  // Sand Lover Mesa: short rally hatch with a lamp pod and high hatch wing.
  rally(P) {
    P.doors = [[[.667,.984], [.68,.684], [.642,.402], [.602,.37], [-.488,.37], [-.581,.422], [-.62,.973]]];
    const R = 0.431 * WHEEL_SIZE, WZ = 1.298;
    const { shape, soften, panel, spot, lamp, detail, trim, bar, pipe, skid, arches, mirror, wiper } = sandParts(P);
    P.smooth = 3;
    P.wheel = wheelSpec({ r: R, w: 0.39, x: 0.89, z: WZ, rim: 0xf2efe6, spokes: 6, trail: true });
    bodyShell(P, [[2.027, 0.411], [2.007, 0.742], [1.862, 0.87], [0.747, 0.984],
      [-1.674, 1.041], [-1.947, 1.011], [-1.987, 0.453]], 0.326, WZ, R + 0.073, R, 1.825, 0.05);
    P.paint.forEach(geo => soften(geo, true));
    arches(0.935, 0.069, 0.051);
    // Paired heat extractors behind the lamp pod.
    const { inlay, slat } = bodyParts(P);
    for (const s of [-1, 1]) {
      inlay(COL.grille, 1.523, 1.125, .241, s * .393, .013);
      for (let i = 0; i < 3; i++) slat(COL.trim, .224, .025, .056, s * .393, 1.444 - i * .116, .023, .22);
    }
    glazedCabin(P, [[0.841, 0.948], [0.174, 1.478], [-0.381, 1.542], [-1.408, 1.528], [-1.812, 1.034], [-1.805, 0.976]], 1.638, 0.046, 0.035,
      [[[0.647, 1.043], [0.152, 1.433], [-0.572, 1.467], [-0.572, 1.068]], [[-0.673, 1.071], [-0.673, 1.468], [-1.365, 1.449], [-1.635, 1.129]]],
      [[0.726, 1.04, 0.19, 1.465, 1.456], [-1.434, 1.497, -1.75, 1.11, 1.424]], soften);
    P.paint.push(shape([[0.063, 1.534], [0.051, 1.656], [-0.081, 1.668],
      [-0.514, 1.565]], 0.451, 0, 0.014));
    trim(COL.carbon, 0.378, 0.064, 0.026, 0, 1.611, 0.068);
    P.spoiler(() => { detail(shape([[-1.435, 1.657], [-1.587, 1.699], [-1.95, 1.743],
      [-1.943, 1.687], [-1.603, 1.643]], 1.693, 0), COL.carbon); });
    trim(COL.carbon, 1.172, 0.183, 0.227, 0, 0.961, 1.789);
    for (const x of [-0.432, -0.144, 0.144, 0.432]) spot(x, 1.01, 1.919, 0.126, true);
    trim(COL.grille, 0.974, 0.299, 0.121, 0, 0.608, 2.034);
    for (const y of [0.529, 0.604, 0.679]) bar(COL.lens, 0.877, 0.019, 0.015, 0, y, 2.097);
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
        bar(0xab2732, 0.329, 0.334, 0.037, s * (z > 0 ? 0.806 : 0.772), 0.31, z);
      bar(COL.carbon, 0.087, 0.099, 1.624, s * 0.945, 0.335, 0);
      bar(COL.chrome, 0.02, 0.032, 0.151, s * 0.968, 0.904, -0.478);
      mirror(s, 0.9, 1.117, 0.518);
    }
  },
  // Stallion: wide pony car with a squared-off nose and a broad ram-air scoop.
  gt(P) {
    P.doors = [[[.475,.911], [.51,.617], [.451,.354], [-.457,.354], [-.564,.43], [-.564,.935]]];
    const R = 0.433 * WHEEL_SIZE, WZ = 1.405;
    P.smooth = 2;
    P.wheel = wheelSpec({ r: R, w: 0.392, x: 0.872, z: WZ, rim: 0x33313b, spokes: 5 });
    const { cabin, panel, shape, trim, bar, lamp, crest, mirror, plate, pipe, soften, detail } = patriotParts(P);
    bodyShell(P, [[2.098, 0.359], [2.127, 0.783], [2.09, 0.877], [0.64, 0.918],
      [-0.53, 0.902], [-1.25, 0.981], [-2.047, 0.991], [-2.136, 0.784], [-2.095, 0.36]],
      0.298, WZ, R + 0.07, R, 1.87, 0.063);
    cabin(1.621, [[0.682, 0.871], [0.042, 1.364], [-0.22, 1.39], [-0.856, 1.383],
      [-1.608, 0.979], [-1.63, 0.9]], [
      [[0.425, 0.972], [0.017, 1.303], [-0.502, 1.319], [-0.574, 0.985]],
      [[-0.635, 1], [-0.561, 1.318], [-0.811, 1.306], [-1.23, 1.066]]
    ], [0.534, 0.985, 0.08, 1.335, 1.449], [-0.921, 1.348, -1.512, 1.03, 1.31]);
    P.paint.push(shape([[1.994, 0.835], [1.954, 1.024], [1.712, 1.027], [0.765, 0.89]], 1.015, 0, 0.021));
    trim(COL.grille, 0.91, 0.087, 0.094, 0, 0.951, 2.012);
    for (const s of [-1, 1]) {
      bar(COL.trim, .028, .074, .034, s * .099, .949, 2.058);
      detail(shape([[-.62,.773],[-.821,.858],[-.785,.513],[-.673,.469]],.033,s*.97),COL.carbon);
    }
    trim(COL.carbon, 1.786, 0.254, 0.119, 0, 0.682, 2.162);
    trim(COL.grille, 1.327, 0.151, 0.114, 0, 0.432, 2.145);
    chin(P, .984, .237, 2.23, 1.978, .032);
    for (const y of [0.404, 0.458]) bar(COL.trim, 1.21, 0.017, 0.019, 0, y, 2.206);
    crest(0.683, 2.23);
    trim(COL.carbon, 1.81, 0.25, 0.119, 0, 0.765, -2.153);
    crest(0.769, -2.221);
    plate(0.546, -2.203);
    trim(COL.trim, 1.835, 0.172, 0.17, 0, 0.365, -2.128);
    P.spoiler(() => detail(shape([[-1.906, 0.977], [-2.179, 1.056], [-2.173, 0.954]], 1.774, 0), COL.carbon));
    for (const s of [-1, 1]) {
      for (const z of [WZ, -WZ]) P.paint.push(soften(archFlare(P, s, z, 0.05, 0.965), true));
      lamp(boxGeo(0.096, 0.033, 0.023, s * 0.782, 0.437, 2.166), COL.amber);
      for (const x of [0.516, 0.755]) {
        detail(cylGeo(0.109, 0.034, s * x, 0.684, 2.22, 'z', 20), COL.lens);
        lamp(new THREE.TorusGeometry(0.078, 0.013, 5, 24).translate(s * x, 0.684, 2.242), COL.lamp);
      }
      for (const e of [-1, 1]) {
        lamp(panel(0.697, 0.04, 0.022, s * 0.499, 0.766 + e * 0.071, -2.22), COL.red);
        lamp(boxGeo(0.038, 0.148, 0.022, s * (0.499 + e * 0.329), 0.766, -2.22), COL.red);
      }
      bar(COL.trim, 0.035, 0.202, 0.025, s * 0.5, 0.766, -2.234);
      pipe(s * 0.673, 0.367, -2.234, 0.084);
      bar(COL.trim, 0.042, 0.076, 1.81, s * 0.947, 0.336, 0);
      bar(COL.chrome, 0.018, 0.035, 0.158, s * 0.955, 0.821, -0.426);
      mirror(s, 0.917, 1.012, 0.395);
    }
  }
};
