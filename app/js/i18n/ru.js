// Russian interface texts. Same keys as en.js; add a string to both files.
// Plain and direct, no metaphors, no dashes (skills/claude-wrapped/references/quality.md).
// plural(n, one, few, many) picks the word form, g(m, f) the verb gender.
import { num, dec, plural, g } from '../core/format.js';

const KINDS = {
  page: ['страница', 'страницы', 'страниц'], doc: ['документ', 'документа', 'документов'],
  slides: ['презентация', 'презентации', 'презентаций'], design: ['дизайн', 'дизайна', 'дизайнов'],
  data: ['таблица', 'таблицы', 'таблиц'],
};

export default {
  // ---- frame: badge, buttons, errors ------------------------------------------
  'demo.badge': 'демо-данные',
  'error.noData': 'Нет данных: запусти `npm run collect`.',
  'nav.next': 'Дальше',
  'nav.back': 'Назад',
  'nav.sound': 'Звук',
  'nav.screens': 'Экраны',
  // names in the screen rail and list (ui/screens.js), one per story id
  'screen.home': 'Старт',
  'screen.intro': 'Вступление',
  'screen.opener': 'Сообщения',
  'screen.minutes-intro': 'Время: вступление',
  'screen.minutes': 'Время с Claude',
  'screen.age-intro': 'Возраст: вступление',
  'screen.age': 'Возраст по промптам',
  'screen.genres-intro': 'Темы: вступление',
  'screen.genres': 'Топ тем',
  'screen.songs-intro': 'Сессии: вступление',
  'screen.countdown-3': 'Сессия №3',
  'screen.countdown-2': 'Сессия №2',
  'screen.top-song': 'Сессия №1',
  'screen.top-songs': 'Топ-5 сессий',
  'screen.artists-intro': 'Проекты: вступление',
  'screen.pack': 'Пак проектов',
  'screen.top-artists': 'Топ проектов',
  'screen.tokens': 'Токены',
  'screen.cost': 'Стоимость',
  'screen.usage': 'Лимиты',
  'screen.mantra': 'Фраза года',
  'screen.receipts': 'Привычки в цифрах',
  'screen.commits': 'Коммиты',
  'screen.artifacts': 'Артефакты',
  'screen.lineup': 'Модели и скиллы',
  'screen.toolbox': 'Инструменты Claude',
  'screen.twin-intro': 'Город-двойник: вступление',
  'screen.twin': 'Город-двойник',
  'screen.twin-connect': 'Город-двойник: встреча',
  'screen.persona-intro': 'Твой тип: вступление',
  'screen.persona': 'Твой тип',
  'screen.outro': 'Финал',
  'screen.summary': 'Итоговая карточка',
  'screen.party': 'Ещё раз',

  // ---- home, intro, opener ------------------------------------------------------
  'home.title': ({ year }) => `Твой ${year} Wrapped`,
  'home.sub': 'Итоги твоего года с Claude.',
  'home.go': 'Поехали',
  'intro.hello': ({ name, year }) => `${name}, это твой ${year} год с Claude`,
  'opener.caption': ({ n, year }) => `${plural(n, 'сообщение', 'сообщения', 'сообщений')} ты ${g('написал', 'написала')} Claude в ${year} году`,
  'opener.swipe': 'Свайпни вверх',

  // ---- minutes --------------------------------------------------------------------
  'minutes.introTitle': () => `В этом году ты много ${g('работал', 'работала')} с Claude`,
  'minutes.introSub': 'Мы посчитали, сколько времени это заняло.',
  'minutes.label': 'Всего за год',
  'minutes.caption': ({ n }) => `${plural(n, 'минута', 'минуты', 'минут')} с Claude`,
  'minutes.days': ({ days }) => `Ты ${g('работал', 'работала')} с Claude ${days} ${plural(days, 'день', 'дня', 'дней')}.`,
  'minutes.busiest': ({ date, hours }) => `Больше всего ${date}: ${hours} ${plural(hours, 'час', 'часа', 'часов')} за день.`,

  // ---- prompt age -----------------------------------------------------------------
  'age.introTitle': 'Сколько тебе лет по твоим промптам?',
  'age.introSub': 'Мы оценили это по тому, как и когда ты пишешь.',
  'age.label': 'Возраст по промптам',
  // reasons come from the collector (collector/lib/i18n.mjs), already in the data's language
  'age.because': ({ reasons: r }) => {
    const list = r.length > 1 ? `${r.slice(0, -1).join(', ')} и ${r[r.length - 1]}` : r[0];
    return list ? `Потому что ${list}.` : 'Так ты пишешь Claude.';
  },

  // ---- topics ---------------------------------------------------------------------
  'genres.introTitle': ({ n }) => `Твои задачи за год делятся на ${n} ${plural(n, 'тему', 'темы', 'тем')}`,
  'genres.introSub': 'Мы разобрали по темам твои сессии и чаты.',
  'genres.head': 'Главные темы',
  'genres.lead': ({ n }) => `${n} ${plural(n, 'сессия', 'сессии', 'сессий')} и чатов. Нажми, чтобы увидеть примеры`,

  // ---- sessions ("songs") ---------------------------------------------------------
  'songs.introTitle': ({ n }) => `За год у тебя было ${num(n)} ${plural(n, 'сессия и чат', 'сессии и чата', 'сессий и чатов')}`,
  'songs.introSub': () => `Дальше три, в которых ты ${g('написал', 'написала')} больше всего сообщений.`,
  'songs.topLabel': 'Сессия №1',
  'songs.prompts': ({ n }) => `${n} ${plural(n, 'промпт', 'промпта', 'промптов')}`,
  'songs.top5Head': ({ n }) => `Топ-${n} сессий по числу сообщений`,

  // ---- projects ("artists") -------------------------------------------------------
  'projects.introTitle': ({ n }) => `За год ты ${g('работал', 'работала')} над ${n} ${plural(n, 'проектом', 'проектами', 'проектами')}`,
  'projects.introSub': ({ k }) => (k >= 5 ? 'Пять главных лежат в пачке карточек.' : k > 1 ? 'Главные лежат в пачке карточек.' : 'Главный лежит в пачке карточек.'),
  'card.share': 'ДОЛЯ ВРЕМЕНИ',
  'card.prompts': 'ПРОМПТОВ',
  'card.commits': 'КОММИТОВ',
  'card.minutes': 'МИНУТ',
  'pack.strip': 'ОТОРВИ',
  'pack.titleTop': ({ n }) => `Топ-${n}`,
  'pack.titleWord': ({ n }) => plural(n, 'проект', 'проекта', 'проектов'),
  'pack.sub': 'КАРТОЧКИ ПРОЕКТОВ',
  'pack.hint': 'Потяни полоску вправо, чтобы открыть',
  'pack.swipe': 'Смахни карточку, чтобы увидеть следующую',
  'pack.winner': ({ share }) => `Главный проект года. Это ${share} твоего времени с Claude.`,
  'projects.top5Head': ({ n }) => `Топ-${n} проектов по времени`,
  'projects.rest': ({ more, names }) => `Ещё ${more}: ${names.join(', ')}${more > 6 ? ' и другие' : ''}.`,

  // ---- tokens and cost ------------------------------------------------------------
  'tokens.label': 'Токенов за год',
  // "38,5 миллиарда" for billions, "450 миллионов" below a billion
  'tokens.unitBillion': ({ v }) => (Math.abs(v - Math.round(v)) > 0.05 ? 'миллиарда' : plural(Math.round(v), 'миллиард', 'миллиарда', 'миллиардов')),
  'tokens.unitMillion': ({ v }) => (v >= 10 || Math.abs(v - Math.round(v)) < 0.05 ? plural(Math.round(v), 'миллион', 'миллиона', 'миллионов') : 'миллиона'),
  'tokens.millions': ({ n }) => `${n} млн`,
  // the number between the two parts is bold
  'tokens.outPre': 'Из них Claude сам написал ',
  'tokens.outPost': '.',
  'cost.label': 'По ценам API это стоило бы',
  'cost.plan': ({ plan, paid }) => `Подписка ${plan} стоит ${paid} в год.`,
  'cost.paidOff': ({ ratio }) => `Она окупилась в ${ratio} раза.`,
  'cost.noPlan': 'Столько стоили бы те же токены при оплате API по тарифам Anthropic.',

  // ---- /usage ---------------------------------------------------------------------
  'usage.label': () => `Ты ${g('открывал', 'открывала')} /usage, чтобы проверить лимиты`,
  'usage.times': ({ n }) => plural(n, 'раз', 'раза', 'раз'),
  'usage.legend': 'Расход недельного лимита, %',
  'usage.clears': () => `раз ты ${g('очищал', 'очищала')} контекст (/clear)`,
  'usage.resumes': () => `раз ${g('возвращался', 'возвращалась')} к старой сессии`,
  'usage.models': () => `раз ${g('менял', 'меняла')} модель`,
  'usage.maxed': ({ n }) => plural(n, 'неделя, когда лимит кончился', 'недели, когда лимит кончился', 'недель, когда лимит кончился'),

  // ---- phrase and word of the year --------------------------------------------------
  'mantra.label': () => `Фраза, которую ты ${g('писал', 'писала')} чаще всего`,
  'mantra.quote': ({ text }) => `«${text}»`,
  'word.label': () => `Слово, которое ты ${g('писал', 'писала')} чаще всего`,
  'word.times': ({ n }) => `${n} ${plural(n, 'раз', 'раза', 'раз')}`,

  // ---- commits, artifacts, models ---------------------------------------------------
  'commits.label': 'Claude стоит соавтором в',
  'commits.unit': ({ n }) => plural(n, 'коммите', 'коммитах', 'коммитах'),
  'commits.lines': 'строк',
  'commits.share': ({ share, repos }) => `Это ${share} всех твоих коммитов за год, в ${repos} ${plural(repos, 'репозитории', 'репозиториях', 'репозиториях')}.`,
  'commits.most': ({ repo, n }) => `Больше всего в ${repo}: ${n}.`,
  'artifacts.fallback': 'Артефакт',
  'artifacts.title': ({ n }) => `${plural(n, 'артефакт', 'артефакта', 'артефактов')} ты ${g('опубликовал', 'опубликовала')} с Claude`,
  'artifacts.kind': ({ kind, n }) => `${n} ${KINDS[kind] ? plural(n, ...KINDS[kind]) : kind}`,
  'lineup.label': () => `Модели, с которыми ты ${g('работал', 'работала')}`,
  // followed by the bold list "/review ×48, /deploy ×22."
  'lineup.skills': () => `Чаще всего ты ${g('запускал', 'запускала')} скиллы `,

  // ---- twin city --------------------------------------------------------------------
  'twin.introTitle': 'В каком городе твой режим был бы обычным?',
  'twin.introSub': 'Ищем место, где твой самый активный час приходится на середину рабочего дня.',
  'twin.label': 'Этот город',
  'twin.factMine': 'Ты чаще всего пишешь в',
  'twin.factTheirs': 'В это время там',
  'twin.factDiff': 'Разница во времени',
  // a fraction ("8,5" from a half-hour time zone) always takes "часа"
  'twin.hours': ({ n }) => `${dec(n, 0, 2)} ${Number.isInteger(n) ? plural(n, 'час', 'часа', 'часов') : 'часа'}`,
  'twin.factFirst': 'Первый чат с Claude',
  'twin.pair': ({ a, b }) => `${a} и ${b}`,
  'twin.when': ({ mine, city, theirs }) => `Когда у тебя ${mine} и ты пишешь Claude чаще всего, в городе ${city} ${theirs}.`,
  'twin.normal': 'Там это обычное рабочее время.',

  // ---- from nateherkai/claude-wrapped: receipts, toolbox, personality ----------------
  'cost.top': ({ pct }) => `Это топ-${pct}% пользователей Claude Code по расходу за день в ценах API.`,
  'receipts.label': 'Твои привычки в цифрах',
  'receipts.right': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} Claude сказал тебе «You’re absolutely right»`,
  'receipts.please': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('написал', 'написала')} «пожалуйста»`,
  'receipts.thanks': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('сказал', 'сказала')} «спасибо»`,
  'receipts.pushback': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('написал', 'написала')} «не работает» или «опять не то»`,
  'receipts.interrupts': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('остановил', 'остановила')} Claude клавишей Esc`,
  'receipts.sorry': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('извинился', 'извинилась')}`,
  'receipts.swears': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('выругался', 'выругалась')}`,
  'receipts.wow': ({ n }) => `${plural(n, 'раз', 'раза', 'раз')} ты ${g('написал', 'написала')} «круто» или «идеально»`,
  'receipts.caps': ({ n }) => `${plural(n, 'промпт', 'промпта', 'промптов')} КАПСОМ`,
  'toolbox.label': ({ n }) => `Инструменты Claude: ${num(n)} ${plural(n, 'вызов', 'вызова', 'вызовов')} за год`,
  'toolbox.agents': ({ n, type }) => `Сабагентов запущено: ${num(n)}${type ? `, чаще всего ${type}` : ''}.`,
  'toolbox.mcp': ({ name }) => `Главный MCP-сервер: ${name}.`,
  'toolbox.langs': ({ list }) => `Чаще всего Claude правил ${list.length > 1 ? `${list.slice(0, -1).join(', ')} и ${list[list.length - 1]}` : list[0]}.`,
  'persona.introTitle': 'Какой ты пользователь Claude?',
  'persona.introSub': 'Мы сравнили, как ты работаешь, с десятью типами.',
  'persona.label': 'Твой тип',
  'persona.runnerUp': ({ name }) => `На втором месте: ${name}.`,
  'persona.name.architect': 'Архитектор', 'persona.tag.architect': () => `Ты ${g('пришёл', 'пришла')} строить и много ${g('построил', 'построила')}.`,
  'persona.name.owl': 'Сова', 'persona.tag.owl': 'Лучшие идеи приходят к тебе поздно вечером.',
  'persona.name.lark': 'Жаворонок', 'persona.tag.lark': 'Сначала кофе, потом Claude.',
  'persona.name.delegator': 'Руководитель', 'persona.tag.delegator': 'Ты много поручаешь сабагентам.',
  'persona.name.shipper': 'Релизер', 'persona.tag.shipper': 'Твои сессии заканчиваются коммитами.',
  'persona.name.toolsmith': 'Мастер инструментов', 'persona.tag.toolsmith': () => `Скиллы, команды и MCP: ты ${g('настроил', 'настроила')} Claude под себя.`,
  'persona.name.marathoner': 'Марафонец', 'persona.tag.marathoner': 'Твои сессии идут часами.',
  'persona.name.speedrunner': 'Спидраннер', 'persona.tag.speedrunner': () => `${g('Зашёл, сделал', 'Зашла, сделала')}, дальше.`,
  'persona.name.explorer': 'Исследователь', 'persona.tag.explorer': 'Новый проект каждую неделю.',
  'persona.name.diplomat': 'Дипломат', 'persona.tag.diplomat': () => `Ты ${g('вежлив', 'вежлива')} даже с машиной.`,
  'persona.letter.B': 'Строишь', 'persona.letter.R': 'Изучаешь',
  'persona.letter.D': 'Делегируешь', 'persona.letter.S': 'Один на один',
  'persona.letter.O': 'Вечером', 'persona.letter.L': 'Утром',
  'persona.letter.M': 'Длинные сессии', 'persona.letter.Q': 'Короткие сессии',

  // ---- finale, summary card (screen and PNG) ------------------------------------------
  'outro.title': ({ year }) => `Это был твой ${year} год с Claude`,
  'outro.sub': 'Дальше итоговая карточка. Её можно сохранить.',
  'share.cta': 'Поделиться',
  'share.drawing': 'Рисую…',
  'share.done': 'Готово',
  'share.saved': 'Скачано ✓',
  'summary.projects': 'Топ-проекты',
  'summary.sessions': 'Топ-сессии',
  'summary.minutes': 'Минут с Claude',
  'summary.topic': 'Главная тема',
  'summary.footTokens': ({ n }) => `${n} токенов`,
  'summary.footCommits': ({ n }) => `${num(n)} ${plural(n, 'коммит', 'коммита', 'коммитов')} вместе`,
  'summary.footDays': ({ n }) => `${num(n)} дн.`,
  'party.title': 'Посмотреть ещё раз?',
  'party.sub': 'Все истории начнутся с начала, со звуком.',
  'party.again': 'Начать заново',
};
