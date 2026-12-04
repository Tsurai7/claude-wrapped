# How the app is built and how to change it

Two independent parts with one file between them: the **collector** (Node, reads local
files, writes `data/wrapped.json`) and the **app** (a static site of ES modules, reads
that JSON). The shape of the JSON is visible in `data/wrapped.sample.json`. No npm
packages, no build step: edit a file, reload the page.

```
collector/
  index.mjs                    entry: sources → buildWrapped → data/wrapped.json
  lib/config.mjs               wrapped.config.json (name, gender, year, gitRoots, hide/rename, city, plan)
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
  js/core/format.js            Russian numbers, plurals, dates, g() for verb gender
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
`npm run shots -- --data sample`.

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

## Texts and data

Story texts are in `app/js/stories/*.js`; texts made from data (song notes, the
estimate note, age reasons) in `collector/build/`. Follow `quality.md`. After changing
the collector, run `npm run collect && npm run check`; after changing the app, reload
and run `npm run shots`.
