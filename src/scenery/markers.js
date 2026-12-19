// Paired markers provide a regular speed reference close to the barrier.
// Keep every post outside the wall. Overhead gates need a long unobstructed run.
let rushGates = [];
function buildSpeedMarkers(th) {
  rushGates = [];
  if (!gfx.markers) return;
  const batches = new Map(), obj = new THREE.Object3D(), kind = th.scenery;
  const colour = { pines:0xffbe56, jungle:0x79efad, snowpines:0xff492e, beach:0x36d9e6, cactus:0xf76d36, city:0x5ddfff }[kind];
  const light = th.night || NEON(th) ? 'lamp' : 'box';
  function box(i,off,y,w,h,d,c,shape='box',along=0,roll=0) {
    obj.position.set(PX[i]+NX[i]*off+TX[i]*along,H[i]+roadRise(i, off)+y,PZ[i]+NZ[i]*off+TZ[i]*along);
    obj.rotation.set(0,Math.atan2(TX[i],TZ[i]),Math.atan(roadSlope(i, off))+roll,'YXZ');
    obj.scale.set(w,h,d); obj.updateMatrix();
    if (!batches.has(shape)) batches.set(shape,[]);
    batches.get(shape).push([obj.matrix.clone(),c]);
  }
  const stride = Math.max(1,Math.round(16/SEG));
  for (let i=stride; i<SAMPLES; i+=stride) {
    if (TUN[i] || TRACK.data.SHED?.[i] || TRACK.data.TOP?.[i]) continue;
    for (const side of [-1,1]) {
      const off = side*(wallAt(i)+.22), k = i/stride;
      const city = kind==='city', tall = kind==='beach' && k%5===0 && !BR[i];
      const height = tall ? 4.7 : city ? 1.22 : kind==='snowpines' ? 2.25 : 1.67;
      box(i,off,height/2,.18,height,.22,kind==='pines'?0x684733:0x303442);
      box(i,off,height-.13,.21,.25,.26,colour,light);
      if (tall) box(i,off,height-.56,.08,.85,2.25,side>0?colour:0xff704c,'box',1.1);
      if (city) box(i,off,1.08,.24,.09,2.8,colour,light);
      if (BR[i] || onHw(i) || Math.abs(BANK[i])>.18) continue;
      if (kind==='snowpines' && k%5===0 && !peakBlocked(PX[i]+NX[i]*off,PZ[i]+NZ[i]*off)) {
        box(i,off+side*5,0,3.2,3.9,5,0x78869e,'rock');
        box(i,off+side*5,1.65,3,2.62,4.8,0xf2fcff,'rock');
      }
      if (kind==='cactus' && side===1 && k%4===0 && !TRACK.quarry) {
        const pole=off+2.3;
        box(i,pole,3.5,.25,11,.25,0x754332);
        box(i,pole,8,3.2,.22,.23,0x704434);
        for (const d of [-1,1]) box(i,pole+d*1.28,8.25,.23,.42,.22,0xcabfa9);
      }
      if (kind==='jungle' && k%9===0) {
        const trunk = off + side*3;
        box(i,trunk,3.7,.55,10,.65,0x503a2a);
        box(i,trunk,8,2.4,1.7,4,0x438739,'rock');
        for (const d of [-2,0,2]) box(i,trunk-side,6.6,.17,3.6,.16,0x38772d,'box',d);
      }
      if (kind==='jungle' && k%3===0) {
        for (const d of [-1,0,1]) box(i,off+side*1.7,1.06,.42,2.9,.46,d?0x37783c:0x96c445,'rock',d*.58,d*.32);
      }
      if ((kind==='pines' || kind==='beach') && k%2===0 && Math.abs(BEND[i])<.008) {
        const rail=side*(wallAt(i)+1.3), timber=kind==='pines'?0x935535:0xdeaa68;
        for (const d of [-3,3]) box(i,rail,.15,.21,3.1,.25,timber,'box',d);
        for (const y of [.87,1.42]) box(i,rail,y,.18,.21,6.6,timber);
        if (kind==='pines') for (const d of [-2,-1,1,2])
          box(i,rail,.97,.28,.27,.3,d<0?0xffc548:0xff7d9f,'rock',d);
      }
    }
  }
  const span = Math.ceil(28/SEG);
  for (let i=Math.ceil(95/SEG);i<SAMPLES-Math.ceil(200/SEG);i++) {
    if (TUN[i] || BR[i] || TRACK.data.SHED?.[i] || Math.abs(BANK[i])>.04) continue;
    let clear = true;
    for (let j=0;j<SAMPLES;j++) {
      if (Math.abs(loopDelta(j-i)) <= span) {
        if (TUN[j] || BR[j] || TRACK.data.SHED?.[j] || Math.abs(BEND[j])>.0035) { clear=false; break; }
      } else if (Math.hypot(PX[j]-PX[i],PZ[j]-PZ[i]) < 27) { clear=false; break; }
    }
    if (!clear) continue;
    rushGates.push(i);
    const w = wallAt(i)+.55;
    for (const side of [-1,1]) {
      box(i,w*side,3.8,.53,9,.68,0x2b3146);
      box(i,w*side,5.2,.56,2.6,.72,colour,light);
      for (let j=0;j<4;j++) box(i,side*(w-1.2-j*1.1),7.83,.64,.62,1.04,colour,light);
    }
    box(i,0,7.85,(2*w+.8)*Math.hypot(1,BANK[i]),1.14,1,0x22263a);
    box(i,0,7.34,2*w,.13,1.06,colour,light);
    i += Math.ceil(350/SEG);
  }
  drawLandmarkBatches(batches);
}
