# Claude Wrapped: instructions for coding agents

A local, mobile-first web app that tells someone's year with Claude as a music-app
year-in-review: ~30 vertical stories, WebGL backgrounds, generative music, project
cards, a shareable summary card. A Node collector reads the user's local Claude data
and writes `data/wrapped.json`; a static ES-module app renders it.

**When the user asks for their Wrapped, follow
[`skills/claude-wrapped/SKILL.md`](skills/claude-wrapped/SKILL.md) step by step.** It
covers collecting, tuning, verifying and handing over.

## Commands

| Command | What it does |
|---|---|
| `npm run claude-ai` | prepares the claude.ai export snippet for the browser console (copies it to the clipboard) |
| `npm run collect` | reads every source and writes `data/wrapped.json` (first run: minutes, then seconds) |
| `npm run check` | what the screens will show, warnings and how to fix them |
| `npm test` | regression tests (`node --test test/`), required before every commit; `WRAPPED_BIN=dist/claude-wrapped-<platform>` also tests a built binary |
| `npm run serve` | http://127.0.0.1:5174/app/ (`?sample` = demo data, `#pack` = open a story) |
| `npm run phone` | `npm run collect`, then serves on the Wi-Fi for one phone: prints a QR code and a link with a key that changes every run; other devices get 403 |
| `npm run shots` | headless Chrome walk through every story: screenshots in `.shots/`, layout warnings, console errors; `-- --data sample` / `sample-en` for the demos, `-- --lang en` to force the interface language |
| `npm run images` | file names for optional project pictures |
| `npm run sample` | regenerates the Russian demo; `-- --lang en` the English one (`data/wrapped.sample-en.json`); `-- --profile light` / `code-only` for test profiles (with `--lang en`: `light-en`, `code-only-en`) |
| `npm run fonts` | plugs in the original commercial fonts if the user has them (optional) |

Node ≥ 22. No dependencies and no build step. The standalone binaries (`claude-wrapped`, no Node
needed) are built only for releases, with Bun: `bun scripts/build-bin.mjs`; the entry is `scripts/cli.mjs`.

## Rules

- Personal data lives only in `data/` (except the demos `data/wrapped.sample.json` and
  `data/wrapped.sample-en.json`),
  `wrapped.config.json` and `app/assets/img/generated/`; the standalone binary keeps `data/` and
  `wrapped.config.json` in `~/.claude-wrapped` instead (`WRAPPED_HOME`). All are git-ignored. Never
  commit, upload or paste them outside this machine.
- The claude.ai extractor is read-only. Don't add requests that change anything on the
  user's account.
- Fix user-specific problems through `wrapped.config.json` and the topic rules in
  `collector/build/genres.mjs`; change app code only for real bugs or when asked.
- Every story needs a `skip(data)` for missing data. Check changes with `npm run shots`
  and with the test profiles (`npm run sample -- --profile light`, then
  `npm run shots -- --data light`).
- The app has two languages, Russian and English. The language is `lang` in
  `wrapped.config.json` (or `WRAPPED_LANG`; default: the system language, Russian
  system → `ru`, otherwise `en`). The collector writes it to `meta.lang` and the app
  follows it; `?lang=en|ru` overrides the interface. Files without `meta.lang` are Russian.
- Never put a text straight into a story. Every string has an entry with the same key
  in **both** dictionaries and is read with `tr('key', params)`:
  - interface: `app/js/i18n/ru.js` and `app/js/i18n/en.js`;
  - texts the collector makes from data (session notes, age reasons, dates, city and
    country names): `collector/lib/i18n.mjs`;
  - topic names and the English keywords of the topic rules: the `EN` table in
    `collector/build/genres.mjs`.
- Texts are plain and direct (no metaphors, no dashes). Russian uses `plural()` and
  `g()`, English `pluralEn()`, numbers and dates go through `app/js/core/format.js`
  (ru-RU / en-US). English is written the way an English year-in-review reads, not
  translated word for word. See `skills/claude-wrapped/references/quality.md`.
- The Russian version is the reference: `npm run sample` must leave
  `data/wrapped.sample.json` unchanged, and a change for one language must not move
  the other. Check both: `npm run shots -- --data sample` and `-- --data sample-en`.
- **Before every commit, run `npm test` and commit only when every test passes**, like a
  pre-commit hook. Tests run only locally, never in CI. Before tagging a release, also build
  and test this machine's binary: `bun scripts/build-bin.mjs`, then
  `WRAPPED_BIN=dist/claude-wrapped-<platform> npm test`.
- A fixed bug gets a test in `test/` that fails without the fix and says in its header why it is
  needed (the target state, not the code path).
- Code: small modules, ES modules, comments say why. Structure and the story API:
  `skills/claude-wrapped/references/customize.md`.
