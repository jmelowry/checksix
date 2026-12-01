import { generateAuthenticationOptions } from '@simplewebauthn/server';
import { json, fail, relyingParty, sameOrigin, saveChallenge, throttled } from '../../../../server/lib.js';

// Discoverable credentials: no username, the device offers its Check Six passkeys.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return fail(403, 'bad origin');
  if (await throttled(request, env, 'login', 200)) return fail(429, 'Too many sign-in attempts. Try again later.');
  const { rpID } = relyingParty(request, env);
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred', allowCredentials: [] });
  return json(options, 200, { 'set-cookie': await saveChallenge(env, options.challenge) });
}
