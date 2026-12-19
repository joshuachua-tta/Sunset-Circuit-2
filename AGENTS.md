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

- 2026-12-20 ChatGPT: rebuilt Veil Falls. TODO re-record and replace its preview after playtesting. Restore +4 m rally and hybrid dirt widths after Track Test. Uncommitted.
- 2026-12-20 ChatGPT: moved Cascade and Serpent starts and extended Cascade bridge straight 50 m. Re-record both directions. Uncommitted.
- 2026-12-20 ChatGPT: added flat inner aprons, smoothed dirt banking and lowered terrain under rally and hybrid bends. Uncommitted.
- 2026-12-20 ChatGPT: widened six rally circuits and all hybrid dirt sections by 4 m including reverse. Uncommitted.
- 2026-12-20 ChatGPT: queued leaderboard uploads and guarded anonymous identity across tabs. Added offline regression tests. Uncommitted.
