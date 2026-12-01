import { generateRegistrationOptions } from '@simplewebauthn/server';
import { json, fail, randomId, relyingParty, sameOrigin, saveChallenge, throttled, fromB64url } from '../../../../server/lib.js';
import { uniqueName } from '../../../../server/names.js';

// Step 1 of creating an account: a new random user id and a passkey challenge. Nothing is stored
// in `users` until the passkey is verified.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  if (await throttled(request, env, 'register', 20)) return fail(429, 'Too many new accounts from this network today.');
  const { rpID, rpName } = relyingParty(request, env);
  const userId = randomId(16);
  const handle = await uniqueName(env.DB);
  const options = await generateRegistrationOptions({
    rpName, rpID,
    userID: fromB64url(userId),
    userName: `Check Six · ${handle}`,
    userDisplayName: `Check Six · ${handle}`,
    attestationType: 'none',
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  });
  const cookie = await saveChallenge(env, options.challenge, `${userId}.${handle}`); // callsigns never contain '.'
  return json(options, 200, { 'set-cookie': cookie });
}
