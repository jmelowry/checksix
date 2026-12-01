import { json, fail, session, sameOrigin, BOARD_MAX_BYTES } from '../../server/lib.js';

// GET: your saved board. PUT: save it. `base` is the server timestamp the client last synced from;
// if the server copy has moved on since (another device), the save is refused with 409 and the newer board.
export async function onRequestGet({ request, env }) {
  const userId = await session(request, env);
  if (!userId) return fail(401, 'signed out');
  const row = await env.DB.prepare('SELECT data, updated_at FROM boards WHERE user_id = ?').bind(userId).first();
  return json(row ? { data: JSON.parse(row.data), updatedAt: row.updated_at } : { data: null, updatedAt: null });
}

export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const userId = await session(request, env);
  if (!userId) return fail(401, 'signed out');
  const text = await request.text();
  if (text.length > BOARD_MAX_BYTES + 1024) return fail(413, 'Board too large');
  let body;
  try { body = JSON.parse(text); } catch { return fail(400, 'bad json'); }
  const data = body?.data;
  if (!data || data.v !== 1 || !Array.isArray(data.saves)) return fail(400, 'Not a Check Six board');
  const str = JSON.stringify(data);
  if (str.length > BOARD_MAX_BYTES) return fail(413, 'Board too large');
  const cur = await env.DB.prepare('SELECT data, updated_at FROM boards WHERE user_id = ?').bind(userId).first();
  if (cur && !body.force && cur.updated_at !== (body.base ?? null)) {
    return json({ conflict: true, data: JSON.parse(cur.data), updatedAt: cur.updated_at }, 409);
  }
  const now = Math.max(Date.now(), (cur?.updated_at || 0) + 1);
  await env.DB.prepare(`INSERT INTO boards (user_id, data, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).bind(userId, str, now).run();
  return json({ updatedAt: now });
}
