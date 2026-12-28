// ---------------------------------------------------------------- sky life
// Something to look at in the top half of the screen (Joshua 12-23): clouds, and blimps, balloons, birds
// and more by biome. Looks only. The dome and night stars each use one draw call: every cloud is one mesh, everything that flies is
// another, and the graphics card does the moving. Switch: gfx.sky (on in every preset).
// Objects stand ahead of the straighter parts of the lap, so each one comes up in front of the driver.
// They have their own random numbers, so the trees, props and ads stay where they are.
//   clouds [count, share of thin streaks], day and night: what flies, in order round the lap
const SKY_LIFE = {
  pines:     { clouds: [15, 0.3], day: ['blimp', 'balloon', 'geese', 'balloon', 'balloon'], night: ['balloon', 'lanterns', 'blimp', 'lanterns'] },
  cactus:    { clouds: [10, 0.6], day: ['balloon', 'stunt', 'balloon', 'blimp', 'eagles', 'balloon'], night: ['balloon', 'lanterns', 'blimp', 'balloon'] },
  snowpines: { clouds: [15, 0.3], day: ['glider', 'blimp', 'glider', 'eagles', 'balloon'], night: ['balloon', 'lanterns', 'blimp', 'lanterns'] },
  jungle:    { clouds: [16, 0.2], day: ['macaws', 'blimp', 'balloon', 'macaws', 'glider'], night: ['lanterns', 'blimp', 'lanterns', 'balloon'] },
  beach:     { clouds: [14, 0.3], day: ['banner', 'gulls', 'glider', 'blimp', 'gulls', 'balloon'], night: ['lanterns', 'blimp', 'balloon', 'lanterns'] },
  city:      { clouds: [12, 0.4], day: ['blimp', 'heli', 'balloon', 'banner', 'blimp', 'stunt'], night: ['blimp', 'heli', 'blimp', 'lanterns'] }
};
const SKY_GAP = 270;           // metres of lap for each object
const SKY_PAINT = [[0xe8433a, 0xfff1d8], [0x1f9fae, 0xffd257], [0xf08a24, 0x5a2d82], [0x3b6fd4, 0xfff1d8], [0xd9417f, 0xffc93c], [0x3fa45b, 0xfdf3c0]];
const skyLife = { dome: null, clouds: null, things: null, map: null };

// four clouds in a 2 x 2 sheet, the last one thin streaks. Red = how much light it catches, alpha = shape.
function cloudSheet() {
  if (skyLife.map) return skyLife.map;
  const R = seededRng(8123);
  skyLife.map = canvasTexture(1024, 512, g => {
    for (let c = 0; c < 4; c++) {
      const cell = document.createElement('canvas'), W = cell.width = 512, Hh = cell.height = 256, q = cell.getContext('2d');
      const puff = (x, y, r, light, a) => {
        const v = Math.round(255 * light), gr = q.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, `rgba(${v},${v},${v},${a})`); gr.addColorStop(0.62, `rgba(${v},${v},${v},${a * 0.9})`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
        q.fillStyle = gr; q.fillRect(x - r, y - r, 2 * r, 2 * r);
      };
      if (c === 3) {
        for (let k = 0; k < 9; k++) {
          const y = 60 + R() * 130, x = 150 + R() * 210, len = 90 + R() * 70;
          q.save(); q.translate(x, y); q.rotate(-0.06 + R() * 0.05); q.scale(1, 0.05 + R() * 0.07); q.translate(-x, -y);
          puff(x, y, len, 0.95, 0.5); q.restore();
        }
      } else {
        // heaps of round puffs on a flat base, the shaded ones first and the sunlit tops over them
        const humps = [0, 1, 2].map(k => [130 + k * 120 + (R() - 0.5) * 60, 55 + R() * 75]);
        const top = x => Math.max(...humps.map(([hx, hh]) => hh * Math.exp(-(((x - hx) / 75) ** 2))));
        for (const [n, light, lift, size] of [[34, 0.12, 0.35, 44], [40, 0.55, 0.7, 36], [46, 1, 1, 25]]) for (let k = 0; k < n; k++) {
          const x = 70 + R() * 372, t = top(x), y = 186 - t * lift * (0.45 + 0.55 * R()) - (light > 0.5 ? 10 : 0);
          puff(x, y, size * (0.5 + 0.5 * R()) * (0.55 + t / 130), clamp(light + (R() - 0.5) * 0.16, 0, 1), light === 1 ? 0.7 : 0.8);
        }
        q.globalCompositeOperation = 'destination-out';
        const base = q.createLinearGradient(0, 176, 0, 222);
        base.addColorStop(0, 'rgba(0,0,0,0)'); base.addColorStop(1, 'rgba(0,0,0,1)');
        q.fillStyle = base; q.fillRect(0, 176, W, Hh - 176);
      }
      g.drawImage(cell, (c % 2) * 512, (c >> 1) * 256);
    }
  });
  return skyLife.map;
}

// Horizon, lower sky, zenith and halo. The dome stays centred on the camera.
// City uses its existing night-forward, day-reverse lighting.
const SKY_PALETTES = {
  pines:     [[0xffbd68,0xe56778,0x381e72,0xffb551], [0x825391,0x342064,0x090c2b,0xc2aaff]],
  cactus:    [[0xffcf83,0xe97447,0x663868,0xff9139], [0xa43e52,0x4e1836,0x100e29,0xff947c]],
  snowpines: [[0xe1f7ff,0x65b4ef,0x174594,0xfffbe2], [0x436899,0x102d59,0x040f29,0x9edcff]],
  jungle:    [[0xd3ecc2,0x42b7ba,0x164875,0xffeca1], [0x418c82,0x124354,0x06122f,0x84fada]],
  beach:     [[0xffc08f,0xef789d,0x553b9e,0xffb373], [0x416fa4,0x172f68,0x080e30,0x83caff]],
  city:      [[0xf09db1,0x4664ae,0x191d56,0xffb3aa], [0xa24b99,0x361863,0x080829,0xcc93ff]]
};
function buildAtmosphere(kind) {
  const [horizon, low, high, halo] = SKY_PALETTES[kind][+NIGHT].map(c => new THREE.Color(c));
  const uniforms = { horizon: {value:horizon}, low: {value:low}, high: {value:high}, halo: {value:halo},
    lightDir: {value:new THREE.Vector3()}, time: {value:0}, detail: {value:0} };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, transparent: true, depthWrite: false,
    defines: { NIGHT_SKY: +NIGHT, AURORA: +(NIGHT && kind === 'snowpines'), BEAMS: +(NIGHT && kind === 'city') },
    vertexShader: `
      varying vec3 ray;
      varying float azimuth;
      void main(){
        ray = position;
        azimuth = uv.x * 6.2831853;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      varying float azimuth;
      uniform vec3 horizon, low, high, halo, lightDir;
      uniform float time, detail;
      void main(){
        vec3 d = normalize(ray);
        float y = max(0.,d.y);
        float a = azimuth;
        float dist = length(d-lightDir);
        vec3 col = mix(horizon,low,smoothstep(.01,.24,y));
        col = mix(col,high,smoothstep(.18,.72,y));
        float haze = 1.-smoothstep(.0,.24,y);
        col += .045*haze*halo*(.6+.4*sin(5.*a+22.*y));
        #if NIGHT_SKY
          col += halo*(.13*exp(-7.*dist)+.28*exp(-30.*dist));
        #else
          float shafts = max(0.,sin(41.*dot(d-lightDir,vec3(lightDir.z,0.,-lightDir.x))/(.16+dist)));
          col += halo*(.30*exp(-3.8*dist)+.32*exp(-13.*dist)+detail*.055*shafts*exp(-4.*dist));
        #endif
        #if AURORA
          float wave = 3.*a + .12*time;
          float fold = sin(7.*a+.22*time+1.4*sin(wave));
          float h = y-.23-.067*sin(wave)-.035*fold;
          float ribbon = smoothstep(-.024,.015,h)*exp(-max(h,0.)*9.);
          float threads = .78+.12*sin(153.*a+6.*fold+time)+.1*sin(92.*a-.46*time);
          col += detail*ribbon*threads*mix(vec3(.04,.69,.44),vec3(.48,.16,.72),smoothstep(.01,.22,h));
        #endif
        #if BEAMS
          float b = a*4.;
          float width = .019+.37*y;
          vec2 delta = abs(sin(vec2(b-.17,b+.17)+y*vec2(2.5*sin(time*.33),2.7*cos(time*.28))));
          vec2 beams = 1.-smoothstep(vec2(0.),vec2(width),delta);
          col += detail*(beams.x*vec3(.12,.31,.38)+beams.y*vec3(.35,.15,.32))*(1.-smoothstep(.08,.48,y));
        #endif
        gl_FragColor = vec4(col,1.);
      }`
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2890,64,32),mat);
  dome.renderOrder = -7;
  if (NIGHT) dome.add(buildStars(uniforms,kind));
  return dome;
}

// A single point cloud for the star field and a travelling, tapered meteor trail.
function buildStars(uniforms,kind) {
  const rnd = seededRng(917 + SAMPLES), positions = [], seeds = [];
  for (let i=0;i<1650;i++) {
    const a = rnd()*Math.PI*2, y = .08+.92*rnd(), r = Math.sqrt(1-y*y);
    positions.push(r*Math.sin(a),y,r*Math.cos(a));
    seeds.push(rnd());
  }
  for (let i=0;i<96;i++) { positions.push(0,0,0); seeds.push(-1-i/96); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {...uniforms, interval:{value:kind === 'cactus' ? 4.8 : 10.5}, pixel:{value:1}},
    transparent:true, blending:THREE.AdditiveBlending, depthWrite:false,
    vertexShader:`
      attribute float seed;
      uniform float time, detail, interval, pixel;
      uniform vec3 lightDir;
      varying float alpha;
      void main(){
        vec3 p = position;
        float size = .8 + seed*seed*1.45;
        alpha = (.26+.54*seed+.16*sin(time*(.8+seed)+seed*340.))*smoothstep(.09,.32,p.y)*smoothstep(.05,.25,length(p-lightDir));
        if(seed<0.){
          float tail = -1.-seed;
          float age = mod(time,interval)-.8;
          float u = clamp(age-.34*tail,0.,1.);
          float a = floor(time/interval)*2.4 + u*.47;
          p = normalize(vec3(sin(a),.63-.37*u,cos(a)));
          alpha = .56*detail*(1.-tail)*smoothstep(0.,.12,u)*(1.-smoothstep(.65,1.,u));
          size = 1.6+2.*(1.-tail);
        }
        gl_PointSize = max(1.,size*pixel);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p*2820.,1.);
      }`,
    fragmentShader:`
      varying float alpha;
      void main(){
        gl_FragColor = vec4(.83,.91,1.,alpha*(1.-smoothstep(.04,.5,length(gl_PointCoord-.5))));
      }`
  });
  const stars = new THREE.Points(geo,mat);
  stars.renderOrder = -6; stars.layers.set(1); stars.frustumCulled = false;
  return stars;
}

function buildClouds(th, plan) {
  const R = seededRng(5501 + SAMPLES), [count, thin] = plan.clouds, night = NIGHT;
  const pos = [], uv = [], size = [], idx = [], FAR = 2700, n = night ? Math.round(count * 0.75) : count;
  for (let k = 0; k < n; k++) {
    const streak = R() < thin, az = (k + 0.7 * R()) / n * Math.PI * 2;
    const el = streak ? 0.3 + 0.35 * R() : 0.17 + 0.3 * R() * R() + (k % 2) * 0.12;       // radians above the horizon
    const w = FAR * (streak ? 0.42 + 0.25 * R() : (0.24 + 0.2 * R()) * (0.75 + el)), h = w * (streak ? 0.36 : th.scenery === 'jungle' ? .73 : .5);
    const cell = streak ? 3 : Math.floor(R() * 3), flip = R() < 0.5, b = pos.length / 3;
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      pos.push(Math.sin(az) * Math.cos(el) * FAR, Math.sin(el) * FAR, Math.cos(az) * Math.cos(el) * FAR);
      size.push(x * w / 2, y * h / 2);
      uv.push(((cell % 2) + ((flip ? -x : x) * 0.496 + 0.5)) / 2, 1 - ((cell >> 1) + (0.5 - y * 0.496)) / 2);
    }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(size, 2));
  geo.setIndex(idx);
  // colours come from the track's own sky, so sunsets, clear days and nights all match
  const sky = k => new THREE.Color(th.sky[k][0]), light = new THREE.Color(th.light[0]);
  const lit = night ? sky(2).lerp(light, 0.32) : light.lerp(new THREE.Color(0xffffff), 0.45);
  const shade = night ? sky(1).lerp(sky(2), 0.45) : sky(1).lerp(sky(3), 0.6);
  if (gfx.sceneryLight && th.scenery === 'pines') {
    shade.setHex(night ? 0x222049 : 0x74396f);
    lit.setHex(night ? 0x999cd6 : 0xffce91);
  }
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { drift: {value:0}, rim: { value: gfx.sceneryLight ? .72 : 0 }, map: { value: cloudSheet() }, lit: { value: lit }, shade: { value: shade }, alpha: { value: night ? 0.7 : 0.92 },
      sunAt: { value: new THREE.Vector3(th.sun[2], th.sun[3], th.sun[4]).normalize() } },
    vertexShader: `
      attribute vec2 size; uniform float drift;
      varying vec2 vUv; varying vec3 vDir;
      void main() {                                    // always square to the picture, so no cloud leans at the edges
        float angle = drift * (.6 + position.y / 950.);
        vec3 centre = position;
        centre.xz = mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*centre.xz;
        vec4 at = modelViewMatrix * vec4(centre, 1.0);
        at.xy += size;
        vUv = uv; vDir = at.xyz * mat3(viewMatrix);
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      uniform sampler2D map; uniform vec3 lit, shade, sunAt; uniform float rim; uniform float alpha;
      varying vec2 vUv; varying vec3 vDir;
      void main() {
        vec4 t = texture2D(map, vUv);
        float facing = dot(normalize(vDir), sunAt);
        float a = t.a * alpha * (1.0 - smoothstep(0.975, 0.996, facing));    // never over the sun
        vec3 cloud = mix(shade, lit, t.r);
        float edge = smoothstep(.45, .99, facing) * (1.0 - t.a);
        gl_FragColor = vec4(mix(cloud, mix(lit, vec3(1.0), .4), rim * edge), a);
      }`
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -4;                               // behind the far hills
  return mesh;
}

// Collects coloured triangles. Every corner carries where its object is and how it moves:
//   home  the centre            move  circle radius (0 = hangs in place), turn rate, heading, bobbing height
//   wave  wing beat: height, phase     tex  u, v, kind (0 paint, 1 advert, 2 see-through)
function skyParts() {
  const solid = [], clear = [];
  let home = [0, 0, 0], move = [0, 0, 0, 0], big = 1;
  const c = new THREE.Color();
  return {
    at(h, m, k = 1) { home = h; move = [m[0] * k, m[1], m[2], m[3]]; big = k; },     // k: drawn this much bigger
    // paint: a colour, or a function of the triangle's middle (x, y, z, u) giving one
    add(geo, paint, { glow = 0, wave = null, tex = null } = {}) {
      const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, nr = g.attributes.normal, t = g.attributes.uv;
      for (let i = 0; i < p.count; i += 3) {
        const mid = k => (k(i) + k(i + 1) + k(i + 2)) / 3;
        const v = typeof paint === 'function' ? paint(mid(j => p.getX(j)), mid(j => p.getY(j)), mid(j => p.getZ(j)), t ? mid(j => t.getX(j)) : 0) : paint;
        c.set(v);
        for (let j = i; j < i + 3; j++) {
          const at = [p.getX(j), p.getY(j), p.getZ(j)], kind = tex ? tex(j, t) : [0, 0, 0];
          (kind[2] === 2 ? clear : solid).push([at.map(v => v * big), [nr.getX(j), nr.getY(j), nr.getZ(j)], home, move, [c.r, c.g, c.b, typeof glow === 'function' ? glow(...at) : glow], wave ? wave(...at) : [0, 0], kind]);
        }
      }
    },
    geometry() {
      const all = solid.concat(clear), out = new THREE.BufferGeometry();
      ['position', 'normal', 'home', 'move', 'paint', 'wave', 'tex'].forEach((name, k) => {
        if (all.length) out.setAttribute(name, new THREE.Float32BufferAttribute(all.flatMap(v => v[k]), all[0][k].length));
      });
      return out;
    }
  };
}
// a flat sheet through a grid of points: rows[i][j] = [x, y, z], u along the rows, v across
function skySheet(rows) {
  const pos = [], uv = [], idx = [], m = rows[0].length;
  rows.forEach((row, i) => row.forEach((p, j) => { pos.push(...p); uv.push(i / (rows.length - 1), j / (m - 1)); }));
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; idx.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const skyBox = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const skyRound = (w, h, d, x = 0, y = 0, z = 0, a = 10, b = 7) => new THREE.SphereGeometry(1, a, b).scale(w, h, d).translate(x, y, z);

// Each maker gets { P, x, y, z, face (the driver's heading there), R, ad, colours, night }. Nose is +z.
const SKY_MAKERS = {
  blimp({ P, x, y, z, face, R, ad, colours: [a, b], night }) {
    P.at([x, y, z], [0, 0, face + Math.PI / 2 * (R() < 0.5 ? 1 : -1) + (R() - 0.5) * 0.5, 2], 1.3);      // side on, so the advert reads
    P.add(new THREE.SphereGeometry(1, 16, 14).rotateX(Math.PI / 2).scale(9, 9, 31), (px, py, pz) => Math.abs(pz) > 23 || py < -5 ? a : b, { glow: night ? 0.42 : 0 });
    for (const s of [-1, 1]) {
      P.add(skyBox(8, 0.7, 9, s * 7, 0, -26), a, { glow: night ? 0.3 : 0 });
      P.add(skyBox(0.7, 8, 9, 0, s * 7, -26), a, { glow: night ? 0.3 : 0 });
      P.add(skyRound(1.1, 1.1, 2.2, s * 4.4, -9.5, -2, 6, 4), 0x3a3f4c);
      const rows = [];
      for (let i = 0; i <= 8; i++) {
        const pz = s * (18 - i * 4.5), r = 9.25 * Math.sqrt(1 - (pz / 31) ** 2), row = [];
        for (let j = 0; j <= 4; j++) { const t = -0.55 + j * 0.275 + 0.05; row.push([s * Math.cos(t) * r, Math.sin(t) * r, pz]); }
        rows.push(row);
      }
      const [v0, v1] = adV(ad);
      P.add(skySheet(rows), 0xffffff, { glow: night ? 0.95 : 0.25, tex: (j, t) => [t.getX(j), lerp(v0, v1, t.getY(j)), 1] });
    }
    P.add(skyBox(3.4, 2.8, 10, 0, -10, 2), 0x3a3f4c);
    P.add(skyBox(3.6, 1, 8.6, 0, -9.7, 2), night ? 0xffdf9a : 0x9fd4ea, { glow: night ? 1 : 0.3 });
    if (night) for (const s of [-1, 1]) P.add(skyRound(0.9, 0.9, 0.9, 0, 0, s * 31.4, 5, 4), s > 0 ? 0xffffff : 0xff4a4a, { glow: 1 });
  },
  balloon({ P, x, y, z, R, colours: [a, b], night }) {
    P.at([x, y, z], [0, 0, R() * 6.28, 4]);
    const shape = [[2, -15], [5.2, -11], [9.6, -5], [12.4, 1], [13, 5], [11.8, 10], [8.4, 14], [4, 16.2], [0, 17]].map(p => new THREE.Vector2(...p));
    const style = Math.floor(R() * 3), stripe = (px, py, pz, u) => style === 0 ? (Math.floor(u * 8) % 2 ? a : b) : style === 1 ? (py > -1 && py < 8 ? b : a) : (Math.floor(u * 16 + (py + 15) / 5) % 4 < 2 ? a : b);
    P.add(new THREE.LatheGeometry(shape, 16), stripe, { glow: night ? (px, py) => clamp(0.95 - (py + 15) / 38, 0.25, 0.95) : 0 });
    P.add(skyBox(3.2, 2.5, 3.2, 0, -21.5, 0), 0x7a4a2c);
    for (const s of [-1, 1]) for (const t of [-1, 1]) P.add(skyBox(0.18, 5.6, 0.18, s * 1.4, -17.8, t * 1.4), 0x4a3a34);
    P.add(skyBox(1, 1.6, 1, 0, -17, 0), 0xffc34a, { glow: 1 });
  },
  lanterns({ P, x, y, z, R }) {
    for (let k = 0; k < 16; k++) {
      P.at([x + (R() - 0.5) * 130, y + (R() - 0.5) * 60, z + (R() - 0.5) * 130], [0, 0, R() * 6.28, 3 + 3 * R()]);
      const s = 1.5 + R() * 0.9;
      P.add(new THREE.CylinderGeometry(s, s * 0.7, s * 2.4, 6), [0xffb347, 0xff8f3c, 0xffcf6b, 0xff7a5c][k % 4], { glow: 1 });
    }
  },
  glider({ P, x, y, z, R, colours }) {
    for (let k = 0; k < 2; k++) {
      const [a, b] = k ? SKY_PAINT[Math.floor(R() * SKY_PAINT.length)] : colours;
      P.at([x + k * 45, y + k * 16, z - k * 30], [40 + k * 14, (k ? -1 : 1) * 0.17, R() * 6.28, 4]);
      const rows = [];
      for (let i = 0; i <= 10; i++) { const t = (i / 10 - 0.5) * 2.1, w = 3.4 * Math.sqrt(1 - ((i / 10 - 0.5) * 1.7) ** 2); rows.push([-w, 0, w].map((d, j) => [Math.sin(t) * 12, Math.cos(t) * 12 - 3 + (j === 1 ? 0.9 : 0), d])); }
      P.add(skySheet(rows), (px, py, pz, u) => Math.floor(u * 10) % 2 ? a : b, { glow: 0.25 });
      for (const s of [-1, 1]) P.add(skySheet([[[s * 8.5, 3.6, 0], [s * 8.7, 3.6, 0]], [[0, -7, 0], [0.2, -7, 0]]]), 0x59606e);
      P.add(skyRound(0.9, 1.6, 1.1, 0, -8, 0, 6, 5), 0x2c3550);
    }
  },
  flock(o, colours, n, span, radius, rate, beat, vee) {
    const { P, x, y, z, R } = o;
    P.at([x, y, z], [radius, rate * (R() < 0.5 ? 1 : -1), R() * 6.28, 5]);
    for (let k = 0; k < n; k++) {
      const row = (k + 1) >> 1, bx = vee ? (k % 2 ? 1 : -1) * row * span * 0.95 : (R() - 0.5) * span * 9, bz = vee ? -row * span * 0.8 : (R() - 0.5) * span * 9, by = vee ? 0 : (R() - 0.5) * span * 5;
      const c = colours[k % colours.length], ph = R() * 6.28, s = span / 2, wave = px => [beat * Math.abs(px - bx) / s, ph];
      for (const w of [-1, 1]) {
        P.add(skySheet([[[bx, by, bz + s * 0.4], [bx, by, bz - s * 0.3]], [[bx + w * s * 0.55, by + s * 0.12, bz + s * 0.42], [bx + w * s * 0.55, by + s * 0.12, bz - s * 0.12]], [[bx + w * s, by, bz], [bx + w * s, by, bz - s * 0.08]]]),
          px => Math.abs(px - bx) > s * 0.6 ? c[1] : c[0], { wave });
      }
      P.add(skyRound(s * 0.13, s * 0.13, s * 0.6, bx, by, bz, 5, 4), c[0]);
    }
  },
  geese(o) { this.flock(o, [[0x6b5a4e, 0x2f2a2c]], 9, 8, 95, 0.12, 2.2, true); },
  eagles(o) { this.flock(o, [[0x5a3a26, 0x2c1d16]], 3, 11, 34, 0.24, 0.7, false); },
  gulls(o) { this.flock(o, [[0xffffff, 0x8c97a6]], 8, 7, 55, 0.17, 1.7, false); },
  macaws(o) { this.flock(o, [[0xe5342b, 0x2f6fe0], [0x2c86e8, 0xffc928], [0x35b04a, 0xe5342b]], 9, 7, 65, 0.18, 2, false); },
  plane(P, a, b) {
    P.add(skyRound(1.5, 1.7, 7, 0, 0, 0, 8, 6), a);
    P.add(skyBox(18, 0.4, 2.8, 0, -0.6, 1.4), b);
    P.add(skyBox(18, 0.4, 2.6, 0, 2.4, 1.8), b);
    for (const s of [-1, 1]) P.add(skyBox(0.3, 3, 0.8, s * 6, 0.9, 1.6), a);
    P.add(skyBox(6, 0.35, 1.8, 0, 0.4, -6), b);
    P.add(skyBox(0.35, 3, 2, 0, 1.6, -6.2), b);
    P.add(new THREE.CircleGeometry(2.6, 10).translate(0, 0, 7.1), 0xdfe6ee, { tex: () => [0.3, 0, 2] });
  },
  // three stunt planes in line, each trailing coloured smoke round the circle
  stunt({ P, x, y, z, R, colours: [a, b], night }) {
    const turn = R() * 6.28, dir = R() < 0.5 ? 1 : -1;
    [0xff5a4a, 0xffffff, 0x3fa9ff].forEach((smoke, k) => {
      const r = 120 + k * 16;
      P.at([x, y + k * 9, z], [r * dir, 0.26 * dir, turn - k * 0.17 * dir, 6], 1.35);
      this.plane(P, a, b);
      const rows = [];
      for (let i = 0; i <= 20; i++) { const t = 0.06 + i * 0.085, w = 0.5 + i * 0.17; rows.push([[dir * (r - r * Math.cos(t)), -w, -r * Math.sin(t)], [dir * (r - r * Math.cos(t)), w, -r * Math.sin(t)]]); }
      P.add(skySheet(rows), smoke, { glow: night ? 0.3 : 0.7, tex: (j, t) => [0.75 * (1 - t.getX(j)), 0, 2] });
    });
  },
  banner({ P, x, y, z, R, ad, colours: [a, b] }) {
    const r = 110, dir = R() < 0.5 ? 1 : -1, [v0, v1] = adV(ad);
    P.at([x, y, z], [r * dir, 0.17 * dir, R() * 6.28, 3], 1.4);
    this.plane(P, a, b);
    P.add(skySheet([[[0, -0.1, -7], [0, 0.1, -7]], [[1.2 * dir, -0.1, -16], [1.2 * dir, 0.1, -16]]]), 0x4a4a55);
    for (const s of [-1, 1]) {                          // one print for each side
      const rows = [];
      for (let i = 0; i <= 10; i++) { const t = 0.145 + (s > 0 ? i : 10 - i) * 0.0415; rows.push([-5.6, 5.6].map(h => [dir * (r - r * Math.cos(t)) + s * 0.25, h, -r * Math.sin(t)])); }
      P.add(skySheet(rows), 0xffffff, { glow: 0.35, wave: (px, py, pz) => [0.5, pz * 0.12], tex: (j, t) => [t.getX(j), lerp(v0, v1, t.getY(j)), 1] });
    }
  },
  heli({ P, x, y, z, R, colours: [a, b], night }) {
    const dir = R() < 0.5 ? 1 : -1;
    P.at([x, y, z], [75 * dir, 0.2 * dir, R() * 6.28, 4], 1.4);
    P.add(skyRound(2.6, 2.7, 5.2, 0, 0, 0, 10, 7), (px, py, pz) => pz > 2 && py > -0.8 ? 0x8fd0ea : a, { glow: night ? 0.35 : 0 });
    P.add(skyBox(0.9, 1, 9, 0, 0.8, -8), a, { glow: night ? 0.35 : 0 });
    P.add(skyBox(0.4, 3.6, 1.8, 0, 2, -12.2), b, { glow: night ? 0.35 : 0 });
    for (const s of [-1, 1]) P.add(skyBox(0.35, 0.35, 7, s * 2, -3.6, 0), 0x3a3f4c);
    P.add(skyBox(0.6, 1.4, 0.6, 0, 3.2, 0), 0x3a3f4c);
    P.add(new THREE.CircleGeometry(9, 16).rotateX(-Math.PI / 2).translate(0, 4, 0), 0xcfd6e2, { tex: () => [0.35, 0, 2] });
    P.add(skyRound(0.7, 0.7, 0.7, 0, -3, 1, 5, 4), 0xff4a4a, { glow: 1 });
    P.add(skyRound(0.7, 0.7, 0.7, 0, 4, -12.4, 5, 4), 0xffffff, { glow: 1 });
  }
};
const SKY_NEAR = { blimp: 280, geese: 190, eagles: 170, gulls: 170, macaws: 160, glider: 230, heli: 260 };   // small things come closer

function buildThings(th, plan) {
  const R = seededRng(9107 + SAMPLES), P = skyParts(), kinds = NIGHT ? plan.night : plan.day, pool = adPool(th), spots = [];
  const total = clamp(Math.round(TRACK_LEN / SKY_GAP), 6, 13), first = Math.floor(R() * pool.length), tint = Math.floor(R() * SKY_PAINT.length);
  for (let k = 0; k < total; k++) {
    const kind = kinds[k % kinds.length], ahead = SKY_NEAR[kind] || 330;
    // the straightest open stretch in this part of the lap
    let at = -1, best = 1e9;
    for (let s = 0; s < 12; s++) {
      const i = wrap(Math.floor((k + s / 12) / total * SAMPLES)), n = Math.floor(120 / SEG);
      let bend = 0;
      for (let d = 0; d < n; d += 4) bend += Math.abs(BEND[wrap(i + d)]) + (TUN[wrap(i + d)] ? 1 : 0);
      if (bend < best) { best = bend; at = i; }
    }
    const lift = th.scenery === 'city' || th.scenery === 'jungle' ? 0.27 : 0.2;     // over the towers and the tall trees
    // up ahead and to one side (usually left), spaced away from its neighbours
    for (let tries = 0; tries < 10; tries++) {
      const d = ahead * (0.9 + 0.3 * R()), off = d * (0.2 + 0.28 * R()) * ((k + tries) % 3 ? 1 : -1);
      const x = PX[at] + TX[at] * d + NX[at] * off, z = PZ[at] + TZ[at] * d + NZ[at] * off;
      if (tries < 9 && spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 150)) continue;
      spots.push([x, z]);
      const y = Math.max(H[at] + d * (lift + 0.09 * R()), Math.max(groundAt(x, z), hillAt(x, z)) + 48);
      if (kind === 'gulls' || kind === 'macaws') soundSpot(kind, [[x, H[at], z]], 1, SKY_NEAR[kind] * 0.9);      // they squawk as you come by
      SKY_MAKERS[kind]({ P, x, y, z, R, night: NIGHT, face: Math.atan2(TX[at], TZ[at]), ad: pool[(first + k * 3) % pool.length], colours: SKY_PAINT[(tint + k) % SKY_PAINT.length] });
      break;
    }
  }
  const col = (c, k) => new THREE.Color(c).multiplyScalar(k), sunAt = new THREE.Vector3(th.sun[2], th.sun[3], th.sun[4]).normalize();
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, ads: { value: AD_LIVE }, sunAt: { value: sunAt }, haze: { value: new THREE.Color(th.fog[0]) }, reach: { value: new THREE.Vector2(th.fog[1], th.fog[2] * 1.5) },
      skyLight: { value: col(th.hemi[0], th.hemi[2] * 0.72) }, groundLight: { value: col(th.hemi[1], th.hemi[2] * 0.72) }, sunLight: { value: col(th.light[0], th.light[1] * 0.6) } },
    vertexShader: `
      attribute vec3 home, tex; attribute vec4 move, paint; attribute vec2 wave;
      uniform float time; uniform vec3 sunAt, skyLight, groundLight, sunLight; uniform vec2 reach;
      varying vec4 vPaint; varying vec3 vTex; varying float vHaze;
      void main() {
        bool hangs = move.x == 0.0;
        float h = move.z + (hangs ? 0.22 * sin(time * 0.09 + move.z * 5.0) : move.y * time);
        vec3 ahead = vec3(sin(h), 0.0, cos(h)), side = vec3(cos(h), 0.0, -sin(h));
        vec3 p = position;
        p.y += wave.x * sin(time * 5.5 + wave.y) + move.w * sin(time * 0.4 + move.z * 3.0);
        if (hangs) p.z += 10.0 * sin(time * 0.06 + move.z * 7.0);
        vec3 at = home + side * (p.x - move.x) + ahead * p.z + vec3(0.0, p.y, 0.0);
        vec3 n = side * normal.x + ahead * normal.z + vec3(0.0, normal.y, 0.0);
        vec3 light = mix(groundLight, skyLight, n.y * 0.5 + 0.5) + sunLight * max(dot(n, sunAt), 0.0);
        vPaint = vec4(paint.rgb * mix(light, vec3(1.0), paint.a), 1.0);
        vTex = tex;
        vHaze = 0.55 * smoothstep(reach.x, reach.y, distance(at, cameraPosition)) * (1.0 - 0.6 * paint.a);
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D ads; uniform vec3 haze;
      varying vec4 vPaint; varying vec3 vTex; varying float vHaze;
      void main() {
        vec4 c = vPaint;
        vec3 ad = texture2D(ads, vTex.xy).rgb;
        if (vTex.z > 1.5) c.a = vTex.x;
        else if (vTex.z > 0.5) c.rgb *= ad;
        gl_FragColor = vec4(mix(c.rgb, haze, vHaze), c.a);
      }`
  });
  return new THREE.Mesh(P.geometry(), mat);
}

function buildSkyLife(th) {
  const plan = SKY_LIFE[th.scenery] || SKY_LIFE.pines;
  skyLife.dome = buildAtmosphere(th.scenery);
  skyLife.clouds = buildClouds(th, plan);
  skyLife.things = buildThings(th, plan);
  if (/^docks/.test(TRACK.id)) { const i = SAMPLES >> 1; soundSpot('gulls', [[PX[i], H[i], PZ[i]]], 1, 150); }      // harbour gulls
  for (const m of [skyLife.dome, skyLife.clouds, skyLife.things]) {
    m.frustumCulled = false; m.visible = gfx.sky;
    m.layers.set(1); camera.layers.enable(1);          // the main view only: skip the weather shelter picture
    world.add(m);
  }
}
function updateSkyLife() {
  const { dome, clouds, things } = skyLife;
  if (!clouds) return;
  dome.visible = clouds.visible = things.visible = gfx.sky;
  if (!gfx.sky) return;
  const t = quietMenus.matches ? 0 : clock;
  clouds.position.copy(camera.position);
  clouds.material.uniforms.drift.value = t * .0016;
  dome.position.copy(camera.position);
  const u = dome.material.uniforms;
  u.lightDir.value.subVectors(sun.position,camera.position).normalize();
  u.time.value = t;
  u.detail.value = gfx.sceneryLight ? 1 : 0;
  if (dome.children.length) dome.children[0].material.uniforms.pixel.value = clamp(viewH * renderer.getPixelRatio() / 850, .8, 2);
  things.material.uniforms.time.value = t;
}
