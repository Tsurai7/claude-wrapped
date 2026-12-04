// English interface texts. Same keys as ru.js; add a string to both files.
// Short, warm and plain, the way an English year-in-review reads. Not a word-for-word
// translation. Product terms stay as they are: Claude Code, claude.ai, artifacts, tokens.
// p(n, one, other) picks the word form; English needs no verb gender.
import { num, pluralEn as p } from '../core/format.js';

const KINDS = {
  page: ['page', 'pages'], doc: ['doc', 'docs'], slides: ['slide deck', 'slide decks'],
  design: ['design', 'designs'], data: ['spreadsheet', 'spreadsheets'],
};

export default {
  // ---- frame: badge, buttons, errors ------------------------------------------
  'demo.badge': 'demo data',
  'error.noData': 'No data yet: run `npm run collect`.',
  'nav.next': 'Next',
  'nav.back': 'Back',
  'nav.sound': 'Sound',

  // ---- home, intro, opener ------------------------------------------------------
  'home.title': ({ year }) => `Your ${year} Wrapped`,
  'home.sub': 'A look back at your year with Claude.',
  'home.go': 'Let’s go',
  'intro.hello': ({ name, year }) => `${name}, this is your ${year} with Claude`,
  'opener.caption': ({ n, year }) => `${p(n, 'message', 'messages')} you sent to Claude in ${year}`,
  'opener.swipe': 'Swipe up',

  // ---- minutes --------------------------------------------------------------------
  'minutes.introTitle': 'You spent a lot of time with Claude this year',
  'minutes.introSub': 'We added it all up.',
  'minutes.label': 'Total this year',
  'minutes.caption': ({ n }) => `${p(n, 'minute', 'minutes')} with Claude`,
  'minutes.days': ({ days }) => `You worked with Claude on ${days} ${p(days, 'day', 'days')}.`,
  'minutes.busiest': ({ date, hours }) => `Your biggest day was ${date}: ${hours} ${p(hours, 'hour', 'hours')}.`,

  // ---- prompt age -----------------------------------------------------------------
  'age.introTitle': 'What’s your prompt age?',
  'age.introSub': 'We worked it out from how and when you write.',
  'age.label': 'Your prompt age',
  // reasons come from the collector (collector/lib/i18n.mjs), already in the data's language
  'age.because': ({ reasons: r }) => {
    const list = r.length > 1 ? `${r.slice(0, -1).join(', ')} and ${r[r.length - 1]}` : r[0];
    return list ? `Because ${list}.` : 'That’s how you write to Claude.';
  },

  // ---- topics ---------------------------------------------------------------------
  'genres.introTitle': ({ n }) => `Your year with Claude covered ${n} ${p(n, 'topic', 'topics')}`,
  'genres.introSub': 'We sorted your sessions and chats by topic.',
  'genres.head': 'Your top topics',
  'genres.lead': ({ n }) => `${n} ${p(n, 'session or chat', 'sessions and chats')}. Tap to see examples`,

  // ---- sessions ("songs") ---------------------------------------------------------
  'songs.introTitle': ({ n }) => `You had ${num(n)} ${p(n, 'session or chat', 'sessions and chats')} this year`,
  'songs.introSub': 'Up next: the three where you sent the most messages.',
  'songs.topLabel': 'Your #1 session',
  'songs.prompts': ({ n }) => `${n} ${p(n, 'prompt', 'prompts')}`,
  'songs.top5Head': ({ n }) => `Your top ${n} sessions by messages`,

  // ---- projects ("artists") -------------------------------------------------------
  'projects.introTitle': ({ n }) => `You worked on ${n} ${p(n, 'project', 'projects')} this year`,
  'projects.introSub': ({ k }) => (k >= 5 ? 'The top five are in a pack of cards.' : k > 1 ? 'The top ones are in a pack of cards.' : 'The top one is in a pack of cards.'),
  'card.share': 'SHARE OF TIME',
  'card.prompts': 'PROMPTS',
  'card.commits': 'COMMITS',
  'card.minutes': 'MINUTES',
  'pack.strip': 'TEAR OFF',
  'pack.titleTop': ({ n }) => `Top ${n}`,
  'pack.titleWord': ({ n }) => p(n, 'project', 'projects'),
  'pack.sub': 'PROJECT CARDS',
  'pack.hint': 'Pull the strip to the right to open',
  'pack.swipe': 'Swipe a card away to see the next one',
  'pack.winner': ({ share }) => `Your project of the year. It took ${share} of your time with Claude.`,
  'projects.top5Head': ({ n }) => `Your top ${n} projects by time`,
  'projects.rest': ({ more, names }) => `${more} more: ${names.join(', ')}${more > 6 ? ' and others' : ''}.`,

  // ---- tokens and cost ------------------------------------------------------------
  'tokens.label': 'Tokens this year',
  'tokens.unitBillion': 'billion',
  'tokens.unitMillion': 'million',
  'tokens.millions': ({ n }) => `${n} million`,
  // the number between the two parts is bold
  'tokens.outPre': 'Claude wrote ',
  'tokens.outPost': ' of them.',
  'cost.label': 'At API prices, that would have cost',
  'cost.plan': ({ plan, paid }) => `Your ${plan} plan costs ${paid} a year.`,
  'cost.paidOff': ({ ratio }) => `It paid for itself ${ratio} times over.`,
  'cost.noPlan': 'That’s what the same tokens would cost on the API at Anthropic’s rates.',

  // ---- /usage ---------------------------------------------------------------------
  'usage.label': 'You opened /usage to check your limits',
  'usage.times': ({ n }) => p(n, 'time', 'times'),
  'usage.legend': 'Weekly limit used, %',
  'usage.clears': ({ n }) => `${p(n, 'time', 'times')} you cleared the context (/clear)`,
  'usage.resumes': ({ n }) => `${p(n, 'time', 'times')} you went back to an old session`,
  'usage.models': ({ n }) => `${p(n, 'time', 'times')} you switched models`,
  'usage.maxed': ({ n }) => p(n, 'week you hit the limit', 'weeks you hit the limit'),

  // ---- phrase and word of the year --------------------------------------------------
  'mantra.label': 'The phrase you typed most',
  'mantra.quote': ({ text }) => `“${text}”`,
  'word.label': 'The word you typed most',
  'word.times': ({ n }) => `${n} ${p(n, 'time', 'times')}`,

  // ---- commits, artifacts, models ---------------------------------------------------
  'commits.label': 'Claude co-authored',
  'commits.unit': ({ n }) => p(n, 'commit', 'commits'),
  'commits.lines': 'lines',
  'commits.share': ({ share, repos }) => `That’s ${share} of all your commits this year, across ${repos} ${p(repos, 'repository', 'repositories')}.`,
  'commits.most': ({ repo, n }) => `The most in ${repo}: ${n}.`,
  'artifacts.fallback': 'Artifact',
  'artifacts.title': ({ n }) => `${p(n, 'artifact', 'artifacts')} you published with Claude`,
  'artifacts.kind': ({ kind, n }) => `${n} ${KINDS[kind] ? p(n, ...KINDS[kind]) : kind}`,
  'lineup.label': 'The models you worked with',
  // followed by the bold list "/review ×48, /deploy ×22."
  'lineup.skills': 'Your most-used skills: ',

  // ---- twin city --------------------------------------------------------------------
  'twin.introTitle': 'In which city would your hours be normal?',
  'twin.introSub': 'We’re looking for the place where your busiest hour lands in the middle of the workday.',
  'twin.label': 'That city is',
  'twin.factMine': 'You write most at',
  'twin.factTheirs': 'The time there',
  'twin.factDiff': 'Time difference',
  'twin.hours': ({ n }) => `${n} ${p(n, 'hour', 'hours')}`,
  'twin.factFirst': 'First chat with Claude',
  'twin.pair': ({ a, b }) => `${a} and ${b}`,
  'twin.when': ({ mine, city, theirs }) => `When it’s ${mine} for you and you write to Claude the most, it’s ${theirs} in ${city}.`,
  'twin.normal': 'That’s an ordinary working hour there.',

  // ---- finale, summary card (screen and PNG) ------------------------------------------
  'outro.title': ({ year }) => `That was your ${year} with Claude`,
  'outro.sub': 'Next is your summary card. You can save it.',
  'share.cta': 'Share',
  'share.drawing': 'Drawing…',
  'share.done': 'Done',
  'share.saved': 'Saved ✓',
  'summary.projects': 'Top projects',
  'summary.sessions': 'Top sessions',
  'summary.minutes': 'Minutes with Claude',
  'summary.topic': 'Top topic',
  'summary.footTokens': ({ n }) => `${n} tokens`,
  'summary.footCommits': ({ n }) => `${num(n)} ${p(n, 'commit', 'commits')} together`,
  'summary.footDays': ({ n }) => `${num(n)} ${p(n, 'day', 'days')}`,
  'party.title': 'Watch it again?',
  'party.sub': 'Every story starts over, with sound.',
  'party.again': 'Start over',
};
