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

- 2026-12-19 ChatGPT: rivals hold grid lanes until the first turn approach, including forecast steering. Uncommitted.
- 2026-12-19 ChatGPT: reduced Hard corner targets 5% on ten Forest layouts at Joshua’s request, superseding the 2 s gap there. Other biomes deferred until Joshua playtests. Uncommitted.
- 2026-12-19 ChatGPT: shortened Medium dirt steering lookahead on Ridge and Kiln and followed the line more closely. Uncommitted.
- 2026-12-19 ChatGPT: refreshed six Forest technical lines and tuned Hillzone and Kiln corners. Apex still trails Joshua on Hillzone forward. Uncommitted.
- 2026-12-19 ChatGPT: Track Test keeps one fastest clean lap per layout. Added 20% lateral dirt drift grip. Uncommitted.
- 2026-12-19 ChatGPT: fixed race AI stats at 50/65/80/100 PI by difficulty and updated simulator PI output. Uncommitted.
- 2026-12-19 ChatGPT: tuned biome Apex cornering, nitro timing and forecast interval only. Uncommitted.
