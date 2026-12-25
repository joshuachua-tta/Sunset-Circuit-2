// Veil Falls. Anchor scenery to the forward lap so it stays put at night.
function buildVeilFalls(tun, stone) {
  const def = TRACK.base, T = def.data, R = seededRng(9183);
  const k0 = T.tun.t0, k1 = k0 + T.tun.len;
  const at = (k, side, y, along = 0) => [
    T.PX[k] + T.NX[k] * side + T.TX[k] * along, T.H[k] + y,
    T.PZ[k] + T.NZ[k] * side + T.TZ[k] * along
  ];
  const mesh = (geo, mat, xyz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...xyz);
    world.add(m);
    return m;
  };
  const batches = (geo, mat, items) => {
    if (!items.length) return;
    const group = new THREE.InstancedMesh(geo, mat, items.length), obj = new THREE.Object3D();
    items.forEach(([pos, x, y, z, tilt = 0], i) => {
      obj.position.set(...pos);
      obj.scale.set(x, y, z);
      obj.rotation.set(0, pos[0], tilt);
      obj.updateMatrix();
      group.setMatrixAt(i, obj.matrix);
    });
    world.add(group);
  };
  const rock = lambert(0x596e6b, { map: rockTexture(), side: THREE.DoubleSide, emissive: 0x061820 });
  const moss = lambert(0x647e46, { map: stone });
  const block = lambert(0xa49c74, { map: stone });
  const light = new THREE.MeshBasicMaterial({ color: 0x67ffe7 });
  const inside = k => wrap(k - tun.t0) < tun.len;
  // A single closed arch at each level leaves the lower road clear of the upper deck.
  const shell = [[-13,-2],[-13,6],[-10,10],[-6,13],[0,15],[6,13],[10,10],[13,6],[13,-2]];
  sweep(shell, inside, rock, (k, p) => H[k] + shell[p][1] * (1 + 0.08 * Math.sin(k * 0.62 + p)), 12);
  for (const sd of [-1,1]) {
    sweep([[sd * 10.3,0.08],[sd * 13.2,0.08]], inside, lambert(0x086577, { emissive: 0x074856, side: THREE.DoubleSide }));
    sweep([[sd * 11.2,1.06],[sd * 11.2,1.17]], inside, new THREE.MeshBasicMaterial({ color: 0x47e0d3, side: THREE.DoubleSide }));
  }
  const spikes = [], gems = [], lights = [], caps = [], stems = [], flies = [];
  for (let k = k0 + 1; k < k1; k++) {
    const sd = k % 2 ? 1 : -1, o = sd * (2 + R() * 7), h = 2 + R() * 4;
    spikes.push([at(k, o, 14 - Math.abs(o) * 0.37 - h / 2), 1.1, h, 1.1]);
    if (k % 5 === 0) {
      for (let i = -1; i <= 1; i++) {
        const size = i ? 1.3 : 2.6;
        gems.push([at(k, sd * 11.95, 1 + size * 0.5, i), 0.52, size, 0.5, i * 0.25]);
      }
      lights.push(at(k, sd * 11.3, 3));
    } else if (R() < 0.49) {
      const y = 1.35 + R();
      stems.push([at(k, sd * 11.8, y / 2), 0.13, y, 0.13]);
      caps.push([at(k, sd * 11.8, y), 0.52, 0.35, 0.52]);
    }
  }
  batches(new THREE.ConeGeometry(1,1,5).rotateX(Math.PI), rock, spikes);
  batches(new THREE.OctahedronGeometry(1), light, gems);
  batches(new THREE.CylinderGeometry(1,1,1,5), moss, stems);
  batches(new THREE.SphereGeometry(1,7,4,0,Math.PI*2,0,Math.PI/2), new THREE.MeshBasicMaterial({ color: 0xb69aff }), caps);
  glowPoints(lights, 0x39fada, 6);

  // Cliff pillars flank the road. Leave a clear 26 m opening through the moving curtain.
  const mist = [], cliffs = [];
  for (const sd of [-1,1]) {
    for (let i = 0; i < 6; i++) {
      const top = 89 - i * 6 + R() * 12;
      cliffs.push([at(k0, sd * (22 + i * 7), top / 2 - 6, 9 + R() * 6), 9, top + 14, 10]);
      cliffs.push([at(k1, sd * (19 + i * 3), 6, -5 - R() * 4), 6, 38 + R() * 10, 7]);
    }
    for (let i = 0; i < 85; i++) mist.push(at(k0, sd * (7 + R() * 24), R() * 6, -R() * 8));
  }
  batches(new THREE.CylinderGeometry(0.88,1,1,7), rock, cliffs);
  for (const [k, height] of [[k0,85],[k1,26]]) {
    const lip = mesh(new THREE.BoxGeometry(44,height-12,16), rock, at(k, 0, (height+12)/2, k === k0 ? 8 : -8));
    lip.rotation.y = Math.atan2(T.TX[k], T.TZ[k]);
  }
  const falls = waterSheetMat([4,4], 1.12);
  falls.opacity = 0.76;
  const sheet = mesh(new THREE.PlaneGeometry(54,88), falls, at(k0, 0, 41, -1));
  sheet.rotation.y = Math.atan2(T.TX[k0], T.TZ[k0]);
  mistPoints(mist, 7, 0.46);
  soundSpot('waterfall', [-12,0,12].map(sd => at(k0, sd, 1)), 2);                         // the road goes through it
  mistPoints(Array.from({ length: 60 }, () => at(k0, R()*24-12, R()*3, -R()*4)), 2.6, 0.22);

  // Living arches over the ascent, and the stepped shrine inside the last loop.
  const bark = lambert(0x513b26);
  for (const pt of [[87,290],[164,340],[310,326],[226,190]]) {
    const k = nearSample(def, T, pt);
    for (const sd of [-1,1]) {
      const path = [[17,-5,0],[16,6,0],[12,11,2],[6,14,3],[-3,16,5],[-15,19,8]];
      const curve = new THREE.CatmullRomCurve3(path.map(([x,y,z]) => new THREE.Vector3(...at(k, x*sd, y, z*sd))));
      mesh(new THREE.TubeGeometry(curve, 14, 1.55, 7, false), bark, [0,0,0]);
    }
  }
  const x = 457 * def.scale, z = 223 * def.scale, y = groundAt(x,z);
  for (let i = 0; i < 6; i++) {
    const w = 31 - 4*i;
    mesh(new THREE.BoxGeometry(w, 5, w), block, [x,y+i*4,z]);
    mesh(new THREE.BoxGeometry(w+1, 0.7, w+1), moss, [x,y+i*4+2.4,z]);
  }
  for (const dx of [-4,4]) for (const dz of [-4,4])
    mesh(new THREE.BoxGeometry(2,7,2), block, [x+dx,y+26,z+dz]);
  mesh(new THREE.BoxGeometry(13,2,13), moss, [x,y+30,z]);
  mesh(new THREE.OctahedronGeometry(2.5), light, [x,y+26,z]);
  if (TRACK.reversed) {
    for (let k = 0; k < T.n; k++) if (!T.TUN[k]) {
      flies.push(at(k, (k%2 ? 1 : -1) * (10 + R()*12), 1 + R()*6));
    }
    glowPoints(flies, 0xe1ff73, 0.75);
  }
}
