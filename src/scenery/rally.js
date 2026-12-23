// Rally landmarks. Map coordinates are shared by both directions.
function buildRallyLandmarks() {
  const id = TRACK.base.id, sc = TRACK.scale;
  if (id === 'threepeaks') return; // peaks and snow galleries use the mountain builders
  const groups = new Map(), obj = new THREE.Object3D();
  function piece(kind, colour, x, y, z, w, h, d, yaw = 0, roll = 0) {
    if (!groups.has(kind)) groups.set(kind, []);
    obj.position.set(x,y,z); obj.scale.set(w,h,d); obj.rotation.set(0,yaw,roll,'YXZ');
    obj.updateMatrix();
    groups.get(kind).push([obj.matrix.clone(), colour]);
  }
  if (id === 'ridge') {
    const x = 535*sc, z = 215*sc, y = groundAt(x,z), top = y + 35;
    for (const a of [-1,1]) for (const b of [-1,1]) {
      piece('box',0x55371f,x+a*4,y+15,z+b*4,0.85,40,0.85);
      for (let k=0; k<4; k++) {
        piece('box',0x9a6235,x+a*4,y+4+k*8,z,0.42,11.5,0.42,Math.PI/2,b*Math.PI/4);
        piece('box',0x9a6235,x,y+4+k*8,z+b*4,0.42,11.5,0.42,0,a*Math.PI/4);
      }
    }
    piece('box',0x593c28,x,top,z,14,1,14);
    piece('box',0xae492a,x,top+1.6,z,10,2.3,10);
    piece('light',0xffda88,x,top+4,z,9.9,2.6,9.9);
    piece('roof',0x983526,x,top+7,z,10,4,10,Math.PI/4);
    piece('box',0x473932,x,top+11,z,0.3,9,0.3);
    piece('light',0xff4020,x,top+15.6,z,0.7,0.7,0.7);
  }
  if (id === 'switchyard') {
    // Signal cabin inside the freight hairpin, with corrugated containers along the siding.
    const x = 225*sc, z = 145*sc, y = groundAt(x,z);
    piece('box',0x763f32,x,y+4,z,12,14,9);
    piece('light',0xffcc66,x,y+12,z,15,3,10);
    piece('box',0x354053,x,y+14,z,17,1,12);
    for (let i=-3; i<=3; i++) piece('box',0x343548,x+i*2.4,y+12,z,0.2,3,10.2);
    for (const a of [-1,1]) {
      piece('box',0x282934,x+a*12,y+5,z,0.6,15,0.6);
      piece('box',0x191e2c,x+a*12,y+13,z,2.6,6,2);
      for (let k=0;k<3;k++) piece('light',a===1?[0xff4235,0x482925,0x142a2d][k]:[0x482925,0x482925,0x52ffaf][k],x+a*12,y+15-2*k,z,1.3,1.3,2.2);
    }
    for (let j=0;j<12;j++) {
      const X = (25+j*54)*sc, Z = -18*sc;
      if (distToTrack(X,Z)<WALL+10) continue;
      for (let k=0;k<1+j%3;k++) {
        const Y = groundAt(X,Z)+1.4+k*3.2;
        piece('box',[0xcb5930,0x226873,0xc6a34c][(k+j)%3],X,Y,Z,15,3.2,5);
        for (let a=-7;a<=7;a++) piece('box',0x404557,X+a,Y,Z,0.13,3.1,5.1);
      }
    }
  }
  if (id === 'manta') {
    // Pairs of striped navigation beacons at the ends of each timber span.
    for (const {up} of TRACK.data.crosses) for (const sign of [-1,1]) {
      const k = wrap(up + sign * Math.round(40/SEG));
      for (const side of [-1,1]) {
        const off = side * (wallAt(k)+0.4), x = PX[k]+NX[k]*off, z = PZ[k]+NZ[k]*off;
        const y = H[k]+roadRise(k, off);
        for (let j=0;j<5;j++) piece('box',j%2 ? 0xff633b : 0xfff6dc,x,y+0.7+j*1.3,z,0.75,1.35,0.75);
        piece('light',0xffdf76,x,y+6.9,z,1,0.9,1);
      }
    }
  }
  if (id === 'meteor' || id === 'orchid') {
    const jungle = id === 'orchid', {up} = TRACK.data.crosses[0];
    const colours = jungle ? [0x8a9773,0x697857,0x516343] : [0x9a4c31,0xca6d3b,0xe78d48];
    // A stone arch on both faces of the bridge. Keep the lower drive clear.
    const yaw = Math.atan2(TX[up],TZ[up]);
    for (const side of [-1,1]) for (let j=-9;j<=9;j++) {
      const t = j/9, along = t*22, off = side*(wallAt(up)+2.4);
      const x = PX[up]+TX[up]*along+NX[up]*off, z = PZ[up]+TZ[up]*along+NZ[up]*off;
      const y = H[up]-1.5-4*t*t;
      piece('rock',colours[(j+9)%3],x,y,z,2.6,2.5+3*t*t,2.1,yaw+Math.PI/2);
      if (jungle) {
        const drop = 1.5+Math.cos(7*j+side);
        piece('box',0x306634,x,y-drop/2,z,0.22,drop+4,0.22);
        for (let m=0;m<4;m++) piece('rock',m===3?0xffd869:0xf16aba,x+0.45*Math.sin(m*2.1),y-drop-1.8+0.32*Math.cos(m*2.1),z,0.39,0.36,0.44);
      }
    }
    // Broken rim around the hollow, outside both drivable corridors.
    const R = seededRng(TRACK.rally.seed), cx = (jungle?535:430)*sc, cz = (jungle?216:238)*sc;
    for (let j=0;j<52;j++) {
      const a = Math.PI*2*j/52, r = (jungle?64:94)*sc*(0.88+R()*0.2);
      const x = cx+r*Math.sin(a), z = cz+r*Math.cos(a);
      if (distToTrack(x,z)<WALL+11) continue;
      const h = 5+R()*15;
      piece('rock',colours[j%3],x,groundAt(x,z)+h*0.2,z,8,h,7,a);
    }
  }
  // One draw call for each geometry type, including the small flower clusters.
  for (const [kind,parts] of groups) {
    const geo = kind==='rock' ? new THREE.DodecahedronGeometry(1) : kind==='roof' ? new THREE.ConeGeometry(1,1,4) : new THREE.BoxGeometry(1,1,1);
    const mat = kind==='light' ? new THREE.MeshBasicMaterial() : lambert(0xffffff);
    const mesh = new THREE.InstancedMesh(geo,mat,parts.length);
    parts.forEach(([matrix,colour],i)=>{ mesh.setMatrixAt(i,matrix); mesh.setColorAt(i,new THREE.Color(colour)); });
    world.add(mesh);
  }
}
