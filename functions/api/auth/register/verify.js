import { verifyRegistrationResponse } from '@simplewebauthn/server';
import { uniqueName } from '../../../../server/names.js';
import { json, fail, b64url, relyingParty, sameOrigin, takeChallenge, clearChallenge, startSession } from '../../../../server/lib.js';

// Step 2: verify the new passkey, then create the user, its credential and a session.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  const ch = await takeChallenge(request, env);
  if (!ch?.user_id) return fail(400, 'Sign-up timed out. Try again.');
  const [userId, picked] = ch.user_id.split('.');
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
  // Someone may have taken the callsign since step 1; pick another if so.
  const clash = await env.DB.prepare('SELECT 1 FROM users WHERE handle = ? COLLATE NOCASE').bind(picked).first();
  const handle = clash ? await uniqueName(env.DB) : picked;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO users (id, handle, created_at) VALUES (?, ?, ?)').bind(userId, handle, now),
    env.DB.prepare('INSERT INTO credentials (id, user_id, public_key, counter, transports, created_at, last_used) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(c.id, userId, b64url(c.publicKey), c.counter, JSON.stringify(c.transports || []), now, now),
  ]);
  const session = await startSession(env, userId);
  const headers = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  headers.append('set-cookie', session);
  headers.append('set-cookie', clearChallenge());
  return new Response(JSON.stringify({ handle, userId, rpId: rpID, credentialIds: [c.id], board: null }), { headers });
}
