// Shared helpers for the Pages Functions under functions/api. Not routed (lives outside functions/).
export const DAY = 86400_000;
const SESSION_DAYS = 180;
export const BOARD_MAX_BYTES = 64 * 1024;

const enc = new TextEncoder();
export const b64url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromB64url = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
export const randomId = (n = 18) => b64url(crypto.getRandomValues(new Uint8Array(n)));
export async function sha256(s) {
  return b64url(await crypto.subtle.digest('SHA-256', enc.encode(s)));
}

export const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});
export const fail = (status, error) => json({ error }, status);

export function cookies(request) {
  return Object.fromEntries((request.headers.get('cookie') || '').split(/;\s*/).filter(Boolean).map((c) => {
    const i = c.indexOf('=');
    return [c.slice(0, i), decodeURIComponent(c.slice(i + 1))];
  }));
}
export const setCookie = (name, value, { maxAge, path = '/api' } = {}) =>
  `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; Secure; SameSite=Lax${maxAge != null ? `; Max-Age=${maxAge}` : ''}`;

// Passkeys are bound to the production host so preview deploys (abc123.check-six.pages.dev) share them.
export function relyingParty(request, env) {
  const url = new URL(request.url);
  const prod = env.RP_ID || 'check-six.pages.dev';
  const rpID = url.hostname === prod || url.hostname.endsWith(`.${prod}`) ? prod : url.hostname;
  return { rpID, origin: url.origin, rpName: 'Check Six' };
}

// State-changing requests must come from our own pages (CSRF guard on top of SameSite=Lax).
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export async function session(request, env) {
  const token = cookies(request).c6s;
  if (!token) return null;
  const row = await env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?')
    .bind(await sha256(token), Date.now()).first();
  return row?.user_id || null;
}

export async function startSession(env, userId) {
  const token = randomId(32);
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(await sha256(token), userId, Date.now() + SESSION_DAYS * DAY).run();
  return setCookie('c6s', token, { maxAge: SESSION_DAYS * 86400 });
}

// Daily per-IP limit on an action, without storing the IP: key = SHA-256(day + salt + ip + action).
export async function throttled(request, env, action, limit) {
  const day = new Date().toISOString().slice(0, 10);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const key = await sha256(`${day}|${env.THROTTLE_SALT || 'dev-salt'}|${ip}|${action}`);
  const row = await env.DB.prepare(`INSERT INTO throttle (key, n, expires_at) VALUES (?, 1, ?)
    ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n`).bind(key, Date.now() + DAY).first();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM throttle WHERE expires_at < ?').bind(Date.now()).run();
  return row.n > limit;
}

export async function saveChallenge(env, challenge, userId = null) {
  const id = randomId();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM challenges WHERE expires_at < ?').bind(Date.now()).run();
  await env.DB.prepare('INSERT INTO challenges (id, challenge, user_id, expires_at) VALUES (?, ?, ?, ?)')
    .bind(id, challenge, userId, Date.now() + 5 * 60_000).run();
  return setCookie('c6c', id, { maxAge: 300, path: '/api/auth' });
}

// One-time use: the row is deleted as it's read.
export async function takeChallenge(request, env) {
  const id = cookies(request).c6c;
  if (!id) return null;
  return env.DB.prepare('DELETE FROM challenges WHERE id = ? AND expires_at > ? RETURNING challenge, user_id').bind(id, Date.now()).first();
}
export const clearChallenge = () => setCookie('c6c', '', { maxAge: 0, path: '/api/auth' });
