# Data sources and how every number is computed

All counting happens locally in `collector/`. Raw exports and caches live in
`data/raw/` (git-ignored), the result is `data/wrapped.json` (git-ignored). The year
comes from `wrapped.config.json → year` (default 2026); times are in the system time zone.
The language of the texts in the result comes from `wrapped.config.json → lang`
(`"ru"` / `"en"`, default: the system language) and is stored as `meta.lang`.

## Sources

| Source | Where | What is used |
|---|---|---|
| Claude Code history | `~/.claude/history.jsonl` | every prompt of the year: time, project folder, text (words, phrase of the year, length), slash commands. Kept for the whole year. |
| Claude Code transcripts | `~/.claude/projects/**/*.jsonl` incl. subagents | tokens per model, cost written by Claude Code, tools, edited files, session titles. Claude Code deletes them after ~30 days, so they cover only the last weeks. Parsed results are cached by size+mtime in `data/raw/.cache`; a run with many uncached files parses them in worker threads (half the cores, at most 4, at low priority). |
| Config | `~/.claude.json`, `~/.claude/stats-cache.json` | account name and creation date, plan (organization type + rate-limit tier), skill usage, model prices, and the `/stats` cache: exact tokens for the period it covers. |
| Claude Desktop | `plan-usage-history.json` in the app folder | weekly-limit usage samples for the /usage chart. |
| claude.ai | `data/raw/claude-web.json` (browser export) | conversations of the year with each message's time, model, project; account, plan, current usage, connectors, published artifacts. |
| git | `gitRoots` or the default folders, depth 4 | commits of the year, Co-Authored-By: Claude trailers, ± lines. Commits shared by worktrees and clones are counted once (by hash). |
| Artifacts | `data/raw/artifacts.json` (optional) | titles, dates and kinds. Without it: published artifacts from the claude.ai export. |

### claude.ai export

`collector/browser/claude-ai-extract.js` is one `async () => {…}` function. It must run
in a tab on https://claude.ai where the user is logged in: it calls `/api/organizations`,
`/chat_conversations` (paged, then each conversation of the year with 6 in parallel),
`/account`, `/projects`, `/usage`, `/subscription_details`, `/published_artifacts`,
`/mcp/remote_servers`, `/sync/settings`, `/memory`. All read-only. Card and payment
details are not requested: only plan, status and billing interval. Message texts are
reduced to counts inside the page; only conversation titles and the first prompt of
the year's first conversation are returned.

`npm run claude-ai` wraps it into `.tmp/claude-ai-console.js`, which runs the function and
downloads the result as `claude-web.json`, and copies that snippet to the clipboard.
`npm run collect` moves in the newest `~/Downloads/claude-web*.json` that is newer than
`data/raw/claude-web.json`.

Ways that fail, found while building this: `fetch()` from the page to a local server
(claude.ai's CSP blocks it), DevTools `copy()` when the tab has no focus (hangs),
returning the JSON as a browser-tool result (cut to a few KB). Downloads and
`evaluate_script` with `filePath` (chrome-devtools MCP) work.

### artifacts.json

```json
{ "source": "list_artifacts", "artifacts": [{ "date": "2026-08-14", "title": "Trip planner", "kind": "page" }] }
```

`kind` is one of `page`, `doc`, `slides`, `design`, `data` (others are shown as is).
Fill it from any tool that lists the user's artifacts (for Claude Code with the
claude-artifacts server: `list_artifacts`). Only titles, dates and kinds; no content.

## How it is computed

**Minutes with Claude.** The union of one-minute intervals from all sources, so
parallel sessions do not add up.
- Claude Code prompts: a gap of ≤ 30 min between prompts of a session counts in full
  (Claude was working, you were reading); otherwise 5 minutes after the prompt.
- Transcript events: gaps ≤ 5 min filled, 1 minute after.
- claude.ai messages: gaps ≤ 20 min filled, 3 minutes after.

**Messages of the year** (the counter on screen 3): Claude Code prompts + the user's
claude.ai messages.

**Tokens and API cost.** Exact for two windows: the stats cache (cut to the days of the
year that are before the transcripts, by its per-day totals) and the transcripts on
disk. For prompts outside both windows, tokens and cost are extrapolated from the
average per prompt inside them, and `tokens.estimated` is true. Prices come from
Claude Code's own cache in `~/.claude.json`, with family fallbacks. claude.ai has no
token counts: characters ÷ 4. "The subscription paid off N times" = API cost ÷ (plan
price × 12).

**Sessions** ("songs") = Claude Code sessions (title from the transcript's `ai-title`, or
the first prompt without template sentences) and claude.ai conversations. "Plays" =
number of prompts. The top 3 make the countdown, the top 5 the list.

**Projects** ("artists") = the folder of a Claude Code session or a claude.ai project.
Generic folder names (`untitled folder`, `temp`…) take the first `# heading` of their
README (≤ 32 characters). Commits are matched by repository path. Projects under 30
minutes are left out. Temporary folders (`/tmp`, `/var/folders`, scratchpads) are ignored.

**Topics** ("genres"). Each session or conversation gets the first matching rule of
`collector/build/genres.mjs`, matched against the title, the first prompt and the
project name. Examples for #1 are titles in
which the topic is visible on its own.

**Prompt age**: 34 − night share × 60 + polite share × 120 + min(average length/120, 6)
− slang × 40, clamped to 16–61. The reasons under the number are generated from the
same inputs.

**Peak time**: the hour with the most activity minutes, and in it the minute with most
prompts.

**Twin city**: the city where the user's average (circular mean) active hour is 14:00
local time, never their own city. The user's city comes from the time zone (table in
`collector/build/persona.mjs`) or `wrapped.config.json → city`.

**Phrase of the year**: the most repeated sentence (12–140 characters) in prompts.
**Word of the year**: the most frequent word, without stop words (Russian and English
function words and filler), paths, links and sentences repeated 8+ times (templates).

**Usage**: number of `/usage`, `/clear`, `/resume`, `/model` commands; weeks in which the
weekly limit hit 100% (Claude Desktop samples).

## Prompts from transcripts (this fork)

Claude Desktop sessions barely reach `~/.claude/history.jsonl`. `collectHistory` therefore
also reads the typed prompts that `claude-code-transcripts.mjs` keeps per main session
(slash commands as `/name args`, attachment and IDE wrappers stripped, at most 4000
characters each), for every session that history.jsonl does not have. Turns written by a
program (`origin`/`turnOrigin` other than human, sidechains) are skipped, and a resumed
session's copies of earlier prompts count once (by message uuid). Projects in
`hideProjects` still count in the totals; their texts never reach the screens. The cache
`data/raw/.cache/transcripts.json` therefore holds prompt texts: it is git-ignored, never
served and written owner-only (0600).
