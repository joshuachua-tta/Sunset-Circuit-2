// Course landmarks use the forward spline so the same buildings appear in reverse.
// Footprints are reserved before scattering vegetation, towers and advertisements.
const classicScenes = {
  sunset: 'festival', lakeside: 'lodge', hillzone: 'lodge', frostpeak: 'chalet',
  canyon: 'mesa', rattlesnake: 'mesa', docks: 'port', serpent: 'ruins',
  cove2: 'beach', lagoon2: 'beach'
};
let classicSites = [];
function classicReserved(x, z, pad) {
  return classicSites.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + pad) ** 2);
}
function planClassicSites() {
  classicSites = [];
  const base = TRACK.base, kind = classicScenes[base.id];
  if (!kind) return;
  const T = base.data, rng = seededRng(1723 + T.n);
  const r = { port: 34, mesa: 31, ruins: 15, beach: 14 }[kind] || 13;
  const count = { port: 4, mesa: 11, ruins: 7, beach: 8, festival: 5 }[kind] || 6;
  for (let n = 0; n < count; n++) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const i = Math.floor((n + .25 + rng() * .6) * T.n / count);
      if (T.TUN[i] || T.BR[i] || i * T.seg < 85) continue;
      const off = (WALL + r + 12 + rng() * (kind === 'mesa' ? 48 : 16)) * (rng() < .5 ? -1 : 1);
      const x = T.PX[i] + T.NX[i] * off, z = T.PZ[i] + T.NZ[i] * off;
      if (distToTrack(x,z) < WALL + r + 6 || classicReserved(x,z,r + 42) || hillAt(x,z) > -1e8) continue;
      if (base.lighthouse && Math.hypot(x - base.lighthouse[0] * base.scale, z - base.lighthouse[1] * base.scale) < 40) continue;
      const y = groundAt(x,z);
      if (kind === 'beach' && y < 1) continue;
      if (kind !== 'mesa' && [0,1,2,3].some(k => Math.abs(groundAt(x + Math.cos(k*Math.PI/2)*r, z + Math.sin(k*Math.PI/2)*r) - y) > 3)) continue;
      classicSites.push({ x, y, z, r, yaw: Math.atan2(-T.TZ[i],T.TX[i]), seed: rng() });
      break;
    }
  }
}

// Groves share the regular tree batches and their graphics settings.
function addClassicGroves(spots) {
  const kind = classicScenes[TRACK.base.id];
  if (!['festival','lodge','chalet','ruins'].includes(kind)) return;
  const T = TRACK.base.data, rng = seededRng(400 + T.n);
  for (let i = 0; i < T.n; i += 7) {
    if (T.BR[i] || T.TUN[i]) continue;
    const side = rng() < .5 ? -1 : 1;
    for (let j = 0; j < 5; j++) {
      const k = (i + j * 2) % T.n, off = side * (WALL + 15 + 50 * rng());
      const x = T.PX[k] + T.NX[k] * off, z = T.PZ[k] + T.NZ[k] * off;
      if (distToTrack(x,z) > WALL + 12 && !classicReserved(x,z,7) && hillAt(x,z) < -1e8)
        spots.push([x,z,.85 + rng() * .94,6.28 * rng()]);
    }
  }
}

function buildClassicLandmarks(lighting) {
  const kind = classicScenes[TRACK.base.id];
  if (!kind) return;
  const batches = new Map(), obj = new THREE.Object3D();
  const cream = 0xffedc7, gold = 0xffb42e, red = 0xe65438, slate = 0x294054, wood = 0x70422e;
  const accent = [red,0x209ca2,gold,0x4973bc];
  classicSites.forEach((site,n) => {
    const { x,y,z,yaw,seed } = site, a = Math.cos(yaw), b = Math.sin(yaw);
    function part(shape,colour,u,h,v,w,height,depth,roll=0,pitch=0) {
      obj.position.set(x+a*u+b*v,y+h,z-b*u+a*v);
      obj.scale.set(w,height,depth);
      obj.rotation.set(pitch,yaw,roll,'YXZ');
      obj.updateMatrix();
      if (!batches.has(shape)) batches.set(shape,[]);
      batches.get(shape).push([obj.matrix.clone(),colour]);
    }
    const box = (...args) => part('box',...args);
    const light = (...args) => part('lamp',...args);
    const paint = accent[n%4];
    if (kind === 'mesa') {
      // Eroded sandstone stacks, with ledges that step back at each seam.
      const scale = .6 + seed * .63;
      for (const [u,v,k] of [[0,0,scale],[-14,6,scale*(.48+.3*seed)],[12,-8,scale*(.7-.35*seed)]]) {
        let bottom = -6;
        for (const [h,r,c] of [[15,15,0x994531],[7,11,0xcc6040],[2,10.5,0xf0a45d],[9,9,0xb64c30],[3,8.7,0xe8914b]]) {
          const height = h*k;
          part('sandstone',c,u+bottom*.06,bottom+height/2,v,r*k,height+.25,r*k*(.65+seed*.34));
          bottom += height;
        }
      }
      for (let j=0;j<7;j++) {
        const t=j*2.4+seed;
        part('rock',j%2 ? 0xb34e30 : 0xd67846,19*Math.cos(t),0,14*Math.sin(t),5+j,5+j%4,5,t);
      }
      lighting?.shadow('rock',x,z,14,30*scale);
    } else if (kind === 'port') {
      // Dockside gantry with braced legs, hoist, suspended spreader and cargo.
      for (const s of [-1,1]) {
        for (const t of [-1,1]) box(gold,s*10,13,t*6,1.6,34,1.6,s*.1);
        box(slate,s*10,9,0,1.1,1,14);
        box(gold,s*9,30,0,3,3,16);
        box(gold,1,32,s*5,53,2,1.3);
        box(gold,-9,39,s*5,1,15,1);
        box(cream,5,39,s*5,.42,30,.42,1.1);
        light(red,-9,47,s*5,1,1,1);
        light(cream,27,33,s*5,1,1,1);
        box(slate,19,23,s*2,.22,17,.22);
      }
      box(red,19,14,0,6,1,9);
      box(slate,-19,35,0,8,5,11);
      light(0xffd877,-19,36,0,8.1,1.5,11.1);
      for (const s of [-1,1]) for (let j=-1;j<=1;j++) for (let k=0;k<2+(j===0);k++) {
        const h = k*3.6;
        box(accent[(j+k+2)%4],j*13,h,s*15,12.8,3.6,5);
        for (const end of [-1,1]) box(slate,j*13+end*6,h,s*15,.25,3.6,5.1);
      }
    } else if (kind === 'ruins') {
      // Moss-covered paired shrines and a lintel, clear of the racing surface.
      for (const s of [-1,1]) {
        for (let k=0;k<6;k++) box(k===5?0x536931:0x8b8265,s*7,2*k-1,0,7-.65*k,2.1,8-.7*k);
        box(0xb8a473,s*7,12,0,3,5,4);
        light(0xffb747,s*7,12,0,1,1.5,4.2);
        box(0x51642c,s*7,17,0,4,1,5);
      }
      box(0x746747,0,15,0,20,2,5);
      for (let j=-4;j<=4;j++) box(0xc1a97c,j*2,15,0,1,1,5.2);
    } else {
      const snow = kind === 'chalet', beach = kind === 'beach', fest = kind === 'festival';
      const roof = snow ? 0xeefaff : fest || beach ? paint : 0x923d28;
      const wall = beach ? paint : fest ? cream : 0xad623a;
      const h = beach ? 5 : 8, slope = snow ? .64 : .4;
      box(wood,0,-1,0,16,5,9);
      box(wall,0,h/2+.5,0,16,h-1,9);
      for (const s of [-1,1]) {
        box(roof,0,h+2.6*Math.tan(slope),s*2.6,18,.65,5.5/Math.cos(slope),0,s*slope);
        box(wood,0,1.4,s*5,17,.45,3.5);
        for (let j=-2;j<=2;j++) {
          box(wood,j*3.7,h/2,s*5.9,.28,h,.28);
          part(TRACK.theme.night?'lamp':'box',TRACK.theme.night?0xffd67b:slate,j*3,h*.64,s*4.52,2.3,h*.35,.15);
        }
        for (let j=0;j<5;j++) box(wall,s*7.92,h+j*.9*Math.tan(slope),0,.2,1,9-j*1.8);
        box(wood,s*8,h*.4,0,.18,h*.8,2.2);
        for (const t of [-1,1]) box(cream,s*8,h*.6,t*2.5,.21,h*.3,1.4);
      }
      if (!beach && !fest) box(0x5c4240,5,h+3,2,1.5,7,1.5);
      lighting?.shadow('tower',x,z,7,h,5);
      if (fest) {
        // Striped hot-air balloons over the festival grounds.
        const bottom = 23+seed*27;
        box(wood,0,bottom,0,3,2.5,3);
        for (const s of [-1,1]) box(slate,s*1.4,bottom+3,0,.15,5,.15);
        light(gold,0,bottom+3,0,1,2,1);
        part('neck',paint,0,bottom+9,0,9,10,9);
        part('balloon',paint,0,bottom+19,0,11,11,11);
        part('drum',cream,0,bottom+19,0,11.1,3.5,11.1);
      }
    }
  });
  drawLandmarkBatches(batches);
}

// A broken outline shared by the layers of each butte. The lip projects
// beyond the layer below it, with flat faces to catch the evening light.
function sandstoneLayer() {
  const rim = [[-1,-.3],[-.7,-.91],[.1,-1],[.68,-.84],[.82,-.36],[1,.05],[.81,.75],[.2,.96],[-.55,.94],[-.94,.51]];
  const vertices = [];
  for (let i=0;i<rim.length;i++) {
    const edge = j => [rim[j][0],-.5,rim[j][1]];
    const top = j => [rim[j][0]*.82,.5,rim[j][1]*.85];
    const j = (i+1)%rim.length;
    vertices.push(...edge(i),...top(i),...top(j), ...edge(i),...top(j),...edge(j),
      0,.5,0,...top(j),...top(i), 0,-.5,0,...edge(i),...edge(j));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.computeVertexNormals();
  return geometry;
}

// Shared by original and hybrid courses. One draw call per shape.
function drawLandmarkBatches(batches) {
  for (const [shape,parts] of batches) {
    const geo = shape==='sandstone' ? sandstoneLayer() :
      shape==='balloon' ? new THREE.SphereGeometry(1,12,8) :
      shape==='neck' ? new THREE.CylinderGeometry(1,.27,1,12) :
      shape==='rock' ? new THREE.DodecahedronGeometry(1) :
      shape==='cap' ? new THREE.ConeGeometry(1,1,9) :
      shape==='drum' ? new THREE.CylinderGeometry(1,1,1,12) : new THREE.BoxGeometry(1,1,1);
    const mesh = new THREE.InstancedMesh(geo,shape==='lamp'?new THREE.MeshBasicMaterial():lambert(0xffffff),parts.length);
    parts.forEach(([matrix,colour],i)=>{
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new THREE.Color(colour));
    });
    world.add(mesh);
  }
}
