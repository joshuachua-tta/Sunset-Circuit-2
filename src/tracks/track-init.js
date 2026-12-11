// a small seeded random generator (same numbers every load)
const seededRng = seed => { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
TRACKS.forEach(def => {
  if (def.rally && !def.hills) {                 // rally: random rolling hills, a different set per stage
    const R = seededRng(def.rally.seed);
    def.hills = [];
    for (let w = 0; w < 6; w++) def.hills.push([1 + Math.floor(R() * (w < 2 ? 3 : 5)), R() * 6.28, w < 2 ? 0.7 + R() * 0.5 : 0.15 + R() * 0.35]);
  }
  def.data = computeTrack(def);
});
