const wrap = i => ((i % SAMPLES) + SAMPLES) % SAMPLES;
// shortest signed difference between two positions on the loop, in samples
const loopDelta = d => { d = ((d % SAMPLES) + SAMPLES) % SAMPLES; return d > SAMPLES / 2 ? d - SAMPLES : d; };

function useTrackData(def) {
  TRACK = def; LAPS = def.hybrid ? raceLaps(def) : def.laps; ROAD_HALF = def.road; WALL = def.road + 6.5; GRIP = def.grip;
  const T = def.data;
  SAMPLES = T.n; TRACK_LEN = T.len; SEG = T.seg;
  PX = T.PX; PZ = T.PZ; TX = T.TX; TZ = T.TZ; NX = T.NX; NZ = T.NZ; H = T.H; BANK = T.BANK; BEND = T.K; BR = T.BR; TUN = T.TUN;
  RW = T.RW; RALLY = !!def.rally; PLANKS = !!(T.lake && T.lake.shore); VIADUCT = !!T.viaduct; HIGHWAY = !!T.highway; HWS = T.HW;
  MINE = !!(def.tunnel && def.tunnel.style === 'mine'); STEEP = !!T.steep;
  if (RALLY) {                     // rally: no grass verge, the barriers sit right at the road edge
    WALL = Math.max(...RW) + 0.6;
    if (!T.WALLS) T.WALLS = Float32Array.from(RW, w => w + 0.6);
  }
  if (HIGHWAY && !T.highway.part && !T.WALLS) T.WALLS = Float32Array.from(RW, w => w + HW_SHOULDER);   // highway: the walls stand at the road's edge
  if (HIGHWAY && T.highway.part && !T.WALLS) {
    // part highway (City Hard, 12-13): concrete walls at the road's edge on the deck, the street barriers out past
    // the verge elsewhere, easing between the two over about 30 m of street
    const n = T.n, gap = new Float32Array(n).fill(1e9);
    for (let i = 0; i < n; i++) if (T.HW[i]) gap[i] = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
      const a = i % n, b = (i + n - 1) % n, c = (n - 1 - (i % n)), d = (c + 1) % n;
      gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
    }
    T.WALLS = Float32Array.from(gap, (g, i) => lerp(RW[i] + HW_SHOULDER, WALL * RW[i] / def.road, smooth01(g / 10)));
  }
  if (!T.WALLS) {
    // bridges and tunnels have no grass verge: the barriers close in to 1.2 m past the kerb,
    // easing in and out over about 30 m either side
    const n = T.n, tight = i => (def.road + KERB + 1.2) * RW[i] / def.road, gap = new Float32Array(n).fill(1e9);   // narrower road (plank bridges) = narrower bridge
    for (let i = 0; i < n; i++) if (T.BR[i] || T.TUN[i]) gap[i] = 0;
    for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 2 * n; i++) {
      const a = i % n, b = (i + n - 1) % n, c = (n - 1 - (i % n)), d = (c + 1) % n;
      gap[a] = Math.min(gap[a], gap[b] + 1); gap[c] = Math.min(gap[c], gap[d] + 1);
    }
    T.WALLS = Float32Array.from(gap, (g, i) => {
      const shoulder = lerp(tight(i), WALL * RW[i] / def.road, smooth01(g / 10));
      return def.hybrid ? lerp(shoulder, RW[i] + 0.6, T.widthMix[i]) : shoulder;
    });
  }
  WALLS = T.WALLS;
}

