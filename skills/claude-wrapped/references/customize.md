# How the app is built and how to change it

Two independent parts with one file between them: the **collector** (Node, reads local
files, writes `data/wrapped.json`) and the **app** (a static site of ES modules, reads
that JSON). The shape of the JSON is visible in `data/wrapped.sample.json`. No npm
packages, no build step: edit a file, reload the page.

```
collector/
  index.mjs                    entry: sources → buildWrapped → data/wrapped.json
  lib/config.mjs               wrapped.config.json (name, gender, lang, year, gitRoots, hide/rename, city, plan)
  lib/i18n.mjs                 the collector's own texts in Russian and English
  sources/                     one module per source, each returns raw aggregates
  build/                       pure functions: aggregates → sections of the Wrapped
    activity.mjs  minutes (interval union), streaks, peak hour
    tokens.mjs    tokens and API cost (exact windows + flagged estimate)
    genres.mjs    topic rules
    catalog.mjs   sessions ("songs") and projects ("artists")
    persona.mjs   prompt age, city, twin
    wrapped.mjs   the final object
  browser/claude-ai-extract.js runs on claude.ai (see data-sources.md)
app/
  index.html, styles/          base (tokens, phone frame), chrome (top bar, progress), home, stories, cards
  js/main.js                   data → background → music → player
  js/core/player.js            story stack: swipe/wheel/keys, progress, "Дальше", CTA
  js/core/anim.js              reveal / blurIn / stagger / countUp / tween, all abortable
  js/core/music.js             generative track on Web Audio, a mood per story
  js/core/format.js            numbers and dates (ru-RU / en-US), plural() / pluralEn(), g() for verb gender
  js/i18n/                     interface texts: ru.js, en.js (same keys), tr() in index.js
  js/gl/                       the single WebGL2 canvas: scenes and palettes
  js/ui/                       spark logo, top bar, generative covers, PNG export
  js/stories/                  the stories; index.js sets the order
scripts/                       serve, shots, check, sample, claude-ai snippet, fonts, images
```

## A story

An object; `app/js/stories/index.js` lists them in order.

| Field | Meaning |
|---|---|
| `id` | anchor in the address (`#pack`), also used by `wrapped.goTo(id)` |
| `layer(data)` | background: `layer(scene, palette, { params, amount, fx })`; scenes `none arcs blobs ribbon portal haze globe`; `fx: 0` removes grain and vignette |
| `mood` | music `{ energy 0..1, prog }`, applied from the next bar |
| `duration` | progress bar length in ms; "Дальше" and `cta` appear after it |
| `autoNext` | the last animation leads into the next story; the player opens it without a slide |
| `chrome` | `'none'` hides the top bar and progress (start screen) |
| `track` | `false` shows the logo in the top bar instead of "now playing" |
| `skip(data)` | `true` drops the story for this user (missing data) |
| `build(ctx)` | returns the DOM; everything animated starts hidden via `hide()` |
| `play(ctx)` | async animation; `ctx.signal` aborts when the story is left |
| `cta` | `{ label, onClick(ctx) }`, a button at the end (Share on the summary card) |

`ctx = { data, layer, signal, music, player, root, el }`. `layer` is live: a story can
tween its `amount` and `params` (the globe turns to the twin city this way).

Common shapes are `statement()` (headline + subline) and `bigNumber()` (label, counter,
caption) in `stories/templates.js`. To add a story: write the object, give it a `skip`
for missing data, add it to `stories/index.js`, put styles in `styles/cards.css`, add a
field to `collector/build/wrapped.mjs` if it needs new data, and extend
`scripts/make-sample.mjs` so the demo has it too. Then `npm run sample` and
`npm run shots -- --data sample`. A story's texts go into both dictionaries (see
"Texts and languages" below), and the English demo is checked the same way:
`npm run sample -- --lang en`, `npm run shots -- --data sample-en`.

Animations take an `AbortSignal`; abandoned ones reject with `Aborted`, which `main.js`
swallows globally. Never leave a promise that can throw anything else unhandled: an
exception inside `build()` or `play()` freezes nothing (the player survives it), but the
story stays half drawn.

## Look

- Colours (`styles/base.css`): lime `#d4f25e`, lilac `#9a8cff`, coral `#ff6b5c`, cyan
  `#9ff2ed`, gold `#f6c453`, mint `#8fe8c8`, ember `#ffb36b` on `#1b1b1b`. Each story
  uses one accent (`c-lime`, `c-cyan`…).
- Fonts: display `--font-display`, body `--font-body`, card numbers `--font-cond`. The
  repo ships open fonts (Unbounded, Onest, Oswald). The original look uses TT Travels
  Next, Evolventa and Bitcrusher; if the user has them, `npm run fonts` plugs them in
  (searches `./fonts`, `FONTS_DIR`, `~/assets/FONTS`). With Travels: `ss01` is on for
  plain Cyrillic «г» and «д»; its tabular digits have a slashed zero, hence the digit
  cells instead of `tnum`.
- Covers of sessions are generative (`ui/cover.js`, six compositions × palettes,
  deterministic by title). The share card is drawn on Canvas 2D (`ui/share.js`).

## Project pictures

Optional, one per top-5 project: `app/assets/img/generated/project-<slug>.jpg`,
`npm run images` prints the names. Square, 720 px or more, JPEG. They are git-ignored
and not loaded in `?sample`.

Style that matched the cards: a black-and-white editorial photograph, high contrast,
dark background, one physical object or scene that stands for what the project does
(a hand with a phone over crumpled receipts for an expense tracker; a car headlight in
rain drops for a car site), shallow depth of field, film grain. No text, letters,
logos, UI or faces looking at the camera. Same light and treatment for all five so they
read as a set. Read each project's README before writing its prompt.

## Texts and languages

The Wrapped is Russian or English. One setting decides: `lang` in `wrapped.config.json`
(`"ru"` / `"en"`), or the `WRAPPED_LANG` environment variable, or, without both, the
system language (`Intl` locale starting with `ru` → Russian, anything else → English).
The collector stores it in `meta.lang`; the app reads it from there (a file without it
is Russian) and `?lang=en|ru` in the address overrides the interface only.

Where the texts are:

| What | Where | How to add |
|---|---|---|
| Interface: headlines, labels, buttons, the share card | `app/js/i18n/ru.js`, `app/js/i18n/en.js` | the same key in both files; a string or a function of its parameters. In a story: `tr('minutes.caption', { n })` from `app/js/i18n/index.js` |
| Texts the collector writes into the data: notes under the top sessions, reasons under the prompt age, dates, "Untitled", the estimate note | `collector/lib/i18n.mjs` (`RU` and `EN`) | the same field in both objects, used as `T.field` |
| Cities, countries, signs | Russian tables in `collector/build/persona.mjs`, English names in `NAMES_EN` of `collector/lib/i18n.mjs` | a new city goes into both |
| Topic names and English keywords | `collector/build/genres.mjs`: `GENRES` (rules, Russian names) and `EN` (English name + words) | English words are used only when `lang` is `en` |
| Stop words for the word of the year | `STOP` in `collector/sources/claude-code-history.mjs` | one list, both languages |
| Numbers, dates, times | `app/js/core/format.js` | `num()`, `dec()`, `dayMonth()`, `clock()`… follow the language: `64 579` / `64,579`, `24 января` / `January 24`, `21:47` / `9:47 PM` |

Rules:

- No literal text in `app/js/stories/`, `app/js/ui/` or the player: only `tr()`. Texts
  are looked up when a story is built, after the language is known, so in `statement()`
  and `bigNumber()` pass functions (`title: () => tr('age.introTitle')`), not strings
  read at import time.
- Russian word forms: `plural(n, one, few, many)`, verb gender `g('работал', 'работала')`.
  English: `pluralEn(n, one, other)`, no gender.
- English is written for English readers (short, warm, plain), not translated word for
  word. Claude Code, claude.ai, artifacts, tokens stay as they are.
- The data carries its own language: topic names, notes and cities in
  `data/wrapped.json` are in `meta.lang`. `?lang=` on data collected in the other
  language switches the interface only; collect again to change the rest.
- The demo exists in both languages with the same numbers: `npm run sample` (Алекс,
  Lisbon → `data/wrapped.sample.json`) and `npm run sample -- --lang en` (Sam, London →
  `data/wrapped.sample-en.json`). Extend both tables in `scripts/make-sample.mjs`.
  `?sample` opens the one in the browser's language, `?sample&lang=en|ru` a given one;
  `npm run shots -- --data sample` / `sample-en` open them directly.
- The Russian texts are the reference. After any change `npm run sample` must leave
  `data/wrapped.sample.json` as it is in git, and the Russian screens must not move.

Follow `quality.md`. After changing
the collector, run `npm run collect && npm run check`; after changing the app, reload
and run `npm run shots`.
