import { json, fail, session, sameOrigin, setCookie, relyingParty } from '../../server/lib.js';

// Delete everything about this account: user, passkeys, sessions, board (FK cascade, done explicitly too).
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'signed out');
  const credentialIds = (await env.DB.prepare('SELECT id FROM credentials WHERE user_id = ?').bind(userId).all()).results.map((r) => r.id);
  await env.DB.batch(['feedback', 'boards', 'sessions', 'credentials'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(userId))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(userId)));
  // Ids + rp id let the client tell the password manager these passkeys are gone (Signal API).
  return json({ ok: true, userId, credentialIds, rpId: relyingParty(request, env).rpID }, 200, { 'set-cookie': setCookie('c6s', '', { maxAge: 0 }) });
}
