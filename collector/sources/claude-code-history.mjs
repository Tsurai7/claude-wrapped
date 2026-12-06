// ~/.claude/history.jsonl: one line per prompt typed into Claude Code
// ({ display, timestamp, project, sessionId, pastedContents }). It outlives the
// transcripts (those are cleaned up after ~30 days), so it is the year-long source
// for prompts, sessions and prompt-text stats.
import { join } from 'node:path';
import { lines, tryParse } from '../lib/jsonl.mjs';
import { HOME, YEAR, bump, top } from '../lib/util.mjs';
import { isHiddenProject } from '../lib/config.mjs';

const HISTORY = join(HOME, '.claude', 'history.jsonl');

// Function words and filler that would otherwise win "word of the year".
const STOP = new Set(`
и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет о из ему
теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя ничего ей может они тут
где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж тогда кто этот того потому этого какой
совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех никогда можно при наконец два об другой хоть после
над больше тот через эти нас про всего них какая много разве три эту моя впрочем хорошо свою этой перед иногда лучше чуть том нельзя
такой им более всегда конечно всю между это эту эти этих тебе твой твои всё ещё также либо нужно нужен нужна типо типа просто давай
очень можешь сделай сделать будут какие какой какая какое каждый каждую который которые которая которое чтоб сам сама него нему
the a an and or of to in is it for on with this that be are as at by from i you we me my your can do not but if so what it's its
was have has just please also like image pasted text lines https http www com png jpg
all any about above after again against am because been before being below between both cannot could did does doing down during
each few further had having he her here hers herself him himself his how into itself let lets more most myself nor now off once
only other ought our ours ourselves out over own same she should some such than their theirs them themselves then there these
they those through too under until up very were when where which while who whom why will would yours yourself yourselves
one two get got make made need needs want wants use using used can't cant don doesn didn isn aren wasn weren won wouldn couldn
shouldn hasn haven hadn ain ll ve re let's still even much many well way back see look think know sure really maybe thing
things something anything everything nothing okay yes thanks thank hey hello add show give take put tell try keep new going
`.split(/\s+/).filter(Boolean));

const POLITE = /(спасиб|благодар|thank|thx|пожалуйста|please)/i;
const SORRY = /(извини|прости|sorry)/i;
// "The receipts" (the idea comes from nateherkai/claude-wrapped), in both languages.
// Whole words only: JS \b knows only ASCII letters, so «рубля» would count as a swear.
const words = (src) => new RegExp(`(?<!\\p{L})(?:${src})(?!\\p{L})`, 'iu');
const RECEIPTS = {
  please: words('please|pls|plz|пожалуйста|пжл'),
  thanks: words('thank you|thanks|thx|спасиб\\p{L}*|благодар\\p{L}*'),
  swears: words('wtf|wth|ffs|fuck\\p{L}*|shit\\p{L}*|damn\\p{L}*|bruh|бля\\p{L}*|хрен\\p{L}*|ёпт\\p{L}*|пиздец|нахер|ч[её]рт возьми'),
  pushback: words("that['’]?s wrong|still (?:not|broken|doesn['’]?t|isn['’]?t)|not what i (?:asked|wanted)|doesn['’]?t work|try again|you broke|nope|не работает|опять не|вс[её] ещ[её] не|не то|ты сломал|я же просил"),
  wow: words('wow|amazing|incredible|perfect|love it|nailed it|awesome|круто|огонь|идеально|супер|кайф|отлично'),
};

/** Prompt text without the placeholders Claude Code inserts for pastes and images. */
const clean = (t) =>
  t
    .replace(/\[(Pasted text|Image|Pasted image)[^\]]*\]/gi, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\S+@\S+\.\w+/g, ' ')
    .replace(/['"]?(~|\/Users|\/private|\/tmp|\.)?\/[^\s'"]+['"]?/g, ' ')
    .replace(/['"]?([A-Za-z]:|%\w+%)\\[^\s'"]*['"]?/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const sentences = (t) => t.split(/(?<=[.!?…])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length >= 12 && s.length <= 140);
const norm = (s) => s.toLowerCase().replace(/[«»"'`]/g, '').replace(/\s+/g, ' ').replace(/[.!?…]+$/, '');

/** [entry, hidden] for history.jsonl, then `extra` (prompts of sessions history.jsonl never saw). */
async function* entries(extra) {
  const known = new Set();
  try {
    for await (const line of lines(HISTORY)) {
      const d = tryParse(line);
      if (d) { if (d.sessionId) known.add(d.sessionId); yield [d, isHiddenProject(d.project)]; }
    }
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  for (const d of extra) if (!known.has(d.sessionId)) yield [d, isHiddenProject(d.project)];
}

export async function collectHistory(extra = []) {
  const slash = {};
  const hour = Array(24).fill(0);
  const minuteOfDay = Array(24 * 60).fill(0);
  const weekday = Array(7).fill(0);
  const daily = {};
  const projects = {};
  const sessions = new Map();
  const phraseCount = new Map(); // normalized sentence → { text, n }
  const promptTexts = [];
  const r = {
    prompts: 0, chars: 0, polite: 0, sorry: 0, please: 0, thanks: 0, swears: 0, pushback: 0, wow: 0, caps: 0, questions: 0, pasted: 0, images: 0, cyrillic: 0, latin: 0,
    longest: null, first: null, last: null,
  };

  for await (const [d, hidden] of entries(extra)) {
    if (!d?.timestamp || new Date(d.timestamp).getFullYear() !== YEAR) continue;
    const raw = String(d.display || '');
    if (raw.startsWith('/')) { bump(slash, raw.split(/\s/)[0]); continue; }
    if (!raw.trim()) continue;
    const text = clean(raw);

    r.prompts++;
    r.chars += raw.length;
    if (POLITE.test(raw)) r.polite++;
    if (SORRY.test(raw)) r.sorry++;
    for (const [k, re] of Object.entries(RECEIPTS)) if (re.test(raw)) r[k]++;
    const letters = raw.replace(/[^A-Za-zА-Яа-яЁё]/g, '');
    if (letters.length >= 12 && letters.replace(/[^A-ZА-ЯЁ]/g, '').length / letters.length > 0.75) r.caps++;
    if (/\?\s*$/.test(raw)) r.questions++;
    if (d.pastedContents && Object.keys(d.pastedContents).length) r.pasted++;
    r.images += (raw.match(/\[Image #/g) || []).length;
    r.cyrillic += (raw.match(/[а-яё]/gi) || []).length;
    r.latin += (raw.match(/[a-z]/gi) || []).length;

    const t = new Date(d.timestamp);
    hour[t.getHours()]++;
    minuteOfDay[t.getHours() * 60 + t.getMinutes()]++;
    weekday[t.getDay()]++;
    bump(daily, t.toLocaleDateString('sv'));
    bump(projects, d.project);

    const sid = d.sessionId || `${d.project}:${t.toLocaleDateString('sv')}`;
    let s = sessions.get(sid);
    if (!s) sessions.set(sid, (s = { id: sid, project: d.project, firstText: hidden ? '' : text.slice(0, 200), times: [] }));
    s.times.push(d.timestamp);

    // hideProjects: a hidden project's prompts still count, its texts never reach the screens
    if (hidden) continue;
    const item = { at: t.toISOString(), project: d.project, text: text.slice(0, 240) };
    if (!r.longest || raw.length > r.longest.chars) r.longest = { ...item, chars: raw.length, text: text.slice(0, 120) };
    if (!r.first || t < new Date(r.first.at)) r.first = item;
    if (!r.last || t > new Date(r.last.at)) r.last = item;

    for (const sen of new Set(sentences(text))) {
      const k = norm(sen);
      const p = phraseCount.get(k) || { text: sen, n: 0 };
      p.n++;
      phraseCount.set(k, p);
    }
    promptTexts.push(text);
  }

  // The most repeated sentence is your "mantra". Repeated boilerplate is then left
  // out of the word count, so the word of the year reflects what you actually asked.
  const phrases = [...phraseCount.values()].sort((a, b) => b.n - a.n);
  const boiler = new Set([...phraseCount.entries()].filter(([, p]) => p.n >= 8).map(([k]) => k));
  const words = {};
  for (const text of promptTexts) {
    const kept = sentences(text).filter((s) => !boiler.has(norm(s))).join(' ') || (boiler.has(norm(text)) ? '' : text);
    for (const w of kept.toLowerCase().match(/[a-zа-яё][a-zа-яё-]{2,}/gi) || []) if (!STOP.has(w)) bump(words, w);
  }

  return {
    ...r,
    hour, weekday, daily, projects, minuteOfDay,
    slashCommands: Object.fromEntries(top(slash, 30)),
    topWords: top(words, 40),
    phrases: phrases.slice(0, 12).map((p) => ({ text: p.text, n: p.n })),
    sessions: [...sessions.values()].map((s) => ({
      id: s.id, project: s.project, firstText: s.firstText,
      start: Math.min(...s.times), end: Math.max(...s.times), prompts: s.times.length,
      times: s.times.sort((a, b) => a - b),
    })),
  };
}
