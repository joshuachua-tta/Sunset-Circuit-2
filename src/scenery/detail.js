// Static scenery lighting. One world-space texture per track, shared by the road,
// kerbs and terrain. Neutral grey leaves the original lighting unchanged.
function sceneryLight(th, cx, cz, span) {
  const night = th.night || NEON(th), size = 1024;
  const tex = canvasTexture(size, size, g => {
    g.fillStyle = '#808080';
    g.fillRect(0, 0, size, size);
  });
  tex.flipY = false;
  const g = tex.image.getContext('2d'), scale = size / span;
  g.setTransform(scale, 0, 0, scale, size / 2 - cx * scale, size / 2 - cz * scale);
  const centre = new THREE.Vector3(cx, cz, 1 / span);
  // Keep a neutral rim so the edge texels never streak across distant terrain.
  g.beginPath(); g.rect(cx-span/2+4,cz-span/2+4,span-8,span-8); g.clip();
  const angle = Math.atan2(SUN_AWAY.z, SUN_AWAY.x);
  const reach = clamp(Math.hypot(th.sun[2], th.sun[4]) / Math.max(1, th.sun[3]), 0.5, 3.2);
  function shadow(kind, x, z, w, h, depth) {
    if (night) return;
    const len = h * reach;
    g.save();
    g.translate(x, z);
    g.fillStyle = '#4e586b';
    if (kind === 'tower') {
      // Sweep a rectangular footprint away from the sun.
      const dx = len * SUN_AWAY.x, dz = len * SUN_AWAY.z;
      g.fillRect(-w, -depth, 2*w, 2*depth);
      g.fillRect(dx-w, dz-depth, 2*w, 2*depth);
      for (const sign of [-1, 1]) {
        g.beginPath();
        g.moveTo(sign*w, -depth); g.lineTo(sign*w+dx, dz-depth);
        g.lineTo(sign*w+dx, dz+depth); g.lineTo(sign*w, depth); g.fill();
        g.beginPath();
        g.moveTo(-w, sign*depth); g.lineTo(dx-w, dz+sign*depth);
        g.lineTo(dx+w, dz+sign*depth); g.lineTo(w, sign*depth); g.fill();
      }
    } else {
      g.rotate(angle);
      g.fillRect(0, -0.46, len * 0.89, 0.92);
      if (kind === 'pine') {
        for (let i = 0; i < 3; i++) {
          const base = len * (0.22 + i * 0.23), r = w * (1 - i * 0.21);
          g.beginPath(); g.moveTo(base,-r); g.lineTo(base+len*0.35,0); g.lineTo(base,r); g.fill();
        }
      } else if (kind === 'palm') {
        g.translate(len, 0);
        for (let j = 0; j < 9; j++) {
          g.rotate(2 * Math.PI / 9);
          g.beginPath(); g.ellipse(w*0.43,0,w*0.58,0.54,0,0,Math.PI*2); g.fill();
        }
      } else if (kind === 'cactus') {
        g.fillRect(len*0.4,-w,len*0.24,2*w);
      } else {
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4;
          g.beginPath();
          g.ellipse(len*0.82 + Math.cos(a)*w*0.63,Math.sin(a)*w*0.54,w*0.81,w*0.59,a,0,Math.PI*2);
          g.fill();
        }
      }
    }
    g.restore();
  }
  function pool(x, z, cool) {
    if (!night) return;
    const r = 13, grad = g.createRadialGradient(x,z,0,x,z,r);
    grad.addColorStop(0, cool ? '#97b6dc' : '#e0bc92');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    g.fillStyle = grad;
    g.fillRect(x-r,z-r,2*r,2*r);
  }
  function apply(material) {
    // The textured meshes here all use world coordinates. Sample before fog.
    material.onBeforeCompile = shader => {
      shader.uniforms.sceneryMap = { value: tex };
      shader.uniforms.sceneryBounds = { value: centre };
      shader.vertexShader = 'uniform vec3 sceneryBounds; varying vec2 sceneryUV;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsceneryUV = (position.xz - sceneryBounds.xy) * sceneryBounds.z + 0.5;');
      shader.fragmentShader = 'uniform sampler2D sceneryMap; varying vec2 sceneryUV;\n' +
        shader.fragmentShader.replace('#include <envmap_fragment>', '#include <envmap_fragment>\noutgoingLight *= texture2D(sceneryMap, clamp(sceneryUV, 0.0, 1.0)).rgb * (255.0 / 128.0);');
    };
  }
  function soften() {
    // Bake contact shade under the barriers before feathering the entire map.
    g.save();
    g.lineJoin = 'round';
    g.strokeStyle = night ? '#17192c66' : '#24223877';
    g.lineWidth = 1.6;
    for (const side of [-1,1]) {
      g.beginPath();
      for (let i=0; i<SAMPLES; i++) {
        const d = side * wallAt(i);
        g.lineTo(PX[i]+NX[i]*d, PZ[i]+NZ[i]*d);
      }
      g.closePath(); g.stroke();
    }
    g.resetTransform();
    g.filter = 'blur(1.4px)';
    g.drawImage(tex.image,0,0);
    g.restore();
    tex.needsUpdate = true;
  }
  return { tex, apply, shadow, pool, reach, soften };
}

// Draw once into the existing asphalt tile. Use a separate seed so changes here
// never move trees, billboards or other track props.
function roadDetail(g, w, h, biome) {
  const random = seededRng(801);
  const edges = { pines: '#987344', jungle: '#63833f', beach: '#ffe3a3',
    snowpines: '#d8ecff', cactus: '#de8849', city: '#677690' };
  g.save();
  const stone = { pines: '#593c2f', jungle: '#17382f', beach: '#bb9f78', snowpines: '#839bb6', cactus: '#a4552b', city: '#213454' };
  g.globalAlpha = 0.15; g.fillStyle = stone[biome]; g.fillRect(0,0,w,h);
  for (const side of [-1, 1]) {
    g.save();
    if (side < 0) { g.translate(w,0); g.scale(-1,1); }
    const tint = edges[biome], grad = g.createLinearGradient(0,0,105,0);
    grad.addColorStop(0,tint); grad.addColorStop(1,tint+'00');
    g.globalAlpha = biome === 'snowpines' ? 0.48 : 0.28;
    g.fillStyle = grad; g.fillRect(0,0,105,h);
    if (biome === 'city') {
      // Recessed drainage grates in the gutter.
      for (const y of [124, 654]) {
        g.globalAlpha = 0.75; g.fillStyle = '#232737'; g.fillRect(26,y,17,42);
        g.fillStyle = '#797e88';
        for (let i = 0; i < 7; i++) g.fillRect(27,y+2+i*6,15,2);
      }
    } else {
      const leaves = biome === 'pines' || biome === 'jungle';
      for (let j = 0; j < (leaves ? 68 : 430); j++) {
        const x = 3 + Math.pow(random(), 3) * 100, y = random()*h;
        g.fillStyle = j % 3 ? tint : (leaves ? '#d3a84c' : '#ffedd6');
        g.globalAlpha = 0.2 + random()*0.48;
        g.beginPath();
        g.ellipse(x,y,leaves ? 3+random()*5 : 1+random()*3, leaves ? 1.9 : 1.1,random()*Math.PI,0,2*Math.PI);
        g.fill();
      }
    }
    g.restore();
  }
  g.restore();
}

// Colour each layer independently while keeping one instanced crown per tree.
function foliage(parts) {
  const geometry = mergeGeos(parts), colours = [];
  for (const [geo, , , , tint] of parts) {
    const c = new THREE.Color(tint), count = geo.index ? geo.index.count : geo.attributes.position.count;
    for (let i = 0; i < count; i++) colours.push(c.r, c.g, c.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  return geometry;
}
function pineCrown(snow) {
  const layers = [];
  for (let i = 0; i < 4; i++) {
    const r = 3.55 - i*0.63, h = 4.7 - i*0.38, y = 2.1 + i*2.04;
    // Alternate drooping bough tips and shorter inner notches around each skirt.
    const cone = new THREE.ConeGeometry(r,h,12).rotateY(i*0.79);
    const pos = cone.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j), z = pos.getZ(j);
      if (Math.hypot(x,z) < r*0.5) continue;
      const angle = Math.atan2(x,z) - i*0.79;
      const tip = Math.cos(angle*6) > 0;
      const length = (tip ? 1.08 : 0.82) + 0.06*Math.sin(angle*3+i);
      pos.setXYZ(j,x*length,pos.getY(j) + (tip ? -0.38 : 0.29),z*length);
    }
    cone.computeVertexNormals();
    layers.push([cone,0,y+h/2,0,[0x164637,0x20614a,0x317451,0x538957][i]]);
    if (snow) layers.push([cone.clone().scale(0.89,0.76,0.89),0,y+h*0.64,0,i === 3 ? 0xf7fcff : 0xcbdfee]);
  }
  return foliage(layers);
}
function palmCrown() {
  const leaves = [];
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, raised = i % 2, verts = [];
    const row = (t, side) => {
      const width = 0.69 * Math.sin(Math.PI*t);
      return [width*side, 1.4*Math.sin(t*Math.PI) - t*(raised ? 0.35 : 1.9) - Math.abs(side)*width*0.46, t*(raised ? 3.5 : 4.7)];
    };
    for (let j = 0; j < 5; j++) for (const sd of [-1,1]) {
      const a = j/5, b = (j+1)/5;
      verts.push(...row(a,0),...row(a,sd),...row(b,0),...row(b,0),...row(a,sd),...row(b,sd));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
    geo.computeVertexNormals();
    leaves.push([geo.rotateY(a),0,9,0,raised ? 0x69ac51 : 0x287945]);
  }
  return foliage(leaves);
}

// Finish the existing biome paint at twice the resolution. All detail is baked
// once and filtered by the same mipmaps as the markings.
function finishRoadTexture(tex, dirt) {
  const base = tex.image, c = document.createElement('canvas'), random = seededRng(dirt ? 903 : 902);
  const w = c.width = base.width * 2, h = c.height = base.height * 2, g = c.getContext('2d');
  g.drawImage(base, 0, 0, w, h);
  // Rubber and packed soil. Wrap strokes across the ends of the tile.
  for (const lane of dirt ? [.27, .4, .6, .73] : [.3, .42, .58, .7]) {
    for (let i = 0; i < 220; i++) {
      const x = w * lane + (random() - random()) * 54, y = random() * h;
      const length = 50 + random() * 560, bend = (random() - .5) * 24;
      g.strokeStyle = dirt && i % 3 === 0 ? 'rgba(255,218,155,.065)' : 'rgba(23,15,22,.055)';
      g.lineWidth = .7 + random() * (dirt ? 4 : 2);
      g.beginPath();
      for (let t = y; t + length > 0; t -= h) {
        g.moveTo(x, t);
        g.quadraticCurveTo(x + bend, t + length * .6, x + bend * .7, t + length);
      }
      g.stroke();
    }
  }
  // Small banks of grit, concentrated outside the wheel paths.
  for (let i = 0; i < (dirt ? 460 : 140); i++) {
    const x = dirt ? random() * w : (random() < .5 ? 0 : w) + (random() - .5) * 220;
    const y = random() * h;
    for (let j = 0; j < 23; j++) {
      const r = .6 + random() ** 2 * (dirt ? 4 : 1.7);
      g.fillStyle = random() < .6 ? 'rgba(29,19,17,.28)' : 'rgba(255,232,185,.25)';
      g.beginPath();
      g.ellipse(x + random() * 46 - 23, y + random() * 100 - 50, r, r * .6, random() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
  }
  const pixels = g.getImageData(0, 0, w, h), data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (random() + random() - 1) * (dirt ? 36 : 21);
    const delta = data[i + 2] > 185 && !dirt ? Math.min(4, grain * 1.5) : grain;
    data[i] += delta; data[i + 1] += delta; data[i + 2] += delta;
  }
  g.putImageData(pixels, 0, 0);
  tex.image = c;
  tex.needsUpdate = true;
}

// All marks are generated when the world loads.
function groundDetail(g, w, h, th) {
  const random = seededRng(296);
  const grass = th.scenery === 'pines' || th.scenery === 'jungle';
  if (th.scenery === 'city') {
    g.fillStyle = '#05091955';
    for (let i=0; i<w; i+=64) { g.fillRect(i,0,2,h); g.fillRect(0,i,w,2); }
  }
  g.fillStyle = grass ? 'rgba(43,73,32,.25)' : '#00000005'; g.fillRect(0,0,w,h);
  for (let i = 0; i < 28000; i++) {
    const x = random()*w, y = random()*h;
    g.strokeStyle = grass ? (i % 3 ? 'rgba(25,63,31,.24)' : 'rgba(199,215,96,.38)') : th.ground[1+i%2];
    g.beginPath(); g.moveTo(x,y); g.lineTo(x+random()*4-2,y+1+random()*(grass ? 4 : 1)); g.stroke();
  }
}
function wornKerb() {
  const random = seededRng(309);
  const tex = canvasTexture(64, 512, (g,w,h) => {
    g.fillStyle = '#f8f8f8'; g.fillRect(0,0,w,h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = i % 3 ? '#20161614' : '#30201828';
      g.fillRect(random()*w,random()*h,1+random()*2,1+random()*4);
    }
    for (let y = 0; y < h; y += 64) {
      g.fillStyle = '#21191166'; g.fillRect(0,y,w,2);
      g.fillStyle = '#ffffff'; g.fillRect(0,y+2,w,1);
    }
    g.fillStyle = '#251d1833'; g.fillRect(0,0,4,h); g.fillRect(w-4,0,4,h);
  });
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
function cornerRubber() {
  // One strip follows the inside of each turn. Widen the tyre paths
  // approaching the apex and taper them away on the straights.
  const line = [], width = [];
  for (let i = 0; i < SAMPLES; i++) {
    let bend = 0;
    for (let j = -8; j <= 8; j++) bend += BEND[wrap(i+j)] * (9-Math.abs(j)) / 81;
    line.push(RW[i] * .65 * clamp(bend * 60,-1,1));
    width.push(1.95 * smooth01(clamp(Math.abs(bend)*85,0,1)));
  }
  const map = canvasTexture(128,128,(g,w,h) => {
    const random = seededRng(983);
    for (const x of [39,89]) {
      const grad = g.createLinearGradient(x-23,0,x+23,0);
      grad.addColorStop(0,'#17132700'); grad.addColorStop(.5,'#17132738'); grad.addColorStop(1,'#17132700');
      g.fillStyle = grad; g.fillRect(x-23,0,46,h);
      g.fillStyle = '#14121e0b';
      for (let i=0;i<65;i++) g.fillRect(x+random()*22-11,random()*h,1,random()*70);
    }
  });
  map.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3});
  const marks = ribbon(i=>line[i]+width[i], i=>line[i]-width[i], .061,.061,mat,null,
    Math.round(TRACK_LEN/19),false,i=>!dirtAt(i) && !onPlanks(i) && !TUN[i] && width[i]+width[wrap(i+1)]>.15);
  marks.renderOrder = -2;
}

// Use the same pockets of undergrowth in either direction.
// Batch the low shrubs, grass and stones together outside the barrier.
function roadsideVerge(lighting, biome) {
  const random = seededRng(514), T = TRACK.base.data, parts = [];
  const stone = new THREE.IcosahedronGeometry(1,0), leaf = new THREE.OctahedronGeometry(1);
  const [greens,rock] = {
    pines: [[0x527f34,0x84a93d,0x378151,0x97b84d,0x316b44],[0x948676,0x756b66,0x877d72,0x6b6664]],
    snowpines: [[0x53776e,0x406658,0xd6eaf4],[0x8897ac,0x637489,0xa5b7c7]],
    cactus: [[0xbca05d,0x928440,0xd3aa65],[0xa15135,0xc37347,0xe19760]],
    beach: [[0x43995f,0x76b84b,0x2a8353],[0x46414d,0x5c5152,0x38323b]],
    jungle: [[0x236445,0x3d943d,0x78ad32,0x125a38],[0x4d5746,0x66684c]]
  }[biome];
  const snow = biome === 'snowpines', dry = biome === 'cactus';
  const spacing = Math.max(1,Math.ceil(T.n/1400));
  const blocked = i => T.BR[i] || T.TUN[i] || T.HW?.[i] || T.SHED?.[i];
  const pick = palette => palette[Math.floor(random()*palette.length)];
  for (let i = 0; i < T.n; i += spacing*(2 + Math.floor(random()*4))) {
    if (blocked(i)) continue;
    const side = random() < .5 ? -1 : 1;
    if (side > 0 && i > T.n - 50 && i < T.n - 10) continue;
    const d = side * (WALL + 5 + random()*6);
    const x = T.PX[i]+d*T.NX[i], z = T.PZ[i]+d*T.NZ[i];
    if (skiBlocked(x,z) || peakBlocked(x,z) || hillAt(x,z)>groundAt(x,z)+1 ||
        (biome === 'beach' && groundAt(x,z)<islandSeaLevel()+.3) || classicReserved(x,z,4) || distToTrack(x,z) < WALL+4.5) continue;
    const stones = random() < (dry || snow ? .7 : .34), size = (1.18 + random()*1.02)*(dry ? .78 : biome === 'jungle' ? 1.3 : 1);
    if (lighting) lighting.shadow('rock',x,z,2*size,1.2*size);
    for (let j = 0; j < 5; j++) {
      const a = j*2.4, r = j ? size*(.45+random()*.45) : 0;
      const px = x+Math.cos(a)*r, pz = z+Math.sin(a)*r;
      const k = j ? size*(.32+random()*.42) : size;
      const boulder = stones && j < 3;
      const geo = (boulder ? stone : leaf).clone().scale(k,k*(.66+random()*.6),k*.85).rotateY(a).rotateZ(random()*.55);
      const y = groundAt(px,pz)+k*.32;
      if (dry) geo.scale(1,.65,1);
      parts.push([geo,px,y,pz,pick(boulder ? rock : greens)]);
      if (snow && boulder) parts.push([geo.clone().scale(.94,.65,.94),px,y+k*.36,pz,0xeaf6ff]);
    }
    for (let j = 0; j < 2; j++) {
      const px = x+(random()-.5)*4, pz = z+(random()-.5)*4;
      const y = groundAt(px,pz);
      for (let n = -1; n <= 1; n++) {
        const h = .4+random()*.6;
        const blade = new THREE.ConeGeometry(.115,h,3,1,true).translate(0,h*.5,0).rotateZ(n*.58).rotateY(i+j);
        parts.push([blade,px,y-.06,pz,pick(greens)]);
      }
    }
  }
  // Short tufts on the track side of the wall sit on the banked grass ribbon.
  for (let i = 0; i < T.n; i += 2*spacing) {
    if (blocked(i) || RALLY || T.dirt?.[i] || T.RW[i]+KERB+2.5 > WALL) continue;
    const side = random() < .5 ? -1 : 1;
    for (let n = 0; n < 3; n++) {
      const d = side * (WALL - .5 - random()*1.35), along = random()*3 - 1.5;
      const px = T.PX[i]+d*T.NX[i]+along*T.TX[i], pz = T.PZ[i]+d*T.NZ[i]+along*T.TZ[i];
      const y = T.H[i]+T.BANK[i]*d-.04;
      const h = .19+random()*.29;
      for (const tilt of [-.52,.32]) {
        const blade = new THREE.ConeGeometry(.08,h,3,1,true).translate(0,h*.5,0).rotateZ(tilt).rotateY(i);
        parts.push([blade,px,y,pz,pick(greens)]);
      }
    }
  }
  if (parts.length) world.add(new THREE.Mesh(foliage(parts),phongFlat(0xffffff,{vertexColors:true})));
}

function pineBark() {
  const random = seededRng(73);
  return canvasTexture(128,128,(g,w,h) => {
    g.fillStyle = '#654238'; g.fillRect(0,0,w,h);
    for (let i=0; i<350; i++) {
      g.fillStyle = i%3 ? '#27171855' : '#e290543d';
      g.fillRect(random()*w,random()*h,1+random()*4,4+random()*45);
    }
  });
}
