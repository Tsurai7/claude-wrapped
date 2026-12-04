#!/usr/bin/env node
// npm run check: reads data/wrapped.json and says what the stories will show, what
// looks wrong and what to fix (wrapped.config.json, genre rules). It also lists every
// piece of your own text that ends up on screen, so you can check it before sharing.
//   node scripts/check-data.mjs [file]   (default data/wrapped.json)
import { join, basename } from 'node:path';
import { readFile } from 'node:fs/promises';
import { DATA } from '../collector/lib/util.mjs';
import { storyList } from '../app/js/stories/index.js';

const file = process.argv[2] || join(DATA, 'wrapped.json');
let d;
try { d = JSON.parse(await readFile(file, 'utf8')); } catch {
  console.error(`Нет ${file}: сначала npm run collect.`);
  process.exit(1);
}

const warn = [], info = [];
const ok = (s) => console.log(`  ✓ ${s}`);
const n = (x) => Math.round(x || 0).toLocaleString('ru-RU');

console.log(`\nClaude Wrapped ${d.meta.year} · ${basename(file)}\n\nИсточники`);
const src = d.meta.sources || {};
const line = (has, label, fix) => (has ? ok(label) : warn.push(`${label}: нет. ${fix}`));
line(src.claudeCodeHistory, 'история Claude Code (~/.claude/history.jsonl)', 'Если Claude Code не используется, это нормально.');
line(src.claudeCodeTranscripts > 0, `транскрипты Claude Code (${src.claudeCodeTranscripts || 0} файлов: токены, модели)`, 'Без них токены и стоимость будут оценкой или пропадут.');
line(src.claudeAi, `выгрузка claude.ai${d.claudeAi ? ` (${d.claudeAi.conversations} бесед)` : ''}`, 'Запусти npm run claude-ai и выполни сниппет на claude.ai.');
line(src.git, `git${d.commits ? ` (${n(d.commits.claude)} коммитов с Claude из ${n(d.commits.total)})` : ''}`, 'Папки с репозиториями задаются в wrapped.config.json → gitRoots.');
if (src.git && !d.commits?.claude) info.push('Коммитов с «Co-Authored-By: Claude» не нашлось: экран коммитов выпадет. Проверь gitRoots.');
line(src.artifacts || d.artifacts?.count, `артефакты (${d.artifacts?.count || 0})`, 'Необязательно, см. skills/claude-wrapped/references/data-sources.md.');

console.log('\nКто и где');
if (!d.user.name || d.user.name === 'Друг') warn.push('Имя не найдено: задай wrapped.config.json → name.');
else ok(`имя: ${d.user.name} (род: ${d.user.gender === 'f' ? 'женский' : 'мужской'}, меняется в wrapped.config.json → gender)`);
if (d.user.plan) ok(`тариф: ${d.user.plan}${d.user.planPrice ? `, $${d.user.planPrice}/мес` : ', цена неизвестна'}`);
else info.push('Тариф не определился: на экране стоимости не будет сравнения с подпиской. Можно задать wrapped.config.json → plan.');
if (!d.place?.lat && !d.place?.lon) warn.push(`Город не определился по часовому поясу ${d.meta.timeZone}: задай wrapped.config.json → city.`);
else ok(`город: ${d.place.city} (${d.meta.timeZone}); двойник: ${d.twin?.city}`);

console.log('\nЦифры');
if (!d.minutes?.total) warn.push('Минут с Claude: 0. Похоже, данных за год нет совсем.');
else ok(`${n(d.minutes.total)} минут, ${d.minutes.activeDays} активных дней, ${n(d.opener?.messages)} сообщений`);
if (d.tokens?.total) ok(`${d.tokens.total >= 1e9 ? `${(d.tokens.total / 1e9).toFixed(1)} млрд` : `${n(d.tokens.total / 1e6)} млн`} токенов, по ценам API $${n(d.tokens.apiCostUSD)}${d.tokens.estimated ? ' (часть оценена)' : ''}`);
if (d.age?.value) ok(`возраст по промптам: ${d.age.value}`);

console.log('\nТемы');
const g = d.genres || {};
const share = g.of ? g.classified / g.of : 0;
(share >= 0.7 ? ok : (s) => warn.push(s))(`разобрано по темам ${Math.floor(share * 100)}% сессий и чатов (${g.classified} из ${g.of})${share < 0.7 ? ': меньше 70%, допиши слова пользователя в collector/build/genres.mjs' : ''}`);
for (const [i, t] of (g.top || []).entries()) console.log(`    ${i + 1}. ${t.name} (${t.count}): ${t.tracks.slice(0, 3).join(' · ')}`);

console.log('\nПроекты');
const NOISE = /^(Домашняя папка|Без папки|Downloads|Desktop|Documents|temp|tmp|untitled folder|untitled|claude\.ai|Library|scratch.*)$/i;
for (const [i, p] of (d.projects?.top || []).entries()) {
  console.log(`    ${i + 1}. ${p.name} (${Math.round(p.share * 100)}%, ${n(p.prompts)} промптов${p.commits ? `, ${n(p.commits)} коммитов` : ''})${p.path ? `  ${p.path}` : ''}`);
  if (NOISE.test(p.name) || /^[0-9a-f-]{8,}$/i.test(p.name) || /worktree/i.test(p.name)) warn.push(`Проект «${p.name}» выглядит как служебная папка: переименуй (renameProjects) или скрой (hideProjects) в wrapped.config.json.`);
}

console.log('\nТексты, которые увидят на экранах и на карточке «Поделиться»');
const BOILER = /(base directory|<[a-z-]+>|implement the following|caveat|system-reminder|\[pasted|```)/i;
const show = (label, s) => {
  console.log(`    ${label}: ${s}`);
  if (BOILER.test(s)) warn.push(`${label} «${s.slice(0, 50)}» похоже на служебный текст, а не на твои слова.`);
};
for (const s of d.songs?.top5 || []) show('топ-сессия', s.title);
for (const t of d.genres?.top?.[0]?.tracks || []) show('пример темы №1 (по нажатию)', t);
if (d.words?.mantra) show(`фраза года ×${d.words.mantra.n}`, d.words.mantra.text);
if (d.words?.wordOfYear) show('слово года', d.words.wordOfYear.word);
if (d.projects?.rest?.length) show('ещё проекты', d.projects.rest.slice(0, 6).join(', '));
if (d.artifacts?.titles?.length) show('артефакты (бегущие строки)', d.artifacts.titles.join(' · '));
// the top bar's "now playing" cycles through the first 40 session titles; the cover wall shows 120 as pictures
const bar = (d.songs?.grid || []).slice(0, 40).filter((t) => !(d.songs.top5 || []).some((s) => s.title === t));
if (bar.length) console.log(`    в верхней панели «сейчас играет» мелькают ещё ${bar.length}: ${bar.join(' · ')}`);
for (const t of bar) if (BOILER.test(t)) warn.push(`В верхней панели будет «${t.slice(0, 50)}»: похоже на служебный текст.`);

const stories = storyList(d).map((s) => s.id);
const ALL = ['home', 'intro', 'opener', 'minutes-intro', 'minutes', 'age-intro', 'age', 'genres-intro', 'genres', 'songs-intro', 'countdown-3', 'countdown-2', 'top-song', 'top-songs', 'artists-intro', 'pack', 'top-artists', 'tokens', 'cost', 'usage', 'mantra', 'commits', 'artifacts', 'lineup', 'twin-intro', 'twin', 'twin-connect', 'outro', 'summary', 'party'];
const skipped = ALL.filter((id) => !stories.includes(id));
console.log(`\nЭкранов: ${stories.length}${skipped.length ? ` (выпали из-за нехватки данных: ${skipped.join(', ')})` : ''}`);

if (info.length) console.log(`\nК сведению\n${info.map((s) => `  · ${s}`).join('\n')}`);
if (warn.length) console.log(`\nПроверь\n${warn.map((s) => `  ⚠ ${s}`).join('\n')}`);
else console.log('\n✓ Явных проблем нет. Дальше: npm run serve или npm run shots.');
console.log('');
