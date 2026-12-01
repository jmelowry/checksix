import { json } from '../../../server/lib.js';

// Same summaries as `npm run stats`, as JSON for the console.
export async function onRequestGet({ request, env }) {
  const days = Math.max(1, Math.min(365, Number(new URL(request.url).searchParams.get('days')) || 14));
  const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  const all = async (sql) => (await env.DB.prepare(sql).bind(since).all()).results;
  const [byDay, byChapter, tabs, features, perf, versions] = await Promise.all([
    all(`SELECT day, SUM(n) sessions, SUM(CASE WHEN mode = 'installed' THEN n ELSE 0 END) installed FROM usage WHERE name = 'session' AND day >= ? GROUP BY day ORDER BY day DESC`),
    all(`SELECT chapter, SUM(n) sessions FROM usage WHERE name = 'session' AND day >= ? GROUP BY chapter ORDER BY chapter`),
    all(`SELECT substr(name, 5) tab, SUM(n) views FROM usage WHERE name LIKE 'tab:%' AND day >= ? GROUP BY name ORDER BY views DESC`),
    all(`SELECT name, SUM(n) n FROM usage WHERE name NOT LIKE 'tab:%' AND name != 'session' AND day >= ? GROUP BY name ORDER BY n DESC LIMIT 40`),
    all(`SELECT name, version, SUM(n) n, ROUND(1.0 * SUM(sum_ms) / SUM(n)) avg_ms, MAX(max_ms) max_ms,
      ROUND(100.0 * SUM(b100 + b300) / SUM(n)) pct_under_300ms, SUM(bslow) over_3s FROM perf WHERE day >= ? GROUP BY name, version ORDER BY version DESC, name`),
    all(`SELECT version, SUM(n) sessions FROM usage WHERE name = 'session' AND day >= ? GROUP BY version ORDER BY version DESC`),
  ]);
  return json({ days, byDay, byChapter, tabs, features, perf, versions });
}
