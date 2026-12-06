// Compose data/wrapped.json: one object per story, exactly what the app renders.
import { buildActivity } from './activity.mjs';
import { buildTokens } from './tokens.mjs';
import { buildGenres } from './genres.mjs';
import { buildSongs, buildProjects } from './catalog.mjs';
import { buildPersona } from './persona.mjs';
import { buildExtras } from './extras.mjs';
import { YEAR, top } from '../lib/util.mjs';
import { config } from '../lib/config.mjs';
import { T, lang, dateLabel } from '../lib/i18n.mjs';

// Monthly price in USD, used for "the subscription paid off N times". Teams and API
// keys have no single price: set wrapped.config.json → plan to show the comparison.
// The rate-limit tier tells Max 5x from Max 20x; the organization type (or a
// claude.ai capability such as "claude_pro") names the plan itself.
const PLAN_BY_TIER = { default_claude_max_5x: 'Max 5x', default_claude_max_20x: 'Max 20x' };
const PLAN_BY_TYPE = { claude_max: 'Max', claude_pro: 'Pro', claude_team: 'Team', claude_enterprise: 'Enterprise', claude_free: 'Free' };
const PLAN_PRICE = { 'Max 5x': 100, 'Max 20x': 200, Max: 100, Pro: 20 };

const cfgAccount = (cfg) => cfg?.account || {};
const acctName = (a) => a.name || null;

export function buildWrapped({ history, transcripts, config: cfg, git, web, artifacts, timeZone, utcOffsetH }) {
  const activity = buildActivity({ history, transcripts, web });
  const tokens = buildTokens({ config: cfg, transcripts, history, web });
  const boilerplate = (history.phrases || []).filter((p) => p.n >= 8).map((p) => p.text);
  const songs = buildSongs({ history, transcripts, web, boilerplate });
  const projects = buildProjects({ activity, history, transcripts, git, web });
  const genres = buildGenres(songs.map((s) => ({ title: s.title, text: s.text, plays: s.plays })));
  const extras = buildExtras({ history, transcripts, activity, tokens, git, projects });
  const persona = buildPersona({ history, activity, web, config: cfg, timeZone, utcOffsetH });

  // first name only: "Имя Фамилия" reads oddly in "Имя, это твой год с Claude"
  const fullName = config.name || acctName(cfgAccount(cfg)) || web?.account?.displayName || web?.account?.fullName || '';
  const name = fullName.trim().split(/\s+/)[0] || T.friend;
  const tier = cfg?.account?.rateLimitTier || web?.plan?.tier;
  const type = cfg?.account?.organizationType || (web?.plan?.capabilities || []).find((c) => PLAN_BY_TYPE[c]);
  const plan = config.plan?.name || PLAN_BY_TIER[tier] || PLAN_BY_TYPE[type] || null;
  const planPrice = Number(config.plan?.priceUSD) || PLAN_PRICE[plan] || null;
  const he = config.gender !== 'f';

  // First conversation of the year across claude.ai and Claude Code.
  const firstWeb = web?.year?.first && { at: web.year.first.created, source: 'claude.ai', title: web.year.first.name, prompt: web.year.first.firstPrompt, project: web.year.first.project };
  const firstCode = history.first && { at: history.first.at, source: 'Claude Code', title: null, prompt: history.first.text, project: history.first.project };
  const first = [firstWeb, firstCode].filter(Boolean).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0] || null;

  const top3 = songs.slice(0, 3);
  const songNote = (s) => T.songNote(s, he);

  const slash = history.slashCommands || {};
  const weeklyMaxed = new Set(
    (cfg?.desktop?.usageSamples || []).filter((s) => s.sevenDay >= 100).map((s) => Math.floor(s.t / (7 * 86_400_000))),
  ).size;
  const mantra = history.phrases?.[0];
  // Artifacts: the saved list (data/raw/artifacts.json) or, without it, the ones published from claude.ai.
  const artifactList = artifacts?.artifacts?.length
    ? artifacts.artifacts.filter((a) => String(a.date || '').startsWith(String(YEAR)) || !a.date)
    : (web?.publishedArtifacts || []).filter((p) => !p.deleted && p.created?.startsWith(String(YEAR))).map((p) => ({ title: p.name, date: p.created, kind: 'page' }));

  return {
    meta: {
      year: YEAR,
      lang, // language of the texts in this file; the app's interface follows it
      generatedAt: new Date().toISOString(),
      timeZone,
      sources: {
        claudeCodeHistory: history.prompts > 0,
        claudeCodeTranscripts: transcripts.length,
        claudeAi: !!web,
        git: !!git,
        artifacts: !!artifacts,
      },
      notes: tokens.estimated
        ? [T.estimateNote(tokens.windows)]
        : [],
    },
    user: {
      name,
      gender: config.gender,
      plan,
      planPrice,
      memberSince: cfg?.account?.accountCreatedAt || web?.account?.createdAt || null,
      subscriberSince: cfg?.account?.subscriptionCreatedAt || null,
    },
    // everything you wrote to Claude this year: Claude Code prompts + claude.ai messages
    opener: { messages: history.prompts + (web?.year?.humanMsgs || 0) },
    first: first && { ...first, dateLabel: dateLabel(Date.parse(first.at)) },
    minutes: {
      total: activity.total,
      claudeCode: activity.claudeCode,
      claudeAi: activity.claudeAi,
      activeDays: activity.activeDays,
      longestStreak: activity.longestStreak,
      busiestDay: activity.busiestDay,
      monthly: activity.monthly,
      hour: activity.hour,
    },
    age: persona.age,
    genres,
    songs: {
      count: songs.length,
      claudeCode: songs.filter((s) => s.source === 'code').length,
      claudeAi: songs.filter((s) => s.source === 'web').length,
      countdown: top3.map((s, i) => ({ rank: i + 1, title: s.title, artist: s.artist, plays: s.plays, source: s.source, note: songNote(s) })),
      top5: songs.slice(0, 5).map((s) => ({ title: s.title, artist: s.artist, plays: s.plays, source: s.source })),
      grid: songs.slice(0, 120).map((s) => s.title),
      longest: cfg?.statsCache?.longestSession
        ? { messages: cfg.statsCache.longestSession.messageCount, hours: Math.round(cfg.statsCache.longestSession.duration / 3_600_000) }
        : null,
    },
    place: { ...persona.place, chips: songs.filter((s) => s.source === 'code').slice(0, 6).map((s) => ({ title: s.title, artist: s.artist })) },
    projects,
    tokens,
    usage: {
      checks: slash['/usage'] || 0,
      clears: slash['/clear'] || 0,
      resumes: slash['/resume'] || 0,
      modelSwitches: slash['/model'] || 0,
      weeklyMaxed,
      samples: (cfg?.desktop?.usageSamples || []).map((s) => [s.t, s.sevenDay]),
      now: web?.usage || null,
    },
    words: {
      mantra: mantra ? { text: mantra.text, n: mantra.n } : null,
      runnersUp: (history.phrases || []).slice(1, 4),
      wordOfYear: history.topWords?.[0] ? { word: history.topWords[0][0], n: history.topWords[0][1] } : null,
      topWords: (history.topWords || []).slice(0, 12),
      polite: history.polite,
      sorry: history.sorry,
      prompts: history.prompts,
      questions: history.questions,
      images: history.images + (web?.year?.fileKinds?.image || 0),
      longestPrompt: history.longest?.chars || 0,
    },
    commits: git && {
      claude: git.claudeCommits,
      total: git.commits,
      added: git.claudeAdded,
      removed: git.claudeRemoved,
      repos: git.repos.filter((r) => r.claudeCommits > 0).length,
      top: git.repos.slice(0, 5).map((r) => ({ repo: r.repo, commits: r.claudeCommits })),
    },
    artifacts: {
      count: artifactList.length,
      titles: artifactList.slice(0, 24).map((a) => a.title).filter(Boolean),
      kinds: artifactList.reduce((m, a) => ((m[a.kind || 'page'] = (m[a.kind || 'page'] || 0) + 1), m), {}),
    },
    skills: {
      top: top(cfg?.claudeCode?.skillUsage || {}, 5).map(([name, n]) => ({ name, n })),
      count: Object.keys(cfg?.claudeCode?.skillUsage || {}).length,
    },
    models: tokens.models,
    claudeAi: web && {
      conversations: web.year.conversations,
      messages: web.year.humanMsgs,
      files: web.year.files,
      images: web.year.fileKinds?.image || 0,
      allTime: web.allTime.conversations,
      firstEver: web.allTime.firstEver,
    },
    claudeCode: {
      prompts: history.prompts,
      sessions: history.sessions.length,
      startups: cfg?.claudeCode?.startups || 0,
      firstStart: cfg?.claudeCode?.firstStartTime || null,
      terminal: cfg?.claudeCode?.terminal || null,
    },
    ...extras, // receipts, toolbox, personality, spend
    twin: persona.twin,
    persona: { peakHour: persona.peakHour, peakTime: persona.peakTime, usually: persona.usually, nightShare: persona.nightShare },
  };
}
