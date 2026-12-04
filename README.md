[English](README.md) | [Русский](README.ru.md)

# Claude Wrapped 2026

Your year with Claude, told like a music streaming service's year-in-review.
It is a local, mobile-first web app: it runs on your computer and your data never leaves it.

> The texts inside the app are in Russian. This README, the agent instructions and the code comments are in English.

## Preview

All screenshots show demo data of a made-up person (note the «демо-данные» badge).

<table>
  <tr>
    <td align="center"><img src="preview/01-home.jpeg" width="260" alt="Home screen"><br>Home</td>
    <td align="center"><img src="preview/05-minutes.jpeg" width="260" alt="Minutes with Claude"><br>Minutes</td>
    <td align="center"><img src="preview/09-genres.jpeg" width="260" alt="Top topics"><br>Topics</td>
  </tr>
  <tr>
    <td align="center"><img src="preview/16-pack.jpeg" width="260" alt="Project cards"><br>Project cards</td>
    <td align="center"><img src="preview/18-tokens.jpeg" width="260" alt="Tokens"><br>Tokens</td>
    <td align="center"><img src="preview/29-summary.jpeg" width="260" alt="Summary card"><br>Summary card</td>
  </tr>
</table>

All 30 screens: [`preview/index.html`](preview/index.html) (clone the repo and open the file in a browser).

## What's inside

- **About 30 vertical stories.** The demo has 30. A story is skipped when there is no data for it.
- **WebGL backgrounds** that crossfade between stories.
- **Generative music** made in the browser. No audio files.
- **A pack of project cards** for your top 5 projects: pull the strip to open it, swipe the cards away.
- **A twin city on a globe:** the city where your average working hour is 14:00.
- **A summary card** you can save or share as a 1080×1920 PNG.
- Minutes with Claude, top sessions, top topics, tokens and API cost, commits co-authored by Claude, artifacts, phrase and word of the year.

## Platforms

Works on **macOS, Windows and Linux**.

| You need | Why |
|---|---|
| Node.js 22 or newer | runs the collector and the local server |
| A modern browser | shows the app |
| Chrome or Chromium (optional) | only for `npm run shots` |

There are no dependencies, so `npm install` is not needed. There is no build step.

## Quick start

### Option A: with a coding agent (easiest)

Open this folder in Claude Code (Codex, Cursor and other coding agents work too) and write:

> Build my Claude Wrapped

In Claude Code you can also type `/claude-wrapped`. The agent reads
[`skills/claude-wrapped/SKILL.md`](skills/claude-wrapped/SKILL.md), collects the data, tunes project and
topic names, checks every screen and gives you a link. You answer a couple of questions and most
likely paste one script into the browser console on claude.ai. That script only reads your account data.

### Option B: by hand

```bash
npm run claude-ai   # optional: prepares the claude.ai export, follow the steps it prints
npm run collect     # collects everything into data/wrapped.json (first run: up to a couple of minutes)
npm run check       # shows what the screens will display and what to fix
npm run serve       # starts the local server
```

Then open **http://127.0.0.1:5174/app/** and press «Поехали» ("Let's go"). That tap also turns the sound on.

Don't use claude.ai? Skip the first command.

## Examples

### Settings: `wrapped.config.json`

Create `wrapped.config.json` in the project root and put in only the fields you need. Every field
is optional. Run `npm run collect` again after each change.

[`wrapped.config.example.json`](wrapped.config.example.json) lists all fields. Its values are
placeholders (a made-up name, city and plan), so don't copy it as is: delete what you don't need.

**1. Feminine verb forms.** The Russian texts say «ты работал» by default. `"f"` switches them to «ты работала».

```json
{ "gender": "f" }
```

**2. Rename one project, hide another.** `renameProjects` maps a folder name (or path) to the name
you want on screen. `hideProjects` removes projects by folder name or path.

```json
{
  "renameProjects": { "untitled folder": "My site" },
  "hideProjects": ["secret-client", "~/Work/nda-project"]
}
```

**3. Set your city.** By default the city comes from the system time zone. If it is wrong, set it
yourself. `lat` and `lon` must be numbers, otherwise the field is ignored. The name is shown as you type it.

```json
{ "city": { "name": "Lisbon", "country": "Portugal", "lat": 38.7, "lon": -9.1 } }
```

**4. Set your plan and price.** Pro and Max are detected. For Team, Enterprise or API, set the plan
yourself to get the "subscription paid off N times" screen. `priceUSD` is the monthly price.

```json
{ "plan": { "name": "Team", "priceUSD": 30 } }
```

All fields:

| Field | What it does |
|---|---|
| `gender` | `"f"` for feminine verb forms; anything else means masculine |
| `name` | the name in the greeting, if the one from your account is wrong |
| `year` | another year than 2026 |
| `gitRoots` | folders where your repositories live |
| `hideProjects` | projects to leave out |
| `renameProjects` | display names instead of folder names |
| `city` | your city: `name`, `country`, `lat`, `lon` |
| `plan` | your plan: `name`, `priceUSD` |

Paths may start with `~` (your home folder).

### Useful links

| Link | What it opens |
|---|---|
| `http://127.0.0.1:5174/app/` | your Wrapped (the demo, if you have not collected data yet) |
| `http://127.0.0.1:5174/app/?sample` | the demo on made-up data, even if you have your own. Good for screenshots you want to share |
| `http://127.0.0.1:5174/app/#pack` | a specific story right away. `pack` is the story id |
| `http://127.0.0.1:5174/app/?sample#summary` | both together: the demo, opened on the summary card |

Story ids are listed in [`preview/index.html`](preview/index.html) under each screen and in
[`app/js/stories/`](app/js/stories/). The address bar always shows the id of the current story.

### Open it on your phone

The phone and the computer must be on the same Wi-Fi.

macOS / Linux:

```bash
HOST=0.0.0.0 npm run serve
```

Windows (PowerShell):

```powershell
$env:HOST="0.0.0.0"; npm run serve
```

Then open `http://<your computer's IP>:5174/app/` on the phone.

> **Warning:** in this mode anyone on the same network can open your data. Use it on a network you trust and stop the server when you are done.

## Controls

| Gesture or key | Action |
|---|---|
| Swipe up, mouse wheel down, `↓`, `PageDown`, `Space`, `Enter`, the «Дальше» button | next story |
| Swipe down, mouse wheel up, `↑`, `PageUp`, the back button | previous story |
| `m` or the sound button | sound on / off |
| Tap topic no. 1 | show example sessions for it |
| Pull the strip on the pack | open the pack of project cards |
| Swipe a card sideways (or tap it) | next project card |
| «Поделиться» on the summary card | share or download the PNG (1080×1920) |

Swipes also work with the mouse: drag the screen up or down.

## Data sources

In the table `~` is your home folder. On Windows that is `%USERPROFILE%`, for example `C:\Users\you`.

| Source | What is taken | Where it is read from |
|---|---|---|
| **Claude Code** | Prompts of the year: time, project folder, text stats, slash commands. Session transcripts: tokens, models, tools, session titles. Account name, plan, model prices. | `~/.claude/history.jsonl`, `~/.claude/projects/`, `~/.claude.json`, `~/.claude/stats-cache.json`, `~/.claude/settings.json` (the same paths on all three systems) |
| **claude.ai** | Conversations of the year (titles, time, model, project), plan, published artifacts. Message texts are reduced to counts inside the page. | A browser export: `npm run claude-ai` prepares a script, the script downloads `claude-web.json`, and `npm run collect` picks it up from `~/Downloads` and moves it to `data/raw/` |
| **Claude Desktop** | History of plan limit usage | `plan-usage-history.json` in the app folder. macOS: `~/Library/Application Support/Claude`. Windows: `%APPDATA%\Claude`. Linux: `~/.config/Claude` |
| **git** | Commits of the year with a `Co-Authored-By: Claude` trailer, added and removed lines | Repositories under `gitRoots`. By default: `Desktop`, `Developer`, `Projects`, `code`, `src`, `dev`, `repos`, `work`, `git`, `GitHub` in your home folder, up to 4 levels deep |

Any subset works. A missing source only removes some screens.

**About tokens and cost.** They are exact only for the period where Claude Code still keeps the
data (usually the last weeks). The rest is estimated from the number of prompts. How every number
is computed: [`skills/claude-wrapped/references/data-sources.md`](skills/claude-wrapped/references/data-sources.md).

## Privacy

- Everything is computed locally. The app and the collector send nothing anywhere.
- Your personal data lives only in three places: `data/` (except the demo file
  `data/wrapped.sample.json`), `wrapped.config.json` and `app/assets/img/generated/`.
- Git ignores all three: see [`.gitignore`](.gitignore). The only data file in the repository is the demo.
- The claude.ai script is read-only. It reads your account through the site's own API inside your
  browser tab and changes nothing. Card and payment details are not requested.
- The local server listens on `127.0.0.1` only, unless you set `HOST` yourself.
- Before sharing your copy of the folder, delete these files. Or share the demo mode: `http://127.0.0.1:5174/app/?sample`.

## Troubleshooting

| Problem | What to do |
|---|---|
| I don't use claude.ai | Skip `npm run claude-ai`. The app works with Claude Code data alone. |
| `npm run collect` did not find the claude.ai export | It looks for `claude-web*.json` in `~/Downloads`. If your downloads go elsewhere, put the file at `data/raw/claude-web.json` yourself. |
| `npm run shots` says Chrome is not found | Set `CHROME_PATH` to the browser's executable. macOS / Linux: `CHROME_PATH=/path/to/chrome npm run shots`. Windows PowerShell: `$env:CHROME_PATH="C:\path\to\chrome.exe"; npm run shots`. |
| Empty or missing screens | Run `npm run check`. It lists what was found, what is missing and how to fix it. |
| The port is busy | Choose another one with `PORT`. macOS / Linux: `PORT=5180 npm run serve`. Windows PowerShell: `$env:PORT="5180"; npm run serve`. |
| Windows: `wrapped.config.json` is not read | A single `\` breaks JSON. Write paths with forward slashes (`"E:/code"`) or double backslashes (`"E:\\code"`). |
| Windows: a project is not hidden or renamed | In `hideProjects` and `renameProjects` use the folder name (`"my-project"`), not the full path. |

## Project structure

```
app/                    the web app: static ES modules, no build step
  index.html
  js/core/              player, animation, music, formatting
  js/stories/           one module per group of stories
  js/gl/                WebGL backgrounds and the globe
  js/ui/                top bar, covers, share card
  styles/  assets/      CSS, fonts, map data
collector/              Node scripts that read your local data
  index.mjs             entry point of `npm run collect`
  sources/              Claude Code history and transcripts, local config, git
  build/                turns raw data into data/wrapped.json
  browser/              the read-only claude.ai export function
  lib/                  config and helpers
scripts/                serve, check, shots and other npm scripts
data/
  wrapped.sample.json   demo data (the only data file in git)
preview/                screenshots of all 30 screens on demo data
skills/claude-wrapped/  step-by-step instructions for coding agents
.claude/skills/         pointer to the skill for Claude Code
wrapped.config.example.json
AGENTS.md  CLAUDE.md    entry points for coding agents
```

## For developers

- Instructions for coding agents, all commands and the rules: [`AGENTS.md`](AGENTS.md).
- The skill, step by step: [`skills/claude-wrapped/SKILL.md`](skills/claude-wrapped/SKILL.md).
- How the app is built and how to add a story: [`skills/claude-wrapped/references/customize.md`](skills/claude-wrapped/references/customize.md).
- Every screen and the data it needs: [`skills/claude-wrapped/references/screens.md`](skills/claude-wrapped/references/screens.md).
- Sources and formulas: [`skills/claude-wrapped/references/data-sources.md`](skills/claude-wrapped/references/data-sources.md).
- Requirements for texts and screens: [`skills/claude-wrapped/references/quality.md`](skills/claude-wrapped/references/quality.md).
- `npm run shots` walks through every story in headless Chrome and saves screenshots to `.shots/`.

## License

MIT — see [LICENSE](LICENSE)
