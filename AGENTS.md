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

- 2026-12-16 ChatGPT: adjusted hybrid terrain, sea clearance, forest density, snow and landmarks. Uncommitted, no lap rerun requested.
- 2026-12-16 ChatGPT: six hybrid layouts, surfaces, race lengths and landmarks. Uncommitted, player pace comparison pending.
- 2026-12-15 ChatGPT: six grounded rally stages replace Canopy Run. Uncommitted, clean-lap AI pace unverified.
- 2026-12-15 ChatGPT: staged Soft Bloom sampling to reduce white-line shimmer. Uncommitted.
- 2026-12-15 ChatGPT: updated the versioning rule in CLAUDE.md. Uncommitted.
- 2026-12-15 ChatGPT: added static scenery lighting, biome road details and layered trees with settings. Uncommitted.
- 2026-12-15 ChatGPT: v0.17 Azure brightens Veil Falls cave pavement both ways. Uncommitted.
- 2026-12-15 ChatGPT: v0.16 Pitch tunes existing engine volume and pitch for all 20 cars. Uncommitted.
- 2026-12-15 ChatGPT: quieter engines and load-sensitive acceleration audio, v0.15 Tone. Uncommitted.
- 2026-12-15 ChatGPT: added 80 ms automatic upshifts in v0.14 Shift. Uncommitted.
- 2026-12-15 ChatGPT: added Veil Falls and reverse, v0.13 Veil. Uncommitted, full lap and AI pace untested.
- 2026-12-15 Claude: added AGENTS.md and the CLAUDE.md link to it (not
  committed).
