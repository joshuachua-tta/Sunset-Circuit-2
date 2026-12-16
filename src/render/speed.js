// One transparent peripheral layer for speed streaks, airborne debris and boost.
const rushCanvas = $('rush'), rushCtx = rushCanvas.getContext('2d');
const rushSeeds = (() => {
  const rand = seededRng(613);
  return Array.from({length:100}, () => [rand(),rand(),rand(),rand()]);
})();
function travelBias() {
  const p = player;
  if (state !== 'race' || p.speed < 5) return 0;
  const h = camMode === 2 ? p.heading : camHeading;
  return clamp(((p.vx || 0)*Math.cos(h) - (p.vz || 0)*Math.sin(h)) / p.speed,-.45,.45);
}
function drawRush() {
  const p = player, speed = Math.abs(p.speed), k = smooth01((speed*3.6-90)/165);
  const boost = gfx.boostFX ? p.nKick || 0 : 0;
  const lines = gfx.lines ? k : 0;
  const specks = gfx.debris && !TUN[p.idx] && speed > 14;
  if (state !== 'race' || quietMenus.matches || !(boost || lines || specks)) {
    rushCanvas.hidden = true; return;
  }
  rushCanvas.hidden = false;
  const w = Math.min(canvas.clientWidth,1280), h = Math.round(w * canvas.clientHeight / canvas.clientWidth);
  if (rushCanvas.width !== w || rushCanvas.height !== h) { rushCanvas.width=w; rushCanvas.height=h; }
  const g = rushCtx, cx = w*(.5-travelBias()*.48), cy = h*.47;
  g.clearRect(0,0,w,h);
  const colour = '#' + p.model.flame.color.getHexString();
  if (boost && p.nitroOn && p.ignT < .32) {
    const pulse = g.createRadialGradient(cx,cy,h*.3,cx,cy,w*.58);
    pulse.addColorStop(0,colour+'00'); pulse.addColorStop(1,colour);
    g.globalAlpha = .5*(1-p.ignT/.32); g.fillStyle = pulse; g.fillRect(0,0,w,h);
  }
  const biome = TRACK.theme.scenery;
  const snow = biome === 'snowpines', leaves = biome === 'pines' || biome === 'jungle';
  for (let i=0; i<rushSeeds.length; i++) {
    const [a,b,c,d] = rushSeeds[i];
    const t = (a+clock*(.95+c*1.9))%1, q = .55 + .67*t*t;
    const vertical = i%5===0;
    const dx = vertical ? (b-.5)*w : i%2 ? w-cx : -cx;
    const dy = vertical ? (i%2 ? h-cy : -cy) : (b-.5)*h*1.28;
    const x = cx + dx*q, y = cy + dy*q;
    if (i < 70 && (lines || boost)) {
      const length = (.05+.23*c)*(lines+.85*boost);
      g.strokeStyle = boost && d<.7 ? colour : '#fff6da';
      g.lineWidth = .85+d*2.2;
      g.globalAlpha = Math.min(.78,(.14+.41*d)*(lines+boost)*t);
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+dx*length,y+dy*length); g.stroke();
    } else if (i>=70 && (specks || boost)) {
      const spark = boost && (i%3 || !specks);
      const size = (.7+3*t)*(.65+d);
      g.globalAlpha = spark ? boost*.9 : Math.min(.7,speed/85)*t;
      g.fillStyle = spark ? colour : snow ? '#ffffff' : leaves ? (d>.6?'#ffb257':'#aacc64') :
        biome==='city' ? '#a9eeff' : '#ffdf9b';
      g.beginPath(); g.ellipse(x,y,size*(spark?2:1),size*(snow?.8:.4),clock*3+a*9,0,Math.PI*2); g.fill();
    }
  }
  g.globalAlpha = 1;
}

// Short tapered ribbons follow real rear lamp positions and are depth-tested
// against the world. Keep the entire field in one reusable dynamic mesh.
const tailRibbon = (() => {
  const positions = new THREE.BufferAttribute(new Float32Array(128*18),3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',positions);
  const mesh = new THREE.Mesh(geo,new THREE.MeshBasicMaterial({ color:0xff263c,transparent:true,
    blending:THREE.AdditiveBlending,opacity:.6,depthWrite:false,side:THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.visible = false;
  scene.add(mesh);
  return mesh;
})();
const lampPoint = new THREE.Vector3();
function updateTrails() {
  const geo = tailRibbon.geometry, pos = geo.attributes.position;
  let n = 0;
  if (gfx.trails && NIGHT && state === 'race' && !quietMenus.matches) for (const c of cars) {
    if (c.isPlayer || c.speed<16 || Math.hypot(c.x-player.x,c.z-player.z)>90) continue;
    const m = c.model, length = Math.min(2.6,(c.speed-16)*.06);
    m.chassis.updateWorldMatrix(true,false);
    for (const glow of m.glows) {
      if (n+6>pos.count) break;
      const {x,y,z} = lampPoint.copy(glow.position).applyMatrix4(m.chassis.matrixWorld);
      const X=x-Math.sin(c.heading)*length, Y=y+Math.sin(c.tilt||0)*length, Z=z-Math.cos(c.heading)*length;
      pos.setXYZ(n++,x,y-.075,z); pos.setXYZ(n++,x,y+.075,z); pos.setXYZ(n++,X,Y+.01,Z);
      pos.setXYZ(n++,x,y-.075,z); pos.setXYZ(n++,X,Y+.01,Z); pos.setXYZ(n++,X,Y-.01,Z);
    }
  }
  geo.setDrawRange(0,n); tailRibbon.visible = n>0;
  if (n) pos.needsUpdate=true;
}

// A translucent spinning band softens the spokes as wheel speed increases.
const wheelBands = new Map();
function blurWheels(car) {
  const m = car.model;
  const amount = gfx.spin && state === 'race' && !quietMenus.matches &&
    (car.isPlayer || Math.hypot(car.x-player.x,car.z-player.z)<40) ? smooth01((Math.abs(car.speed)-7)/32) : 0;
  if (!amount && !m.bands) return;
  if (!m.bands) {
    const w = designGeo[m.design].wheel;
    if (!wheelBands.has(m.design)) wheelBands.set(m.design,new THREE.RingGeometry(.16*w.r,.66*w.r,32).rotateY(Math.PI/2));
    const mat = m.parts.spin = new THREE.MeshLambertMaterial({color:w.rim,transparent:true,depthWrite:false,side:THREE.DoubleSide});
    m.bands = m.wheels.map(wheel=>{
      const band = new THREE.Mesh(wheelBands.get(m.design),mat);
      band.position.x = Math.sign(wheel.parent.position.x)*(w.w/2+.014);
      wheel.add(band);
      return band;
    });
  }
  if (m.parts.rims.vertexColors) m.parts.spin.color.setHex(designGeo[m.design].wheel.rim);
  else m.parts.spin.color.copy(m.parts.rims.color);
  m.parts.spin.opacity = amount*.8;
  for (const band of m.bands) band.visible = amount>0;
}
