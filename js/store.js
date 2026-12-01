// Single JSON blob in localStorage. Everything else derives from it.
const KEY = 'checksix.state.v1';
const LEGACY_KEYS = ['lfo.state.v1']; // pre-rename builds
const BUCKETS = (i) => (i < 3 ? 'anchor' : i < 11 ? 'checkpoint' : 'fork');

export const defaults = () => ({
  v: 1,
  onboarded: false,
  progress: 0,             // story missions completed
  mood: 'balanced',
  cash: { bank: 0, pocket: 0, stash: 0 },
  supplies: 'ready',        // 'ready' | 'refill'
  inventory: [],            // {uid, ref, kind, slot, name, tier, location, status, bay}
  wishlist: [],             // catalog ids
  simPicks: [],             // catalog ids toggled on in Simulate
  tried: {},                // playbook id → times completed
  seenEarn: [],             // playbook ids already shown on the Earn tab
  ticked: [],               // missable ids the player has dealt with
  runs: {},                 // playbook id → [{min, cash, at}] from the run timer
  timer: null,              // {id, name, start} while a run is being timed
  saves: Array.from({ length: 15 }, (_, i) => ({ slot: i + 1, bucket: BUCKETS(i), stamp: null })),
  hygiene: { runs: 0, missions: 0, lastSaveAt: null, lastSlot: null },
  log: [],
});

let state = defaults();
const subs = new Set();

function merge(obj) {
  const d = defaults();
  return { ...d, ...obj, cash: { ...d.cash, ...obj.cash }, hygiene: { ...d.hygiene, ...obj.hygiene } };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
    if (raw) state = merge(JSON.parse(raw));
  } catch (e) {
    console.warn('state load failed, starting fresh', e);
  }
  return state;
}

export const get = () => state;
export const subscribe = (fn) => subs.add(fn);
export const snapshot = () => JSON.stringify(state);

function commit() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('persist failed', e); }
  subs.forEach((fn) => fn(state));
}

export function update(fn, logMsg) {
  fn(state);
  if (logMsg) state.log = [{ at: Date.now(), msg: logMsg }, ...state.log].slice(0, 40);
  commit();
}

// Persist without re-rendering (bookkeeping the current screen shouldn't react to).
export function quiet(fn) {
  fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('persist failed', e); }
}

export function replace(obj) {
  state = merge(typeof obj === 'string' ? JSON.parse(obj) : obj);
  commit();
}

export function importJSON(text) {
  const obj = JSON.parse(text);
  if (!obj || obj.v !== 1 || !Array.isArray(obj.saves)) throw new Error('Not a Check Six v1 export');
  replace(obj);
}

export const reset = () => replace(defaults());
