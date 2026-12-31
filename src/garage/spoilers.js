// ---------------------------------------------------------------- spoilers (12-24)
// Joshua 12-24: a Garage look called Spoiler. Every car offers Default (its own, exclusive to it), None, or one of
// these. Each is shaped for the car that wears it: where it may stand comes from SPOILER_AT, and its feet are cut
// to the car's own surface, so nothing floats or sinks in. No dorsal fins, and nothing a car already has.
// The parts of a car's own spoiler are marked with P.spoiler(...) in car-designs.js, so they can come off.
// Prices are in CREDIT_LOOKS (career.js). Car space: x across, y up, z forward, in metres.
// zf..zr: the part of the deck or roof a spoiler may stand on; w: half the width there; h: height scale
const SPOILER_AT = {
  minos: { zf: -1.72, zr: -1.94, w: .74 }, kuruma: { zf: -1.69, zr: -1.936, w: .79 }, drifter: { zf: -1.57, zr: -1.991, w: .838 }, raijin: { zf: -1.52, zr: -1.96, w: .83 },
  mallardo: { zf: -1.62, zr: -1.975, w: .814 }, zeno: { zf: -1.6, zr: -2.04, w: .85 }, donza: { zf: -1.72, zr: -2.12, w: .88 }, volta: { zf: -1.6, zr: -1.92, w: .844 },
  oasis: { zf: 0.02, zr: -.63, w: .6, h: .55, kind: 'cage' }, dune: { zf: -1.35, zr: -1.78, w: .84, h: .6, kind: 'roof' }, rally: { zf: -1.02, zr: -1.41, w: .74, h: .7, kind: 'roof' },
  scorpion: { zf: -1.62, zr: -1.79, w: .8, h: .6, kind: 'roof' }, buck: { zf: -1.58, zr: -1.97, w: .8 }, gt: { zf: -1.66, zr: -2.038, w: .82 }, eagle: { zf: -1.74, zr: -1.967, w: .855 },
  rocket: { zf: -1.55, zr: -1.914, w: .825 }, dyna: { zf: -1.45, zr: -1.853, w: .821, kind: 'bed' }, watta: { zf: -.98, zr: -1.29, w: .696, h: .7, kind: 'roof' },
  ampera: { zf: -1.52, zr: -1.88, w: .78 }, omega: { zf: -1.6, zr: -1.981, w: .84, kind: 'pods' }
};
// Retro Fins on the cars that need their own spot: [x, front, back, height]. Scorpion: outside the roof rack;
// Mesa and Watta: on the shoulders beside the rear glass
const SPOILER_FINS = { minos: [.785, -1.3, -1.92, .32], scorpion: [.83, -.95, -1.78, .26], rally: [.834, -1.12, -1.811, .3], watta: [.815, -1.05, -1.687, .28], dune: [.83, -.95, -1.79, .26] };
const spoilerSpots = {};
function spoilerSpot(design) {
  if (spoilerSpots[design]) return spoilerSpots[design];
  const g = carShell(design, true), c = Object.assign({ h: 1, kind: 'deck', id: design, wide: g.body.max.x }, SPOILER_AT[design]);
  const top = [g.paint, g.glass, g.detail, g.parts.trim], seen = {};
  // the car's own surface under a point (Oasis has no deck or roof: its spoilers stand on a flat panel on the cage)
  c.y = (x, z) => {
    if (c.kind === 'cage') return 1.812;
    const k = x.toFixed(3) + z.toFixed(3);
    return k in seen ? seen[k] : (seen[k] = skinHit(top, 1, 1, x, z) || 0);
  };
  c.top = Math.max(...[0, .3, .6].map(x => c.y(x * c.w / .8, c.zr + .06)));
  return spoilerSpots[design] = c;
}
// faces of a closed shape all looking outwards
function outward(geo) {
  const p = geo.attributes.position.array, ix = geo.index.array;
  let v = 0;
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
  }
  if (v < 0) for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  geo.computeVertexNormals();
}
// The tools the designs are made with. A part's colour is 'paint' (the body colour and finish), 'trim' or 'chrome'
// (those Body colours), 'neon' or 'lamp' (they shine at night), or a fixed colour.
function spoilerKit(c) {
  const parts = { paint: [], trim: [], chrome: [], detail: [], light: [] }, glows = [];
  const add = (geo, k) => {
    if (k === 'paint') parts.paint.push([geo]);
    else if (k === 'trim') parts.trim.push([geo, COL.trim]);
    else if (k === 'chrome') parts.chrome.push([geo, COL.chrome]);
    else if (k === 'neon' || k === 'lamp') parts.light.push([geo, k === 'neon' ? 0xa8fbff : 0xff2a3c]);
    else parts.detail.push([geo, k]);
    return geo;
  };
  const glow = (...p) => glows.push(p);           // soft light in the air: x, y, z, width, height
  // a skin through closed outlines ([x, y, z] points), with flat ends
  function loft(rings, k, cap = true) {
    const n = rings[0].length, p = [], ix = []; rings.forEach(r => r.forEach(q => p.push(...q)));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
    if (cap) for (const e of [0, rings.length - 1]) { const o = p.length / 3, c = [0, 1, 2].map(d => rings[e].reduce((s, q) => s + q[d], 0) / n); rings[e].forEach(q => p.push(...q)); p.push(...c); for (let j = 0; j < n; j++) e ? ix.push(o + j, o + (j + 1) % n, o + n) : ix.push(o + (j + 1) % n, o + j, o + n); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); outward(geo); add(geo, k); return geo;
  }
  // wing section at x: middle of the chord at (y, z), nose lower than tail by pitch, with a small flick at the back
  const SEC = [[.5, 0], [.44, .32], [.3, .5], [.05, .52], [-.25, .4], [-.42, .42], [-.5, .5], [-.5, .2], [-.4, 0], [-.2, -.1], [.1, -.3], [.35, -.38], [.46, -.25]];
  const sec = (x, y, z, ch, th, pitch = .14) => { const cs = Math.cos(pitch), sn = Math.sin(pitch); return SEC.map(([a, b]) => { const u = a * ch, v = b * th; return [x, y + v * cs - u * sn, z + u * cs + v * sn]; }); };
  const blade = (k, half, f, n = 16) => loft(Array.from({ length: n + 1 }, (_, i) => { const x = half * (2 * i / n - 1); return sec(x, ...f(Math.abs(x) / half, x)); }), k);
  // a plate standing along the car: outline in [z, y], thickness t, at x, leaning out by lean (about y0)
  function plate(k, pts, t, x, lean = 0, y0 = 0, smooth = false) {
    const s = new THREE.Shape(); s.moveTo(...pts[0]); if (smooth) s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new THREE.Vector2(...p))); else pts.slice(1).forEach(p => s.lineTo(...p));
    const b = Math.min(.007, t * .3), geo = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 5 });
    geo.translate(0, 0, -(t - 2 * b) / 2); geo.rotateY(-Math.PI / 2); const p = geo.attributes.position;
    if (lean) { for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + (p.getY(i) - y0) * lean); geo.computeVertexNormals(); }
    geo.translate(x, 0, 0); return add(geo, k);
  }
  // the car's surface along z at x, sunk a little: a flush foot for posts and fins (front to back)
  const foot = (x, z0, z1, n = 6, sink = .02) => Array.from({ length: n + 1 }, (_, i) => { const z = z0 + (z1 - z0) * i / n; return [z, Math.min(c.y(x - .02, z), c.y(x + .02, z), c.y(x, z)) - sink]; });
  const ball = (x, y, z, r, k, sz = 1) => { const geo = new THREE.SphereGeometry(r, 9, 6); geo.scale(1, 1, sz); geo.translate(x, y, z); return add(geo, k); };
  // a round bar through the points, with round ends
  const tube = (pts, r, k, seg = 24) => {
    for (const p of [pts[0], pts[pts.length - 1]]) { const end = new THREE.SphereGeometry(r, 8, 6); end.translate(...p); add(end, k); }
    return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, 8), k);
  };
  return { parts, glows, add, glow, loft, sec, blade, plate, foot, tube, ball };
}
// The exposed deck differs from the width at the axles. Use the measured
// landing area for the feet, the rear quarters for the tips of a free wing.
function wingFit(c) {
  const roof = c.kind === 'roof' || c.kind === 'cage';
  const bed = c.kind === 'bed', pods = c.kind === 'pods';
  const short = c.id === 'minos' || bed;
  const span = roof ? c.w + .075 : Math.min(c.wide - .025, c.w + .128);
  const feet = pods ? .686 : bed ? .771 : roof ? c.w * .72 : c.w * .55;
  const rear = c.zr + .012;
  const front = Math.min(c.zf, rear + (short ? .079 : .189));
  const base = Math.max(c.top, c.y(feet, front), c.y(feet, rear), c.y(0, front));
  return { roof, bed, pods, span, feet, rear, front, base, z: c.zr - (roof ? .073 : .045) };
}

// Lean the uprights back from two short plinths. The bottom follows the
// finished metal under each mounting pad, including ridges and sloping boots.
function wingStands(c, K, x, y, z, colour = 'trim') {
  const { front, rear } = wingFit(c);
  for (const s of [-1, 1]) {
    const xx = s * x, pad = K.foot(xx, front, rear, 5, .012);
    const top = pad.slice().reverse().map(([a, b]) => [a, b + .033]);
    K.plate('trim', [...pad, ...top], .102, xx);
    K.plate(colour, [...pad, [z - .059, y], [z + .067, y]], .051, xx);
    const h = (y + pad[2][1]) * .5;
    K.ball(xx + s * .03, h, (z + pad[2][0]) * .5, .015, 'chrome');
  }
}

// A continuous return along a tailgate or deck. Use different heights at
// the leading edge and the two rear corners, especially on the Omega.
function deckLip(c, K, drag) {
  const { front, rear, pods, span, base, roof } = wingFit(c);
  const w = c.w - .024, end = c.zr - (drag ? .238 : .138) * (roof ? .8 : 1);
  const rise = (drag ? .306 : .152) * c.h;
  const at = t => {
    const x = t * w, q = t * t;
    // Keep the valley between the Omega's two raised fenders.
    const deck = pods ? lerp(c.y(0, rear), base, smooth01((Math.abs(t)-.37)/.5)) : base;
    const y = deck + rise * (drag ? 1 - .08 * q : .88 + .12 * q);
    const z = end + (drag ? .055 : .118) * q;
    const lead = lerp(front, rear, .15 * q);
    const bottom = K.foot(x, lead, rear, 4, .026);
    const h = c.y(x, lead);
    return [[x,h+.004,lead], [x,lerp(h,y,.31),lerp(lead,z,.39)], [x,y-.024,z+.045],
      [x,y,z+.009], [x,y-.011,z-.011], [x,y-.045,z], ...bottom.reverse().map(([a,b]) => [x,b,a])];
  };
  K.loft(Array.from({length: 29}, (_, i) => at(i / 14 - 1)), 'paint');
  const edge = Array.from({length: 19}, (_, i) => at(i / 9 - 1)[3]);
  K.tube(edge, drag ? .021 : .014, 'trim', 26);
  if (!drag) {
    K.tube(edge.slice(6, 13).map(([x,y,z]) => [x,y-.024,z-.019]), .012, 'lamp', 12);
    return;
  }
  for (const s of [-1, 1]) {
    const x = s * (w - .02), [, , , [ , y, z]] = at(s);
    K.plate('trim', [...K.foot(x, front, rear), [z-.047,y-.085], [z-.035,y+.063],
      [z+.071,y+.06]], .03, x);
    const q = s * (pods ? .21 : Math.min(.342, span * .42));
    const [, y1, z1] = at(q / w)[3];
    const footZ = c.y(q, c.zr - .036) > .65 ? c.zr - .036 : rear;
    K.tube([[q,c.y(q,footZ)-.012,footZ], [q,y1-.029,z1-.006]], .014, 'chrome', 3);
  }
}

const SPOILERS = {
  stock: { name: 'Default' }, none: { name: 'None' },
  twin: { name: 'Twin Deck', make(c, K) {
    const { span: w, feet, z, base } = wingFit(c);
    const y = base + .177 * c.h, upper = y + .168 * Math.max(.7, c.h);
    wingStands(c, K, feet, y, z);
    K.blade('trim', w, t => [y + .022*t*t, z + .044*t*t, .318 - .077*t, .079]);
    K.blade('paint', w, t => [upper + .021*t*t, z - .079 + .04*t*t, .236 - .04*t, .086, .215]);
    for (const s of [-1, 1]) {
      K.plate('paint', [[z+.21,y-.038],[z+.186,y+.044],[z+.044,upper+.071],
        [z-.183,upper+.078],[z-.217,upper+.056],[z-.136,y-.063]], .047, s*w);
      for (const [a,b] of [[.04,y+.023],[-.066,upper+.045]]) K.ball(s*(w+.026),b,z+a,.014,'chrome');
    }
  } },
  whale: { name: 'Whale Tail', make: (c, K) => deckLip(c, K, false) },
  hoop: { name: 'Hoop Wing', make(c, K) {
    const { front, rear, z, base, bed } = wingFit(c);
    const w = bed ? .79 : c.w - .052, y = base + .252*c.h;
    // Join the two curved legs and the crown in one skin. Each ring
    // turns from upright to horizontal around the shoulder.
    const rings = [], n = 14, p = .122 * c.h;
    function ring(x, h, a, centre, half, thickness, foot) {
      rings.push(Array.from({length:n}, (_, i) => {
        const t = i * 2 * Math.PI / n;
        const u = Math.cos(t), v = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** .54 * thickness;
        const l = centre + half*u;
        return [x+v*Math.cos(a), (foot ? c.y(x,l)-.023 : h-.013*u) + v*Math.sin(a), l];
      }));
    }
    ring(w,0,0,(front+rear)/2,(front-rear)/2,.057,true);
    ring(w-.006,y-p-.034,.09,z+.072,.133,.052);
    for (let k=0;k<=6;k++) {
      const a=k*Math.PI/12;
      ring(w-.018-p*(1-Math.cos(a)), y-p+p*Math.sin(a), a, z+.021*Math.cos(a), .129, .046-.009*Math.sin(a));
    }
    for (let i=1;i<=7;i++) {
      const t=1-i/7;
      ring((w-.018-p)*t,y+.024*(1-t*t),Math.PI/2,z-.04*(1-t*t),.129,.037);
    }
    K.loft([...rings,...rings.slice(0,-1).reverse().map(row=>row.map(([x,h,l])=>[-x,h,l]))], 'paint');
    K.tube([[-.262,y+.026,z-.163],[0,y+.027,z-.17],[.262,y+.026,z-.163]],.013,'lamp',12);
  } },
  light: { name: 'Light Blade', make(c, K) {
    const { span:w, feet, z, base } = wingFit(c), y = base+.209*c.h, tip=y+.041*c.h;
    const line = t => [lerp(y,tip,t*t),z+.092*t*t,.255-.058*t*t,.078,.11];
    const [py,pz] = line(feet/w);
    wingStands(c, K, feet, py, pz);
    K.blade('trim',w,line,24);
    const lights = Array.from({length:23},(_,i)=>{
      const t=(i-11)/11, [h,l,ch]=line(t);
      return [t*w,h+.018,l-ch*.488];
    });
    K.tube(lights,.022,'neon',32);
    for (const i of [3,8,14,19]) {
      const [x,h,l]=lights[i];
      K.glow(x,h,l-.024,.409,.13);
    }
    for (const s of [-1,1]) K.plate('paint',[[z+.211,tip+.032],[z-.041,tip+.057],
      [z-.036,tip-.024],[z+.128,tip-.046]],.045,s*w);
  } },
  bat: { name: 'Bat Wing', make(c, K) {
    const { span:w, feet, base, z } = wingFit(c);
    const y = base+.157*c.h, h=t=>y+.088*c.h*t*t;
    const lead=t=>z+.135-.235*t*t;
    const trail=t=>z-.176-.17*t*t+.114*Math.abs(Math.sin(3*t*Math.PI));
    const rings = Array.from({length:49}, (_,i)=>{
      const x = w*(i/24-1), t=Math.abs(x)/w, a=lead(t), b=trail(t);
      return [[a,-.022],[a-.054,.029],[(a+b)/2,.037],[b,.034],[b-.017,.001],[(a+b)/2,-.031]]
        .map(([l,d])=>[x,h(t)+d+(a-l)*.13,l]);
    });
    K.loft(rings,'trim');
    const t=feet/w;
    wingStands(c,K,feet,h(t)+.02,(lead(t)+trail(t))*.5);
    for (const t of [-1,-2/3,-1/3,0,1/3,2/3,1]) {
      const row=rings[Math.round(24*(t+1))];
      K.tube(row.slice(1,4),.018,'paint',6);
    }
  } },
  gull: { name: 'Gull Wing', make(c, K) {
    const { span:w, feet, z, base } = wingFit(c);
    // Scale the whole tip with the mount so roof wings stay below the sightline.
    const y=base+.141*c.h, tip=y+.082*c.h;
    const line=t=>[lerp(y,tip,t*t),z-.121*t*t,.316-.156*t*t,.087,.153];
    const [h,l]=line(feet/w);
    wingStands(c,K,feet,h,l,'paint');
    K.blade('paint',w,line,32);
    for (const s of [-1,1]) K.plate('trim',[[z-.034,tip-.046],[z-.049,tip+.001],[z-.181,tip+.068*c.h],
      [z-.245,tip+.061*c.h],[z-.205,tip-.032]],.049,s*w,.16*s,tip);
  } },
  fins: { name: 'Retro Fins', make(c, K) {
    const { feet, front, rear, roof, bed, pods } = wingFit(c);
    const [x,z0,z1,height] = SPOILER_FINS[c.id] ||
      [bed || pods ? feet : c.w-.086, roof ? front+.26 : rear+.636, rear+.016, roof ? .235 : .318];
    for (const s of [-1,1]) {
      const f=K.foot(x*s,z0,z1,18), h=f[18][1], cap=[];
      for (let i=0;i<=18;i++) {
        const t=i/18;
        cap.push([f[i][0]-.135*t*t, f[i][1]+.019+height*t**1.64]);
      }
      K.plate('paint',[...f,[z1-.042,h+.077],...cap.slice().reverse()],.077,s*x,s*.205,h);
      K.tube(cap.slice(2).map(([z,y])=>[s*(x+.205*(y-h)),y-.004,z]),.014,'chrome',18);
      for (const d of [.42,.66]) {
        const a=s*(x+.205*height*d), b=h+height*d, z=z1-.135*d;
        K.ball(a,b,z,.041,'trim',1.36);
        K.ball(a,b,z-.027,.032,'lamp',1.38);
      }
    }
  } },
  drag: { name: 'Drag Wing', make: (c, K) => deckLip(c, K, true) },
  surf: { name: 'Surfboard', make(c, K) {
    const { span, feet, z, base } = wingFit(c), w=span+.065, y=base+.237*c.h;
    const row=(t,k=1)=>Array.from({length:14}, (_,i)=>{
      const a=i*Math.PI/7, u=Math.sin(a);
      const half=.203*Math.sqrt(Math.max(.002,1-Math.abs(t)**2.4))*(1-.152*t);
      return [w*t, y+.059*c.h*t**4+.037*k*Math.sign(u)*Math.abs(u)**.58, z+half*k*Math.cos(a)];
    });
    K.loft(Array.from({length:41}, (_,i)=>row(i/20-1)),0xffefd2);
    for (const [t,b,col] of [[-.72,.166,0x169997],[-.52,.052,0xff6438],[.34,.108,0xff6438],[.485,.114,0xffbd38]]) {
      K.loft(Array.from({length:7},(_,i)=>row(t+b*i/6,1.031)),col);
    }
    wingStands(c,K,feet,y+.059*c.h*(feet/w)**4,z);
    for (const s of [-1,1]) {
      const a=feet/w;
      const band=Array.from({length:16},(_,i)=>[s*feet, y+.059*c.h*a**4+.046*Math.sin(i*Math.PI/8),
        z+.21*Math.sqrt(1-a**2.4)*(1-s*.152*a)*Math.cos(i*Math.PI/8)]);
      K.tube([...band,band[0]],.014,'trim',20);
    }
    K.plate(0x169997,[[z+.079,y+.039],[z-.077,y+.053],[z-.104,y-.117],[z-.025,y-.081]],.019,-.82*w);
  } }
};
// one design's shapes for one car, made the first time they are needed
function spoilerGeo(design, id) {
  const g = designGeo[design], all = g.spoilers || (g.spoilers = {});
  if (all[id]) return all[id];
  const c = spoilerSpot(design), K = spoilerKit(c);
  if (c.kind === 'cage') K.loft([-.66, .66].map(x => [[x, 1.77, .08], [x, 1.812, .08], [x, 1.812, -.68], [x, 1.77, -.68]]), 'trim');
  SPOILERS[id].make(c, K);
  const { paint, ...rest } = K.parts, geo = { glows: K.glows };
  if (paint.length) geo.paint = mergeGeos(paint);
  for (const k in rest) if (rest[k].length) geo[k] = mergeColoured(rest[k]);
  return (all[id] = geo);
}
const spoilerGlow = new THREE.SpriteMaterial({ map: softDot, color: 0x3ff2ff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false });
// does this car come with a spoiler of its own?
const hasStockSpoiler = design => !!designGeo[design].plain;
// the body-coloured part of the spoiler a car wears, for vinyls and stripes to run over
const spoilerPaint = m => { const s = SPOILERS[m.spoilerOn].make && spoilerGeo(m.design, m.spoilerOn); return s && s.paint ? s : null; };
// put a spoiler on a car model: 'stock' (its own), 'none', or one of SPOILERS
function applySpoiler(m, id) {
  if (!SPOILERS[id]) id = 'stock';
  if (m.spoilerOn === id) return;
  const g = carShell(m.design, id !== 'stock');
  m.spoilerOn = id;
  for (const k in m.skin) m.skin[k].geometry = g[k] || g.parts[k];
  if (m.spoiler) { m.chassis.remove(m.spoiler); m.spoiler = null; }
  if (!SPOILERS[id].make) return;
  const s = spoilerGeo(m.design, id), mats = { paint: m.paint, trim: m.parts.trim, chrome: m.parts.chrome, detail: detailMat, light: lightMat };
  m.spoiler = new THREE.Group();
  for (const k in mats) if (s[k]) { const o = new THREE.Mesh(s[k], mats[k]); o.castShadow = true; m.spoiler.add(o); }
  for (const [x, y, z, w, h] of s.glows) { const o = new THREE.Sprite(spoilerGlow); o.position.set(x, y, z); o.scale.set(w, h, 1); m.spoiler.add(o); }
  m.chassis.add(m.spoiler);
}
