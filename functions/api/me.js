import { json, session } from '../../server/lib.js';
import { ensureName } from '../../server/names.js';

// Who am I (if anyone), and when was my board last saved on the server.
export async function onRequestGet({ request, env }) {
  const userId = await session(request, env);
  if (!userId) return json({ signedIn: false });
  const row = await env.DB.prepare('SELECT u.handle, b.updated_at FROM users u LEFT JOIN boards b ON b.user_id = u.id WHERE u.id = ?').bind(userId).first();
  if (!row) return json({ signedIn: false });
  return json({ signedIn: true, handle: await ensureName(env.DB, userId, row.handle), boardUpdatedAt: row.updated_at || null });
}
