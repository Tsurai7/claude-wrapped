// "Minutes with Claude": the union of activity across every source, at one-minute
// resolution, so parallel sessions are not counted twice.
//
// Gap rules (documented in docs/DATA.md):
//  • Claude Code prompts (history): consecutive prompts in a session ≤ 30 min apart
//    fill the whole gap (Claude was working, you were reading); otherwise 5 min.
//  • Claude Code transcripts: every minute with an event, gaps ≤ 5 min filled.
//  • claude.ai messages: consecutive messages ≤ 20 min apart fill the gap; else 3 min.

const MIN = 60_000;

function addRange(set, fromMin, toMin) {
  for (let m = fromMin; m <= toMin; m++) set.add(m);
}

function fromTimes(times, { maxGap, tail }) {
  const set = new Set();
  const mins = times.map((t) => Math.floor(t / MIN));
  for (let i = 0; i < mins.length; i++) {
    const next = mins[i + 1];
    if (next !== undefined && next - mins[i] <= maxGap) addRange(set, mins[i], next);
    else addRange(set, mins[i], mins[i] + tail - 1);
  }
  return set;
}

export const projectKey = (path) => path || 'unknown';

export function buildActivity({ history, transcripts, web }) {
  const all = new Set();
  const perProject = new Map(); // project key → Set(minutes)
  const bySource = { claudeCode: new Set(), claudeAi: new Set() };

  const credit = (key, set, source) => {
    if (!perProject.has(key)) perProject.set(key, new Set());
    const p = perProject.get(key);
    for (const m of set) { p.add(m); all.add(m); bySource[source].add(m); }
  };

  for (const s of history?.sessions || []) {
    credit(projectKey(s.project), fromTimes(s.times, { maxGap: 30, tail: 5 }), 'claudeCode');
  }
  for (const t of transcripts || []) {
    credit(projectKey(t.cwd), fromTimes(t.minutes.map((m) => m * MIN).sort((a, b) => a - b), { maxGap: 5, tail: 1 }), 'claudeCode');
  }
  const conv = web?.year?.titles || [];
  (web?.year?.activity || []).forEach((times, i) => {
    const project = conv[i]?.[4]; // titles[i] = [date, name, humanMsgs, model, project]
    credit(project ? `claude.ai:${project}` : 'claude.ai', fromTimes(times.map((s) => s * 1000), { maxGap: 20, tail: 3 }), 'claudeAi');
  });

  // Calendar views in local time.
  const daily = {};
  const hour = Array(24).fill(0);
  for (const m of all) {
    const d = new Date(m * MIN);
    const day = d.toLocaleDateString('sv');
    daily[day] = (daily[day] || 0) + 1;
    hour[d.getHours()]++;
  }
  const days = Object.keys(daily).sort();
  let best = { days: 0 }, run = 0, runStart = null, prev = null;
  for (const day of days) {
    const contiguous = prev && (Date.parse(day) - Date.parse(prev)) / 86_400_000 === 1;
    run = contiguous ? run + 1 : 1;
    if (!contiguous) runStart = day;
    if (run > best.days) best = { days: run, from: runStart, to: day };
    prev = day;
  }
  const busiest = Object.entries(daily).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  const monthly = {};
  for (const [day, n] of Object.entries(daily)) monthly[day.slice(0, 7)] = (monthly[day.slice(0, 7)] || 0) + n;

  return {
    total: all.size,
    claudeCode: bySource.claudeCode.size,
    claudeAi: bySource.claudeAi.size,
    activeDays: days.length,
    longestStreak: best,
    busiestDay: { date: busiest[0], minutes: busiest[1] },
    hour,
    monthly,
    perProject: new Map([...perProject].map(([k, v]) => [k, v.size])),
    conversations: conv.length,
  };
}
