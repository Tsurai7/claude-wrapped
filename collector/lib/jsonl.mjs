import { createReadStream } from 'node:fs';

/**
 * The non-empty lines of a JSONL file. Split by hand from large chunks: readline cost more than
 * JSON.parse, and a whole file per worker doubled the peak memory.
 */
export async function* lines(path) {
  const trim = (line) => (line.endsWith('\r') ? line.slice(0, -1) : line); // \r\n
  // the pieces of a line that runs past its chunk, joined once its end arrives: gluing them to
  // each next chunk would copy a line many chunks long over and over
  let head = [];
  for await (const chunk of createReadStream(path, { encoding: 'utf8', highWaterMark: 4 << 20 })) {
    let i = 0;
    for (let j; (j = chunk.indexOf('\n', i)) !== -1; i = j + 1) {
      let line = chunk.slice(i, j);
      if (head.length) { head.push(line); line = head.join(''); head = []; }
      line = trim(line);
      if (line) yield line;
    }
    if (i < chunk.length) head.push(chunk.slice(i));
  }
  const last = trim(head.join(''));
  if (last) yield last;
}

/** JSON.parse that returns null instead of throwing (transcripts can be cut mid-write). */
export function tryParse(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}
