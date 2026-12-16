// Hybrid landmarks: [kind, forward lap metres, signed roadside offset, half length, half depth].
// Use the forward spline even in reverse, so each building stays on the same bank.
const HYBRID_SITES = {
  nightshift: [['freight',125,-67,57,26], ['freight',1474,-67,48,26], ['depot',3200,67,48,26], ['freight',4100,-67,48,26]],
  mirage: [['solar',90,67,48,26], ['salt',1160,-95,78,54], ['solar',2280,67,48,26], ['dunes',3376,67,48,26]],
  cloudbreak: [['ice',150,-85,75,44], ['summit',1194,166,90,80], ['station',2492,-67,48,26], ['summit',3574,-121,95,80], ['ice',4270,-67,48,26]],
  rainbird: [['nursery',115,-67,48,26], ['lagoon',1350,-67,48,26], ['station',2220,67,48,26], ['lagoon',3402,83,80,42], ['nursery',4062,-67,48,26]],
  kiln: [['mill',127,-67,48,26], ['kilns',870,-67,48,26], ['mill',1950,-67,48,26], ['pond',3324,87,72,46], ['kilns',4400,-67,48,26]],
  breakwater: [['airport',0,-87,155,46], ['inlet',1320,86,80,45], ['beacon',2570,67,48,26], ['inlet',3720,86,75,45]]
};
let hybridSites = [];
// Breakwater Bay's lowest banked shoulder dips to -2.30 m.
function islandSeaLevel() { return TRACK.base.id === 'breakwater' ? -3.25 : -0.25; }
function prepareHybridSites() {
  const T = TRACK.base.data;
  hybridSites = (HYBRID_SITES[TRACK.base.id] || []).map(([kind, metres, offset, w, h]) => {
    const i = Math.round(metres / T.seg), a = T.TX[i], b = T.TZ[i];
    return { kind, w, h, a, b, x: T.PX[i]-b*offset, z: T.PZ[i]+a*offset, y: T.H[i],
      offset, water: ['ice','pond','lagoon','inlet'].includes(kind) };
  });
}
// Keep random buildings, trees and crowd sections from obscuring the sites.
function hybridReserved(x, z, pad) {
  for (const s of hybridSites) {
    const dx = x-s.x, dz = z-s.z;
    // Keep the strip between each landmark and its road clear as well.
    const along = Math.abs(dx*s.a+dz*s.b), across = (dz*s.a-dx*s.b)*Math.sign(s.offset);
    if (along < s.w+pad && across < s.h+pad && across > -Math.abs(s.offset)) return true;
  }
  return false;
}
function hybridGround(x,z,height) {
  for (const s of hybridSites) {
    const dx=x-s.x, dz=z-s.z, u=dx*s.a+dz*s.b, v=dz*s.a-dx*s.b;
    const edge = Math.max(Math.abs(u)-s.w, Math.abs(v)-s.h);
    if (edge >= 18) continue;
    let level = s.y;
    if (s.water) {
      const r = Math.hypot(u/s.w,v/s.h);
      const floor = s.kind==='inlet' ? -5 : s.y-6;
      level = lerp(floor,s.y,smooth01((r-0.55)/0.37));
    }
    height = lerp(level,height,smooth01((edge-5)/13));
  }
  return height;
}

function buildHybridLandmarks() {
  const batches = new Map(), obj = new THREE.Object3D(), night = TRACK.theme.night || NEON(TRACK.theme);
  const steel=0x35475b, cream=0xffebbe, red=0xcb4530, gold=0xffab2e, timber=0x693f26;
  for (const site of hybridSites) {
    const { kind, w, h, a, b } = site, yaw = Math.atan2(-b,a);
    function part(shape, colour, x,y,z, sx,sy,sz, roll=0, pitch=0) {
      if (!batches.has(shape)) batches.set(shape,[]);
      obj.position.set(site.x+a*x-b*z,site.y+y,site.z+b*x+a*z);
      obj.scale.set(sx,sy,sz);
      obj.rotation.set(pitch,yaw,roll,'YXZ');
      obj.updateMatrix();
      batches.get(shape).push([obj.matrix.clone(),colour]);
    }
    const box = (colour,...args) => part('box',colour,...args);
    const lamp = (colour,...args) => part('lamp',colour,...args);
    const drum = (colour,...args) => part('drum',colour,...args);
    function shed(x,z,width,depth,height,paint,roof) {
      box(paint,x,height/2-0.5,z,width,height+1,depth);
      for (const sign of [-1,1]) {
        box(roof,x,height+depth*0.08,z+sign*depth/4,width+2,0.7,depth*0.56+1,0,sign*0.32);
        for (let j=-2;j<=2;j++) lamp(night?0xffdc89:0x55909c,x+j*width/5,height*0.67,z+sign*(depth/2+0.1),width*0.15,height*0.33,0.18);
      }
    }
    if (site.water) {
      // The sea already fills the airport inlets. Other basins have independent water levels.
      if (kind!=='inlet') {
        drum(kind==='ice'?0x95d6ee:kind==='pond'?0x388897:0x27ae9d,0,-1.9,0,w*0.94,0.6,h*0.94);
        for (let j=-3;j<=3;j++) box(0xc6eef0,j*w*0.10,-1.56,Math.sin(j*2)*h*0.39,5+j*0.6,0.05,0.44);
      }
      if (kind==='ice') {
        for (let j=-2;j<=2;j++) part('rock',0xdeefff,j*7,0,h*0.48,5,4+Math.abs(j)*3,5);
      } else {
        const drop = kind==='inlet' ? Math.max(0,site.y-islandSeaLevel()) : 0;
        box(timber,0,0.6,0.68*h,5,0.6,h*0.68);
        for (const side of [-1,1]) for (let j=0;j<4;j++) drum(timber,side*2.5,-2-drop/2,h*(0.36+0.2*j),0.35,8+drop,0.35);
        if (kind==='inlet') {
          for (const side of [-1,1]) {
            drum(red,side*14,islandSeaLevel()+0.55-site.y,0,1.1,1.4,1.1);
            lamp(cream,side*14,islandSeaLevel()+1.55-site.y,0,0.5,1,0.5);
          }
        } else {
          box(kind==='pond'?red:gold,6,-1.33,3,3,1,10);
          box(timber,6,-0.77,3,2.3,0.2,8);
          for (let j=-1;j<=1;j++) box(cream,6,-0.53,3+j*3,3,0.25,0.7);
        }
      }
    }
    if (kind==='mill' || kind==='kilns') {
      if (kind==='mill') {
        shed(0,4,36,21,17,0x973f2f,0x37434b);
        box(steel,0,3,-6.7,12,6.4,0.4);
        for (let i=-1;i<=1;i++) box(timber,i*5,3,-7,0.34,6,0.35);
      } else for (const x of [-17,0,17]) {
        drum(0x89462d,x,4,3,7,10,7);
        part('cap',0x57392d,x,11,3,8,6,8);
        box(0x392923,x,2,-4,4.5,4,1);
        lamp(0xff9232,x,1.6,-4.55,3,2.8,0.15);
      }
      for (const x of [-32,32]) {
        drum(0x9a5436,x,17,7,3.6,36,3.6);
        for (const y of [25,30,34]) drum(cream,x,y,7,3.8,1.2,3.8);
        for (let j=0;j<4;j++) for (let u=0;u<5-j;u++)
          drum(j%2?0x926037:0xba834d,x,1+j*1.68,-16+(u+j/2)*2,1,19,1,Math.PI/2);
      }
    }
    if (kind==='nursery' || kind==='station') {
      const snow = TRACK.base.id==='cloudbreak';
      for (const x of [-21,15]) {
        shed(x,5,29,15,14,snow?red:0x317d68,snow?0xedf6ff:0x89cec2);
        if (!snow) for (let j=0;j<16;j++) {
          const u=x+(j-7.5)*1.7;
          part('rock',0x257335,u,1,-11,1.6,2,3);
          part('rock',[0xff678d,0xf6bc34,0xfed5e6][j%3],u,3,-11,1,1.1,1.4);
        }
      }
      if (kind==='station') {
        drum(steel,37,16,0,1,34,1);
        for (let j=0;j<6;j++) drum(red,37,3+j*5,0,1.1,2.5,1.1);
        part('rock',0xe3edf5,37,36,0,6,6,6);
        lamp(0xff5344,37,42,0,1.4,1.4,1.4);
      }
    }
    if (kind==='solar') {
      for (let row=-2;row<=2;row++) for (let col=-4;col<=4;col++) {
        const x=col*10,z=row*10;
        drum(steel,x,3,z,0.34,7,0.34);
        box(0xb8c8c8,x,6,z,9.6,0.4,7,0,0.48);
        for (const side of [-1,1]) box(0x1a426f,x+side*2.3,6.3,z+0.16,4.46,0.25,6.6,0,0.48);
      }
    }
    if (kind==='salt') {
      box(0xe9ddbd,0,-0.25,0,2*w,0.8,2*h);
      for (let j=-2;j<=2;j++) for (const side of [-1,1])
        box([0xe8ac94,0x9ad1c8,0xffefc6][(j+3+side)%3],j*29,0.18,side*25,26,0.15,46);
      for (let j=-2;j<=2;j++) part('cap',0xfff4dc,j*22,3,0,8,9,8);
    }
    if (kind==='summit' || kind==='dunes') {
      const ice=kind==='summit';
      for (let j=-1;j<=1;j++) {
        const x=j*w*0.39, height=ice?125-41*Math.abs(j):18-5*j;
        part('cap',ice?0x6a809d:0xd6924c,x,height/2-2,0,w*0.6,height,h*0.93);
        if (ice) part('cap',0xe8f6ff,x,height*0.81-1,0,w*0.24,height*0.4,h*0.38);
      }
    }
    if (kind==='airport') {
      box(0x424b59,0,-0.4,14,300,1,34);
      for (let x=-120;x<=120;x+=15) {
        box(cream,x,0.15,14,7,0.08,0.7);
        for (const side of [-1,1]) lamp(0x80efff,x,0.45,14+side*16,1,0.8,1);
      }
      for (const side of [-1,1]) {
        for (let j=-4;j<=4;j++) box(cream,side*138,0.15,14+j*3,13,0.08,1.6);
        shed(side*72,-22,62,30,15,0xc1ced6,0x36618b);
      }
      drum(cream,0,15,-22,5,32,5);
      for (let y=5;y<30;y+=8) drum(red,0,y,-22,5.1,3,5.1);
      box(steel,0,31,-22,19,2,16);
      box(0x337a97,0,35,-22,16,6,13);
      box(cream,0,38,-22,19,1,16);
      drum(steel,0,42,-22,0.4,8,0.4);
      lamp(red,0,46,-22,1,1,1);
    }
    if (kind==='beacon') buildLighthouse([site.x/TRACK.scale,site.z/TRACK.scale]);
    if (kind==='freight' || kind==='depot') {
      const depot = kind==='depot', paint=depot?0x3685ac:0xe56827;
      for (const side of [-1,1]) {
        for (const z of [-15,15]) box(paint,side*31,13,z,3,28,3);
        box(paint,side*31,27,0,4,3,40);
        lamp(0x55ffff,side*31,29,0,2,0.6,38);
        box(steel,0,0.2,side*2,w*2,0.5,0.45);
      }
      box(paint,0,29,0,80,4,6);
      box(steel,12,26,0,10,3,8);
      for (const x of [9,15]) box(steel,x,20,0,0.25,12,0.25);
      box(gold,12,14,0,10,1,3);
      if (depot) shed(-10,13,31,14,16,steel,paint);
      for (let j=-1;j<=1;j++) for (let k=0;k<2;k++) {
        const z=depot?-11:0;
        box([red,0x258783,gold][(j+k+1)%3],j*17,3+k*6,z,16,6,7);
        for (const side of [-1,1]) lamp(cream,j*17+side*7,3+k*6,z,0.28,5,7.1);
      }
    }
  }
  for (const [shape,parts] of batches) {
    const geo = shape==='rock' ? new THREE.DodecahedronGeometry(1) :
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
