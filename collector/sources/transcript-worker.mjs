// One worker of collectTranscripts: parses the transcript paths it is sent, one at a time.
import { parentPort } from 'node:worker_threads';
import { parseFile } from './claude-code-transcripts.mjs';

parentPort.on('message', async (path) => parentPort.postMessage({ path, data: await parseFile(path) }));
