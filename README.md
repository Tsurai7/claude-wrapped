[English](README.md) | [Русский](README.ru.md)

# Claude Wrapped 2026

Your year with Claude, told like a music streaming service's year-in-review.
It is a local, mobile-first web app: it runs on your computer and your data never leaves it.

> The app speaks **English and Russian**. The language is picked from your system: a Russian system gets Russian, any other gets English. To choose it yourself, set `"lang": "en"` or `"lang": "ru"` in `wrapped.config.json` and run `npm run collect` again. To switch only the interface for one visit, add `?lang=en` or `?lang=ru` to the address.

> **This is a fork** of [tipsai/claude-wrapped-2026](https://github.com/tipsai/claude-wrapped-2026) with fixes for **Claude Desktop**. See [What's new in this fork](#whats-new-in-this-fork).

## Install in one command (no Node, git or npm)

macOS or Linux, in Terminal:

```bash
curl -fsSL https://raw.githubusercontent.com/Tsurai7/claude-wrapped/main/install.sh | sh
```

Windows, in PowerShell:

```powershell
irm https://raw.githubusercontent.com/Tsurai7/claude-wrapped/main/install.ps1 | iex
```

The script picks the build for your system and processor, checks its SHA-256 sum and puts `claude-wrapped` on your PATH (`~/.local/bin` on macOS and Linux, `%LOCALAPPDATA%\claude-wrapped` on Windows). Then open a new terminal and run:

```bash
claude-wrapped
```

It collects your data and opens the browser. `claude-wrapped phone` also prints a QR code for your phone on the same Wi-Fi (see [Open it on your phone](#open-it-on-your-phone)). Your data and `wrapped.config.json` live in `~/.claude-wrapped` (a claude.ai export goes in `~/.claude-wrapped/data/raw/claude-web.json`). To remove everything, delete `claude-wrapped` from the folder above and `~/.claude-wrapped`.

- The file is about 100 MB: it carries its own JavaScript runtime.
- It isn't signed. Installed with the script it runs as is; downloaded from the release page in a browser, macOS Gatekeeper blocks it and Windows SmartScreen warns.
- Linux needs glibc (Alpine and other musl systems aren't supported).

## Step by step (Claude Desktop, no coding experience needed)

**You need:** a Mac, Windows or Linux computer; the Claude Desktop app with the **Code** tab (or Claude Code in a terminal); **Node.js 22 or newer**. There are no npm packages to install.

1. **Install Node.js.** Go to [nodejs.org](https://nodejs.org), download the LTS version (22 or newer) and run the installer with the default options.
2. **Open Claude Desktop → Code tab → new session.** You don't need to pick a folder.
3. **Paste and send:**
   > Clone https://github.com/Tsurai7/claude-wrapped into ~/claude-wrapped and build my Claude Wrapped following the instructions in the repo.
4. **Wait a minute or two.** Claude reads your history (a few gigabytes take about a minute) and may ask which projects to hide.
5. **Open** http://127.0.0.1:5174/app/ and press "Let's go" (that click also starts the sound). Swipe up or press ↓ / Space.
6. **Before you share the summary card**, check it: it shows your project and session names.

> **Safety.** Claude follows the instructions in this repository with access to your computer, so give it this link and not a copy you don't know. If it offers to read your claude.ai statistics by running a script in your logged-in claude.ai tab, or asks you to paste one into the browser console, that step is read-only and optional: say no if you are not sure.

### The same without an agent (3 commands)

Open a terminal and run:

```bash
git clone https://github.com/Tsurai7/claude-wrapped.git
```

```bash
cd claude-wrapped
```

```bash
npm start
```

`npm start` collects your data and opens the browser by itself. Stop it with Ctrl+C; open it again later with `npm run serve`.

No `git`? On the repo page click **Code → Download ZIP**, unzip it and open a terminal in that folder.

### Useful settings (optional)

Create `wrapped.config.json` in the folder; every field is optional:

```json
{
  "lang": "en",
  "hideProjects": ["secret-client", "batch-runs"]
}
```

- `hideProjects` hides a project's name and texts everywhere: project cards, sessions, the toolbox, the phrase and the word of the year. Its activity still counts in the totals. Use it for folders where Claude runs automatically (scripts, batch runs, CI); otherwise their prompts become your "phrase of the year".
- Claude Code deletes sessions older than 30 days by default. To keep a full year next time, add `"cleanupPeriodDays": 400` to `~/.claude/settings.json`. Note that this keeps full transcripts (including file contents and command output that Claude saw) on your disk for that long.

## What's new in this fork

- **Works with Claude Desktop.** The original counted messages, sessions, topics and the phrase of the year only from `~/.claude/history.jsonl`. Claude Desktop sessions barely reach that file (the screens showed a handful of messages instead of thousands), so the screens came out empty. Prompts now come from the session transcripts, with attachment and IDE wrappers stripped.
- **New screens** inspired by [nateherkai/claude-wrapped](https://github.com/nateherkai/claude-wrapped): the receipts (how often Claude said "You're absolutely right", your "please", "thanks", "that's wrong", Esc presses), Claude's toolbox (tools, subagents, MCP, languages), your Claude type (an intro plus one of ten archetypes with a four-letter code). The cost screen also gets a top-X% estimate.
- **Safer by default.** A website can no longer read your data through DNS rebinding while the server runs, even on Wi-Fi; the app sends a strict Content-Security-Policy; a malformed URL no longer crashes the server. Files with your prompt texts are owner-only, and `git log` on the repos it scans can't be made to run a program.
- **Starts in seconds.** Transcripts are parsed in background workers at low priority, so the computer stays responsive, and git stats are collected in two passes. On a large history, a repeat run took 6 seconds instead of 44.
- **Keeps your system language.** The agent used to switch the app to Russian when you wrote to it in Russian. Now the language follows the system unless you ask for the other one.
- **Jump to any screen.** On a computer, a rail of marks sits to the left of the app: hover a mark to see the screen's name, click it to jump there. On a phone, the ☰ button opens a list of all screens.
- **Open it on your phone, and only yours.** `npm run phone` collects your data, then prints a QR code and a link with a key that changes every run. Only the device that opened the link gets in, and Ctrl+C ends access. See [Open it on your phone](#open-it-on-your-phone).
- **Install in one command, no Node needed.** Every release ships ready-made programs for macOS, Linux and Windows; one `curl` or PowerShell line installs the right one. See [Install in one command](#install-in-one-command-no-node-git-or-npm).
- **Numbers you can trust.** A resumed session repeats the replies of the one it continues, so their tokens and tools counted twice (a quarter of all tokens on one real history); now each reply counts once. Git stats count only your own commits, not your colleagues' in the same repo. Very long replies keep their tokens, and switching the year no longer shows the previous year from the cache.
- `npm start` opens the browser by itself. A long "word of the year" now fits the screen.

## Preview

All screenshots show demo data of a made-up person (note the "demo data" badge).

<table>
  <tr>
    <td align="center"><img src="preview/en/01-home.jpeg" width="260" alt="Home screen"><br>Home</td>
    <td align="center"><img src="preview/en/05-minutes.jpeg" width="260" alt="Minutes with Claude"><br>Minutes</td>
    <td align="center"><img src="preview/en/09-genres.jpeg" width="260" alt="Top topics"><br>Topics</td>
  </tr>
  <tr>
    <td align="center"><img src="preview/en/16-pack.jpeg" width="260" alt="Project cards"><br>Project cards</td>
    <td align="center"><img src="preview/en/18-tokens.jpeg" width="260" alt="Tokens"><br>Tokens</td>
    <td align="center"><img src="preview/en/29-summary.jpeg" width="260" alt="Summary card"><br>Summary card</td>
  </tr>
</table>

All 30 screens: [`preview/en/index.html`](preview/en/index.html) (clone the repo and open the file in a browser). The same screens in Russian: [`preview/index.html`](preview/index.html).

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

Then open **http://127.0.0.1:5174/app/** and press "Let's go" («Поехали» in Russian). That tap also turns the sound on.

Don't use claude.ai? Skip the first command.

## Examples

### Settings: `wrapped.config.json`

Create `wrapped.config.json` in the project root and put in only the fields you need. Every field
is optional. Run `npm run collect` again after each change.

[`wrapped.config.example.json`](wrapped.config.example.json) lists all fields. Its values are
placeholders (a made-up name, city and plan), so don't copy it as is: delete what you don't need.

**1. Choose the language.** `"en"` or `"ru"`. Without it the collector follows your system language.
The collector writes its own texts (topic names, notes under the top sessions, city names) in this
language and the app shows its interface in it.

```json
{ "lang": "en" }
```

**2. Feminine verb forms (Russian only).** The Russian texts say «ты работал» by default. `"f"` switches
them to «ты работала». English texts do not depend on it.

```json
{ "gender": "f" }
```

**3. Rename one project, hide another.** `renameProjects` maps a folder name (or path) to the name
you want on screen. `hideProjects` removes projects by folder name or path.

```json
{
  "renameProjects": { "untitled folder": "My site" },
  "hideProjects": ["secret-client", "~/Work/nda-project"]
}
```

**4. Set your city.** By default the city comes from the system time zone. If it is wrong, set it
yourself. `lat` and `lon` must be numbers, otherwise the field is ignored. The name is shown as you type it.

```json
{ "city": { "name": "Lisbon", "country": "Portugal", "lat": 38.7, "lon": -9.1 } }
```

**5. Set your plan and price.** Pro and Max are detected. For Team, Enterprise or API, set the plan
yourself to get the "subscription paid off N times" screen. `priceUSD` is the monthly price.

```json
{ "plan": { "name": "Team", "priceUSD": 30 } }
```

All fields:

| Field | What it does |
|---|---|
| `lang` | `"en"` or `"ru"`: the language of the app and of the texts made from your data. Default: your system language (Russian system → `ru`, otherwise `en`). The `WRAPPED_LANG` environment variable overrides it |
| `gender` | `"f"` for feminine verb forms in Russian; anything else means masculine. English ignores it |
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
| `http://127.0.0.1:5174/app/?sample` | the demo on made-up data, even if you have your own. Good for screenshots you want to share. It opens in your browser's language; `?sample&lang=en` and `?sample&lang=ru` pick one |
| `http://127.0.0.1:5174/app/?lang=en` | your Wrapped with the interface in English (`?lang=ru`: in Russian). Texts made from your data stay in the language they were collected in: to change those, set `lang` in the config and run `npm run collect` |
| `http://127.0.0.1:5174/app/#pack` | a specific story right away. `pack` is the story id |
| `http://127.0.0.1:5174/app/?sample#summary` | both together: the demo, opened on the summary card |

Story ids are listed in [`preview/en/index.html`](preview/en/index.html) under each screen and in
[`app/js/stories/`](app/js/stories/). The address bar always shows the id of the current story.

### Open it on your phone

The phone and the computer must be on the same Wi-Fi. Stop `npm start` first (Ctrl+C), then run:

```bash
npm run phone
```

It collects your data first, like `npm start`. Then the terminal shows a QR code and a link. Point the iPhone camera at the code, or open the link on the phone.

- Only a device that opened this link gets in; other devices on the network are refused. The link carries a random key that changes every run, and the phone keeps it as a cookie.
- Ctrl+C ends access. The next run makes a new link.
- The computer itself can still use `http://127.0.0.1:5174/app/`.
- macOS may ask whether Node may accept incoming connections: allow it, or the phone can't connect.
- Use it at home or on your phone's hotspot, not on public Wi-Fi: the connection is plain HTTP, so someone on the same network could read the traffic.

> **Warning:** anyone who gets the link while the server runs can open your data. Don't share it. `HOST=0.0.0.0 npm run serve` still works, but without the key: then anyone on the network can open your data.

## Controls

| Gesture or key | Action |
|---|---|
| Swipe up, mouse wheel down, `↓`, `PageDown`, `Space`, `Enter`, the "Next" button | next story |
| Swipe down, mouse wheel up, `↑`, `PageUp`, the back button | previous story |
| `m` or the sound button | sound on / off |
| Tap topic no. 1 | show example sessions for it |
| Pull the strip on the pack | open the pack of project cards |
| Swipe a card sideways (or tap it) | next project card |
| "Share" on the summary card | share or download the PNG (1080×1920) |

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
- Your personal data lives only in three places: `data/` (except the two demo files,
  `data/wrapped.sample.json` and `data/wrapped.sample-en.json`), `wrapped.config.json` and `app/assets/img/generated/`.
- Git ignores all three: see [`.gitignore`](.gitignore). The only data files in the repository are the demos.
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

## Project structure

```
app/                    the web app: static ES modules, no build step
  index.html
  js/core/              player, animation, music, formatting
  js/i18n/              interface texts: ru.js and en.js
  js/stories/           one module per group of stories
  js/gl/                WebGL backgrounds and the globe
  js/ui/                top bar, covers, share card
  styles/  assets/      CSS, fonts, map data
collector/              Node scripts that read your local data
  index.mjs             entry point of `npm run collect`
  sources/              Claude Code history and transcripts, local config, git
  build/                turns raw data into data/wrapped.json
  browser/              the read-only claude.ai export function
  lib/                  config, helpers, the collector's texts in two languages
scripts/                serve, check, shots and other npm scripts
data/
  wrapped.sample.json   demo data in Russian
  wrapped.sample-en.json  demo data in English (the two demos are the only data files in git)
preview/                screenshots of all 30 screens on demo data, in Russian
  en/                   the same screens in English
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

MIT — see [LICENSE](LICENSE). The receipts, toolbox, Claude type and top-X% screens are ported from [nateherkai/claude-wrapped](https://github.com/nateherkai/claude-wrapped) (MIT, © 2026 Nate Herk, see [LICENSE-nateherkai](LICENSE-nateherkai)). Its AIS logo is not included.
