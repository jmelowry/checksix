import { verifyAuthenticationResponse } from '@simplewebauthn/server';
import { ensureName } from '../../../../server/names.js';
import { json, fail, fromB64url, relyingParty, sameOrigin, takeChallenge, clearChallenge, startSession } from '../../../../server/lib.js';

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const ch = await takeChallenge(request, env);
  if (!ch) return fail(400, 'Sign-in timed out. Try again.');
  const body = await request.json();
  const cred = await env.DB.prepare('SELECT c.id, c.user_id, c.public_key, c.counter, c.transports, u.handle FROM credentials c JOIN users u ON u.id = c.user_id WHERE c.id = ?')
    .bind(String(body?.id || '')).first();
  if (!cred) return json({ error: 'That sign-in isn’t linked to an account any more. It may have been deleted.', unknownCredential: true }, 404);
  const { rpID, origin } = relyingParty(request, env);
  let v;
  try {
    v = await verifyAuthenticationResponse({
      response: body, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID,
      credential: { id: cred.id, publicKey: fromB64url(cred.public_key), counter: cred.counter, transports: JSON.parse(cred.transports || '[]') },
      requireUserVerification: false,
    });
  } catch (e) {
    return fail(400, 'Passkey could not be verified.');
  }
  if (!v.verified) return fail(400, 'Passkey could not be verified.');
  await env.DB.prepare('UPDATE credentials SET counter = ?, last_used = ? WHERE id = ?').bind(v.authenticationInfo.newCounter, Date.now(), cred.id).run();
  const handle = await ensureName(env.DB, cred.user_id, cred.handle);
  const credentialIds = (await env.DB.prepare('SELECT id FROM credentials WHERE user_id = ?').bind(cred.user_id).all()).results.map((r) => r.id);
  const board = await env.DB.prepare('SELECT data, updated_at FROM boards WHERE user_id = ?').bind(cred.user_id).first();
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  headers.append('set-cookie', await startSession(env, cred.user_id));
  headers.append('set-cookie', clearChallenge());
  return new Response(JSON.stringify({ handle, userId: cred.user_id, rpId: rpID, credentialIds, board: board ? { data: JSON.parse(board.data), updatedAt: board.updated_at } : null }), { headers });
}
