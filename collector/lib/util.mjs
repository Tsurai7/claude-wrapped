import { readFile, writeFile, mkdir, stat, chmod, rename, copyFile, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { config } from './config.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
// the standalone binary has no writable project folder
export const WORK = process.env.WRAPPED_HOME || ROOT;
export const DATA = join(WORK, 'data');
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

// Owner-only: these files hold prompt texts, which ~/.claude also keeps owner-only.
export async function writeJSON(path, value, pretty = true) {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, JSON.stringify(value, null, pretty ? 1 : 0), { mode: 0o600 });
  await chmod(path, 0o600); // mode above applies only to a new file
}

/** Moves a file, also to another disk (rename can't cross one). */
export async function moveFile(from, to) {
  try {
    await rename(from, to);
  } catch (e) {
    if (e.code !== 'EXDEV') throw e;
    await copyFile(from, to);
    await unlink(from);
  }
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
