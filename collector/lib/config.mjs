// Optional personal settings: wrapped.config.json in the project root (git-ignored).
// Every field is optional; see wrapped.config.example.json and skills/claude-wrapped.
import { readFileSync } from 'node:fs';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function load() {
  if (process.env.WRAPPED_NO_CONFIG) return {};
  try {
    return JSON.parse(readFileSync(join(ROOT, 'wrapped.config.json'), 'utf8'));
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn(`· wrapped.config.json не прочитан: ${e.message}`);
    return {};
  }
}

const raw = load();
const expand = (p) => (p.startsWith('~') ? join(homedir(), p.slice(1)) : p);
// Paths are compared with forward slashes, so "E:/code/x" in the config matches E:\code\x on Windows.
const slashes = (p) => String(p).replace(/\\/g, '/');

export const config = {
  name: raw.name || null,
  gender: raw.gender === 'f' ? 'f' : 'm',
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
