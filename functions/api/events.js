import { DAY } from '../../server/lib.js';

// Anonymous usage. The client sends one batch of counts per session; we add them to daily totals.
// Nothing identifies a person: no user id, no IP, no cookie is read. Unknown names are dropped.
const NAME = /^(session|tab:[a-z]+|act:[A-Za-z]+|sheet:[A-Za-z]+|sort:[a-z]+|mood:[a-z]+|view:[a-z]+|feature:[a-zA-Z]+)$/;
const PERF = new Set(['boot', 'data', 'render']);
const BUCKETS = [[100, 'b100'], [300, 'b300'], [1000, 'b1000'], [3000, 'b3000'], [Infinity, 'bslow']];
const clampInt = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));

export async function onRequestPost({ request, env }) {
  let b;
  try {
    const text = await request.text();
    if (text.length > 16_384) return new Response(null, { status: 413 });
    b = JSON.parse(text);
  } catch { return new Response(null, { status: 400 }); }
  const day = new Date().toISOString().slice(0, 10);
  const version = /^checksix-v[0-9.]{1,12}$/.test(b?.v) ? b.v : 'unknown';
  const chapter = clampInt(b?.chapter, 0, 9);
  const mode = b?.mode === 'installed' ? 'installed' : 'browser';
  const stmts = [];
  for (const [name, count] of Object.entries(b?.events || {}).slice(0, 80)) {
    if (!NAME.test(name)) continue;
    const n = clampInt(count, 0, 500);
    if (!n) continue;
    stmts.push(env.DB.prepare(`INSERT INTO usage (day, version, chapter, mode, name, n) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(day, version, chapter, mode, name) DO UPDATE SET n = n + excluded.n`).bind(day, version, chapter, mode, name, n));
  }
  for (const [name, samples] of Object.entries(b?.perf || {})) {
    if (!PERF.has(name) || !Array.isArray(samples)) continue;
    for (const s of samples.slice(0, 30)) {
      const ms = clampInt(s, 0, 120_000);
      const col = BUCKETS.find(([lim]) => ms < lim)[1];
      stmts.push(env.DB.prepare(`INSERT INTO perf (day, version, name, n, sum_ms, max_ms, ${col}) VALUES (?, ?, ?, 1, ?, ?, 1)
        ON CONFLICT(day, version, name) DO UPDATE SET n = n + 1, sum_ms = sum_ms + excluded.sum_ms,
          max_ms = MAX(max_ms, excluded.max_ms), ${col} = ${col} + 1`).bind(day, version, name, ms, ms));
    }
  }
  if (stmts.length) await env.DB.batch(stmts);
  // Keep a rolling year of totals.
  if (Math.random() < 0.01) {
    const cutoff = new Date(Date.now() - 400 * DAY).toISOString().slice(0, 10);
    await env.DB.batch([env.DB.prepare('DELETE FROM usage WHERE day < ?').bind(cutoff), env.DB.prepare('DELETE FROM perf WHERE day < ?').bind(cutoff)]);
  }
  return new Response(null, { status: 204 });
}
