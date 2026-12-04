# Claude Wrapped: instructions for coding agents

A local, mobile-first web app that tells someone's year with Claude as a music-app
year-in-review: ~30 vertical stories, WebGL backgrounds, generative music, project
cards, a shareable summary card. A Node collector reads the user's local Claude data
and writes `data/wrapped.json`; a static ES-module app renders it.

**When the user asks for their Wrapped (or opens this repo for the first time), follow
[`skills/claude-wrapped/SKILL.md`](skills/claude-wrapped/SKILL.md) step by step.** It
covers collecting, tuning, verifying and handing over.

## Commands

| Command | What it does |
|---|---|
| `npm run claude-ai` | prepares the claude.ai export snippet for the browser console (copies it to the clipboard) |
| `npm run collect` | reads every source and writes `data/wrapped.json` (first run: minutes, then seconds) |
| `npm run check` | what the screens will show, warnings and how to fix them |
| `npm run serve` | http://127.0.0.1:5174/app/ (`?sample` = demo data, `#pack` = open a story) |
| `npm run shots` | headless Chrome walk through every story: screenshots in `.shots/`, layout warnings, console errors |
| `npm run images` | file names for optional project pictures |
| `npm run sample` | regenerates the demo data; `-- --profile light` / `code-only` for test profiles |
| `npm run fonts` | plugs in the original commercial fonts if the user has them (optional) |

Node ≥ 22. No dependencies and no build step.

## Rules

- Personal data lives only in `data/` (except `data/wrapped.sample.json`),
  `wrapped.config.json` and `app/assets/img/generated/`. All are git-ignored. Never
  commit, upload or paste them outside this machine.
- The claude.ai extractor is read-only. Don't add requests that change anything on the
  user's account.
- Fix user-specific problems through `wrapped.config.json` and the topic rules in
  `collector/build/genres.mjs`; change app code only for real bugs or when asked.
- Every story needs a `skip(data)` for missing data. Check changes with `npm run shots`
  and with the test profiles (`npm run sample -- --profile light`, then
  `npm run shots -- --data light`).
- Texts on screen are Russian, plain and direct (no metaphors, no dashes), with
  `plural()` and `g()` from `app/js/core/format.js`. See
  `skills/claude-wrapped/references/quality.md`.
- Code: small modules, ES modules, comments say why. Structure and the story API:
  `skills/claude-wrapped/references/customize.md`.
