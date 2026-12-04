// Local Claude config: ~/.claude.json (account, startups, skill & plugin usage),
// ~/.claude/{settings.json,skills,plugins}, and the Claude desktop app's files.
// Only counts and names are kept: no tokens, ids or e-mail addresses.
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { platform } from 'node:os';
import { HOME, readJSON } from '../lib/util.mjs';

// The Claude desktop app keeps its files here on each OS.
const DESKTOP = {
  darwin: join(HOME, 'Library', 'Application Support', 'Claude'),
  win32: join(process.env.APPDATA || join(HOME, 'AppData', 'Roaming'), 'Claude'),
}[platform()] || join(process.env.XDG_CONFIG_HOME || join(HOME, '.config'), 'Claude');

const countDirs = async (p) =>
  (await readdir(p, { withFileTypes: true }).catch(() => [])).filter((e) => e.isDirectory() && !e.name.startsWith('.')).length;

export async function collectLocalConfig() {
  const cfg = (await readJSON(join(HOME, '.claude.json'))) || {};
  const settings = (await readJSON(join(HOME, '.claude', 'settings.json'))) || {};
  const acct = cfg.oauthAccount || {};

  const hooks = Object.values(settings.hooks || {}).reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0);
  const installedPlugins = await readJSON(join(HOME, '.claude', 'plugins', 'installed_plugins.json'));

  // Claude Code's own /stats cache: exact token usage for the period it covers.
  const stats = (await readJSON(join(HOME, '.claude', 'stats-cache.json'))) || {};

  // Desktop app: plan usage samples (fh = 5-hour window %, sd = 7-day window %).
  const usage = (await readJSON(join(DESKTOP, 'plan-usage-history.json'))) || { samples: [] };
  const desktopCfg = (await readJSON(join(DESKTOP, 'claude_desktop_config.json'))) || {};

  return {
    account: {
      name: acct.displayName || acct.fullName || null,
      accountCreatedAt: acct.accountCreatedAt || null,
      subscriptionCreatedAt: acct.subscriptionCreatedAt || null,
      organizationType: acct.organizationType || null, // e.g. claude_max
      rateLimitTier: acct.organizationRateLimitTier || null, // e.g. default_claude_max_5x
      billingType: acct.billingType || null,
    },
    claudeCode: {
      firstStartTime: cfg.firstStartTime || null,
      firstTokenDate: cfg.claudeCodeFirstTokenDate || null,
      startups: cfg.numStartups || 0,
      promptQueueUses: cfg.promptQueueUseCount || 0,
      projectsOpened: Object.keys(cfg.projects || {}).length,
      terminal: cfg.deepLinkTerminal || null,
      skillUsage: Object.fromEntries(Object.entries(cfg.skillUsage || {}).map(([k, v]) => [k, v.usageCount || 0])),
      pluginUsage: Object.fromEntries(Object.entries(cfg.pluginUsage || {}).map(([k, v]) => [k, v.usageCount || 0]).filter(([, n]) => n > 0)),
      claudeAiConnectors: cfg.claudeAiMcpEverConnected || [],
      mcpServers: Object.keys(cfg.mcpServers || {}),
      hooks,
      customSkills: await countDirs(join(HOME, '.claude', 'skills')),
      plugins: installedPlugins?.plugins ? Object.keys(installedPlugins.plugins).length : null,
    },
    // $ per million tokens, as Claude Code itself caches them.
    prices: cfg.additionalModelCostsCache || {},
    statsCache: {
      from: stats.firstSessionDate || null,
      to: stats.lastComputedDate || null,
      totalSessions: stats.totalSessions || 0,
      totalMessages: stats.totalMessages || 0,
      longestSession: stats.longestSession || null,
      toolCalls: (stats.dailyActivity || []).reduce((n, d) => n + (d.toolCallCount || 0), 0),
      modelUsage: stats.modelUsage || {},
      // per-day totals, to cut the cache's window down to the year (it is not per year)
      dailyTokens: (stats.dailyModelTokens || []).map((d) => [d.date, Object.values(d.tokensByModel || {}).reduce((a, b) => a + b, 0)]),
    },
    desktop: {
      usageSamples: (usage.samples || []).map((s) => ({ t: s.t, fiveHour: s.u?.fh ?? null, sevenDay: s.u?.sd ?? null })),
      mcpServers: Object.keys(desktopCfg.mcpServers || {}),
    },
  };
}
