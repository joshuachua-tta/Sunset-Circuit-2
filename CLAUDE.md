# Sunset Circuit 2

An original arcade racer (Three.js) that ships as **one offline `index.html`**:
no server, no installs, it runs from a double-click, from GitHub Pages and on
students' phones. Owner and designer: Joshua. Players are school students, so
everything stays kid-safe and easy to pick up.

## Golden rule: edit `src/`, then build

`index.html` is a **build output**. Never edit it by hand.

```
node build.js           # rebuild index.html from src/ + assets/
node build.js --check   # fails if index.html is stale or was hand-edited
```

- Node only, no npm packages. Commit `index.html` together with the source
  changes, so the published game is always the single file.
- `src/index.html` is the page skeleton (head, HUD/menu markup, SVG logos).
  Lines like `// @include src/physics/player.js` or `/* @include ... */` are
  replaced by that file, byte for byte. The order of those lines is the load
  order.
- `@asset(path)` inside any file becomes the base64 of `assets/<path>`
  (fonts in `styles/fonts.css`, biome icons in `game/race-setup.js`,
  screech sounds in `audio/sound.js`). To swap a sound or icon, replace the
  file in `assets/` and rebuild.
- **All `src/**/*.js` files are pieces of ONE script**: they are pasted, in
  order, inside a single `(() => { 'use strict'; ... })();` in the skeleton.
  They are not modules: no `import`/`export`, every top-level name is shared,
  and a `const` must be declared in a file that comes before code that runs it
  at load time. New file: create it and add an `@include` line in the right
  place in `src/index.html`.
- Files keep Windows CRLF line endings (git autocrlf). Mixed endings are fine.
- When the split was made (12-11) the rebuilt file was byte-identical to the
  hand-edited original (sha256 9ed1023a...d864).

## File map

| Area | Files |
|---|---|
| Skeleton + HTML markup | `src/index.html` (page skeleton, include order), `ui/hud.html` (race HUD: position, times, minimap, speedo, notices), `ui/touch.html` (phone buttons, pause button + menu, preview button), `ui/make-logos.html` (car make logo symbols `#logo-<make>` + their gradients) |
| CSS | `styles/fonts.css` (@font-face, base64 via @asset), `base.css` (layout, HUD, plates, TV start), `menus.css` (biome folders, step menus, loading), `touch.css` (phone controls, portrait, short screens), `extras.css` (version tag, garage preview, leaderboard, podium, checkpoint split), `home.css` (12-11 mobile-style menus: top bar, PLAY, track cards, car screen, settings sheet, profile; all classes start with `m`) |
| Settings / tuning constants | `core/settings.js` (VMAX, physics constants), `core/version.js` (SC2_VERSION) |
| Tracks | `tracks/track-defs.js` (themes ISLAND/JUNGLE..., TRACKS list incl. rally stages), `tracks/track-geometry.js` (roundCorners, computeTrack, plank bridges, rallyShape, shapeLevels over/under), `tracks/track-themes.js` (night/day themes for reverse, NEON), `tracks/track-init.js` (seededRng; computes every track's data at load), `tracks/track-helpers.js` (reverseData, safeOff), `tracks/baked-lines.js` (BAKED_LINES: Joshua's recorded lines, one long line), `tracks/track-load.js` (useTrackData) |
| AI | `ai/racing-line.js` (built-in line), `ai/rivals.js` (rival driving, pace, rubberband) |
| Rendering core | `render/renderer.js`, `render/world.js` (disposeWorld, ribbon, checkpoints), `render/effects.js` (tyre smoke, skid marks, sparks), `render/post-fx.js` (bloom, lens flare, setGfx) |
| Scenery | `scenery/crowd.js`, `terrain.js` (height grid, groundAt, applyTheme), `world-build.js` (buildWorld: per-track rebuild of road, kerbs, barriers, grandstand, scenery, night lights), `bridges.js`, `lake.js`, `volcano.js` (+ lighthouse), `tunnels.js` (hills, ice/temple caves), `railway.js` (canyon train), `backdrops.js`, `ads-lib.js` (ADS_LIB: the made-up brand ads), `props-and-ads.js` (ad atlas, banners, chevrons, palms, roadside props) |
| Cars | `cars/car-types.js` (MAKES, CAR_TYPES stats, tiers, drift constants), `cars/car-parts.js` (materials, geometry helpers, rims), `cars/car-designs.js` (DESIGNS: every car's body), `cars/car-build.js` (flames, brake lights, stripes), `cars/car-model.js` (makeCarModel, decal spots, snapToBody) |
| Garage | `garage/vinyls.js` (vinyl atlas), `garage/looks.js` (finishes, underglow, applyCustom), `garage/garage-menu.js` |
| Career | `career/career.js` (prices, UNLOCK_ORDER, achievements, earn, rewards) |
| Race setup | `game/race-setup.js` (biome FOLDERS, setCarType, setMode, chooseField, gridReset, placeModel), `game/state.js` |
| Input | `input/keyboard.js`, `input/gamepad.js`, `input/touch.js` |
| Online | `online/leaderboard.js` (Firestore REST, name filter, podium) |
| Audio | `audio/sound.js` (engine, screech, beeps), `audio/music.js` (step-sequencer songs) |
| Menus | `menus/minimap-preview.js` (miniMap, MINI), `menus/menus.js` (savedLine, menu state, icons, topBar, crumbs, menuBack), `menus/ranks.js` (ranksOpen leaderboard card), `menus/show-menu.js` (showMenu: home, setup, car, garage, settings and profile screens), `menus/race-launch.js` (loading cards, touchHelp, beginRace, restartMusic), `ui/sc2-logo.html` (Sundown logo symbols `#sc2-logo`, `#sc2-icon`), `ui/favicon.html` (tab icon from `assets/icons/sc2-icon.png`), `menus/paint-picker.js`, `menus/results.js` (placement + XP screens) |
| Physics | `physics/player.js` (updatePlayer: grip, drift, nitro, rally), `physics/contact.js` (car hitboxes, bumps) |
| Camera | `camera/camera.js` (CAMS), `camera/race-start.js` (TV grid pan + countdown) |
| HUD | `hud/hud.js` (minimap, speed, position), `hud/mirror-and-plates.js` |
| Main loop | `main/resize.js`, `main/loop.js` (frame(), boot, window.SunsetCircuit test hooks) |
| Assets | `assets/three.min.js` (Three.js, MIT, kept verbatim), `assets/fonts/*.woff2` (OFL), `assets/icons/biome-*.png`, `assets/sounds/screech-*.mp3` (Joshua's royalty-free recordings) |

## Joshua's standing rules

Gameplay and scope
- Core = arcade racing against AI drivers. No real-time multiplayer; online is
  the Time Trial leaderboard only. Keep feature sets lean.
- Never change gameplay, tuning or the camera as a side effect of other work.
  The cameras are where Joshua wants them: leave them alone unless asked.
- Difficulty scales car speed (Easy 0.8x / Medium 1x / Hard 1.2x), not the
  game clock; handling is the same on every difficulty. Easy must stay
  followable for young students. Race laps 2/3/4 by difficulty.
- Hard AI must lap within 2 s of Joshua's clean Track Test lap on every track.
- Road circuits stay forgiving (no oversteer); rally stages are the drift sim.
- Every car under 4.5 m long, boxy; tyres tucked under the body, nothing
  floating off the body. Universal 4 m x 2 m hitbox.
- Reverse tracks = flipped time of day (night, except Midnight Docks reverse
  = day). New tracks get checkpoints, reverse, night lighting and leaderboard
  boards automatically: keep it that way.
- Track lengths: Easy 1.6-2.2 km, Medium 2.0-2.8 km, Hard up to 3.5 km.
- Time Trial boards are Medium and Hard only.

Look and feel
- Fonts: Orbitron for titles/HUD, Titillium Web for small text. Position shows
  "16th" only (no "/16"). Plain UI, few buttons, mobile-friendly.
- Graphics effects each have a Settings switch. Heat haze was removed: don't
  re-add it.
- Music: leave it until the game is mostly done; Joshua composes his own
  soundtrack (no AI/generated music). It will be embedded as an asset.
- Tyre screech sounds are final; don't change them.

Safety and students
- Leaderboard names go through the blocklist (lbBad); keep it.
- Dev tools (Track Test, Save/Load lines) stay hidden until typing `test` in
  the menus.

Working practice
- Bump `SC2_VERSION` (+0.1 with a one-word name) for each released update.
- Show Joshua screenshots/mockups for visual changes before big rebuilds.
- Don't commit or push unless Joshua asks; he reviews and publishes.
- After any change: `node build.js`, then load `index.html` and check the
  menus, a race and the garage (open the browser console for errors).
