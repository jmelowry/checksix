// Passkey (WebAuthn) helpers shared by the app and the admin console: server option JSON to browser
// objects and back. Uses the native parse*FromJSON when present, manual conversion otherwise.
const b2a = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)).buffer;
const a2b = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function creationOptions(o) {
  if (PublicKeyCredential.parseCreationOptionsFromJSON) return PublicKeyCredential.parseCreationOptionsFromJSON(o);
  return { ...o, challenge: b2a(o.challenge), user: { ...o.user, id: b2a(o.user.id) },
    excludeCredentials: (o.excludeCredentials || []).map((c) => ({ ...c, id: b2a(c.id) })) };
}
export function requestOptions(o) {
  if (PublicKeyCredential.parseRequestOptionsFromJSON) return PublicKeyCredential.parseRequestOptionsFromJSON(o);
  return { ...o, challenge: b2a(o.challenge), allowCredentials: (o.allowCredentials || []).map((c) => ({ ...c, id: b2a(c.id) })) };
}
export function credJSON(c) {
  if (typeof c.toJSON === 'function') { try { return c.toJSON(); } catch { /* fall through */ } }
  const r = c.response;
  const response = { clientDataJSON: a2b(r.clientDataJSON) };
  if (r.attestationObject) {
    response.attestationObject = a2b(r.attestationObject);
    response.transports = r.getTransports?.() || [];
  } else {
    Object.assign(response, { authenticatorData: a2b(r.authenticatorData), signature: a2b(r.signature), userHandle: r.userHandle ? a2b(r.userHandle) : undefined });
  }
  return { id: c.id, rawId: a2b(c.rawId), type: c.type, response, clientExtensionResults: c.getClientExtensionResults?.() || {}, authenticatorAttachment: c.authenticatorAttachment };
}


// ---------------------------------------------------------------------------------------------
// Provider-neutral UX helpers. Everything is a *preference* per the WebAuthn spec, never a
// requirement, so Apple Passwords, Google Password Manager, 1Password and other extensions,
// security keys and phone-via-QR all keep working.
// ---------------------------------------------------------------------------------------------

// WebAuthn L3 `hints`: prefer a passkey saved on this device, then a phone over QR. Browsers that
// don't know hints ignore them. We deliberately don't set authenticatorAttachment, which would
// lock out cross-device and some third-party providers.
export const withCreateHints = (o) => ({ ...o, hints: ['client-device', 'hybrid'] });
export const withGetHints = (o) => ({ ...o, hints: ['client-device', 'hybrid'] });

// What people know the unlock step as, so buttons can say "Save with Face ID" rather than
// "create a passkey". Only a label: the browser and password manager decide what actually appears.
export function unlockName() {
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform || '';
  const touchMac = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1; // iPadOS reports as Mac
  if (/iPhone|iPad|iPod/.test(ua) || touchMac) return 'Face ID';
  if (/Mac/.test(platform) || /Macintosh/.test(ua)) return 'Touch ID';
  if (/Android/.test(platform) || /Android/.test(ua)) return 'your fingerprint';
  if (/Windows/.test(platform) || /Windows/.test(ua)) return 'Windows Hello';
  return null;
}
export const saveLabel = () => (unlockName() ? `Save with ${unlockName()}` : 'Save with a passkey');
export const signInLabel = () => (unlockName() ? `Sign in with ${unlockName()}` : 'Sign in with a passkey');

// Signal API (WebAuthn L3): keep the user's password manager in sync. All optional.
const signal = async (fn, arg) => { try { await PublicKeyCredential[fn]?.(arg); } catch { /* not supported or not ours */ } };
export const signalUnknown = (rpId, credentialId) => signal('signalUnknownCredential', { rpId, credentialId });
export const signalAccepted = (rpId, userId, allAcceptedCredentialIds) => signal('signalAllAcceptedCredentials', { rpId, userId, allAcceptedCredentialIds });
export const signalDetails = (rpId, userId, name) => signal('signalCurrentUserDetails', { rpId, userId, name, displayName: name });
