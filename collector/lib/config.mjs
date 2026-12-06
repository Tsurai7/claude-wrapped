// Optional personal settings: wrapped.config.json in the project root (git-ignored).
// Every field is optional; see wrapped.config.example.json and skills/claude-wrapped.
import { readFileSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

// the project folder, or ~/.claude-wrapped for the standalone binary (see util.mjs)
const WORK = process.env.WRAPPED_HOME || join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function load() {
  if (process.env.WRAPPED_NO_CONFIG) return {};
  try {
    return JSON.parse(readFileSync(join(WORK, 'wrapped.config.json'), 'utf8'));
  } catch (e) {
    // the language setting is in the file that failed to load: go by the system language
    if (e.code !== 'ENOENT') console.warn(systemLang() === 'ru' ? `· wrapped.config.json не прочитан: ${e.message}` : `· wrapped.config.json could not be read: ${e.message}`);
    return {};
  }
}

const raw = load();
const expand = (p) => (p.startsWith('~') ? join(homedir(), p.slice(1)) : p);
// Paths are compared with forward slashes, so "E:/code/x" in the config matches E:\code\x on Windows.
const slashes = (p) => String(p).replace(/\\/g, '/');

// Language of every text the collector writes, and of the app through meta.lang:
// WRAPPED_LANG, then "lang" in the config, then the system language (a Russian
// system → ru, anything else → en).
const LANGS = ['ru', 'en'];
function systemLang() { // a declaration: load() above already needs it
  return /^ru\b/i.test(Intl.DateTimeFormat().resolvedOptions().locale) ? 'ru' : 'en';
}
const pickLang = (...c) => c.map((v) => String(v || '').toLowerCase()).find((v) => LANGS.includes(v)) || systemLang();

export const config = {
  name: raw.name || null,
  gender: raw.gender === 'f' ? 'f' : 'm',
  lang: pickLang(process.env.WRAPPED_LANG, raw.lang),
  year: Number(process.env.WRAPPED_YEAR) || Number(raw.year) || 2026,
  gitRoots: Array.isArray(raw.gitRoots) && raw.gitRoots.length ? raw.gitRoots.map(expand) : null,
  // "~/…" paths (as npm run check prints them) are expanded so they match real folders
  hideProjects: (raw.hideProjects || []).map((s) => slashes(expand(String(s))).toLowerCase()),
  renameProjects: Object.fromEntries(Object.entries(raw.renameProjects || {}).map(([k, v]) => [slashes(expand(k)), v])),
  city: raw.city && Number.isFinite(raw.city.lat) && Number.isFinite(raw.city.lon) ? raw.city : null,
  plan: raw.plan || null,
};

/** A project (folder path, folder name or display name) the user asked to leave out. */
export function isHiddenProject(...keys) {
  if (!config.hideProjects.length) return false;
  return keys.filter(Boolean).some((k) => {
    const s = slashes(k).toLowerCase();
    return config.hideProjects.some((h) => s === h || basename(s) === h || s.endsWith(`/${h}`) || s.includes(`/${h}/`));
  });
}

/** Display name override by folder path, folder name or detected name. */
export function renamedProject(path, detected) {
  const r = config.renameProjects;
  return (path && (r[slashes(path)] || r[basename(path)])) || r[detected] || null;
}
