// Made by garage/look-shots.cjs: never edit by hand. Which looks are on each picture sheet, 5 to a row.
const LOOK_COLS = 5, LOOK_SHEETS = {
  part: { ids: 'body trim chrome glass'.split(' '), src: '@asset(looks/part.webp)' },
  finish: { ids: 'gloss matte satin metallic pearl candy flake velvet brushed carbon chrome chameleon holo neon rust magma gilded opal'.split(' '), src: '@asset(looks/finish.webp)' },
  vinyl: { ids: 'none pinstripe speed lightning flames twotone chequer tiger shark circuit splatter camo retro comet claws wings tribal waves stars zebra inferno galaxy sundown laurel crown legend'.split(' '), src: '@asset(looks/vinyl.webp)' },
  stripes: { ids: 'twin wide'.split(' '), src: '@asset(looks/stripes.webp)' },
  rim: { ids: 'stock split six dial threepiece lattice rally spiral starmesh tenspoke twinblade yspoke fan monoblock aero'.split(' '), src: '@asset(looks/rim.webp)' },
  spoiler: { ids: 'stock none twin whale hoop light bat gull fins drag surf'.split(' '), src: '@asset(looks/spoiler.webp)' },
  antenna: { ids: 'none whip twin led flag smile duck star cone pin dice bolt tree puppy santa sun train n67 buoy snow cactus gift crown ball'.split(' '), src: '@asset(looks/antenna.webp)' },
  decal: { ids: 'none circle square bold star shield hex bolt pixel diamond flag plug oval outline split stencil chequer speed retro tag neon badge carbon gold'.split(' '), src: '@asset(looks/decal.webp)' },
  nitro: { ids: 'orange blue green purple pink white gold rainbow red cyan lime magenta teal ember plasma aurora lemon coral indigo mint smoke sunset venom starfire eclipse'.split(' '), src: '@asset(looks/nitro.webp)' },
  glow: { ids: 'none orange pink red gold lime cyan blue violet white mint teal magenta amber sky lavender blood rainbow pulse police fire aurora ocean halo prism legend'.split(' '), src: '@asset(looks/glow.webp)' },
  speedo: { ids: 'classic bars dials pixel digital doodle tape jet pit comic street fizz neon'.split(' '), src: '@asset(looks/speedo.webp)' }
};
