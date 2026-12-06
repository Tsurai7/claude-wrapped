# The 30 screens

The template of the Wrapped: what each screen shows, where its data comes from and
when it drops out. Screenshots of every screen with demo data are in `preview/`
(Russian, open `preview/index.html`) and `preview/en/` (English). The texts quoted
below are the Russian ones; the English ones are in `app/js/i18n/en.js`. Fields refer
to `data/wrapped.json`.

| # | id | Shows | Data | Dropped when |
|---|---|---|---|---|
| 1 | `home` | the start card "Your 2026 Wrapped" and "Let's go" (starts the sound) | `meta.year` | |
| 2 | `intro` | a ring draws itself, the spark logo grows, arcs swell; "Name, this is your 2026 with Claude" | `user.name` | |
| 3 | `opener` | a globe grows in the arcs, then a counter: messages written to Claude this year | `opener.messages` | no messages |
| 4 | `minutes-intro` | "You spent a lot of time with Claude this year" | | no minutes |
| 5 | `minutes` | minutes with Claude, active days, the busiest day | `minutes.*` | no minutes |
| 6 | `age-intro` | "What's your prompt age?" | | |
| 7 | `age` | prompt age counting up, the reasons | `age.value`, `age.reasons` | |
| 8 | `genres-intro` | the number of topics | `genres.count` | no topics |
| 9 | `genres` | top 5 topics; tap #1 for example sessions | `genres.top` | no topics |
| 10 | `songs-intro` | the number of sessions and chats over a wall of covers, then a dive into it | `songs.count`, `songs.grid` | no sessions |
| 11 | `countdown-3` | session #3 rises out of the wall | `songs.countdown[2]` | fewer than 3 |
| 12 | `countdown-2` | session #2 | `songs.countdown[1]` | fewer than 2 |
| 13 | `top-song` | session #1 with a turning cover | `songs.countdown[0]` | no sessions |
| 14 | `top-songs` | top 5 sessions by messages | `songs.top5` | fewer than 2 |
| 15 | `artists-intro` | the number of projects | `projects.count` | no projects |
| 16 | `pack` | a holographic pack: pull the strip, swipe the cards away, #1 flips over with sparks and the caption "Your project of the year" | `projects.top` | no projects |
| 17 | `top-artists` | top 5 projects by time, a collage, the rest by name | `projects.top`, `projects.rest` | fewer than 2 |
| 18 | `tokens` | tokens of the year, how many Claude wrote itself | `tokens.total`, `tokens.output` | under 1 million |
| 19 | `cost` | the same tokens at API prices with falling coins; "the subscription paid off N times" | `tokens.apiCostUSD`, `user.plan`, `user.planPrice` | cost under $1 |
| 20 | `usage` | how often /usage was opened, weekly-limit chart, /clear, /resume, /model, maxed weeks | `usage.*` | no /usage |
| 21 | `mantra` | the phrase of the year with ×N, the word of the year | `words.mantra`, `words.wordOfYear` | phrase repeated < 3 times |
| 22 | `commits` | commits with Claude as co-author, ± lines, share of all commits, top repo | `commits.*` | no such commits |
| 23 | `artifacts` | number of artifacts over a moving wall of their titles, by kind | `artifacts.*` | no artifacts |
| 24 | `lineup` | models by share of output tokens, top skills | `models`, `skills.top` | no model data |
| 25 | `twin-intro` | "In which city would your hours be normal?" over the whole globe | `place.lon` | no twin |
| 26 | `twin` | the globe turns to the twin city: peak time here and there, time difference, first chat | `twin.*`, `persona.peakTime` | no twin |
| 27 | `twin-connect` | two bubbles merge: your city and time, the twin's | `twin`, `place.city` | no twin |
| 28 | `outro` | logo, holographic year, "That was your 2026 with Claude" | | |
| 29 | `summary` | the summary card: picture, top projects, top sessions, minutes, top topic; "Share" saves a PNG 1080×1920 | `projects`, `songs`, `minutes`, `genres` | |
| 30 | `party` | "Watch it again?" and "Start over" | `songs.grid` | |

Screens 4–17 and 25–30 follow the structure of a music year-in-review (question, pause,
answer; the countdown to #1; a pack of artist cards; a twin city; a final card). 18–24
are specific to Claude.

## Screens added in this fork

Ported from nateherkai/claude-wrapped; data from `collector/build/extras.mjs`.

| id | Shows | Data | Dropped when |
|---|---|---|---|
| `receipts` (after `mantra`) | how often Claude said "You're absolutely right", then up to six counters: "please", "thanks", "that's wrong", Esc, sorry, swears, wow, CAPS | `receipts.*` | no catchphrase and no counters |
| `toolbox` (after `lineup`) | top 5 tools as bars, subagents, top MCP server, languages | `toolbox.*` | fewer than 2 tools |
| `persona-intro`, `persona` (after `twin-connect`) | one of ten archetypes, its line, the four-letter code, the runner-up | `personality.*` | no personality |
| (line on `cost`) | top-X% of Claude Code users by API spend per active day (estimate) | `spend.topPct` | no estimate |
