import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { config } from './config.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const DATA = join(ROOT, 'data');
export const RAW = join(DATA, 'raw');
export const HOME = homedir();
export const YEAR = config.year;

export async function readJSON(path, fallback = null) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch {
    return fallback;
  }
}

export async function writeJSON(path, value, pretty = true) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value, null, pretty ? 1 : 0));
}

export async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

/** Increment a counter in a plain-object map. */
export const bump = (map, key, by = 1) => {
  if (key === undefined || key === null || key === '') return;
  map[key] = (map[key] || 0) + by;
};

/** Merge counter map `b` into `a`. */
export const mergeCounts = (a, b) => {
  for (const [k, v] of Object.entries(b || {})) a[k] = (a[k] || 0) + v;
  return a;
};

/** Sorted [key, value] pairs, biggest first. */
export const top = (map, n = 10) =>
  Object.entries(map || {})
    .sort((x, y) => y[1] - x[1])
    .slice(0, n);

export const inYear = (ms) => new Date(ms).getFullYear() === YEAR;

export const log = (...a) => console.log('·', ...a);
