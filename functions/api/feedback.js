import { json, fail, session, sameOrigin, DAY } from '../../server/lib.js';

// Accounts only, so feedback can't be sprayed anonymously; 10 per account per day.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'Sign in to send feedback.');
  let b;
  try { b = await request.json(); } catch { return fail(400, 'bad json'); }
  const message = String(b?.message || '').trim().slice(0, 2000);
  if (message.length < 3) return fail(400, 'Write a little more first.');
  const kind = ['idea', 'bug', 'data', 'other'].includes(b?.kind) ? b.kind : 'other';
  const chapter = Math.max(0, Math.min(9, Math.round(Number(b?.chapter) || 0)));
  const recent = await env.DB.prepare('SELECT COUNT(*) n FROM feedback WHERE user_id = ? AND created_at > ?').bind(userId, Date.now() - DAY).first();
  if (recent.n >= 10) return fail(429, 'That’s a lot of feedback for one day. Thanks! Try again tomorrow.');
  await env.DB.prepare('INSERT INTO feedback (user_id, kind, message, chapter, version, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(userId, kind, message, chapter, String(b?.v || '').slice(0, 30) || null, Date.now()).run();
  return json({ ok: true });
}
