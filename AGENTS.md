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
