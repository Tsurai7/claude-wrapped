import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

/** Iterate over the lines of a (possibly huge) JSONL file without loading it. */
export async function* lines(path) {
  const rl = createInterface({
    input: createReadStream(path, { encoding: 'utf8', highWaterMark: 1 << 20 }),
    crlfDelay: Infinity,
  });
  for await (const line of rl) if (line) yield line;
}

/** JSON.parse that returns null instead of throwing (transcripts can be cut mid-write). */
export function tryParse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}
