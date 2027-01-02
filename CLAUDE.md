# Sunset Circuit 2

An original arcade racer (Three.js) that ships in **two versions, both made by
`node build.js`** (Joshua 12-26): `index.html`, the online game on GitHub Pages, which
downloads each song when it plays, and `offline/sunset-circuit-2-offline.html`, one file
with everything inside, for playing without internet. No installs, phones too. Owner and designer: Joshua. Players are school students, so
everything stays kid-safe and easy to pick up.

## Golden rule: edit `src/`, then build

`index.html` is a **build output**. Never edit it by hand.

```
node build.js           # rebuild index.html and the offline version from src/ + assets/
node build.js --check   # fails if index.html is stale or was hand-edited
```

- Node only, no npm packages. Commit `index.html` together with the source
  changes, and new or changed songs in `assets/music/` with them: the online game needs both.
- `offline/` is in .gitignore and never goes into the repo: every push would store another
  50 to 100 MB. Joshua shares that file himself. The build prints its size and warns over 100 MB;
  it stops if index.html or a song would pass GitHub's 100 MB limit.
- To test by double-click, open `index.html`: from a folder a browser can't load the songs, so it goes on to the offline
  version by itself if that is from the same build (`src/ui/open-offline.html`, `offline/build-id.js`). Otherwise it runs
  without recorded music. To test real song downloads, serve the folder: `npx http-server`, then open localhost.
- `src/index.html` is the page skeleton (head, HUD/menu markup, SVG logos).
  Lines like `// @include src/physics/player.js` or `/* @include ... */` are
  replaced by that file, byte for byte. The order of those lines is the load
  order.
- `@asset(path)` inside any file becomes the base64 of `assets/<path>`
  (fonts in `styles/fonts.css`, biome icons in `game/race-setup.js`,
  tyre recordings in `audio/sound.js`). To swap a sound or icon, replace the
  file in `assets/` and rebuild.
- Songs use `@song(name.ogg)`, never `@asset` (the build refuses it): the address of `assets/music/name.ogg` online, the
  song itself in the offline version. Capitals must match the file name. A replaced file gets a new address by itself.
- `// @online` instead of `// @include` leaves a file out of the offline version.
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
| Skeleton + HTML markup | `src/index.html` |
| CSS | `styles/fonts.css` (@font-face, base64 via @asset), `base.css` (layout, plates, TV start), `hud.css` (the race display in `#hud`: cards, gauge, map, times, split cards, pause, loading and results panels), `menus.css` (biome folders, step menus, loading), `touch.css` (phone controls, portrait, short screens), `extras.css` (version tag, garage preview, leaderboard, podium, checkpoint split), `cinema.css` (race start, finish and rewards shows), `home.css` (12-11 mobile-style menus: top bar, PLAY, track cards, car screen, settings sheet, profile; all classes start with `m`), `titles.css` (title pills, banners, their page, leaderboard rows), `radio.css` (the menu radio) |
| Settings / tuning constants | `core/settings.js` (VMAX, physics constants), `core/version.js` (SC2_VERSION) |
| Tracks | `tracks/track-defs.js` (themes ISLAND/JUNGLE..., TRACKS list, rally stages, computeTrack), `tracks/track-helpers.js` (reverseData, safeOff), `tracks/baked-lines.js` (BAKED_LINES: Joshua's recorded lines, one long line), `tracks/track-load.js` (useTrackData) |
| AI | `ai/racing-line.js` (built-in line), `ai/rivals.js` (rival driving, pace, rubberband) |
| Rendering core | `render/renderer.js`, `render/world.js` (per-track rebuild), `render/effects.js` (tyre smoke, skid marks, sparks), `render/weather.js` (WEATHER per biome: rain, snow, sand, leaves; dry under cover), `render/post-fx.js` (bloom, lens flare, setGfx), `render/fx-chip.js` (bloom, speed blur and colour grading in one pass on the graphics chip; without WebGL 2 the page layers in post-fx.js and base.css do it, so change the look in both), `render/smooth.js` (resolution of the 3D view, FPS counter, the offer after a slow race, simpler distant cars) |
| Scenery | `scenery/crowd.js`, `terrain.js`, `bridges.js`, `lake.js` (+ Mountain Hard canyon, def.lake.canyon), `volcano.js` (+ lighthouse), `tunnels.js` (hills, ice/temple caves; several per track via def.tunnels), `gorge.js` (Cascade Gorge: river gorge + rope suspension road bridges (BR 6), head waterfall, gallery behind a waterfall, step-pyramid tunnel, far rope bridges/waterfalls), `quarry.js` (Quarry Climb: pit terrain, cliff faces, mine shaft), `railway.js` (canyon train), `ski-resort.js` (Tundra Trails: chalets, gondola, ski hills + pistes, skiers), `avalanche-shed.js` (Mountain Hard: concrete gallery over the bridge, roof hidden during the TV start), `peaks.js` (Mountain Hard: tall snowy peaks over the tunnels, def.peaks), `backdrops.js`, `sky-life.js` (clouds, blimps, balloons, birds and more by biome: SKY_LIFE; two draw calls, looks only, switch gfx.sky in every preset), `props-and-ads.js` (props, ADS_LIB, banners, billboards, chevrons) |
| Cars | `cars/car-types.js` (MAKES, CAR_TYPES stats, tiers, drift constants), `cars/car-parts.js` (materials, geometry helpers, rims), `cars/car-shell.js` (bodyShell, glazedCabin: each body is one closed skin, with arches, wheel wells, wings and windows let into it), `cars/car-fit.js` (seatSides: side parts seated on the skin; NUMBERS: where each car's race number goes), `cars/car-designs.js` (DESIGNS: every car's body), `cars/car-build.js` (flames, brake lights, stripes) |
| Garage | `garage/vinyls.js` (vinyl atlas), `garage/antennas.js` (antenna designs, where they sit on each car, how they sway), `garage/spoilers.js` (Spoiler look: SPOILERS designs, SPOILER_AT = where they stand on each car, applySpoiler), `garage/looks.js` (finishes, underglow, applyCustom), `garage/garage-menu.js`, `garage/cart.js` (previewed looks collect here: CART (X), the cart window, pay), `garage/look-pics.js` (the still picture of the look on every Garage option), `garage/look-shots.cjs` (Node: takes those pictures) + `garage/look-sheets.js` (generated by it, never edit by hand; pictures in `assets/looks/*.webp`) |
| Career | `career/career.js` (prices, UNLOCK_ORDER, achievements, earn, rewards), `career/unlocks.js` (track locks, test mode), `career/cups.js` (championships: CUPS, grid, points, standings and cup screens), `career/daily.js` (daily race: calendar, fallback list, pay, home bar and page), `career/trial-medals.js` (Time Trial medals: awards, icons, setup and results rows), `career/titles.js` (titles and banners: the list, how each is earned, what the driving ones count), `career/banner-art.js` (the banner drawings, SVG), `career/medal-times.js` + `career/medal-ghosts.js` (generated by `ai/medal-runs.cjs`, never edit by hand) |
| Race setup | `game/race-setup.js` (biome FOLDERS, setCarType, setMode, chooseField, gridReset, placeModel), `game/state.js` |
| Input | `input/keyboard.js`, `input/gamepad.js`, `input/touch.js` |
| Online | `online/leaderboard.js` (Firestore REST, name filter, podium), `online/ghost.js` (Time Trial lap recording, ghost encode/decode, setup-screen ghost pick, see-through ghost car + HUD gap) |
| Audio | `audio/engines.js` (engine and gear shift sounds: ENGINE_VOICES per make, ENGINE_TUNES pitch per car, picked by Joshua on `sound-test/index.html`), `audio/drift.js` (DRIFT_VOICES: the squeal per make, picked on the same page), `audio/effects.js` (nitro fire and rush, crashes with rivals and walls, wall scrape, transition whoosh, menu and garage taps, same page), `audio/ambience.js` (biome sounds by day and night: AMBIENCE; places that make a sound: soundSpot; one echo per kind of tunnel: TUNNELS), `audio/sound.js` (mix, MOTOR_LEVEL, wind and tyre noise, nitro run-out, beeps), `audio/song-files.js` (downloads songs, keeps them in the browser, Settings > Downloaded music), `audio/music.js` (step-sequencer songs + recorded loops, SONGS.pineCircuit), `audio/radio.js` (the menu radio: STATIONS, RADIO_EXTRAS, its player, tab and drop-down), `audio/grid-sounds.js` (every car idling and revving on the grid in the opening shots, heard from the camera) |
| New player guide | `menus/guide.js` (Joshua 01-02: a new player is led PLAY, Single Race, NEXT, RACE! to a forced first race on Sunset Circuit, Easy; the button to press glows, everything else is dark and blocked, also for keys and gamepad; no skip, only a Settings > Replay guide can be stopped. `profile.guide` is 'race', then 'garage' (the Garage lesson: a free stripe look, the CV card, a first skill point; `profile.lesson` is the step, results.js and the Garage follow it), then 'done'. The first race pays FIRST_RACE_BONUS 3,000 once. After it come the New Player missions, `career/missions.js`: eight goals in `profile.missions`, 5,000 each and 30,000 for all, and no Tier 4 car until all eight are done; players from before have none. Page tours, `menus/tours.js`: the first time anyone opens a menu page its main options glow one by one (TOURS, drawn by guide.js; `profile.tours`), closable, and the ? button plays it again. A new menu page or option should get a stop there. Everyone starts with START_CREDITS 10,000, career.js), `game/coach.js` (that race: the whole race slows to COACH_PACE 1/1000 to teach go, steer, brake and nitro once each, at metres measured on Sunset Circuit, and before the grass up to 3 times; drifting is taught in their first race on Rattlesnake Rails, any difficulty, `profile.drift`, and catching a slide in their first race with dirt, `profile.dirt`), `physics/driving-help.js` (Driving help: gentle steering assist in Easy and, lighter, Medium races, braking assist on Easy only, switch in Settings; `driveInput` is what the player pressed, `helpDriver` what the car gets) |
| Menus | `menus/menus.js` (showMenu, menuBack, topBar, ranksOpen leaderboard card, profile screen, minimap previews), `ui/sc2-logo.html` (Sundown logo symbols `#sc2-logo`, `#sc2-icon`), `ui/favicon.html` (tab icon from `assets/icons/sc2-icon.png`), `menus/track-model.js` (the 3D model of the picked track under the preview video, one full turn every 10 s, drag to turn it, built from the track's own data; mountTrackModel(box, def) puts it in any menu box), `menus/paint-picker.js`, `menus/title-page.js` (the Title & Banner page, opened from the profile), `menus/results.js` (placement, then the rewards one by one with credits and driver gauge), `menus/rewards.js` (level-up and achievement showcase on a stage with the player's car, parts to hover or tap), `menus/podium.js` (fade to blue, the car drives onto a podium and turns beside the results) |
| Physics | `physics/player.js` (updatePlayer: grip, drift, nitro, rally), `physics/contact.js` (car hitboxes, bumps) |
| Camera | `camera/camera.js` (CAMS), `camera/race-start.js` (START_SHOTS before the race, 3-2-1-GO: startBeat / startGo, flight into the driving view, chase camera), `camera/finish-show.js` (the 5 s after the line: 1/50 speed, still camera, place titles, confetti) |
| HUD | `hud/hud.js` (minimap, speed, position; `hudText` / `hudVar` write only on a change), `hud/speedos.js` (the 13 Speedo styles; `classic` is the default, named Motorsport and drawn in HTML/SVG in a race, `bars` is the old look, named Classic: add a style there and its price in CREDIT_LOOKS), `hud/splits.js` (split cards and the lap board: your own checkpoint and lap times plus the gap, lap record notice), `hud/race-line.js` (the racing line on the road, Joshua 01-02: arrows coloured by your own car and speed, every difficulty, switch on the pause menu, saved per difficulty, on at first only on Easy; not in Track Test), `hud/mirror-and-plates.js` |
| Main loop | `main/resize.js`, `main/loop.js` (frame(), boot, window.SunsetCircuit test hooks) |
| Assets | `assets/three.min.js` (Three.js, MIT, kept verbatim), `assets/fonts/*.woff2` (OFL), `assets/icons/biome-*.png`, `assets/sounds/screech-*.mp3` (Joshua's royalty-free recordings), `assets/sounds/amb-*.mp3` (biome sounds, all CC0, sources in `credits.txt`), `assets/music/*.ogg` (one full recording per song plus its finish music, 64 kbps Opus; loop points in `audio/music.js`) |

## Joshua's standing rules

Gameplay and scope
- Core = arcade racing against AI drivers. No real-time multiplayer; online is
  the Time Trial leaderboard only. Keep feature sets lean.
- Never change gameplay, tuning or the camera as a side effect of other work.
  The cameras are where Joshua wants them: leave them alone unless asked.
- The close chase camera rises with the car's height, 0 to 25 cm (Joshua 12-24): a new car needs its height in
  CAR_HEIGHTS (game/state.js), measured without spoilers or cosmetics, and a line in ANT_AT (garage/antennas.js), or it can't wear antennas.
- A car's own spoiler parts go inside `P.spoiler(() => { ... })` in car-designs.js, so None and the Garage spoilers can take them off.
  A new car also needs a line in SPOILER_AT (garage/spoilers.js). `spoiler: 'stock'` is Default and `'none'` is None; a car without its own spoiler only offers 'stock', shown as None.
- Nitro flames start at the middle of each exhaust mouth by themselves (Joshua 12-26): `pipe` and `sidePipe` in car-designs.js add the pipe to `P.tips`,
  `thruster` does it for an electric car's cyan slot. An exhaust drawn any other way must add its own part to `P.tips`. Never type flame positions by hand.
- Levels (Joshua 12-24): the 142 looks for sale open over levels 2-50, two or three a level (UNLOCKS in career/career.js spreads them
  by itself), and still have to be bought, with vouchers. XP a level rises evenly from 1,320 to 2,640, about 97,000 in all to level 50, then stays there.
  A star (prestige) comes by itself every 50 levels, up to level 1,000; profile.level keeps counting and levelText() / levelNo() show it.
- Cosmetic Vouchers, CV (Joshua 01-02): Garage looks cost vouchers, never credits. Every 10 credits earned, from any source, also give 1 CV (creditReward in career/career.js:
  pay every credit reward through it). Everyone starts from 0 CV, existing saves too. Credits only buy cars and skill points.
- Look prices: antennas, spoilers and speedometers have theirs in CREDIT_LOOKS, the other looks in cosPrice (career/career.js). Both are still written in credits,
  and lookPrice charges a tenth of them in CV: 4,500 there is 450 CV in the Garage.
- Titles and banners (Joshua 12-24/25): both only come from saved stats, so what a player already did counts. A ladder title has nine ranks and always
  shows the highest one earned; the player can't pick a lower rank. Level titles have their own names, so any earned one can be worn. Secret titles read
  '???' until earned. What is earned is never taken away. New ones: a line in TITLES or BANNERS (career/titles.js), and a drawing in banner-art.js.
  On the leaderboard they travel inside the `look` text (keys t and b, 600 characters at most), so the Firestore rules stay as they are.
- Fresh start (Joshua 12-24): the first load of this version wipes each browser's career and best laps once (SAVE_ERA in core/fresh-start.js), and the
  online boards start empty under new names (LB.era in online/leaderboard.js). Do not raise either unless Joshua asks for another wipe.
- Daily race (Joshua 12-24): one race a day from a fixed calendar of all 60 layouts, the same for everyone; players who have not opened
  the day's track get one of theirs from the second list. Any difficulty and car. The first podium of the day pays DAILY_PAY once, with XP (6,000).
  The day changes at midnight in Singapore. A Single Race on the player's daily layout counts too, while the day is unpaid (Joshua 12-26, checkSingleDay). A new track goes into both lists in career/daily.js.
- Credits (Joshua 12-24): milestones start at 1,000 cr and rise evenly; the first podium on a layout pays 7,500 once, on any difficulty;
  prestige pays nothing; upgrade prices are SKILL_PRICE; after the first car of a tier the others cost 40% less (CAR_OFF). Tier 3 and 4 cars need one car of the tier below. Car and skill point prices stay multiples of 500 cr, look prices multiples of 50 CV.
- Difficulty scales car speed (Easy 0.8x / Medium 1x / Hard 1.2x), not the
  game clock; handling is the same on every difficulty. Easy must stay
  followable for young students. Race laps 2/3/4 by difficulty.
- Rival pace (Joshua 01-01, replaces the 12-23 bands): Easy and Medium are for feeling at ease, Medium as much as Easy, so students
  get used to its car speed. Set by `cruise` in RIVAL_STYLE (ai/rivals.js): Easy laps about 25% and Medium about 20% slower than an average car driven well.
  Hard is quick but leaves room: 2-6% slower than Joshua's clean Track Test lap (Mirage Mile 9%), set by `ease` in FOREST_CORNERS.
  Apex rivals and medal times (Platinum too) get no slowdown, ever.
- Easy and Medium rivals keep small gaps, so players overtake one car at a time (Joshua 12-23, 01-02): SPACING in ai/rivals.js, about 0.9 s and 0.8 s.
  Bigger gaps (1.4 and 1.2 s) felt far too big to Joshua. Hard rivals may race close together. The AI is there for the feel of racing, not to block.
- Slight rubberband on Easy and Medium (Joshua 01-02): only while the player is in last place, rivals ease off by up to 8% (backmarkerFactor in ai/rivals.js). Never on Hard or Apex.
- Rivals have five driving styles and overtake each other (ChatGPT 01-01): DRIVER_STYLES and passingLine in ai/rivals.js.
- Race display (12-26): everything lives in `#hud` (fixed, z-index 10, no pointer events except on buttons) and is sized in `--u` (one design px at 1080p, a clamp()), not with `zoom`.
  Text goes through `hudText` at 20 Hz; the RPM arc and nitro bar run every frame from `--rpm` / `--boost`. No innerHTML, and no animated width/left/top, in the game loop.
  Changing numbers use the class `tnum` (font "SC2 Timing": Orbitron digits of equal width, because Orbitron has none). Never call it `num`; menus.css uses that.
  The blur behind the cards is the Graphics switch `glass` (Frosted race display): on in High and Max.
- The race display (HUD, mirror, name plates) stays hidden until 1 s after GO, then fades in over 1 s (Joshua 12-23): hudAlpha in race-start.js. Phone driving buttons are there at GO.
- Races show split times (Joshua 12-24): at every checkpoint and new lap, the gap to 1st place, or the lead over 2nd. Beating your own best lap shows a notice.
- Rivals keep racing after the finish line, theirs or the player's (Joshua 12-23). Only the player's car cools down, and they drive round it, until the podium.
- After the finish line (Joshua 12-24), in real seconds: cut on the finish frame to a trackside camera just past the line that never moves, 0-3 s at 1/50 speed, 3-5 s at normal
  speed. The song's ending (sting) plays from the line. At 5 s the song starts from its beginning and loops on, with a fade to the blue podium and the race muted.
  Results, rewards, Restart race and Menu are there; Menu returns to the mode played, with its transition. Rewards count up one at
  a time. No Skip or Next buttons there (Joshua 12-26): "Click anywhere to continue" finishes the reward that is counting or the card that is opening, then one more click moves on.
  Buttons on a reward card never move on and make no click sound, except new titles, which keep it.
- Road circuits stay forgiving (no oversteer); rally stages are the drift sim.
- Bridges on Corkscrew Ridge and Manta Ray are tarmac (look and grip); the tracks stay Rally
  (Joshua 12-23): `tarmacDecks: true` in track-defs.js.
- Start lines above Beginner sit in the middle of the longest straight, off
  bridges and out of tunnels (Joshua 12-23): `startMove` (metres) in
  track-defs.js shifts the line without touching the road. HARD_LINES follow by
  themselves; HARD_CORNER_SPEED and `drifts` in baked-lines.js are numbered from
  the line, so shift them too, then redo the medal runs. Saved laps carry their
  gridSample, so old and new ones both fit.
- Every car under 4.5 m long, boxy; tyres tucked under the body, nothing
  floating off the body. Universal 4 m x 2 m hitbox.
- Building cars (12-24): windows are cut into the skin (`P.panes`, `glazedCabin`), never
  plates on top. Side trim is seated on the bodywork by `seatSides`. Race numbers sit level at
  the spots in NUMBERS (car-fit.js), clear of door lines and handles. Art on the paint takes
  its depth from `onPaint(level)` in vinyls.js.
- Lamps and exhausts are never bent with the body (Joshua 01-02): round stays round, square stays square. `lampGroups` in car-shell.js finds them by
  itself and moves each lamp with its bezel as one piece. Sides never pinch in like an hourglass: from the windows down they stay level or widen a little.
- Lights, logos and the Kuruma's plate look painted on, never like blocks standing on the body (Joshua 01-02): `flattenDrawings` in car-shell.js presses them onto
  the surface behind them. New logos go through `logo(...)` in car-designs.js. Exhausts, pop-up housings and separate spotlights (`geo.pod`, `geo.solid`) stay solid.
- Reflections on the paint run smoothly, never jagged (Joshua 01-02): `polish` in car-shell.js evens out the light on every body by itself, last of all,
  without touching the shape. Change a body's shape before that step, never after it.
- Reverse tracks = flipped time of day (night, except Midnight Docks reverse
  = day). New tracks get checkpoints, reverse, night lighting and leaderboard
  boards automatically: keep it that way.
- Levels open in the order Beginner, Advanced, Rally, Expert, Hybrid (Joshua 01-02, Rally used to come after Expert): `courseOrder` in game/race-setup.js, for tracks,
  cups and menus alike. Saves from before keep everything the old order had opened (keepOldOrder in career/unlocks.js).
- Championships (Joshua 12-31): leaving or stalling in a cup race never counts as last place. The cup waits and the race can be driven again as often
  as the player likes, so nobody feels pressured to keep going. The cup screen shows a small window with the top 3, the player and their next grid place, not the full table.
  Race 1 starts from last place. After that the grid place is the last race's finish reversed (cupStart), not the cup standings.
  After a cup race there is only "Next race", no Menu button.
- Championship result (Joshua 01-02): after race 3's own result and before the rewards, one screen shows the place in the whole championship. The car already stands on
  the podium, which is gold, silver or bronze for 1st to 3rd and dark gray for any other place, and stays so for the rewards. The camera starts right above the car and
  moves out on a sine to the podium's usual view; the result comes in near the end, or at once on Enter (podiumCup and the CUP_ numbers in menus/podium.js).
- Track lengths: Easy 1.6-2.2 km, Medium 2.0-2.8 km, Hard up to 3.5 km.
- Time Trial boards are Medium and Hard only.
- Time Trial medals (Joshua 12-23) are separate from race medals. Their times are
  simulated laps on his racing line: Bronze = all stats 1 at -15% speed, Silver
  all 4 at -10%, Gold all 7 at -5%, Platinum all 10 at full speed, with the
  player's nitro. Each medal lap is also a ghost to chase, shown as
  a random car of its tier (Bronze 1 to Platinum 4). Platinum stays hidden until
  Gold is won on that layout and difficulty. After changing a
  track, a racing line or the physics, run `node src/ai/medal-runs.cjs --stale`
  and rebuild; `node build.js` warns when they are out of date.
- Off-road nitro refills only by slide angle, whether drifting or sliding (dirtNitro in player.js): 5.5% of the
  tank a second at 10 degrees, rising to 20% at 45 (Joshua 12-25). Handbrake drifts on road pay the same.
- Nitro (Joshua 12-24): every tank takes the same time from empty to full, whatever the Nitro stat; the stat only makes it burn longer:
  2.5 s at Nitro 1, 2.9 s at 5, 3.4 s at 10 (Joshua 12-26, +0.4 s on every tank; he counts it as 250 to 340 points, 100 used a second). Just driving refills 8% a second, 12.5 s from empty to full (Joshua 12-25). The Drift stat raises only the nitro earned by drifting, not the slow refill or slipstream.
  Rivals follow the same rules (Joshua 12-25). Stats (Joshua 12-26, on trial): each Accel point is 4% (was 2%), and each Nitro point above 1 makes the boost push 10% harder, 190% at 10, with the same top speed under nitro (nitroPower). Each Offroad point above 1 makes a car lose speed 5% more slowly off the track, 45% at 10 (grassLoss); the 50% speed limit there stays. On dirt it also adds 1.5% grip and acceleration a point (dirtBoost). Players only: rivals keep the old rules (rivalPower), so their pace stands.
  Only Apex differs: its own tank size (+0.4 s on 12-26 too) and a richer drift refill (apexNitro in ai/rivals.js).

Look and feel
- Fonts: Orbitron for titles/HUD, Titillium Web for small text. Position shows
  "16th" only (no "/16"). Plain UI, few buttons, mobile-friendly.
- Top bar (Joshua 12-24): the player profile, with level, XP and a big credit balance, shows on every menu but Settings. The voucher balance sits beside the credits, under them on phones (Joshua 01-02). Back in Settings returns to the menu it was opened from (settingsFrom, Joshua 12-26). No leaderboard button; its page (ranksOpen) stays for a later revamp.
- Garage (Joshua 12-24): DONE and the top left arrow leave the Garage from any page. Previewed looks go into a cart, and DONE becomes CART (X), X = looks for sale in it (not level, achievement or prestige locked ones).
  The cart window lists locked looks first with what they need, then the ones for sale, then Pay (in vouchers), Back to cosmetics (the page you were on, at the look tapped last) and Leave without buying (empties the cart). Nothing can be paid for while a locked look is in the cart: Pay is grey and shakes the locked rows. In a cosmetics page, BACK TO COSMETICS or the COSMETICS tab returns to the main cosmetics menu, and the tab always opens on that menu. The car's name, tier and PI sit over the car.
- Garage look pictures (Joshua 12-24) are still images of a matte black car, zoomed in on small looks, so the Garage stays light: never render them live.
  After adding or changing a look: `node build.js`, `node src/garage/look-shots.cjs` (opens a browser page that saves the pictures), then `node build.js` again.
- Track maps (Joshua 12-24): white is road, brown is offroad, on the flat outlines, the race map and the 3D models (MAP_ROAD, MAP_DIRT, mapDirt in menus.js).
- Keeping races smooth (Joshua 12-29): performance matters more than graphics. Never read pixels back from the graphics card and wait for them in a race (see askSun in post-fx.js).
  Resolution (50, 65, 80, 100%) is its own setting, not part of a preset. After a slow race the results offer a lower preset, or a lower resolution when already on Low; nothing changes without a yes.
  No automatic resolution until Joshua has seen each scale and picked a target frame rate.
- Graphics effects each have a Settings switch. Heat haze was removed: don't
  re-add it.
- Mountain stone bridges are icy, never green (Joshua 12-23). Tarmac fades into dirt at every
  surface change and bridge end (blendSeams in terrain.js).
- Weather (Joshua 12-23) is light and only for looks: never let it change grip, speed
  or the AI, and keep the road, rivals and signs easy to see. Off in Low and Medium.
- Music: leave it until the game is mostly done; Joshua composes his own
  soundtrack (no AI/generated music). It will be embedded as an asset.
  Exception (Joshua 12-14): his MusicGPT demo "Pine Circuit v2" plays on
  Hillzone Scramble since 12-25, for its high BPM (songs for other tracks: see SONGS in audio/music.js; `music: 'pineCircuit'`): fades in over the race intro so the
  chorus hits on GO; its ending plays as a sting at the finish line, and since 12-24 the song starts again from its beginning 5 s later. Menus play the radio instead.
- Menu radio (Joshua 12-26, `audio/radio.js`): a purple to light purple tab in the top bar of every menu, with the song's title and a record that
  spins while something plays. It drops down on hover or a tap: play / pause, next song, volume, stations, playlist.
  No song belongs to one menu any more (Classy Display was My Profile's). One station per biome, filled by itself from its tracks' recorded songs (SOON until there is one),
  and Sunset Circuit Radio for slower, fun menu songs and songs that didn't make it onto a track: add those to SONGS and to RADIO_EXTRAS.
  Every song in SONGS needs a `title`, as players see it. The radio plays every song once, from its intro to its real ending.
  Its loop button (Joshua 12-27, `radioLoop`) keeps the song in its race loop until it is switched off, and then the song ends normally. Switched on past loopEnd,
  the song ends, starts from the beginning and loops from there. It stays on for the next songs. Races always loop, so it is hidden there.
- Locked songs (Joshua 12-26): a track's song opens once the player has driven that track (`noteDriven()` at the first GO, any mode, saved in
  `profile.driven`; old saves count the tracks they have results or laps on). Sunset Circuit Radio is always open. `openroad` opens songs
  only while it is on. The radio shows which track opens a locked song.
- The radio is also on the controls ("how to") page and in the pause menu (Joshua 12-26). The menu music fades out on the way to the
  controls page (`musicBeforeRace`), which starts on the track's own song. A pick there or in the pause menu (`pickSong`) plays at once from its drop and
  loops like a race song, for that race and its restarts; the next race is back on the track's song. So RADIO_EXTRAS songs need
  `chorus`, `loopStart`, `loopEnd`, `blend` and a `sting` too. Leaving a race or Time Trial early hands the song to the menu radio
  where it is (`radioTakeOver`), without a restart.
- Song files are full recordings, not loops (Joshua 12-26): the race loops loopStart to loopEnd inside the file, joined by `blend` when the race
  loads it (loopBlend in `audio/music.js`), so one file serves the race and the radio. Three songs have no full recording yet (`cut: true`):
  Pine Circuit, Tundra Twinkle and Summit Sleigh Ride. The radio plays what there is once and fades out.
- All songs and finish music are 64 kbps Ogg Opus (libopus VBR; Joshua picked it by ear, 12-26). Encode new ones the same way, from the full-quality file.
- To add a song: put `name.ogg` and `name-finish.ogg` in assets/music, add its SONGS entry with `file: '@song(name.ogg)'` and
  `sting: '@song(name-finish.ogg)'`, set the track's `music` (or add it to RADIO_EXTRAS), then `node build.js`.
- The race waits for its song on the controls page (holdForSong in menus/menus.js), so the drop lands on GO on a slow connection too:
  15 s at most, then it starts anyway and the song fades in when it arrives. Without a connection the game plays on without
  songs, and the radio plays the ones already saved in the browser or shows NO SIGNAL and tries again every 15 s.
  Safari can't be relied on to decode Ogg Opus, so decodeSong in `audio/music.js` falls back to
  `assets/ogg-opus-decoder.min.js` (wasm-audio-decoders, MIT, kept verbatim). Load every song through decodeSong.
- Continue in the pause menu waits 0.7 s (RESUME_TIME in menus/menus.js, Joshua 12-26): the race stays frozen while the menu fades and the view unblurs by 1 - t². Restart and Return to menu don't wait.
- Pausing never stops or resets the race music (Joshua 12-23): it plays on through the pause, and GO does not jump
  back to the chorus.
- Engines and gear shifts sit 20% lower than their picked level (MOTOR_LEVEL in audio/sound.js, Joshua 12-26: they were too loud); other car sounds don't.
- Biome and place sounds (Joshua 12-26, `audio/ambience.js`): real recordings at the levels Joshua set, quiet on purpose
  (then 40% lower overall, and tunnel echoes halved, after driving with them). Races only,
  own volume in Settings. A new waterfall, flock or lighthouse calls soundSpot where it is built.
- Drift sounds are Joshua's picks per make (12-24, `audio/drift.js`), made from Joshua's two screech recordings; don't change them unless asked.

Safety and students
- Leaderboard names go through the blocklist (lbBad); keep it.
- Test mode (Joshua 12-26): typing `openroad` in the menus, or in Settings > Teacher code, is the only code. It opens every track,
  every car with all its skill points, and the test tools in Settings (Track Test, Save/Load lines). It lasts until a reload,
  nothing in it is saved except settings and Track Test laps (store.hold), and Time Trial laps don't count for records, medals or
  the leaderboard (testMode in career/unlocks.js).

Working practice
- Change `SC2_VERSION` only when Joshua explicitly asks for a version change.
  Otherwise keep the version number, name and date unchanged, even for releases.
- Show Joshua screenshots/mockups for visual changes before big rebuilds.
- Don't commit or push unless Joshua asks; he reviews and publishes.
- After any change: `node build.js`, then open `index.html` and check the
  menus, a race and the garage (open the browser console for errors).

## Other AI agents

ChatGPT / Codex also works on this repo. `AGENTS.md` points them at this file
and holds a shared "Agent notes" log where each AI records what it changed or
left half-done. Read it before starting, and add a short note there when you
finish a session (rules still live here, not there).

@AGENTS.md
