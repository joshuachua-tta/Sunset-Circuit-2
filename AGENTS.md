# AGENTS.md

Instructions for AI coding agents (ChatGPT / Codex and others) working on
Sunset Circuit 2.

## Read CLAUDE.md first

**`CLAUDE.md` is the single source of truth** for this repo: the file map,
the build, and Joshua's standing rules. Read it in full before changing
anything, and follow it exactly as if it were written for you. If something
here ever disagrees with `CLAUDE.md`, `CLAUDE.md` wins. Keep project rules in
`CLAUDE.md` only; don't copy them into this file.

## The rules you must not miss

- Edit `src/` and `assets/` only. **Never hand-edit `index.html`**: it is a
  build output.
- After any change, run `node build.js` to regenerate `index.html`, and
  `node build.js --check` to confirm it is up to date. Node only, no npm
  packages.
- All `src/**/*.js` files are pieces of one script (no `import`/`export`).
  New file = add an `@include` line in `src/index.html`.
- Keep Windows CRLF line endings.
- The game is played by school students: keep everything kid-safe.

## Sharing the repo with other AIs

More than one AI (Claude and ChatGPT) works on this project.

- Only one AI edits the repo at a time.
- Before switching to a different AI, commit (or at least save) the current
  work, and the next AI should pull first.
- Don't revert, reformat or "clean up" changes you didn't make; ask Joshua.
- Joshua commits and pushes himself unless he asks you to.

## Agent notes (shared log)

`CLAUDE.md` imports this file, so Claude reads these notes too. When you
finish a session, add one dated line at the top of this list: who you are
(Claude / ChatGPT), what you changed, and anything left unfinished or
uncommitted. Keep it short; delete entries once Joshua has committed the work.
Rules don't go here: they go in `CLAUDE.md`.

- 2026-12-23 Claude: first clear bonus for all 60 layouts, by Joshua (FIRST_CLEAR and payFirstClears in career/unlocks.js). The first podium on each difficulty pays once: Easy 5,000, Medium 4,000, Hard 3,000 cr, no XP. A harder podium also pays the unpaid easier parts. Single races and cup races count, Time Trial does not. Podiums already in a save are paid at the next start. Saved in profile.firsts. Uncommitted.
- 2026-12-23 Claude: rivals open bigger gaps so players overtake one at a time (Joshua). New SPACING and spacePack in ai/rivals.js: on Medium and Hard the front cars push harder on the straights early on, on every difficulty cars that are too close hold back, then all return to their tuned pace. `car.flow` is the pace share, read by updateRival and driveVehicle (rivals only). Solo laps, Apex, Track Test and Time Trial are unchanged. Benchmark grid columns refreshed. Uncommitted.
- 2026-12-23 Claude: new unlock tree and cup screen, by Joshua (replaces the start and the cup order in the track unlocks note below). All three modes are open from the start. New players have the Forest, Desert and Mountain Beginner tracks and the Sunrise Cup. Clearing a forward track opens its reverse and its partner (Forest opens Jungle, Desert opens Island, Mountain opens City, per level). Cleared = a podium in any race, Gold in Time Trial, or a top 3 overall in its cup, on any difficulty (trackCleared in career/unlocks.js). Breeze opens once its three tracks are open; beating a cup opens its reverse cup and the next level's cup in the same biomes. Cup cards show name, level, biome icons and results only; tapping one opens a window with the tracks, suggested car and difficulty (cupWinHTML). Uncommitted.
- 2026-12-23 Claude: medal ghosts are random cars of the medal's tier, and Platinum stays hidden until Gold is won (Joshua; career/trial-medals.js). Uncommitted.
- 2026-12-23 Claude: PLAY opens a mode window (showModes in menus.js) with Championship, Single Race and Time Trial; their home tiles are gone. Transitions take their colours and name from WIPES in wipe.js (Joshua's slides), the name shows on the way in only, and coming out is the mirror image of going in (right to left, same easing). Profile has a transition now. Uncommitted.
- 2026-12-23 Claude: off-road nitro nerf and Time Trial medals, rules by Joshua (both in CLAUDE.md). New career/trial-medals.js, generated career/medal-times.js and medal-ghosts.js (3.5 MB of ghosts), and ai/medal-runs.cjs, which makes them. Won medals save in profile.tmedals. Benchmark solo columns refreshed for rally and hybrid; the grid columns there still show the old nitro (track-audit --grid needs the cupOn fix). Rally and hybrid Time Trial boards and best laps start afresh (trialId in game/state.js), as their old laps used the stronger nitro. Uncommitted.
- 2026-12-23 Claude: track unlocks (career/unlocks.js) and championships (career/cups.js), rules by Joshua. New players start with Forest Beginner forward only; a podium on a forward layout opens its reverse and the same level in the next biome (FOLDERS order: Forest, Desert, Mountain, Jungle, Island, City); a podium on a reverse opens nothing. 20 named cups (CUP_LEVELS) cover the 60 layouts once: a podium in a forward cup opens its reverse cup and the next forward cup. The player picks the cup's difficulty; trophies are per difficulty like track medals, and cup race places count as track medals. Car tier is a recommendation. Only the player's grid slot is reversed between cup races. Players from before the locks keep everything; teacher code in Settings. Race is now Single Race. Track levels show as Beginner / Advanced / Expert (levelName; code and saves still say Easy / Medium / Hard) and directions as Forward (F) / Reverse (R). Cup names, order, points and pay are proposals. Uncommitted.
- 2026-12-23 Claude: City and Mirage Mile AI (both ways) now drive Joshua's 12-23 laps, so all 30 tracks do; Mirage Mile is a blend with the fitted line (see baked-lines.js). Nine more hairpin drifts. Fixed planned drifts in rivals.js: a slow car in a drift corner coasted to a stop and could block the road; driftZone now needs entry speed. Hard is in band on all 60 layouts, benchmark rows refreshed. Uncommitted.
- 2026-12-23 Claude: rounded Mirage Mile's asphalt hairpin from a 14 m to a 32 m radius (def.hybrid.widen, widenTurn in track-defs.js); everything else on the track stays put. Rival lines and Hard speeds refitted both ways, benchmark rows refreshed, times start afresh (r3). Joshua still to record both directions. Uncommitted.
- 2026-12-23 Claude: Desert AI (both ways, all but Mirage Mile, whose layout is changing in another thread) now drives Joshua's 12-23 laps unedited; Hard is in band, benchmark rows refreshed. Mirage Mile and City still to do. Uncommitted.
- 2026-12-23 Claude: Hard rivals take 11 tight hairpins (Veil Falls both ways, one on Frozen Divide) with Joshua's delayed-throttle drift: `drifts` in FOREST_CORNERS, driftPedals in rivals.js. Only worth it under about 26 m/s; wider corners got no faster. Apex, Easy and Medium never use it. Uncommitted.
- 2026-12-23 Claude: all Island AI (both ways) now drives Joshua's 12-23 Track Test laps unedited, with pace in FOREST_CORNERS; Hard is inside the CLAUDE.md bands on all ten, benchmark rows refreshed. Easy, Medium and Apex are faster there too, as they share the lines. Uncommitted.
- 2026-12-23 Claude: Hard AI on all 30 Forest, Jungle and Mountain layouts now laps 3-12% slower than Joshua's laps, by track level (bands in CLAUDE.md; replaces the 2 s target in the notes below). Set by `ease` in FOREST_CORNERS; new Hard-only `room` in rivals.js stops rivals braking to a crawl on Rainbird Run reverse. Apex, Easy and Medium unchanged; benchmark rows refreshed. Uncommitted.
- 2026-12-23 Claude: all Mountain AI (both ways) now drives Joshua's 12-23 Track Test laps, with pace in FOREST_CORNERS; Hard is within 2 s on all ten, benchmark rows refreshed. track-audit.cjs now fills a single skipped track sample (Frozen Divide hairpin) instead of failing. Uncommitted.
- 2026-12-23 Claude: removed the camera roll on Tundra Trails' banks (bankCam, camRoll), so its cameras stay level like every other track. Banks and handling unchanged. Uncommitted.
- 2026-12-23 Claude: all Jungle AI (both ways) now follows Joshua's 12-23 Track Test laps, with pace in FOREST_CORNERS; Hard is within 2 s on all ten, benchmark rows refreshed. Data only. Veil Falls uses faster speeds than his lap, and its reverse blends his line with the earlier one (see baked-lines.js). Uncommitted.
- 2026-12-22 Claude: Hillzone, Corkscrew Ridge and Kiln Creek AI (both ways) now drive Joshua's 12-22 Track Test laps, with pace in FOREST_CORNERS; benchmark rows refreshed. Committed 12-22. Then the Hard corner easing became per track (FOREST_CORNERS ease, default .95; .97 ridge, .99 hillzone and kiln): all six are within 2 s on Hard, other tracks identical. Uncommitted.
- 2026-12-22 Claude: Corkscrew Ridge bridges are level both ways (def.flatDecks, levelDecks in track-defs.js). AI laps within 0.3 s of before, Apex reverse 0.7 s faster; benchmark.csv rows not refreshed. Uncommitted.
- 2026-12-22 Claude: Track Test rolling start raised from 150 to 180 km/h (ROLL_SPEED in player.js, note in menus.js). Time Trial stays at 100. Uncommitted.
- 2026-12-22 Claude: Sunset and Lakeside AI (both ways) now drive Joshua's 12-22 Track Test laps, with Hard pace set in FOREST_CORNERS. Committed 12-22. Easy, Medium and Apex got faster there too.
- 2026-12-22 Claude: new Hillzone Scramble layout with six drift turns and a computed AI line, no longer in BEND_EDITS; times start afresh (r3). Committed 12-22. Record both directions and refresh the preview.
- 2026-12-22 ChatGPT: revised bends and AI lines on all 30 tracks, widened City highways and removed hover audio. Uncommitted. Refresh previews and Testca times.
- 2026-12-22 ChatGPT: replaced Volcano Ridge double spiral with one loop. Uncommitted. Record both directions and refresh the preview.
- 2026-12-22 ChatGPT: rebuilt Hillzone Scramble with Pine Crest. Uncommitted. Record both directions and refresh the preview.
- 2026-12-22 ChatGPT: integrated 40 lines, regenerated Hard references and checked grids and dirt clearance. Uncommitted. See src/ai/benchmark.csv for contacts.
- 2026-12-22 ChatGPT: restored +4 m rally and hybrid dirt widths. Uncommitted. Refresh Veil Falls preview later.
- 2026-12-22 ChatGPT: reduced map zoom 30%, 250 m run-ups at 150 km/h in Track Test and 100 km/h in Time Trial. Uncommitted.
