import { json, fail } from '../../../server/lib.js';

export async function onRequestGet({ request, env }) {
  const status = new URL(request.url).searchParams.get('status') || 'open';
  const where = status === 'all' ? '' : status === 'open' ? "WHERE f.status != 'done'" : 'WHERE f.status = ?';
  const stmt = env.DB.prepare(`SELECT f.id, f.kind, f.message, f.chapter, f.version, f.status, f.note, f.created_at, u.handle
    FROM feedback f JOIN users u ON u.id = f.user_id ${where} ORDER BY f.created_at DESC LIMIT 200`);
  const rows = (await (['new', 'read', 'done'].includes(status) ? stmt.bind(status) : stmt).all()).results;
  return json({ items: rows });
}

export async function onRequestPatch({ request, env }) {
  const b = await request.json().catch(() => ({}));
  const id = Number(b.id);
  if (!id) return fail(400, 'id required');
  if (b.status && !['new', 'read', 'done'].includes(b.status)) return fail(400, 'bad status');
  await env.DB.prepare('UPDATE feedback SET status = COALESCE(?, status), note = COALESCE(?, note) WHERE id = ?')
    .bind(b.status || null, b.note == null ? null : String(b.note).slice(0, 2000), id).run();
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return fail(400, 'id required');
  await env.DB.prepare('DELETE FROM feedback WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
