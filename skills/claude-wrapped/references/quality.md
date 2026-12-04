# What a finished Wrapped looks like

These rules come from the review rounds of the first build. Each one was a real
complaint; keep them when you change data, texts or layout.

## Texts

- Plain and direct, written for someone who does not know how the app works. No
  metaphors, no allegories, no wordplay that needs explaining, no em or en dashes.
- Only what is needed to understand the screen. Methodology, caveats and data windows
  stay out of the screens (they are in `npm run check` and the hand-over message).
- One idea per screen, no repeats: the same number or fact never appears on two
  screens. The first build went from 38 to 30 screens by removing repeats.
- A number is not followed by the word already in the label ("Токенов за год /
  38,5 / миллиарда", not "38,5 миллиарда токенов").
- Two languages, one meaning: every text is in `app/js/i18n/ru.js` and `en.js` under the
  same key (`customize.md`, "Texts and languages"). English reads like an English
  year-in-review, not like a translation.
- Russian plurals through `plural()` and verb gender through `g('работал', 'работала')`
  from `app/js/core/format.js`. Every new "ты …л" needs `g()`. English plurals through
  `pluralEn()`.
- Numbers and dates in the language's own format: `64 579` and `24 января` in Russian,
  `64,579` and `January 24` in English (`num()`, `dayMonth()`, `clock()`).
- Titles from the user's data are shown as they are; fix them through the data
  (rename, hide), not by editing strings in the app.

## Motion

- Headlines resolve word by word from a 14 px blur (900 ms per word, 55 ms apart):
  `reveal()`.
- Numbers start at 0 and count up (`countIn()`): large values on a log scale so the
  first digits are readable (0, 1, 2, 5, 12…), then a short spring. While counting,
  each digit sits in a fixed-width cell so the number does not jitter; at the end the
  cells shrink to the real width.
- Story transitions take 720 ms (outQuint). A swipe goes through past 18% of the
  height or on a fast flick; a short swipe snaps back.
- The progress bar ends when the story's last animation ends (`duration` matches
  `play()`); the "Дальше" button appears then.
- Nothing jumps: an element that leaves fades out, an interrupted animation continues
  from where it is.

## Background

- One WebGL canvas behind all stories. A new story's background dissolves over the old
  one (1.1 s) and shifts slightly with the swipe; there are no seams between slides.
- Neighbouring stories with the same scene and palette share one layer, so shapes don't
  restart.
- Shapes stay out of the centre where the text is. The page around the phone frame is
  flat `#1b1b1b`: no gradients, glow or shadows.
- Without WebGL2 the background is plain; everything else works.

## Layout and accessibility

- Text is at least 12 px (3.1cqw at 390 px width), body text about 16 px (4.1cqw).
  Sizes are in `cqw`, so the layout scales with the phone width.
- Numbers never wrap (`white-space: nowrap`); `fitWidth()` shrinks them to fit even in
  their widest counting state.
- Works from 9:19.5 (iPhone 14) to 9:16 (iPhone SE) without shrinking; desktop shows a
  phone frame.
- Swiping with the mouse never drags an image or selects text.
- Visible keyboard focus, `aria-label` on icon buttons, `prefers-reduced-motion` turns
  off CSS animations.
- Text over bright shapes gets a soft halo in the background colour.

## How to check

`npm run shots` (390×844), then `npm run shots -- --size 375x667`. After a change to the
app, in both languages: `-- --data sample` and `-- --data sample-en`. Look at every frame:
- no warnings in the output and no console errors;
- every headline fully visible, nothing under the top bar or the "Дальше" button;
- counters show the final value, captions are complete;
- project and session names fit (2 lines at most in lists);
- the pack screen ends with card #1 face up and the caption under it;
- the summary card has all five projects and sessions and a picture.

Sound cannot be checked from screenshots. If you change `app/js/core/music.js`, measure
the output: connect an `AnalyserNode` to the master gain and read the peak after
«Поехали» (the first build measured about 0.19 on the intro pad and 0.66 with the full
beat, 0 when muted).
