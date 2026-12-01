import { json, fail, cookies, sha256, sameOrigin, setCookie } from '../../../server/lib.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const token = cookies(request).c6s;
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
  return json({ ok: true }, 200, { 'set-cookie': setCookie('c6s', '', { maxAge: 0 }) });
}
