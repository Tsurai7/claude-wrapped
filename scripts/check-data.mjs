#!/usr/bin/env node
// npm run check: reads data/wrapped.json and says what the stories will show, what
// looks wrong and what to fix (wrapped.config.json, genre rules). It also lists every
// piece of your own text that ends up on screen, so you can check it before sharing.
//   node scripts/check-data.mjs [file]   (default data/wrapped.json)
// The report is in the language of your settings (say(ru, en) from collector/lib/i18n.mjs).
import { join, basename } from 'node:path';
import { readFile } from 'node:fs/promises';
import { DATA } from '../collector/lib/util.mjs';
import { say, lang } from '../collector/lib/i18n.mjs';
import { storyList } from '../app/js/stories/index.js';

const file = process.argv[2] || join(DATA, 'wrapped.json');
let d;
try { d = JSON.parse(await readFile(file, 'utf8')); } catch {
  console.error(say(`Нет ${file}: сначала npm run collect.`, `No ${file}: run npm run collect first.`));
  process.exit(1);
}

const warn = [], info = [];
const ok = (s) => console.log(`  ✓ ${s}`);
const n = (x) => Math.round(x || 0).toLocaleString(lang === 'en' ? 'en-US' : 'ru-RU');

console.log(`\nClaude Wrapped ${d.meta.year} · ${basename(file)}\n\n${say('Источники', 'Sources')}`);
const src = d.meta.sources || {};
const line = (has, label, fix) => (has ? ok(label) : warn.push(`${label}: ${say('нет', 'missing')}. ${fix}`));
line(src.claudeCodeHistory, say('история Claude Code (~/.claude/history.jsonl)', 'Claude Code history (~/.claude/history.jsonl)'), say('Если Claude Code не используется, это нормально.', 'That is fine if Claude Code is not used.'));
line(src.claudeCodeTranscripts > 0, say(`транскрипты Claude Code (${src.claudeCodeTranscripts || 0} файлов: токены, модели)`, `Claude Code transcripts (${src.claudeCodeTranscripts || 0} files: tokens, models)`), say('Без них токены и стоимость будут оценкой или пропадут.', 'Without them tokens and cost are an estimate or drop out.'));
line(src.claudeAi, say(`выгрузка claude.ai${d.claudeAi ? ` (${d.claudeAi.conversations} бесед)` : ''}`, `claude.ai export${d.claudeAi ? ` (${d.claudeAi.conversations} conversations)` : ''}`), say('Запусти npm run claude-ai и выполни сниппет на claude.ai.', 'Run npm run claude-ai and execute the snippet on claude.ai.'));
line(src.git, `git${d.commits ? say(` (${n(d.commits.claude)} коммитов с Claude из ${n(d.commits.total)})`, ` (${n(d.commits.claude)} commits with Claude out of ${n(d.commits.total)})`) : ''}`, say('Папки с репозиториями задаются в wrapped.config.json → gitRoots.', 'Set the folders with your repositories in wrapped.config.json → gitRoots.'));
if (src.git && !d.commits?.claude) info.push(say('Коммитов с «Co-Authored-By: Claude» не нашлось: экран коммитов выпадет. Проверь gitRoots.', 'No commits with "Co-Authored-By: Claude" were found: the commits screen drops out. Check gitRoots.'));
line(src.artifacts || d.artifacts?.count, say(`артефакты (${d.artifacts?.count || 0})`, `artifacts (${d.artifacts?.count || 0})`), say('Необязательно, см. skills/claude-wrapped/references/data-sources.md.', 'Optional, see skills/claude-wrapped/references/data-sources.md.'));

console.log(say('\nКто и где', '\nWho and where'));
// the language of the texts inside the data; files made before meta.lang existed are Russian
const dataLang = d.meta.lang || 'ru';
ok(say(`язык: ${dataLang} (меняется в wrapped.config.json → lang, потом npm run collect)`, `language: ${dataLang} (change it in wrapped.config.json → lang, then npm run collect)`));
if (!d.user.name || d.user.name === 'Друг' || d.user.name === 'Friend') warn.push(say('Имя не найдено: задай wrapped.config.json → name.', 'No name found: set wrapped.config.json → name.'));
else if (dataLang === 'en') ok(say(`имя: ${d.user.name}`, `name: ${d.user.name}`));
else ok(say(`имя: ${d.user.name} (род: ${d.user.gender === 'f' ? 'женский' : 'мужской'}, меняется в wrapped.config.json → gender)`, `name: ${d.user.name} (verb gender: ${d.user.gender === 'f' ? 'feminine' : 'masculine'}, change it in wrapped.config.json → gender)`));
if (d.user.plan) ok(say(`тариф: ${d.user.plan}${d.user.planPrice ? `, $${d.user.planPrice}/мес` : ', цена неизвестна'}`, `plan: ${d.user.plan}${d.user.planPrice ? `, $${d.user.planPrice}/month` : ', price unknown'}`));
else info.push(say('Тариф не определился: на экране стоимости не будет сравнения с подпиской. Можно задать wrapped.config.json → plan.', 'The plan was not detected: the cost screen will not compare with the subscription. You can set wrapped.config.json → plan.'));
if (!d.place?.lat && !d.place?.lon) warn.push(say(`Город не определился по часовому поясу ${d.meta.timeZone}: задай wrapped.config.json → city.`, `No city for the time zone ${d.meta.timeZone}: set wrapped.config.json → city.`));
else ok(say(`город: ${d.place.city} (${d.meta.timeZone}); двойник: ${d.twin?.city}`, `city: ${d.place.city} (${d.meta.timeZone}); twin: ${d.twin?.city}`));

console.log(say('\nЦифры', '\nNumbers'));
if (!d.minutes?.total) warn.push(say('Минут с Claude: 0. Похоже, данных за год нет совсем.', 'Minutes with Claude: 0. It looks like there is no data for the year at all.'));
else ok(say(`${n(d.minutes.total)} минут, ${d.minutes.activeDays} активных дней, ${n(d.opener?.messages)} сообщений`, `${n(d.minutes.total)} minutes, ${d.minutes.activeDays} active days, ${n(d.opener?.messages)} messages`));
if (d.tokens?.total) ok(say(
  `${d.tokens.total >= 1e9 ? `${(d.tokens.total / 1e9).toFixed(1)} млрд` : `${n(d.tokens.total / 1e6)} млн`} токенов, по ценам API $${n(d.tokens.apiCostUSD)}${d.tokens.estimated ? ' (часть оценена)' : ''}`,
  `${d.tokens.total >= 1e9 ? `${(d.tokens.total / 1e9).toFixed(1)} billion` : `${n(d.tokens.total / 1e6)} million`} tokens, $${n(d.tokens.apiCostUSD)} at API prices${d.tokens.estimated ? ' (partly estimated)' : ''}`));
if (d.age?.value && d.words?.prompts) ok(say(`возраст по промптам: ${d.age.value}`, `prompt age: ${d.age.value}`));

console.log(say('\nТемы', '\nTopics'));
const g = d.genres || {};
const share = g.of ? g.classified / g.of : 0;
(share >= 0.7 ? ok : (s) => warn.push(s))(say(
  `разобрано по темам ${Math.floor(share * 100)}% сессий и чатов (${g.classified} из ${g.of})${share < 0.7 ? ': меньше 70%, допиши слова пользователя в collector/build/genres.mjs' : ''}`,
  `${Math.floor(share * 100)}% of sessions and chats sorted into topics (${g.classified} of ${g.of})${share < 0.7 ? ': under 70%, add the user’s own words to collector/build/genres.mjs' : ''}`));
for (const [i, t] of (g.top || []).entries()) console.log(`    ${i + 1}. ${t.name} (${t.count}): ${t.tracks.slice(0, 3).join(' · ')}`);

console.log(say('\nПроекты', '\nProjects'));
const NOISE = /^(Домашняя папка|Без папки|Home folder|No folder|Downloads|Desktop|Documents|temp|tmp|untitled folder|untitled|claude\.ai|Library|scratch.*)$/i;
for (const [i, p] of (d.projects?.top || []).entries()) {
  console.log(`    ${i + 1}. ${p.name} (${Math.round(p.share * 100)}%, ${say(`${n(p.prompts)} промптов${p.commits ? `, ${n(p.commits)} коммитов` : ''}`, `${n(p.prompts)} prompts${p.commits ? `, ${n(p.commits)} commits` : ''}`)})${p.path ? `  ${p.path}` : ''}`);
  if (NOISE.test(p.name) || /^[0-9a-f-]{8,}$/i.test(p.name) || /worktree/i.test(p.name)) warn.push(say(`Проект «${p.name}» выглядит как служебная папка: переименуй (renameProjects) или скрой (hideProjects) в wrapped.config.json.`, `The project “${p.name}” looks like a system folder: rename it (renameProjects) or hide it (hideProjects) in wrapped.config.json.`));
}

console.log(say('\nТексты, которые увидят на экранах и на карточке «Поделиться»', '\nTexts that appear on the screens and on the “Share” card'));
const BOILER = /(base directory|<[a-z-]+>|implement the following|caveat|system-reminder|\[pasted|```)/i;
const show = (label, s) => {
  console.log(`    ${label}: ${s}`);
  if (BOILER.test(s)) warn.push(say(`${label} «${s.slice(0, 50)}» похоже на служебный текст, а не на твои слова.`, `${label} “${s.slice(0, 50)}” looks like boilerplate, not your own words.`));
};
for (const s of d.songs?.top5 || []) show(say('топ-сессия', 'top session'), s.title);
for (const t of d.genres?.top?.[0]?.tracks || []) show(say('пример темы №1 (по нажатию)', 'example of topic #1 (on tap)'), t);
if (d.words?.mantra) show(say(`фраза года ×${d.words.mantra.n}`, `phrase of the year ×${d.words.mantra.n}`), d.words.mantra.text);
if (d.words?.wordOfYear) show(say('слово года', 'word of the year'), d.words.wordOfYear.word);
if (d.projects?.rest?.length) show(say('ещё проекты', 'more projects'), d.projects.rest.slice(0, 6).join(', '));
const tb = d.toolbox || {};
const tbNames = [tb.agentTypes?.[0]?.name, tb.mcp?.[0]?.name].filter(Boolean);
if (tbNames.length) show(say('инструменты (субагент, MCP-сервер)', 'toolbox (subagent, MCP server)'), tbNames.join(', '));
if (d.artifacts?.titles?.length) show(say('артефакты (бегущие строки)', 'artifacts (scrolling rows)'), d.artifacts.titles.join(' · '));
// the top bar's "now playing" cycles through the first 40 session titles; the cover wall shows 120 as pictures
const bar = (d.songs?.grid || []).slice(0, 40).filter((t) => !(d.songs.top5 || []).some((s) => s.title === t));
if (bar.length) console.log(say(`    в верхней панели «сейчас играет» мелькают ещё ${bar.length}: ${bar.join(' · ')}`, `    the top bar’s “now playing” also shows ${bar.length} more: ${bar.join(' · ')}`));
for (const t of bar) if (BOILER.test(t)) warn.push(say(`В верхней панели будет «${t.slice(0, 50)}»: похоже на служебный текст.`, `The top bar will show “${t.slice(0, 50)}”: it looks like boilerplate.`));

const stories = storyList(d).map((s) => s.id);
const ALL = ['home', 'intro', 'opener', 'minutes-intro', 'minutes', 'age-intro', 'age', 'genres-intro', 'genres', 'songs-intro', 'countdown-3', 'countdown-2', 'top-song', 'top-songs', 'artists-intro', 'pack', 'top-artists', 'tokens', 'cost', 'usage', 'mantra', 'receipts', 'commits', 'artifacts', 'lineup', 'toolbox', 'twin-intro', 'twin', 'twin-connect', 'persona-intro', 'persona', 'outro', 'summary', 'party'];
const skipped = ALL.filter((id) => !stories.includes(id));
console.log(say(`\nЭкранов: ${stories.length}${skipped.length ? ` (выпали из-за нехватки данных: ${skipped.join(', ')})` : ''}`, `\nScreens: ${stories.length}${skipped.length ? ` (dropped for lack of data: ${skipped.join(', ')})` : ''}`));

if (info.length) console.log(`\n${say('К сведению', 'For your information')}\n${info.map((s) => `  · ${s}`).join('\n')}`);
if (warn.length) console.log(`\n${say('Проверь', 'Check')}\n${warn.map((s) => `  ⚠ ${s}`).join('\n')}`);
else console.log(say('\n✓ Явных проблем нет. Дальше: npm run serve или npm run shots.', '\n✓ No obvious problems. Next: npm run serve or npm run shots.'));
console.log('');
