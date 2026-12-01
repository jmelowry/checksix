import { json, DAY } from '../../../server/lib.js';

export async function onRequestGet({ env, data }) {
  const now = Date.now();
  const one = (sql, ...a) => env.DB.prepare(sql).bind(...a).first();
  const [users, u7, u30, boards, active7, sessions, fbNew, fbAll, me] = await Promise.all([
    one('SELECT COUNT(*) n FROM users'),
    one('SELECT COUNT(*) n FROM users WHERE created_at > ?', now - 7 * DAY),
    one('SELECT COUNT(*) n FROM users WHERE created_at > ?', now - 30 * DAY),
    one('SELECT COUNT(*) n FROM boards'),
    one('SELECT COUNT(*) n FROM boards WHERE updated_at > ?', now - 7 * DAY),
    one('SELECT COUNT(*) n FROM sessions WHERE expires_at > ?', now),
    one("SELECT COUNT(*) n FROM feedback WHERE status = 'new'"),
    one('SELECT COUNT(*) n FROM feedback'),
    one('SELECT handle FROM users WHERE id = ?', data.userId),
  ]);
  const signups = (await env.DB.prepare(`SELECT date(created_at / 1000, 'unixepoch') day, COUNT(*) n FROM users
    WHERE created_at > ? GROUP BY day ORDER BY day DESC`).bind(now - 30 * DAY).all()).results;
  const sessions7 = await one("SELECT COALESCE(SUM(n), 0) n FROM usage WHERE name = 'session' AND day >= date('now', '-7 days')");
  return json({
    me: me?.handle, users: users.n, newUsers7: u7.n, newUsers30: u30.n, boards: boards.n, activeBoards7: active7.n,
    activeSessions: sessions.n, feedbackNew: fbNew.n, feedbackTotal: fbAll.n, appSessions7: sessions7.n, signups,
  });
}
