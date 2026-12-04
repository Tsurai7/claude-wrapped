// claude.ai extractor. Read-only: it calls the same private JSON API the web app
// uses, with your own logged-in session.
//
// The file is a single async arrow function, so it can be run two ways:
//   • chrome-devtools MCP: evaluate_script({ sourcePath: <this file>, filePath: data/raw/claude-web.json })
//   • DevTools console on https://claude.ai:
//       copy(JSON.stringify(await (<paste this file>)()))   → save clipboard as data/raw/claude-web.json
//
// Everything is aggregated inside the page. Message text never leaves it, except
// conversation titles and the first prompt of the year.
async () => {
  const YEAR = '2026';
  const CONCURRENCY = 6;
  const api = (p) => fetch(`/api${p}`).then((r) => (r.ok ? r.json() : null)).catch(() => null);

  const orgs = (await api('/organizations')) || [];
  const org = orgs.find((o) => o.capabilities?.includes('chat')) || orgs[0];
  const ORG = org.uuid;
  const orgApi = (p) => api(`/organizations/${ORG}${p}`);

  // ---- conversation index -------------------------------------------------
  const index = [];
  for (let off = 0; ; off += 200) {
    const page = (await orgApi(`/chat_conversations?limit=200&offset=${off}`)) || [];
    index.push(...page);
    if (page.length < 200) break;
  }
  const inYear = index.filter((c) => c.created_at.startsWith(YEAR));

  // ---- per-conversation details (aggregated, never stored raw) ------------
  const hour = Array(24).fill(0);
  const weekday = Array(7).fill(0);
  const daily = {};
  const tools = {};
  const fileKinds = {};
  const convs = [];
  let humanChars = 0, assistantChars = 0, humanMsgs = 0, assistantMsgs = 0, files = 0;
  const extOf = (name = '') => (name.match(/\.([a-z0-9]{1,6})$/i)?.[1] || 'other').toLowerCase();

  async function load(c) {
    const j = await orgApi(`/chat_conversations/${c.uuid}?tree=False&rendering_mode=messages&render_all_tools=true`);
    if (!j) return;
    const s = { id: c.uuid.slice(0, 8), name: c.name || '', model: c.model, created: c.created_at, updated: c.updated_at,
      project: c.project?.name || null, starred: !!c.is_starred, human: 0, assistant: 0, hChars: 0, aChars: 0, files: 0, tools: 0, firstPrompt: '' };
    const times = [];
    for (const m of j.chat_messages || []) {
      const text = (m.content || []).filter((b) => b.type === 'text').map((b) => b.text || '').join('\n') || m.text || '';
      const d = new Date(m.created_at);
      times.push(Math.round(d / 1000));
      if (m.sender === 'human') {
        s.human++; s.hChars += text.length;
        if (!s.firstPrompt) s.firstPrompt = text.slice(0, 220);
        hour[d.getHours()]++; weekday[d.getDay()]++;
        const day = m.created_at.slice(0, 10); daily[day] = (daily[day] || 0) + 1;
      } else {
        s.assistant++; s.aChars += text.length;
      }
      for (const b of m.content || []) if (b.type === 'tool_use') { tools[b.name] = (tools[b.name] || 0) + 1; s.tools++; }
      for (const f of [...(m.files || []), ...(m.attachments || [])]) {
        s.files++; const k = f.file_kind === 'image' ? 'image' : extOf(f.file_name); fileKinds[k] = (fileKinds[k] || 0) + 1;
      }
    }
    humanChars += s.hChars; assistantChars += s.aChars; humanMsgs += s.human; assistantMsgs += s.assistant; files += s.files;
    s.times = times.sort((a, b) => a - b); // epoch seconds, for "minutes with Claude"
    convs.push(s);
  }
  const queue = [...inYear];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => { while (queue.length) await load(queue.shift()); }));
  convs.sort((a, b) => a.created.localeCompare(b.created));

  // ---- account, plan, extras ----------------------------------------------
  const [account, projects, usage, sub, pubs, mcp, integ, memory] = await Promise.all([
    api('/account'), orgApi('/projects'), orgApi('/usage'), orgApi('/subscription_details'),
    orgApi('/published_artifacts'), orgApi('/mcp/remote_servers'), orgApi('/sync/settings'), orgApi('/memory'),
  ]);

  const byModel = {};
  for (const c of convs) byModel[c.model] = (byModel[c.model] || 0) + 1;
  const pick = (c) => ({ id: c.id, name: c.name, model: c.model, created: c.created, human: c.human, assistant: c.assistant, aChars: c.aChars, files: c.files, tools: c.tools, project: c.project });

  return {
    extractedAt: new Date().toISOString(),
    timezoneOffsetMin: new Date().getTimezoneOffset(),
    account: account && { displayName: account.display_name, fullName: account.full_name, createdAt: account.created_at },
    plan: { tier: org.rate_limit_tier, capabilities: org.capabilities, billingType: org.billing_type, orgCreatedAt: org.created_at },
    subscription: sub && { status: sub.status, interval: sub.billing_interval, nextChargeAt: sub.next_charge_at },
    usage: usage && { fiveHour: usage.five_hour?.utilization ?? null, sevenDay: usage.seven_day?.utilization ?? null },
    memoryChars: memory?.memory?.length || 0,
    connectors: (mcp || []).map((m) => ({ name: m.name, created: m.created_at })),
    integrations: (integ || []).filter((i) => i.enabled).map((i) => i.type),
    publishedArtifacts: (pubs || []).map((p) => ({ name: p.artifact_identifier || p.title, created: p.created_at, deleted: !!p.deleted })),
    allTime: {
      conversations: index.length,
      byYear: index.reduce((a, c) => ((a[c.created_at.slice(0, 4)] = (a[c.created_at.slice(0, 4)] || 0) + 1), a), {}),
      firstEver: index.length ? { name: index[index.length - 1].name, created: index[index.length - 1].created_at } : null,
    },
    year: {
      conversations: convs.length, humanMsgs, assistantMsgs, humanChars, assistantChars, files,
      hour, weekday, daily, tools, fileKinds, byModel,
      activity: convs.map((c) => c.times), // aligned with `titles`
      starred: convs.filter((c) => c.starred).map(pick),
      first: convs[0] && { ...pick(convs[0]), firstPrompt: convs[0].firstPrompt },
      longest: [...convs].sort((a, b) => b.human + b.assistant - (a.human + a.assistant)).slice(0, 25).map(pick),
      wordiest: [...convs].sort((a, b) => b.aChars - a.aChars).slice(0, 10).map(pick),
      titles: convs.map((c) => [c.created.slice(0, 10), c.name, c.human, c.model, c.project]),
    },
    projects: (projects || []).map((p) => ({ name: p.name, created: p.created_at, starred: !!p.is_starred })),
  };
}
