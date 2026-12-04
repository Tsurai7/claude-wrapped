// The year's "songs" (Claude Code sessions + claude.ai conversations) and
// "artists" (projects: Claude Code folders and claude.ai projects).
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { HOME } from '../lib/util.mjs';
import { config, isHiddenProject, renamedProject } from '../lib/config.mjs';

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const MONTHS_PREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
export const monthPrep = (ms) => MONTHS_PREP[new Date(ms).getMonth()];
export const dateRu = (ms) => `${new Date(ms).getDate()} ${MONTHS_GEN[new Date(ms).getMonth()]}`;

/** A short title from a first prompt: boilerplate sentences dropped, first real sentence kept. */
export function titleFromPrompt(text = '', boilerplate = []) {
  const bp = new Set(boilerplate.map((s) => s.toLowerCase()));
  const parts = text.split(/(?<=[.!?…])\s+/).map((s) => s.trim()).filter(Boolean);
  const first = parts.find((s) => !bp.has(s.toLowerCase())) || parts[0] || text;
  let t = first.replace(/^[,.\s-]+|[.!…\s]+$/g, '').replace(/^(ку|привет|хай|слушай|смотри)[,!\s]+/i, '');
  t = t.charAt(0).toUpperCase() + t.slice(1);
  if (t.length > 48) t = `${t.slice(0, 46).replace(/\s+\S*$/, '')}…`;
  return t || 'Без названия';
}

// ---- projects ---------------------------------------------------------------

const GENERIC = /^(untitled folder|untitled|new folder|folder|temp|tmp|test|project)$/i;

/** Display name for a project folder: README's first heading when the folder name says nothing. */
export function projectName(path) {
  if (!path) return 'Без папки';
  const renamed = renamedProject(path);
  if (renamed) return renamed;
  if (path === HOME) return 'Домашняя папка';
  const base = basename(path);
  if (!GENERIC.test(base)) return renamedProject(null, base) || base;
  try {
    const h1 = readFileSync(join(path, 'README.md'), 'utf8').match(/^#\s+(.+)$/m)?.[1]?.trim();
    if (h1 && h1.length <= 32) return renamedProject(null, h1) || h1;
  } catch {}
  return base;
}

const isScratch = (p = '') => /^\/(private\/)?(var\/folders|tmp)\//.test(p) || /[\\/]scratchpad/.test(p) || /[\\/]Temp[\\/]/.test(p);

export function buildSongs({ history, transcripts, web, boilerplate }) {
  const titles = new Map(transcripts.filter((t) => t.title && !t.sub).map((t) => [t.session, t.title]));
  const songs = [];
  for (const s of history.sessions) {
    if (isScratch(s.project) || isHiddenProject(s.project, projectName(s.project))) continue;
    songs.push({
      source: 'code',
      title: titles.get(s.id) || titleFromPrompt(s.firstText, boilerplate),
      artist: projectName(s.project),
      plays: s.prompts,
      start: s.start,
      end: s.end,
      // the first prompt and the project name also decide the topic (genres.mjs); never shown
      text: `${s.firstText || ''} ${projectName(s.project)}`,
    });
  }
  for (const [date, name, human, model, project] of web?.year?.titles || []) {
    if (project && isHiddenProject(project)) continue;
    songs.push({ source: 'web', title: name || 'Без названия', artist: project || 'claude.ai', plays: human, start: Date.parse(date), model, text: project || '' });
  }
  songs.sort((a, b) => b.plays - a.plays || a.start - b.start);
  return songs;
}

export function buildProjects({ activity, history, transcripts, git, web }) {
  const prompts = {};
  const sessions = {};
  for (const s of history.sessions) {
    prompts[s.project] = (prompts[s.project] || 0) + s.prompts;
    sessions[s.project] = (sessions[s.project] || 0) + 1;
  }
  // claude.ai projects: your messages in their chats count as prompts
  for (const [, , human, , project] of web?.year?.titles || []) {
    if (!project) continue;
    const key = `claude.ai:${project}`;
    prompts[key] = (prompts[key] || 0) + (human || 0);
    sessions[key] = (sessions[key] || 0) + 1;
  }
  const linesAdded = {};
  for (const t of transcripts) if (t.cwd) linesAdded[t.cwd] = (linesAdded[t.cwd] || 0) + (t.linesAdded || 0);

  // Group by display name: several folders can be one project (worktrees, subfolders).
  const byName = new Map();
  for (const [key, minutes] of activity.perProject) {
    if (key === 'claude.ai' || key === 'unknown' || isScratch(key)) continue;
    const isWeb = key.startsWith('claude.ai:');
    const name = isWeb ? key.slice('claude.ai:'.length) : projectName(key);
    if (isHiddenProject(isWeb ? null : key, name)) continue;
    const p = byName.get(name) || { name, minutes: 0, prompts: 0, sessions: 0, paths: [], source: isWeb ? 'web' : 'code' };
    p.minutes += minutes;
    p.prompts += prompts[key] || 0;
    p.sessions += sessions[key] || 0;
    if (!isWeb) p.paths.push(key);
    byName.set(name, p);
  }
  // Each repository belongs to the most specific project folder that contains it, so a
  // parent folder does not also collect the commits of projects nested inside it.
  const allPaths = [...byName.values()].flatMap((p) => p.paths);
  const inside = (a, b) => a.startsWith(`${b}/`) || a.startsWith(`${b}\\`); // either separator: Windows paths use \
  const ownerOf = (repo) => {
    const containing = allPaths.filter((p) => repo === p || inside(repo, p));
    if (containing.length) return containing.sort((a, b) => b.length - a.length)[0]; // deepest folder
    return allPaths.find((p) => inside(p, repo)); // a session opened inside the repo
  };
  const total = activity.total || 1;
  const list = [...byName.values()]
    .map((p) => {
      const repos = (git?.repos || []).filter((r) => p.paths.includes(ownerOf(r.path)));
      return {
        name: p.name,
        source: p.source,
        minutes: p.minutes,
        share: p.minutes / total,
        prompts: p.prompts,
        sessions: p.sessions,
        commits: repos.reduce((n, r) => n + r.claudeCommits, 0),
        path: p.paths[0] ? p.paths[0].replace(HOME, '~') : null,
      };
    })
    .filter((p) => p.minutes >= 30)
    .sort((a, b) => b.minutes - a.minutes);
  return { count: list.length, top: list.slice(0, 5), rest: list.slice(5, 20).map((p) => p.name) };
}
