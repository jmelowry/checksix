// Optional passkey account. The board still lives in localStorage; when signed in it is also saved
// to the server a couple of seconds after each change and pulled when the app opens.
// If the server copy changed on another device while this one also has unsaved changes, we ask.
const KEY = 'checksix.account.v1';
let acct = { signedIn: false, handle: null, syncedAt: null, dirty: false, lastSync: null, status: 'idle' };
import { creationOptions, requestOptions, credJSON, withCreateHints, withGetHints, signalUnknown, signalAccepted, signalDetails } from './passkey.js';

let deps;               // { store, onChange, onConflict, toast }
let timer = null;
let applying = false;   // true while we write a server board into the store (don't push it back)

const persist = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...acct, status: undefined })); } catch { /* ignore */ } };
const set = (patch) => { acct = { ...acct, ...patch }; persist(); deps?.onChange?.(); };
export const info = () => ({ ...acct, supported: supported() });
export const supported = () => !!(window.PublicKeyCredential && navigator.credentials?.create);

async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  let data = null;
  try { data = await res.json(); } catch { /* empty */ }
  return { ok: res.ok, status: res.status, data };
}
const err = (r, fallback) => new Error(r.data?.error || fallback);

// Keep the user's password manager in step (Signal API, where supported): the passkey's label follows
// the callsign, and passkeys this account no longer has are dropped.
function syncPasswordManager(d) {
  if (!d?.userId || !d?.rpId) return;
  signalDetails(d.rpId, d.userId, `Check Six · ${d.handle}`);
  if (d.credentialIds) signalAccepted(d.rpId, d.userId, d.credentialIds);
}

// ---- account actions ----
export async function createAccount() {
  const o = await api('/api/auth/register/options', { method: 'POST' });
  if (!o.ok) throw err(o, 'Could not start sign-up');
  const cred = await navigator.credentials.create({ publicKey: creationOptions(withCreateHints(o.data)) });
  const v = await api('/api/auth/register/verify', { method: 'POST', body: credJSON(cred) });
  if (!v.ok) throw err(v, 'Could not create the account');
  set({ signedIn: true, handle: v.data.handle, syncedAt: null, dirty: true });
  syncPasswordManager(v.data);
  await push({ force: true });
  return v.data.handle;
}

// Returns 'pulled' | 'pushed' | 'conflict'.
export async function signIn() {
  const o = await api('/api/auth/login/options', { method: 'POST' });
  if (!o.ok) throw err(o, 'Could not start sign-in');
  const cred = await navigator.credentials.get({ publicKey: requestOptions(withGetHints(o.data)) });
  const v = await api('/api/auth/login/verify', { method: 'POST', body: credJSON(cred) });
  // A passkey for a deleted account: tell the password manager so it stops offering it.
  if (v.status === 404 && v.data?.unknownCredential) signalUnknown(o.data.rpId, cred.id);
  if (!v.ok) throw err(v, 'Could not sign in');
  set({ signedIn: true, handle: v.data.handle, syncedAt: null });
  syncPasswordManager(v.data);
  const server = v.data.board;
  const local = deps.store.get();
  if (!server) { set({ dirty: true }); await push({ force: true }); return 'pushed'; }
  if (!local.onboarded || same(local, server.data)) { apply(server); return 'pulled'; }
  deps.onConflict(server, 'signin');
  return 'conflict';
}

// Roll a new callsign.
export async function rollName() {
  const r = await api('/api/account/name', { method: 'POST' });
  if (!r.ok) throw err(r, 'Could not change your name');
  set({ handle: r.data.handle });
  syncPasswordManager(r.data);
  return r.data.handle;
}

export async function signOut() {
  await api('/api/auth/logout', { method: 'POST' }).catch(() => {});
  set({ signedIn: false, handle: null, syncedAt: null, dirty: false, lastSync: null });
}

export async function deleteAccount() {
  const r = await api('/api/account', { method: 'DELETE' });
  if (!r.ok) throw err(r, 'Could not delete the account');
  (r.data.credentialIds || []).forEach((id) => signalUnknown(r.data.rpId, id));
  set({ signedIn: false, handle: null, syncedAt: null, dirty: false, lastSync: null });
}

// Resolve a conflict: 'account' takes the server board, 'device' overwrites it with this one.
export async function resolve(choice, server) {
  if (choice === 'account') apply(server);
  else { set({ dirty: true }); await push({ force: true }); }
}

// ---- sync ----
const strip = (s) => JSON.stringify({ ...s, log: undefined, timer: undefined });
const same = (a, b) => strip(a) === strip(b);

function apply(server) {
  applying = true;
  try { deps.store.replace(server.data); } finally { applying = false; }
  set({ syncedAt: server.updatedAt, dirty: false, lastSync: Date.now() });
}

export async function push({ force = false } = {}) {
  clearTimeout(timer);
  if (!acct.signedIn || !navigator.onLine) return;
  const r = await api('/api/board', { method: 'PUT', body: { data: deps.store.get(), base: acct.syncedAt, force } }).catch(() => null);
  if (!r) return; // offline: stays dirty, retried later
  if (r.ok) return set({ syncedAt: r.data.updatedAt, dirty: false, lastSync: Date.now() });
  if (r.status === 401) return set({ signedIn: false, handle: null });
  if (r.status === 409) deps.onConflict(r.data, 'sync');
}

function schedule() {
  if (applying || !acct.signedIn) return;
  if (!acct.dirty) set({ dirty: true });
  clearTimeout(timer);
  timer = setTimeout(push, 2000);
}

// On open / return: if the server has a newer board, take it (or ask if we also changed things).
export async function pull() {
  if (!navigator.onLine) return;
  const me = await api('/api/me').catch(() => null);
  if (!me?.ok) return;
  if (!me.data.signedIn) { if (acct.signedIn) set({ signedIn: false, handle: null }); return; }
  if (!acct.signedIn || acct.handle !== me.data.handle) set({ signedIn: true, handle: me.data.handle });
  if (me.data.boardUpdatedAt && me.data.boardUpdatedAt !== acct.syncedAt) {
    const b = await api('/api/board');
    if (!b.ok || !b.data.data) return;
    if (acct.dirty && !same(deps.store.get(), b.data.data)) return deps.onConflict(b.data, 'sync');
    apply(b.data);
  } else if (acct.dirty) {
    await push();
  }
}

export function init(d) {
  deps = d;
  try { acct = { ...acct, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* ignore */ }
  deps.store.subscribe(schedule);
  addEventListener('online', () => pull());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') pull();
    else if (acct.dirty) push();
  });
  pull();
}
