// Anonymous usage stats. Counts and timings are kept in memory for the session and sent as one
// batch when the app goes to the background. No ids, no cookies, nothing about the player's board
// except the chapter they're in. Off if the user opts out or the browser sends DNT / GPC.
import { VERSION } from './version.js';

const PREF = 'checksix.telemetry';
let events = {};
let perf = {};
let ctx = { chapter: 0 };

const browserSaysNo = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
export const blockedByBrowser = browserSaysNo;
export function enabled() {
  if (browserSaysNo()) return false;
  try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; }
}
export function setEnabled(on) {
  try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch { /* private mode */ }
  if (!on) { events = {}; perf = {}; }
}

export const setContext = (c) => { ctx = { ...ctx, ...c }; };
export function count(name) {
  if (!enabled()) return;
  events[name] = (events[name] || 0) + 1;
}
export function time(name, ms) {
  if (!enabled() || !Number.isFinite(ms)) return;
  (perf[name] ||= []).length < 30 && perf[name].push(Math.round(ms));
}

const mode = () => (matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'installed' : 'browser');

export function flush() {
  if (!enabled() || (!Object.keys(events).length && !Object.keys(perf).length)) return;
  const body = JSON.stringify({ v: VERSION, chapter: ctx.chapter, mode: mode(), events, perf });
  events = {}; perf = {};
  try {
    if (!navigator.sendBeacon?.('/api/events', new Blob([body], { type: 'application/json' }))) {
      fetch('/api/events', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
    }
  } catch { /* never let stats break the app */ }
}

export function start() {
  count('session');
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
  addEventListener('pagehide', flush);
}
