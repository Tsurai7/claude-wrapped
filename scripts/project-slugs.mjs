#!/usr/bin/env node
// npm run images: where to put a picture for each top project card (optional).
import { join } from 'node:path';
import { DATA, readJSON } from '../collector/lib/util.mjs';
import { projectSlug } from '../app/js/assets.js';

const d = await readJSON(join(DATA, 'wrapped.json'));
if (!d) { console.error('Нет data/wrapped.json: сначала npm run collect.'); process.exit(1); }
console.log('Картинки для карточек проектов (необязательно), квадрат от 720×720, JPEG:');
for (const [i, p] of d.projects.top.entries()) console.log(`  #${i + 1} ${p.name} → app/assets/img/generated/project-${projectSlug(p.name)}.jpg`);
