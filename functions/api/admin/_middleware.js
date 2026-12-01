import { fail, json, session, sameOrigin } from '../../../server/lib.js';

// Every /api/admin/* request: must be signed in with a passkey whose user id is in ADMIN_USER_IDS
// (a Pages secret, comma-separated). A signed-in non-admin gets their own id back, to add it.
export async function onRequest(ctx) {
  const { request, env } = ctx;
  if (request.method !== 'GET' && !sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'Sign in with your passkey.');
  const admins = String(env.ADMIN_USER_IDS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!admins.includes(userId)) {
    const u = await env.DB.prepare('SELECT handle FROM users WHERE id = ?').bind(userId).first();
    return json({ error: 'Not an admin.', userId, handle: u?.handle || null }, 403);
  }
  ctx.data.userId = userId;
  const res = await ctx.next();
  res.headers.set('cache-control', 'no-store');
  return res;
}
