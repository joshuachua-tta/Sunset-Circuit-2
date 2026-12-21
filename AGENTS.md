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

- 2026-12-22 ChatGPT: doubled live map size and zoom (60 Hz cap), added Hard/Apex ghosts, 150 m rolling run-up and R restart to Track Test. Uncommitted.
- 2026-12-22 ChatGPT: added Offroad, rebalanced 20 cars and AI ratings, corrected sideways throttle on dirt. Uncommitted.
- 2026-12-21 ChatGPT: eased three Night Shift bends and realigned scenery. Uncommitted. Retest Night Shift and Neon Spiral both ways.
- 2026-12-21 ChatGPT: added menu hover and button press sounds. Uncommitted.
- 2026-12-21 ChatGPT: removed Neon Spiral chicane and smoothed loops and hairpins. Uncommitted. Record both directions on revised layout.
- 2026-12-21 ChatGPT: cleared Quarry Climb portals, reduced lamps and applied approved logo and moved Mirage Mile grid between bridges. Disabled Coconut Cove chase lean. Added reversible one-second menu wipes and race music preload. Uncommitted. Refresh Veil Falls preview and restore +4 m dirt widths after Track Test.
