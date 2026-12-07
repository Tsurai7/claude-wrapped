// English interface texts. Same keys as ru.js; add a string to both files.
// Short, warm and plain, the way an English year-in-review reads. Not a word-for-word
// translation. Product terms stay as they are: Claude Code, claude.ai, artifacts, tokens.
// p(n, one, other) picks the word form; English needs no verb gender.
import { num, dec, pluralEn as p } from '../core/format.js';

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
  'nav.screens': 'Screens',
  // names in the screen rail and list (ui/screens.js), one per story id
  'screen.home': 'Start',
  'screen.intro': 'Intro',
  'screen.opener': 'Messages',
  'screen.minutes-intro': 'Time: intro',
  'screen.minutes': 'Time with Claude',
  'screen.age-intro': 'Prompt age: intro',
  'screen.age': 'Prompt age',
  'screen.genres-intro': 'Topics: intro',
  'screen.genres': 'Top topics',
  'screen.songs-intro': 'Sessions: intro',
  'screen.countdown-3': 'Session #3',
  'screen.countdown-2': 'Session #2',
  'screen.top-song': 'Session #1',
  'screen.top-songs': 'Top 5 sessions',
  'screen.artists-intro': 'Projects: intro',
  'screen.pack': 'Project pack',
  'screen.top-artists': 'Top projects',
  'screen.tokens': 'Tokens',
  'screen.cost': 'Cost',
  'screen.usage': 'Usage limits',
  'screen.mantra': 'Phrase of the year',
  'screen.receipts': 'The receipts',
  'screen.commits': 'Commits',
  'screen.artifacts': 'Artifacts',
  'screen.lineup': 'Models and skills',
  'screen.toolbox': 'Claude’s toolbox',
  'screen.twin-intro': 'Twin city: intro',
  'screen.twin': 'Twin city',
  'screen.twin-connect': 'Twin city: meet',
  'screen.persona-intro': 'Your type: intro',
  'screen.persona': 'Your type',
  'screen.outro': 'Outro',
  'screen.summary': 'Summary card',
  'screen.party': 'Watch again',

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
  // not p(): it rounds, and 0.5 would read "0.5 hour"
  'twin.hours': ({ n }) => `${dec(n, 0, 2)} ${n === 1 ? 'hour' : 'hours'}`,
  'twin.factFirst': 'First chat with Claude',
  'twin.pair': ({ a, b }) => `${a} and ${b}`,
  'twin.when': ({ mine, city, theirs }) => `When it’s ${mine} for you and you write to Claude the most, it’s ${theirs} in ${city}.`,
  'twin.normal': 'That’s an ordinary working hour there.',

  // ---- from nateherkai/claude-wrapped: receipts, toolbox, personality ----------------
  'cost.top': ({ pct }) => `That puts you in the top ${pct}% of Claude Code users by API-priced spend per day.`,
  'receipts.label': 'The receipts',
  'receipts.right': ({ n }) => `${p(n, 'time', 'times')} Claude told you “You’re absolutely right”`,
  'receipts.please': ({ n }) => `${p(n, 'time', 'times')} you said “please”`,
  'receipts.thanks': ({ n }) => `${p(n, 'time', 'times')} you said “thanks”`,
  'receipts.pushback': ({ n }) => `${p(n, 'time', 'times')} you said “that’s wrong” or “still broken”`,
  'receipts.interrupts': ({ n }) => `${p(n, 'time', 'times')} you hit Esc to stop Claude`,
  'receipts.sorry': ({ n }) => `${p(n, 'time', 'times')} you said sorry`,
  'receipts.swears': ({ n }) => `${p(n, 'time', 'times')} you swore`,
  'receipts.wow': ({ n }) => `${p(n, 'time', 'times')} you said “wow” or “perfect”`,
  'receipts.caps': ({ n }) => `${p(n, 'prompt', 'prompts')} IN ALL CAPS`,
  'toolbox.label': ({ n }) => `Claude’s toolbox: ${num(n)} ${p(n, 'tool call', 'tool calls')} this year`,
  'toolbox.agents': ({ n, type }) => `${num(n)} ${p(n, 'subagent', 'subagents')} launched${type ? `, mostly ${type}` : ''}.`,
  'toolbox.mcp': ({ name }) => `Top MCP server: ${name}.`,
  'toolbox.langs': ({ list }) => `Claude edited ${list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]} the most.`,
  'persona.introTitle': 'What kind of Claude user are you?',
  'persona.introSub': 'We matched how you work against ten types.',
  'persona.label': 'You are',
  'persona.runnerUp': ({ name }) => `Runner-up: ${name}.`,
  'persona.name.architect': 'The Architect', 'persona.tag.architect': 'You came to build, and you built a lot.',
  'persona.name.owl': 'The Night Owl', 'persona.tag.owl': 'Your best ideas show up late at night.',
  'persona.name.lark': 'The Early Bird', 'persona.tag.lark': 'Coffee, then Claude.',
  'persona.name.delegator': 'The Delegator', 'persona.tag.delegator': 'You hand a lot of work to subagents.',
  'persona.name.shipper': 'The Shipper', 'persona.tag.shipper': 'Your sessions end in commits.',
  'persona.name.toolsmith': 'The Toolsmith', 'persona.tag.toolsmith': 'Skills, commands and MCP: you made Claude your own.',
  'persona.name.marathoner': 'The Marathoner', 'persona.tag.marathoner': 'Your sessions run for hours.',
  'persona.name.speedrunner': 'The Speedrunner', 'persona.tag.speedrunner': 'In, done, next.',
  'persona.name.explorer': 'The Explorer', 'persona.tag.explorer': 'A new project every week.',
  'persona.name.diplomat': 'The Diplomat', 'persona.tag.diplomat': 'Manners, even with machines.',
  'persona.letter.B': 'Builder', 'persona.letter.R': 'Reader',
  'persona.letter.D': 'Delegator', 'persona.letter.S': 'Solo',
  'persona.letter.O': 'Night', 'persona.letter.L': 'Morning',
  'persona.letter.M': 'Marathon', 'persona.letter.Q': 'Quick',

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
