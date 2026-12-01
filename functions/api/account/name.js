import { json, fail, session, sameOrigin, throttled, relyingParty } from '../../../server/lib.js';
import { uniqueName } from '../../../server/names.js';

// Roll a new callsign. Returns the user id and rp id so the client can rename the saved passkey.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'signed out');
  if (await throttled(request, env, `rename:${userId}`, 30)) return fail(429, 'That’s enough rolls for today. Try again tomorrow.');
  const cur = await env.DB.prepare('SELECT handle FROM users WHERE id = ?').bind(userId).first();
  const handle = await uniqueName(env.DB, cur?.handle || '');
  await env.DB.prepare('UPDATE users SET handle = ? WHERE id = ?').bind(handle, userId).run();
  return json({ handle, userId, rpId: relyingParty(request, env).rpID });
}
