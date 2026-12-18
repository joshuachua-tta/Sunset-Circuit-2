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

- 2026-12-18 ChatGPT: Hard pack gap recovery and passing space. Tested 12 paired Sunset grids, slightly more contact. Uncommitted.
- 2026-12-18 ChatGPT: improved AI passing and queue braking. Tested 20 Sunset grids, slightly more AI contact. Uncommitted.
- 2026-12-18 ChatGPT: restored full nitrous capacity for biome Apex only. Uncommitted.
- 2026-12-18 ChatGPT: matched Hard straight targets to Apex, tuned corners for ~3% slower laps and enabled nitro on recorded lines. Uncommitted.
- 2026-12-18 ChatGPT: tuned Hard pace, added simulator --compare and biome Apex duels after ten unique Hard wins. Uncommitted.
- 2026-12-18 ChatGPT: added confirmed pause-menu race restart with the same grid. Uncommitted.
- 2026-12-18 ChatGPT: adjusted AI field spacing, passing and catch-up. Added 45-second no-progress DNF. Uncommitted.
- 2026-12-18 ChatGPT: shared drift assistance, tighter slow turns, Testca fix and Hard AI previews with --test benchmarks. Uncommitted, Forest pace gaps remain.
- 2026-12-17 ChatGPT: added race pause dialog with shared settings, exit confirmation and muffled half-volume audio outside pause settings. Uncommitted.
- 2026-12-17 ChatGPT: Track Test saves two clean laps each for Drift and No Drift with control samples and slide events. Invalid laps excluded from session best. Uncommitted.
- 2026-12-17 ChatGPT: added offline Sunset simulator in src/ai/sunset-sim.cjs. Sunset Duel and all race rivals use player physics with half-capacity nitro. Tuned Apex for inside passing room and made Easy/Medium opponents gentler. Uncommitted.
- 2026-12-17 ChatGPT: race starts and restarts hold 50% nitrous through countdown. Time Trial rolls at 150 km/h with a 100 m run-up and full nitrous. Uncommitted.
- 2026-12-16 Claude: high-refresh stutter fix (Joshua: choppy at 120/165 Hz, smooth at 60). Settings > Graphics > Frame rate (fpsDiv in main/loop.js: draw every 1st-4th refresh, labelled with the fps it gives; store fpsDiv, default MAX). post-fx.js reads the WebGL canvas once per frame (blur/flare copy reuses the bloom reduction) and the lens-flare pixel readback runs ~7x/s by time (flareWait) instead of every 10th frame. Uncommitted.
- 2026-12-16 Claude: menu/Garage showroom car resumes a slow spin 3 s after the last drag (SPIN_WAIT/SPIN_EASE/SPIN_SPEED, studioAutoSpin in src/menus/showroom.js), smoothstep ease-in from where it was left; off with reduced motion and in Garage View. Uncommitted.
- 2026-12-16 Claude: Garage car/make/preview taps called showMenu(garage, false), which counts as a screen change and replayed the whole slide-in animation (looked like a refresh); now showMenu(garage). Same-screen re-renders also keep list scroll positions (keepScroll in showMenu) and skip the .gsec-b animation. Uncommitted.
