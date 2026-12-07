import { createReadStream } from 'node:fs';

/**
 * The non-empty lines of a JSONL file. Split by hand from large chunks: readline cost more than
 * JSON.parse, and a whole file per worker doubled the peak memory.
 */
export async function* lines(path) {
  let rest = '';
  for await (const chunk of createReadStream(path, { encoding: 'utf8', highWaterMark: 4 << 20 })) {
    const text = rest + chunk;
    let i = 0;
    for (let j; (j = text.indexOf('\n', i)) !== -1; i = j + 1) {
      const end = text.charCodeAt(j - 1) === 13 ? j - 1 : j; // \r\n
      if (end > i) yield text.slice(i, end);
    }
    rest = text.slice(i);
  }
  if (rest.endsWith('\r')) rest = rest.slice(0, -1);
  if (rest) yield rest;
}

/** JSON.parse that returns null instead of throwing (transcripts can be cut mid-write). */
export function tryParse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}
