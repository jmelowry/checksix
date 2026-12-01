import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { json, fail, b64url, relyingParty, sameOrigin, takeChallenge, clearChallenge, startSession } from '../../../../server/lib.js';

// Step 2: verify the new passkey, then create the user, its credential and a session.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const ch = await takeChallenge(request, env);
  if (!ch?.user_id) return fail(400, 'Sign-up timed out. Try again.');
  const [userId, handle] = ch.user_id.split('.');
  const { rpID, origin } = relyingParty(request, env);
  let v;
  try {
    v = await verifyRegistrationResponse({
      response: await request.json(), expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID,
      requireUserVerification: false,
    });
  } catch (e) {
    return fail(400, 'Passkey could not be verified.');
  }
  if (!v.verified) return fail(400, 'Passkey could not be verified.');
  const c = v.registrationInfo.credential;
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('INSERT INTO users (id, handle, created_at) VALUES (?, ?, ?)').bind(userId, handle, now),
    env.DB.prepare('INSERT INTO credentials (id, user_id, public_key, counter, transports, created_at, last_used) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(c.id, userId, b64url(c.publicKey), c.counter, JSON.stringify(c.transports || []), now, now),
  ]);
  const session = await startSession(env, userId);
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  headers.append('set-cookie', session);
  headers.append('set-cookie', clearChallenge());
  return new Response(JSON.stringify({ handle, board: null }), { headers });
}
