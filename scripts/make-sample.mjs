#!/usr/bin/env node
// npm run sample: invents a whole person and their year with Claude, then runs it
// through the real collector (buildWrapped), so the demo has exactly the shape of a
// real data/wrapped.json. Nothing here comes from anyone's actual data.
//
//   node scripts/make-sample.mjs                      → data/wrapped.sample.json (demo, ?sample)
//   node scripts/make-sample.mjs --profile light      → data/wrapped.light.json (claude.ai only)
//   node scripts/make-sample.mjs --profile code-only  → data/wrapped.code-only.json (no claude.ai, no git, no plan)
//   node scripts/make-sample.mjs --lang en             → data/wrapped.sample-en.json (the English demo, ?sample&lang=en)
//   node scripts/make-sample.mjs --lang en --profile light → data/wrapped.light-en.json
// The Russian and the English person have the same year (same random seed, same
// numbers) and their own names, city, projects and session titles.
// Open any of them with ?data=<name>, e.g. /app/?data=light. Profiles exist to check
// that every story copes with missing sources.
const args = process.argv.slice(2);
const profile = args.includes('--profile') ? args[args.indexOf('--profile') + 1] : 'full';
const lang = args.includes('--lang') && args[args.indexOf('--lang') + 1] === 'en' ? 'en' : 'ru';
process.env.WRAPPED_NO_CONFIG = '1'; // the demo must not pick up your wrapped.config.json
process.env.WRAPPED_LANG = lang; // nor the system language: the collector writes its texts in this one
process.env.TZ = 'UTC'; // same output on every machine (the collector reads local time)

const { join } = await import('node:path');
const { DATA, writeJSON } = await import('../collector/lib/util.mjs');
const { buildWrapped } = await import('../collector/build/wrapped.mjs');

const YEAR = 2026;
const OFFSET = 0;

// ---- deterministic randomness -------------------------------------------------
let seed = 20261204;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const int = (a, b) => Math.floor(a + rnd() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const weighted = (pairs) => {
  let r = rnd() * pairs.reduce((n, [, w]) => n + w, 0);
  for (const [v, w] of pairs) if ((r -= w) <= 0) return v;
  return pairs[0][0];
};
const MIN = 60_000, DAY = 86_400_000;
const at = (m, d, h = 0, min = 0) => Date.UTC(YEAR, m, d, h - OFFSET, min);

// ---- the invented person --------------------------------------------------------
// Russian: Алекс in Lisbon. English (further down): Sam in London. Both tables have
// the same shape and sizes, so the random sequence, and with it every number, is shared.
const RU = {};
RU.NAME = 'Алекс';
RU.HOME = '/Users/alex';
RU.TZ = 'Europe/Lisbon';
RU.PROJECTS = [
  // [folder, weight, session titles]
  ['moonlight', 9, ['Онбординг iOS-приложения Moonlight', 'Экран статистики на SwiftUI', 'Тёмная тема для iOS-приложения', 'Push-уведомления по расписанию в iOS', 'Почему падает сборка в TestFlight', 'Виджет на экран блокировки iPhone', 'Анимация луны на главном экране', 'Синхронизация с HealthKit на iPhone']],
  ['kitchen-atlas', 7, ['Парсер сайтов с рецептами', 'Поиск по ингредиентам в API', 'Лендинг Kitchen Atlas', 'Миграция базы на Postgres', 'Фото блюд в карточках', 'Ускорить загрузку сайта', 'Тесты для API рецептов']],
  ['thesis', 5, ['Структура второй главы диплома', 'Обзор литературы по трансформерам', 'Графики для экспериментов', 'Перевод аннотации на английский', 'Проверка ссылок и цитат']],
  ['dotfiles', 3, ['Настроить zsh и алиасы', 'Скрипт бэкапа фотографий', 'Чистка диска на маке', 'Homebrew после переустановки']],
  ['pixel-pals', 3, ['Спрайты для пиксельных питомцев', 'Игровой цикл и столкновения', 'Звуки для мини-игры', 'Сохранение прогресса']],
  ['garden-bot', 2, ['Телеграм-бот для полива', 'Расписание напоминаний', 'Деплой бота на сервер']],
  ['budget', 2, ['Разбор банковской выписки в CSV', 'Дашборд расходов по месяцам', 'Категории трат']],
];
RU.WEB_TOPICS = [
  ['План поездки в Порту', null], ['Идеи для свадебного тоста', null], ['Рецепт рамена на неделю', 'Кухня'], ['Письмо арендодателю про ремонт', null],
  ['Объясни attention простыми словами', 'Учёба'], ['Сравни два ноутбука для работы', null], ['Подобрать шрифты для бренда', null],
  ['Резюме на английском', null], ['План тренировок на месяц', null], ['Сценарий ролика про кофе', null], ['Что посмотреть в Лиссабоне', null],
  ['Разбор статьи про диффузионные модели', 'Учёба'], ['Ответ клиенту без грубости', null], ['Меню для вечеринки', 'Кухня'],
  ['Как выбрать велосипед для города', null], ['Налоговый вычет за обучение', null], ['Подкаст: вопросы для гостя', null], ['Пост в канал про новый релиз', null],
];
RU.PHRASES = [['Сначала покажи план, потом пиши код.', 214], ['Объясни так, будто мне пять лет.', 96], ['Проверь, что всё работает, прежде чем отвечать.', 88], ['Сделай короче.', 61]];
RU.WORDS = [['давай', 402], ['проверь', 288], ['экран', 241], ['почему', 197], ['сделай', 180], ['кнопка', 133], ['тест', 121], ['быстрее', 98], ['красиво', 87], ['вариант', 70], ['идея', 64], ['карточка', 52]];
RU.ARTIFACTS = [
  ['План переезда', 'doc'], ['Калькулятор ипотеки', 'page'], ['Меню на неделю', 'doc'], ['Питч для инвесторов', 'slides'], ['Карта путешествий', 'page'],
  ['Трекер привычек', 'page'], ['Шпаргалка по Git', 'doc'], ['Бюджет на отпуск', 'data'], ['Список книг', 'data'], ['Расписание тренировок', 'page'],
  ['Резюме', 'doc'], ['Дашборд расходов', 'page'], ['Обложка подкаста', 'design'], ['Квиз для друзей', 'page'], ['Сравнение тарифов', 'data'],
  ['Схема квартиры', 'design'], ['Лендинг Kitchen Atlas', 'page'], ['Отчёт по диплому', 'slides'],
];
RU.FIRST_EVER = 'Помощь с письмом арендодателю';
RU.NOTE = 'Это демо: человек и все его данные выдуманы. Запусти npm run collect, чтобы увидеть свой год.';
RU.DONE = (file, w) => `data/${file}: ${w.minutes.total} минут, ${w.songs.count} сессий и чатов, ${w.projects.count} проектов`;

const EN = {};
EN.NAME = 'Sam';
EN.HOME = '/Users/sam';
EN.TZ = 'Europe/London';
EN.PROJECTS = [
  ['tidepool', 9, ['Onboarding for the Tidepool iOS app', 'Stats screen in SwiftUI', 'Dark theme for the iOS app', 'Scheduled push notifications on iOS', 'Why the TestFlight build keeps failing', 'Lock screen widget for iPhone', 'Wave animation on the home screen', 'Syncing with HealthKit on iPhone']],
  ['supper-club', 7, ['Scraper for recipe websites', 'Ingredient search in the API', 'Landing page for Supper Club', 'Moving the database to Postgres', 'Dish photos on the cards', 'Make the site load faster', 'Tests for the search API']],
  ['thesis', 5, ['Outline for chapter two of my thesis', 'Literature review on transformers', 'Charts for the experiments', 'Proofread the abstract', 'Check the references and quotes']],
  ['dotfiles', 3, ['Set up zsh and aliases', 'Backup script for my laptop', 'Free up disk space on the Mac', 'Homebrew after a clean install']],
  ['tiny-dungeon', 3, ['Sprites for the pixel monsters', 'Game loop and collisions', 'Sounds for the mini game', 'Saving progress']],
  ['plant-bot', 2, ['Telegram bot for watering plants', 'Reminder schedule', 'Deploy the bot to the server']],
  ['ledger', 2, ['Parsing a bank statement CSV', 'Monthly expenses dashboard', 'Spending categories']],
];
EN.WEB_TOPICS = [
  ['Trip plan for Porto', null], ['Ideas for a wedding toast', null], ['Ramen recipe for the week', 'Kitchen'], ['Letter to the landlord about repairs', null],
  ['Explain attention in simple terms', 'Studies'], ['Compare two laptops for work', null], ['Pick fonts for a brand', null],
  ['Rewrite my resume', null], ['Workout plan for the month', null], ['Script for a video about coffee', null], ['Things to do in Lisbon', null],
  ['Breakdown of a paper on diffusion models', 'Studies'], ['Reply to a client without being rude', null], ['Menu for a party', 'Kitchen'],
  ['How to choose a city bike', null], ['Tax deduction for tuition', null], ['Podcast: questions for a guest', null], ['Post for the channel about the new release', null],
];
EN.PHRASES = [['Show me the plan first, then write the code.', 214], ['Explain it like I’m five.', 96], ['Check that everything works before you answer.', 88], ['Make it shorter.', 61]];
EN.WORDS = [['check', 402], ['screen', 288], ['button', 241], ['fix', 197], ['shorter', 180], ['test', 133], ['faster', 121], ['layout', 98], ['version', 87], ['option', 70], ['idea', 64], ['card', 52]];
EN.ARTIFACTS = [
  ['Moving plan', 'doc'], ['Mortgage calculator', 'page'], ['Menu for the week', 'doc'], ['Investor pitch', 'slides'], ['Travel map', 'page'],
  ['Habit tracker', 'page'], ['Git cheat sheet', 'doc'], ['Vacation budget', 'data'], ['Reading list', 'data'], ['Workout schedule', 'page'],
  ['Résumé', 'doc'], ['Expenses dashboard', 'page'], ['Podcast cover', 'design'], ['Quiz for friends', 'page'], ['Plan comparison', 'data'],
  ['Apartment floor plan', 'design'], ['Supper Club landing page', 'page'], ['Thesis progress report', 'slides'],
];
EN.FIRST_EVER = 'Help with a letter to my landlord';
EN.NOTE = 'This is a demo: the person and all their data are invented. Run npm run collect to see your own year.';
EN.DONE = (file, w) => `data/${file}: ${w.minutes.total} minutes, ${w.songs.count} sessions and chats, ${w.projects.count} projects`;

const { NAME, HOME, TZ, PROJECTS, WEB_TOPICS, PHRASES, WORDS, ARTIFACTS, FIRST_EVER, NOTE, DONE } = lang === 'en' ? EN : RU;
const MODELS = [['claude-opus-4-7', 0, 5], ['claude-opus-5-5', 5, 12], ['claude-sonnet-5-5', 0, 12], ['claude-haiku-5-5', 2, 12]]; // [id, from month, to month)

// When Alex writes: mostly evenings, a tail into the night.
const HOURS = [[21, 9], [22, 8], [20, 8], [19, 6], [23, 3], [0, 1], [14, 5], [15, 5], [16, 5], [11, 4], [12, 4], [10, 3], [17, 4], [18, 5]];

// ---- Claude Code: history (prompts) and transcripts (last weeks) ------------------
const useCode = profile !== 'light';
const useWeb = profile !== 'code-only';
const sessions = [];
const end = at(11, 3);
if (useCode) {
  for (let t = at(0, 3); t < end; t += DAY) {
    const month = new Date(t).getUTCMonth();
    const busy = month >= 9 ? 0.85 : month >= 4 ? 0.72 : 0.5; // the year speeds up
    if (rnd() > busy) continue;
    for (let k = int(1, month >= 9 ? 4 : 3); k > 0; k--) {
      const [folder, , titles] = weighted(PROJECTS.map((p) => [p, p[1]]));
      let ms = t + weighted(HOURS) * 60 * MIN + int(0, 59) * MIN - OFFSET * 60 * MIN;
      const n = weighted([[int(2, 8), 5], [int(9, 30), 4], [int(31, 90), 1]]);
      const times = [];
      for (let i = 0; i < n; i++) { times.push(ms); ms += weighted([[int(1, 6), 6], [int(7, 20), 3], [int(21, 50), 1]]) * MIN; }
      sessions.push({ id: `s${sessions.length}`, project: `${HOME}/Projects/${folder}`, firstText: pick(titles), times });
    }
  }
}
const prompts = sessions.reduce((n, s) => n + s.times.length, 0);
const hour = Array(24).fill(0), minuteOfDay = Array(1440).fill(0);
for (const s of sessions) for (const ms of s.times) {
  const d = new Date(ms + OFFSET * 60 * MIN);
  hour[d.getUTCHours()]++;
  minuteOfDay[d.getUTCHours() * 60 + d.getUTCMinutes()]++;
}
// a favourite minute, so "you write most often at 21:47" has a clear winner
minuteOfDay[21 * 60 + 47] += Math.round(prompts * 0.004);

const history = useCode ? {
  prompts, chars: prompts * 236, polite: Math.round(prompts * 0.012), sorry: 9,
  // the receipts (no rnd() here or below: that would shift every random value after it)
  please: Math.round(prompts * 0.03), thanks: Math.round(prompts * 0.02), pushback: Math.round(prompts * 0.015), wow: Math.round(prompts * 0.008), caps: 6, questions: Math.round(prompts * 0.18), pasted: 140, images: 260,
  hour, minuteOfDay, weekday: Array(7).fill(Math.round(prompts / 7)), daily: {}, projects: {},
  slashCommands: { '/usage': 418, '/clear': 362, '/resume': 97, '/model': 58, '/compact': 41 },
  topWords: WORDS.map(([w, n]) => [w, Math.round(n * prompts / 6000)]),
  phrases: PHRASES.map(([text, n]) => ({ text, n: Math.round(n * prompts / 6000) })),
  first: sessions[0] && { at: new Date(sessions[0].times[0]).toISOString(), project: sessions[0].project, text: sessions[0].firstText },
  longest: { chars: 4812 },
  sessions: sessions.map((s) => ({ id: s.id, project: s.project, firstText: s.firstText, start: s.times[0], end: s.times.at(-1), prompts: s.times.length, times: s.times })),
} : { sessions: [], prompts: 0, phrases: [], topWords: [], minuteOfDay: Array(1440).fill(0), hour: Array(24).fill(0) };

const PER_PROMPT = { in: 420, out: 7600, cacheRead: 2_350_000, cacheWrite: 140_000 };
const recent = at(10, 3);
const transcripts = sessions.filter((s) => s.times[0] >= recent).map((s) => {
  const n = s.times.length;
  const main = 'claude-opus-5-5', side = 'claude-haiku-5-5';
  const tok = (k) => Object.fromEntries(Object.entries(PER_PROMPT).map(([key, v]) => [key, Math.round(v * n * k)]));
  const tokens = { [main]: tok(0.93), [side]: tok(0.07) };
  const cost = n * (PER_PROMPT.in * 5 + PER_PROMPT.out * 25 + PER_PROMPT.cacheRead * 0.5 + PER_PROMPT.cacheWrite * 6.25) / 1e6 * 0.95;
  return {
    session: s.id, sub: false, cwd: s.project, title: s.firstText, start: s.times[0], end: s.times.at(-1),
    minutes: s.times.map((ms) => Math.floor(ms / MIN)), prompts: n, tokens, cost, linesAdded: n * 38, models: { [main]: n },
    // the toolbox, the receipts and the personality
    tools: { Read: n * 9, Edit: n * 6, Bash: n * 5, Grep: n * 3, Write: n, Agent: Math.ceil(n / 6) },
    agents: { Explore: Math.ceil(n / 6) }, mcp: n > 20 ? { 'chrome-devtools': 3 } : {}, exts: { ts: n * 4, tsx: n * 2, css: n, md: 1 },
    interrupts: Array.from({ length: Math.floor(n / 9) }, (_, i) => `${s.id}-i${i}`),
    absolutelyRight: Array.from({ length: Math.floor(n / 7) }, (_, i) => `${s.id}-r${i}`),
  };
});

// stats cache: an exact window in late spring
const daily = [];
for (let t = at(4, 10); t <= at(5, 20); t += DAY) daily.push([new Date(t).toISOString().slice(0, 10), int(2, 9) * 1e7]);
const scPrompts = sessions.filter((s) => s.times[0] >= at(4, 10) && s.times[0] < at(5, 21)).reduce((n, s) => n + s.times.length, 0);
const scUsage = (k) => ({ inputTokens: PER_PROMPT.in * scPrompts * k, outputTokens: PER_PROMPT.out * scPrompts * k, cacheReadInputTokens: PER_PROMPT.cacheRead * scPrompts * k, cacheCreationInputTokens: PER_PROMPT.cacheWrite * scPrompts * k });

const plan = profile === 'code-only' ? null : { organizationType: 'claude_max', rateLimitTier: 'default_claude_max_5x' };
const config = useCode ? {
  account: { name: NAME, accountCreatedAt: '2024-03-02T10:00:00.000Z', subscriptionCreatedAt: '2024-05-20T10:00:00.000Z', ...plan },
  claudeCode: { firstStartTime: '2025-03-14T18:20:00.000Z', startups: 1240, terminal: 'Terminal', skillUsage: { review: 48, 'write-tests': 31, deploy: 22, translate: 9 }, pluginUsage: {} },
  prices: {},
  statsCache: { from: '2026-05-10T08:00:00.000Z', to: '2026-06-20', modelUsage: { 'claude-opus-4-7': scUsage(0.9), 'claude-sonnet-5-5': scUsage(0.1) }, dailyTokens: daily, longestSession: { messageCount: 212, duration: 9.5 * 3_600_000 } },
  desktop: { usageSamples: profile === 'code-only' ? [] : usageSamples() },
} : null;

function usageSamples() {
  const out = [];
  // one sample a day: the weekly limit fills up during the week and resets
  for (let w = at(2, 2); w < end; w += 7 * DAY) {
    const peak = Math.min(100, int(30, 75) + (new Date(w).getUTCMonth() >= 9 ? 30 : 0));
    for (let i = 0; i < 7; i++) out.push({ t: w + i * DAY, fiveHour: int(0, 90), sevenDay: Math.round(peak * (i + 1) / 7) });
  }
  return out;
}

// ---- claude.ai ------------------------------------------------------------------
let web = null;
if (useWeb) {
  const convs = [];
  for (let t = at(0, 2); t < end; t += DAY) {
    if (rnd() > (useCode ? 0.55 : 0.8)) continue;
    for (let k = int(1, 2); k > 0; k--) {
      const [topic, project] = pick(WEB_TOPICS);
      let ms = t + weighted(HOURS) * 60 * MIN + int(0, 59) * MIN;
      const n = weighted([[int(1, 4), 6], [int(5, 14), 3], [int(15, 40), 1]]);
      const times = [];
      for (let i = 0; i < n * 2; i++) { times.push(Math.round(ms / 1000)); ms += int(1, 5) * MIN; }
      const month = new Date(t).getUTCMonth();
      convs.push({ date: new Date(t).toISOString(), name: topic, human: n, model: month < 5 ? 'claude-opus-4-7' : 'claude-sonnet-5-5', project, times });
    }
  }
  const humanMsgs = convs.reduce((n, c) => n + c.human, 0);
  web = {
    account: { displayName: NAME, createdAt: '2024-03-02T10:00:00.000Z' },
    plan: { tier: profile === 'light' ? null : 'default_claude_max_5x', capabilities: ['chat', profile === 'light' ? 'claude_pro' : 'claude_max'] },
    usage: { fiveHour: 12, sevenDay: 41 },
    publishedArtifacts: ARTIFACTS.slice(0, 7).map(([name], i) => ({ name, created: new Date(at(2 + i, 10)).toISOString(), deleted: false })),
    allTime: { conversations: convs.length + 410, firstEver: { name: FIRST_EVER, created: '2024-03-02T10:00:00.000Z' } },
    year: {
      conversations: convs.length, humanMsgs, assistantMsgs: humanMsgs, humanChars: humanMsgs * 310, assistantChars: humanMsgs * 2400, files: 96,
      fileKinds: { image: 61, pdf: 23, csv: 12 },
      titles: convs.map((c) => [c.date.slice(0, 10), c.name, c.human, c.model, c.project]),
      activity: convs.map((c) => c.times),
      first: convs[0] && { name: convs[0].name, created: convs[0].date, firstPrompt: convs[0].name, project: convs[0].project },
    },
  };
}

// ---- git and artifacts ----------------------------------------------------------
const git = profile === 'full' ? (() => {
  // [index in PROJECTS, commits with Claude, all commits]
  const repos = [[0, 412, 486], [1, 288, 351], [4, 97, 140], [3, 61, 133], [5, 44, 52], [6, 29, 40]]
    .map(([i, claudeCommits, commits]) => [PROJECTS[i][0], claudeCommits, commits])
    .map(([repo, claudeCommits, commits]) => ({ repo, path: `${HOME}/Projects/${repo}`, commits, claudeCommits, claudeAdded: claudeCommits * 212, claudeRemoved: claudeCommits * 71 }));
  const sum = (k) => repos.reduce((n, r) => n + r[k], 0);
  return { reposScanned: 14, reposActive: repos.length, commits: sum('commits'), claudeCommits: sum('claudeCommits'), claudeAdded: sum('claudeAdded'), claudeRemoved: sum('claudeRemoved'), repos };
})() : null;
const artifacts = profile === 'full'
  ? { source: 'sample', artifacts: ARTIFACTS.map(([title, kind], i) => ({ title, kind, date: new Date(at(1 + Math.floor(i / 2), 3 + i)).toISOString().slice(0, 10) })) }
  : null;

// ---- build ----------------------------------------------------------------------
const wrapped = buildWrapped({ history, transcripts, config, git, web, artifacts, timeZone: TZ, utcOffsetH: OFFSET });
wrapped.meta = { ...wrapped.meta, generatedAt: '2026-12-01T12:00:00.000Z', sample: true, profile,
  notes: [NOTE] };
if (wrapped.claudeCode) wrapped.claudeCode.terminal = 'Terminal';
for (const p of wrapped.projects?.top || []) if (p.path) p.path = p.path.replace(HOME, '~');

const suffix = lang === 'en' ? '-en' : ''; // "-en", not ".en": scripts/serve.mjs serves data/wrapped.<name>.json only
const file = `wrapped.${profile === 'full' ? 'sample' : profile}${suffix}.json`;
await writeJSON(join(DATA, file), wrapped, true);
console.log(DONE(file, wrapped));
