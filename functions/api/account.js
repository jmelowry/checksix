import { json, fail, session, sameOrigin, setCookie } from '../../server/lib.js';

// Delete everything about this account: user, passkeys, sessions, board (FK cascade, done explicitly too).
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'signed out');
  await env.DB.batch(['feedback', 'boards', 'sessions', 'credentials'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(userId))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId)));
  return json({ ok: true }, 200, { 'set-cookie': setCookie('c6s', '', { maxAge: 0 }) });
}
