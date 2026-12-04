// Optional images: app/assets/img/generated/project-<slug>.jpg, one per top project
// (git-ignored, they show your project names; see skills/claude-wrapped). Each is
// probed once at boot; stories ask for one with a fallback (a generative cover), so
// the app works with or without them.
const BASE = 'assets/img/';
const available = new Set();

const probe = (path) => new Promise((res) => {
  const img = new Image();
  img.onload = () => { available.add(path); res(); };
  img.onerror = () => res();
  img.src = BASE + path;
});

export const preloadAssets = (paths) => Promise.all(paths.map(probe));

export const asset = (path, fallback) => (available.has(path) ? BASE + path : fallback);

const RU = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };

/** File name part for a project: "my.site" → "mysite", "Мой сайт" → "moysayt". */
export const projectSlug = (name) =>
  String(name).toLowerCase().replace(/[а-яё]/g, (c) => RU[c] ?? '').replace(/[^a-z0-9]+/g, '') || 'project';

/** Images worth probing for this data: one per top project. */
export const assetsFor = (data) => (data.projects?.top || []).map((p) => `generated/project-${projectSlug(p.name)}.jpg`);
