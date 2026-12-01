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

