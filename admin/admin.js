// Check Six admin console. Plain JS, no build. Every call goes to /api/admin/*, which checks the
// passkey session against ADMIN_USER_IDS on the server; this page itself holds nothing secret.
import { requestOptions, credJSON } from '../js/passkey.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => Number(n || 0).toLocaleString();
const when = (ms) => (ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const VIEWS = { overview, usage, feedback, users, maintenance };

async function api(path, opts = {}) {
  const res = await fetch(`/api/admin/${path}`, { credentials: 'same-origin', headers: opts.body ? { 'content-type': 'application/json' } : {}, ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status, data });
  return data;
}

function flash(msg, kind = 'ok') {
  const f = $('flash');
  f.className = `flash ${kind}`; f.textContent = msg; f.hidden = !msg;
}
const show = (title, html) => { $('title').textContent = title; $('body').innerHTML = html; };
const table = (rows, cols) => (rows.length
  ? `<div class="table-wrap"><table><thead><tr>${cols.map(([, h, n]) => `<th${n ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((r) => `<tr>${cols.map(([k, , n, f]) => `<td${n ? ' class="num"' : ''}>${f ? f(r[k], r) : esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : '<p class="dim">Nothing yet.</p>');
const bars = (rows, key) => {
  const max = Math.max(1, ...rows.map((r) => r[key] || 0));
  return (v) => `${num(v)} <span class="bar" style="width:${Math.round((v / max) * 120)}px"></span>`;
};

// ---- views ----
async function overview() {
  const o = await api('overview');
  $('fb-badge').textContent = o.feedbackNew || '';
  show('Overview', `
    <div class="stats">
      <div class="stat"><b>${num(o.users)}</b><span>accounts</span></div>
      <div class="stat"><b>${num(o.newUsers7)}</b><span>new this week</span></div>
      <div class="stat"><b>${num(o.boards)}</b><span>saved boards</span></div>
      <div class="stat"><b>${num(o.activeBoards7)}</b><span>boards saved this week</span></div>
      <div class="stat"><b>${num(o.appSessions7)}</b><span>app sessions this week (anonymous)</span></div>
      <div class="stat"><b>${num(o.feedbackNew)}</b><span>new feedback</span></div>
    </div>
    <h2 class="section">Sign-ups, last 30 days</h2>
    ${table(o.signups, [['day', 'Day'], ['n', 'Accounts', true, bars(o.signups, 'n')]])}
    <p class="dim">Signed in as ${esc(o.me)}. ${num(o.activeSessions)} active sessions; ${num(o.newUsers30)} accounts in 30 days; ${num(o.feedbackTotal)} feedback total.</p>`);
}

async function usage() {
  const days = Number(new URLSearchParams(location.hash.split('?')[1]).get('days')) || 14;
  const u = await api(`usage?days=${days}`);
  const pick = [7, 14, 30, 90].map((d) => `<a class="btn small${d === days ? ' default' : ''}" href="#usage?days=${d}">${d} days</a>`).join(' ');
  show('Usage', `
    <div class="toolbar">${pick}<span class="dim">Anonymous daily totals. No ids, no IPs.</span></div>
    <h2 class="section">Sessions by day</h2>${table(u.byDay, [['day', 'Day'], ['sessions', 'Sessions', true, bars(u.byDay, 'sessions')], ['installed', 'Installed app', true, num]])}
    <h2 class="section">Where players are</h2>${table(u.byChapter, [['chapter', 'Chapter', false, (c) => (c ? `Chapter ${c}` : 'Not set up')], ['sessions', 'Sessions', true, bars(u.byChapter, 'sessions')]])}
    <h2 class="section">Tabs</h2>${table(u.tabs, [['tab', 'Tab'], ['views', 'Views', true, bars(u.tabs, 'views')]])}
    <h2 class="section">Features and actions</h2>${table(u.features, [['name', 'Event', false, (n) => `<code>${esc(n)}</code>`], ['n', 'Count', true, bars(u.features, 'n')]])}
    <h2 class="section">Performance</h2>${table(u.perf, [['name', 'Metric'], ['version', 'Version'], ['n', 'Samples', true, num], ['avg_ms', 'Avg ms', true, num], ['max_ms', 'Max ms', true, num], ['pct_under_300ms', '% < 300 ms', true], ['over_3s', '> 3 s', true, num]])}
    <h2 class="section">Versions</h2>${table(u.versions, [['version', 'Version'], ['sessions', 'Sessions', true, num]])}`);
}

async function feedback() {
  const status = new URLSearchParams(location.hash.split('?')[1]).get('status') || 'open';
  const f = await api(`feedback?status=${status}`);
  const tabs = [['open', 'Open'], ['new', 'New'], ['done', 'Done'], ['all', 'All']]
    .map(([k, l]) => `<a class="btn small${k === status ? ' default' : ''}" href="#feedback?status=${k}">${l}</a>`).join(' ');
  show('Feedback', `<div class="toolbar">${tabs}<span class="dim">${f.items.length} shown</span></div>
    ${f.items.length ? `<ul class="list">${f.items.map((x) => `
      <li><div>
        <p><span class="tag ${x.status === 'new' ? 'new' : ''}">${esc(x.status)}</span> <b>${esc(x.kind)}</b> · ${esc(x.handle)} · ${x.chapter ? `Ch ${x.chapter}` : 'not set up'} · ${when(x.created_at)} <span class="dim">${esc(x.version || '')}</span></p>
        <p class="msg" style="white-space:pre-wrap;margin:6px 0">${esc(x.message)}</p>
        <form class="inline" data-note="${x.id}"><input name="note" value="${esc(x.note || '')}" placeholder="Private note" aria-label="Note"><button class="small">Save note</button></form>
      </div>
      <div class="actions">
        ${x.status !== 'read' ? `<button class="small" data-fb="${x.id}" data-status="read">Mark read</button>` : ''}
        ${x.status !== 'done' ? `<button class="small default" data-fb="${x.id}" data-status="done">Done</button>` : `<button class="small" data-fb="${x.id}" data-status="new">Reopen</button>`}
        <button class="small" data-fbdel="${x.id}">Delete</button>
      </div></li>`).join('')}</ul>` : '<div class="empty"><h1>Inbox zero</h1><p>Feedback from signed-in players lands here.</p></div>'}`);
}

async function users() {
  const q = new URLSearchParams(location.hash.split('?')[1]).get('q') || '';
  const u = await api(`users${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  show('Users', `<form class="inline" id="usearch"><input name="q" value="${esc(q)}" placeholder="Search by account code, e.g. K7QP" aria-label="Search"><button>Search</button></form>
    <p class="dim">Accounts are anonymous: a code, dates and counts. Board contents aren't shown.</p>
    ${table(u.items, [['handle', 'Code'], ['created_at', 'Created', false, when], ['last_sign_in', 'Last sign-in', false, when], ['board_updated', 'Board saved', false, when],
      ['board_bytes', 'Board size', true, (b) => (b ? `${(b / 1024).toFixed(1)} KB` : '—')], ['passkeys', 'Passkeys', true], ['feedback', 'Feedback', true],
      ['id', '', false, (id, r) => `<button class="small" data-udel="${esc(id)}" data-handle="${esc(r.handle)}">Delete…</button>`]])}`);
}

async function maintenance() {
  const m = await api('maintenance');
  show('Maintenance', `
    <div class="panel"><h2>Game data</h2><p>Live data version: <b>${esc(m.dataVersion || 'unknown')}</b>. Update it with <code>npm run data:push</code>; no deploy needed.</p></div>
    <div class="panel"><h2>Expired rows</h2>
      <p>${num(m.expired.sessions)} sessions, ${num(m.expired.challenges)} sign-in challenges, ${num(m.expired.throttle)} rate-limit keys.</p>
      <div class="actions"><button class="default" data-act="prune">Prune expired</button></div></div>
    <div class="panel"><h2>Analytics storage</h2><p>${num(m.rows.usage)} usage rows, ${num(m.rows.perf)} timing rows. Totals older than about 13 months are dropped automatically.</p></div>
    <div class="panel"><h2>Admins</h2><p>Admins are the account ids in the <code>ADMIN_USER_IDS</code> secret on the Pages project.</p></div>`);
}

// ---- sign-in / not-admin ----
function signedOut() {
  show('Sign in', `<div class="empty"><h1>Check Six admin</h1><p>Sign in with the passkey for your Check Six account.</p>
    <p><button class="default" data-act="signin">Sign in with a passkey</button></p></div>`);
}
function notAdmin(d) {
  show('Not an admin', `<div class="panel"><h2>Signed in as ${esc(d.handle || 'an account')}</h2>
    <p>This account isn't an admin. To make it one, add its id to the <code>ADMIN_USER_IDS</code> secret:</p>
    <p><code>${esc(d.userId)}</code></p>
    <p class="dim">wrangler pages secret put ADMIN_USER_IDS --project-name check-six, then redeploy.</p>
    <div class="actions"><button data-act="signout">Sign out</button></div></div>`);
}

async function route() {
  flash('');
  const name = (location.hash.slice(1).split('?')[0] || 'overview');
  document.querySelectorAll('[data-view]').forEach((a) => a.classList.toggle('checked', a.getAttribute('href') === `#${name}`));
  try {
    await (VIEWS[name] || overview)();
  } catch (e) {
    if (e.status === 401) return signedOut();
    if (e.status === 403 && e.data?.userId) return notAdmin(e.data);
    show('Error', `<p class="flash err">${esc(e.message)}</p>`);
  }
}

async function signIn() {
  try {
    const o = await fetch('/api/auth/login/options', { method: 'POST', credentials: 'same-origin' }).then((r) => r.json());
    const cred = await navigator.credentials.get({ publicKey: requestOptions(o) });
    const r = await fetch('/api/auth/login/verify', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(credJSON(cred)) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Sign-in failed');
    route();
  } catch (e) {
    flash(e.name === 'NotAllowedError' ? 'Sign-in cancelled.' : e.message, 'err');
  }
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act], [data-fb], [data-fbdel], [data-udel]');
  if (!t) return;
  e.preventDefault();
  try {
    if (t.dataset.act === 'signin') return signIn();
    if (t.dataset.act === 'signout') { await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }); return signedOut(); }
    if (t.dataset.act === 'prune') { const r = await api('maintenance', { method: 'POST' }); await route(); return flash(`Pruned ${r.deleted} rows.`); }
    if (t.dataset.fb) { await api('feedback', { method: 'PATCH', body: { id: +t.dataset.fb, status: t.dataset.status } }); return route(); }
    if (t.dataset.fbdel && confirm('Delete this feedback?')) { await api(`feedback?id=${t.dataset.fbdel}`, { method: 'DELETE' }); return route(); }
    if (t.dataset.udel && confirm(`Delete account ${t.dataset.handle}, its board and its feedback? This can't be undone.`)) {
      await api(`users?id=${encodeURIComponent(t.dataset.udel)}`, { method: 'DELETE' }); await route(); return flash(`Deleted ${t.dataset.handle}.`);
    }
  } catch (err) { flash(err.message, 'err'); }
});
document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'usearch') { location.hash = `users?q=${encodeURIComponent(f.q.value.trim())}`; return; }
  if (f.dataset.note) {
    try { await api('feedback', { method: 'PATCH', body: { id: +f.dataset.note, note: f.note.value } }); flash('Note saved.'); } catch (err) { flash(err.message, 'err'); }
  }
});
addEventListener('hashchange', route);
route();
