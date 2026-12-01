import { json, fail } from '../../../server/lib.js';

// Accounts are anonymous: there's nothing to show but a callsign, dates and counts. Board contents stay private.
export async function onRequestGet({ request, env }) {
  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 40);
  const rows = (await env.DB.prepare(`SELECT u.id, u.handle, u.created_at,
      (SELECT COUNT(*) FROM credentials c WHERE c.user_id = u.id) passkeys,
      (SELECT MAX(last_used) FROM credentials c WHERE c.user_id = u.id) last_sign_in,
      (SELECT updated_at FROM boards b WHERE b.user_id = u.id) board_updated,
      (SELECT LENGTH(data) FROM boards b WHERE b.user_id = u.id) board_bytes,
      (SELECT COUNT(*) FROM feedback f WHERE f.user_id = u.id) feedback
    FROM users u ${q ? 'WHERE u.handle LIKE ? COLLATE NOCASE' : ''} ORDER BY u.created_at DESC LIMIT 200`)
    .bind(...(q ? [`%${q}%`] : [])).all()).results;
  return json({ items: rows });
}

export async function onRequestDelete({ request, env, data }) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return fail(400, 'id required');
  if (id === data.userId) return fail(400, 'You can’t delete your own admin account here. Use the app’s menu.');
  await env.DB.batch(['feedback', 'boards', 'sessions', 'credentials'].map((t) => env.DB.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(id))
    .concat(env.DB.prepare('DELETE FROM users WHERE id = ?').bind(id)));
  return json({ ok: true });
}
