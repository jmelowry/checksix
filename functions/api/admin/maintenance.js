import { json } from '../../../server/lib.js';

export async function onRequestGet({ env }) {
  const now = Date.now();
  const n = async (sql, ...a) => (await env.DB.prepare(sql).bind(...a).first()).n;
  const meta = await env.DATA.get('game-data.json').then((o) => o?.json()).then((d) => d?.meta).catch(() => null);
  return json({
    dataVersion: meta?.version || null,
    expired: {
      sessions: await n('SELECT COUNT(*) n FROM sessions WHERE expires_at <= ?', now),
      challenges: await n('SELECT COUNT(*) n FROM challenges WHERE expires_at <= ?', now),
      throttle: await n('SELECT COUNT(*) n FROM throttle WHERE expires_at <= ?', now),
    },
    rows: {
      usage: await n('SELECT COUNT(*) n FROM usage'),
      perf: await n('SELECT COUNT(*) n FROM perf'),
    },
  });
}

// Prune expired sessions, challenges and throttle keys.
export async function onRequestPost({ env }) {
  const now = Date.now();
  const r = await env.DB.batch(['sessions', 'challenges', 'throttle'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE expires_at <= ?`).bind(now)));
  return json({ deleted: r.reduce((t, x) => t + (x.meta?.changes || 0), 0) });
}
