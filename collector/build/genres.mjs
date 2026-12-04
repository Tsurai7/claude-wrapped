// "Genres": what the year's conversations and sessions were about. Each unit (a
// claude.ai conversation title or a Claude Code session's title / first prompt) is
// matched against keyword rules; the first rule that matches wins, so specific
// genres come before broad ones. Names are plain task categories.

// Rules are general on purpose. To fit someone's year better, add their own words
// (project names, apps, hobbies) to the matching rule; see skills/claude-wrapped.
//
// JS `\b` only knows Latin letters, so whole Russian words are written as
// w`слово`: it adds "no Cyrillic letter before / after". Plain stems (ошибк) match
// every word form.
const w = (s) => `(?<![а-яё])(?:${s})(?![а-яё])`;
const rule = (...parts) => new RegExp(parts.join('|'), 'i');

export const GENRES = [
  ['iOS и мобильные приложения', rule('\\b(ios|swift|swiftui|xcode|testflight|android|kotlin|flutter|react native|expo)\\b', 'айфон', 'iphone', 'андроид', 'симулятор', 'эмулятор', 'app store', 'google play', 'мобильн')],
  ['Видео и монтаж', rule('видео', 'ролик', 'монтаж', 'premiere', 'after effects', 'davinci', 'моушн', '\\bmotion\\b', 'reels', 'shorts', 'шортс', 'субтитр', 'видос', 'youtube', 'ютуб')],
  ['Посты и соцсети', rule(w('пост(?:а|ы|ов|у|е|ом)?'), 'канал', 'telegram', 'телеграм', w('тг'), 'контент', 'рубрик', 'сторис', 'instagram', 'инстаграм', 'tiktok', 'тикток', 'x\\.com', 'twitter', 'твит', 'linkedin')],
  ['Генерация картинок', rule('нейросет', 'генерац', 'nano banana', 'midjourney', 'картинк', 'изображен', 'comfy', 'stable diff', '\\bflux\\b', 'dall-?e', '\\bsora\\b', '\\bveo\\b', 'kling', 'фото')],
  ['Дизайн', rule('дизайн', 'design', w('лого(?:тип\\S*)?'), '\\blogo', 'иконк', 'шрифт', '\\bfonts?\\b', 'макет', 'figma', '\\bui\\b', '\\bux\\b', 'баннер', 'обложк', 'палитр', 'типограф')],
  ['Агенты и ИИ-инструменты', rule('claude', 'скилл', '\\bskills?\\b', '\\bmcp\\b', 'codex', 'cursor', 'агент', '\\bagents?\\b', 'промпт', '\\bprompt', '\\bllm', '\\bgpt', 'gemini', w('хук(?:и|ов|а)?'), '\\bhooks?\\b', 'плагин', '\\bplugins?\\b', 'openrouter', 'ollama')],
  ['Серверы и деплой', rule('сервер', '\\bserver', '\\bdeploy', 'деплой', 'выкат', 'cloudflare', 'vercel', 'netlify', '\\bworkers?\\b', '\\bvps\\b', 'docker', 'kubernetes', '\\bssh\\b', 'nginx', 'домен', '\\bdns\\b', 'хостинг', '\\bci\\b')],
  ['Сайты и фронтенд', rule('сайт', 'лендинг', 'landing', 'react', 'next\\.?js', '\\bvue\\b', 'svelte', '\\bcss\\b', '\\bhtml\\b', 'верст', 'фронт', 'frontend', '\\bweb\\b', w('веб\\S*'), 'дашборд', 'dashboard', 'артефакт')],
  ['Данные и аналитика', rule('\\bsql\\b', 'postgres', 'база данн', 'датасет', 'dataset', 'аналитик', 'analytics', 'pandas', 'график', '\\bcharts?\\b', 'метрик', '\\bcsv\\b', 'excel', 'таблиц', 'sheets')],
  ['Настройка компьютера', rule('\\bmac\\b', 'макбук', 'macbook', 'macos', 'windows', 'linux', 'ubuntu', 'homebrew', '\\bbrew\\b', 'дисплей', 'батаре', 'ноутбук', '\\bssd\\b', 'терминал', 'terminal', '\\bzsh\\b')],
  ['Деньги и подписки', rule('расход', 'бюджет', 'деньг', 'финанс', 'стоимост', 'подписк', 'оплат', 'налог', w('банк(?:а|е|у|и|ов)?'), w('крипт\\S*'), 'инвест', 'монетизац', 'доход', 'прайс', 'тариф', 'зарплат')],
  ['Поездки', rule('поездк', 'маршрут', w('виз(?:а|ы|у|ой)'), w('отел(?:ь|я|е|и|ей|ям)'), 'перел[её]т', 'авиабилет', 'путешеств', '\\btravel', 'отпуск', 'экскурси')],
  ['Дом и быт', rule('квартир', 'аренд', 'ремонт', 'мебел', 'интерьер', 'переезд', 'уборк', 'рецепт', 'кухн')],
  ['Документы и тексты', rule('договор', 'перевод', 'перевед', 'translat', 'документ', '\\bpdf\\b', 'docx', w('резюме'), '\\bcv\\b', 'письм', '\\bemail', 'отч[её]т', 'презентац', 'стать[яиюе]', w('эссе'))],
  ['Здоровье и спорт', rule('здоровь', 'трениров', 'болит', 'врач', w('сон|сна|сну'), 'питани', 'диет', w('спорт\\S*'), 'витамин', w('бег|бега'), w('зал|зале'), w('йога?'))],
  ['Покупки', rule('купить', 'покупк', 'магазин', 'одежд', 'доставк', w('заказ\\S*'), 'товар')],
  ['Учёба', rule('диплом', w('курс(?:а|ы|ов|е)?'), 'лекци', 'экзамен', 'универ', 'учеб', w('урок\\S*'), 'домашк', 'задач[аиу] по', 'конспект')],
  ['Поиск информации', rule('найди', 'поищи', 'исследу', 'research', 'сравни', 'сравнен', 'обзор', 'новост', '\\bnews\\b', 'что пишут', 'разбор', 'объясни')],
  ['Музыка и звук', rule('spotify', 'музык', w('трек\\S*'), 'звук', '\\baudio', '\\bvoice', 'озвуч', 'голос', 'подкаст', 'podcast')],
  ['Исправление ошибок', rule(w('баг(?:и|ов|а|у|ом)?'), '\\bbugs?\\b', 'ошибк', '\\berrors?\\b', '\\bfix', 'почини', 'исправ', 'рефактор', 'refactor', w('тест\\S*'), '\\btests?\\b', 'не работает', 'сломал', 'завис(?:ает|ла|ло)', 'падает')],
  ['Код', rule(w('код\\S*'), '\\bcode', 'скрипт', '\\bscripts?\\b', 'python', '\\bnode', 'javascript', 'typescript', '\\bgit\\b', w('гит(?:е|а|у|ом)?'), 'репозитор', w('репо'), 'функци', 'приложени', '\\bapp\\b', w('бот(?:а|ы|ов|у)?'), '\\bapi\\b', 'парс')],
];

export function buildGenres(units) {
  const byGenre = new Map(GENRES.map(([name]) => [name, { name, count: 0, tracks: [] }]));
  let matched = 0;
  for (const u of units) {
    const text = `${u.title} ${u.text || ''}`;
    const hit = GENRES.find(([, re]) => re.test(text));
    if (!hit) continue;
    matched++;
    const g = byGenre.get(hit[0]);
    g.count++;
    // titles that show the genre on their own make better example "tracks"
    g.tracks.push({ title: u.title, weight: (u.plays || 1) * (hit[1].test(u.title) ? 10 : 1) });
  }
  const list = [...byGenre.values()].filter((g) => g.count > 0).sort((a, b) => b.count - a.count);
  return {
    count: list.length,
    classified: matched,
    of: units.length,
    top: list.slice(0, 5).map((g) => ({
      name: g.name,
      count: g.count,
      share: g.count / (matched || 1),
      // "Tap to change tracks": the heaviest few titles of the genre.
      tracks: [...new Set(g.tracks.sort((a, b) => b.weight - a.weight).map((t) => t.title))].slice(0, 4),
    })),
    all: list.map((g) => [g.name, g.count]),
  };
}
