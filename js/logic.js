// Pure derivations over (state, data). No DOM, no storage: unit-testable in node.

export const MOODS = [
  { id: 'stealth', label: 'Low-Risk Stealth' },
  { id: 'balanced', label: 'Balanced Opportunist' },
  { id: 'heat', label: 'High-Heat Jobs' },
  { id: 'story', label: 'Story Progression' },
  { id: 'sandbox', label: 'Free-Roam Sandbox' },
];
export const LOCATIONS = { person: 'On Person', trunk: 'Car Trunk', locker: 'Safehouse Locker', garage: 'Garage Bay' };
export const SLOTS = [
  { id: 'light', label: 'Light' },
  { id: 'main', label: 'Main' },
  { id: 'special', label: 'Special' },
  { id: 'backup', label: 'Backup' },
];
export const BUCKETS = { anchor: 'Chapter anchors', checkpoint: 'Pre-mission checkpoints', fork: 'Sandbox forks' };

// ---------- formatting ----------
export const money = (n) => '$' + Math.round(n || 0).toLocaleString('en-US');
// Payout text that never invents numbers: "$1,000–5,000", "up to $205,000", or "Varies".
export function payoutText(m) {
  const [lo, hi] = m.payout || [null, null];
  if (lo != null && hi != null) return lo === hi ? money(lo) : `${money(lo)}–${money(hi).slice(1)}`;
  if (hi != null) return `up to ${money(hi)}`;
  if (lo != null) return `${money(lo)}+`;
  return 'Varies';
}
export const pad = (n) => String(n).padStart(2, '0');
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function ago(ts, now = Date.now()) {
  if (!ts) return 'never';
  const m = Math.round((now - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

// ---------- spoiler firewall ----------
// Every catalog/playbook/rule query goes through here. unlock = missions completed.
// Visible from `unlock` missions done until (not including) `expires`, when a row has one.
export const unlocked = (items, progress) => (items || []).filter((i) => (i.unlock ?? 0) <= progress && (i.expires == null || progress < i.expires));
export const catalogItem = (D, id, progress) => unlocked(D.catalog, progress).find((c) => c.id === id) || null;

export const nextMission = (D, p) => D.missions[p] || null;
export const storyDone = (D, p) => p >= D.missions.length;
export function chapterFor(D, p) {
  const m = D.missions[Math.min(p, D.missions.length - 1)];
  return D.chapters.find((c) => c.id === m.chapter);
}
// 1-based index of mission p+1 inside its chapter (the mission you're "on").
export function missionInChapter(D, p) {
  const idx = Math.min(p, D.missions.length - 1);
  const ch = D.missions[idx].chapter;
  return D.missions.slice(0, idx + 1).filter((m) => m.chapter === ch).length;
}
// Onboarding locator helpers. Callers must never render a chapter's length or
// a mission title the player hasn't confirmed reaching.
export const maxChapter = (D) => Math.max(...D.missions.map((m) => m.chapter));
export const minChapter = (D) => Math.min(...D.missions.map((m) => m.chapter));
export const chapterStart = (D, ch) => D.missions.findIndex((m) => m.chapter === ch);
export const chapterLen = (D, ch) => D.missions.filter((m) => m.chapter === ch).length;
export const chapterHasTitles = (D, ch) => D.missions.filter((m) => m.chapter === ch).every((m) => m.title);
// k = missions finished inside chapter ch → global progress (clamped; k past the end = next chapter's start).
export const locate = (D, ch, k) => chapterStart(D, ch) + Math.min(k, chapterLen(D, ch));
export const chapterName = (D, id) => D.chapters.find((c) => c.id === id)?.name || `Chapter ${id}`;
export const gateLabel =(D, p) => `CH ${chapterFor(D, p).id} · M ${pad(missionInChapter(D, p))}`;
// Radar looks exactly one mission ahead and never further.
export const cutoffImminent = (D, p) => !!nextMission(D, p)?.ponr;
export const cutoffNote = (D, p) => (cutoffImminent(D, p) && nextMission(D, p).ponr_note) || '';

// ---------- board gauges ----------
export function exposure(s, D) {
  const limit = D.meta.pocket_limit ?? 5000;
  const prot = s.cash.bank;
  const exp = s.cash.pocket + s.cash.stash;
  const cap = D.meta.pocket_cap ?? limit * 4;
  const level = exp >= cap ? 'crit' : exp > limit ? 'warn' : 'ok';
  return { prot, exp, total: prot + exp, level, limit };
}

export function hygiene(s, D) {
  const { runs, missions } = s.hygiene;
  const score = runs + missions * 2;
  let level = score === 0 ? 'ok' : score <= 2 ? 'warn' : 'crit';
  if (score > 0 && cutoffImminent(D, s.progress)) level = 'crit';
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const since = [missions && plural(missions, 'mission'), runs && plural(runs, 'run')].filter(Boolean).join(', ');
  const label = score === 0 ? (s.hygiene.lastSaveAt ? 'Anchored' : 'No save yet') : `${since} since save`;
  return { level: s.hygiene.lastSaveAt || score ? level : 'warn', label, score };
}

// ---------- ownership & playbooks ----------
export const owns = (s, ref) => s.inventory.some((i) => i.ref === ref);
export function has(s, req) {
  const [k, v] = req.split(':');
  if (k === 'slot') return s.inventory.some((i) => i.kind === 'gear' && i.slot === v);
  if (k === 'kind') return s.inventory.some((i) => i.kind === v);
  return owns(s, req);
}
export function reqLabel(D, req, p) {
  const [k, v] = req.split(':');
  if (k === 'slot') return `${v} gear`;
  if (k === 'kind') return `a ${v}`;
  return catalogItem(D, req, p)?.name || '[locked gear]';
}

// Every money-making method unlocked at the current progress, mood-agnostic.
export function earnMethods(s, D) {
  return unlocked(D.playbooks, s.progress).map((pb) => {
    const missing = (pb.requires || []).filter((r) => !has(s, r));
    const gaps = (pb.recommends || []).filter((id) => catalogItem(D, id, s.progress) && !owns(s, id));
    // Payout/minutes may be unknown (null) for community data: no fake numbers.
    const [lo, hi] = pb.payout || [null, null];
    const mid = lo != null && hi != null ? Math.round((lo + hi) / 2) : hi ?? lo ?? 0;
    const rate = mid && pb.minutes ? mid / pb.minutes : 0;
    return {
      ...pb, category: pb.category || 'Other', missable: !!pb.missable, missing, gaps, ready: !missing.length, mid,
      rate, perHour: rate ? Math.round(rate * 60) : null,
      tried: s.tried?.[pb.id] || 0, fitsMood: pb.moods.includes(s.mood),
    };
  });
}

// Known $/hr first, then by best known payout, unknowns last.
const byPay = (a, b) => (b.perHour ?? -1) - (a.perHour ?? -1) || (b.mid || 0) - (a.mid || 0);

export const EARN_SORTS = {
  type: (a, b) => a.category.localeCompare(b.category) || byPay(a, b),
  pay: (a, b) => b.ready - a.ready || byPay(a, b),
  heat: (a, b) => a.heat - b.heat || byPay(a, b),
};

// Ids unlocked but not yet seen on the Earn tab (drives the "New" badge + dock dot).
export const unseenEarn = (s, D) => unlocked(D.playbooks, s.progress).map((p) => p.id).filter((id) => !(s.seenEarn || []).includes(id));

export function rankPlaybooks(s, D) {
  return earnMethods(s, D)
    .filter((pb) => pb.fitsMood)
    .sort((a, b) => b.ready - a.ready || b.missable - a.missable || b.rate - a.rate || b.mid - a.mid);
}

export function kit(s) {
  const gear = s.inventory.filter((i) => i.kind === 'gear');
  const picks = SLOTS.map((sl) => ({
    ...sl,
    item: gear.filter((w) => w.slot === sl.id).sort((a, b) => (b.tier || 0) - (a.tier || 0))[0] || null,
  }));
  const vehicle = s.inventory
    .filter((i) => i.kind === 'vehicle')
    .sort((a, b) => (a.status === 'hot') - (b.status === 'hot') || (b.tier || 0) - (a.tier || 0))[0] || null;
  return { picks, vehicle, tools: s.inventory.filter((i) => i.kind === 'tool') };
}

export function preflight(s, D) {
  const ex = exposure(s, D);
  const specialStored = s.inventory.filter((i) => i.kind === 'gear' && i.slot === 'special' && i.location === 'locker');
  return [
    { id: 'supplies', label: 'Supplies stocked', ok: s.supplies === 'ready', fix: 'restock', fixLabel: 'Restocked' },
    { id: 'special', label: 'Special gear out of storage', ok: !specialStored.length, detail: specialStored.map((i) => i.name).join(', '), fix: 'moveSpecial', fixLabel: 'Moved to trunk' },
    { id: 'cash', label: 'Pocket cash banked', ok: ex.exp <= ex.limit, detail: ex.exp ? `${money(ex.exp)} exposed` : '', fix: 'depositAll', fixLabel: 'Deposited' },
    { id: 'save', label: 'Anchor save dropped', ok: hygiene(s, D).level === 'ok', detail: s.hygiene.lastSlot ? `Last: slot ${pad(s.hygiene.lastSlot)}, ${ago(s.hygiene.lastSaveAt)}` : '', fix: 'gotoVault', fixLabel: 'Open vault' },
  ];
}

// Vehicles sharing a bay = storing one overwrites the other.
export function bayConflicts(s) {
  const byBay = {};
  s.inventory.filter((i) => i.kind === 'vehicle' && i.bay).forEach((v) => (byBay[v.bay] ||= []).push(v));
  return Object.entries(byBay).filter(([, vs]) => vs.length > 1).map(([bay, vs]) => ({ bay, names: vs.map((v) => v.name) }));
}

// ---------- what-if ----------
export function simulate(s, D) {
  const p = s.progress;
  const items = s.wishlist.map((id) => catalogItem(D, id, p)).filter(Boolean);
  const picked = items.filter((i) => s.simPicks.includes(i.id));
  const cost = picked.reduce((t, i) => t + i.price, 0);
  const liquid = s.cash.bank + s.cash.pocket + s.cash.stash;
  const bankAfter = s.cash.bank - cost;
  const shortfall = Math.max(0, cost - liquid);
  const warnings = unlocked(D.rules, p)
    .filter((r) => r.type === 'min_bank' && s.cash.bank >= r.amount && bankAfter < r.amount)
    .map((r) => `Drops below ${money(r.amount)}: ${r.label}`);
  const wishTotal = items.reduce((t, i) => t + i.price, 0);
  return { items, picked, cost, liquid, bankAfter, shortfall, warnings, wishShortfall: Math.max(0, wishTotal - liquid), wishTotal };
}

export function fundingRoutes(s, D, shortfall) {
  if (shortfall <= 0) return [];
  return rankPlaybooks(s, D)
    .filter((p) => p.ready && p.mid > 0)
    .sort((a, b) => b.missable - a.missable || b.rate - a.rate || b.mid - a.mid)
    .slice(0, 3)
    .map((p) => ({ ...p, runs: Math.ceil(shortfall / p.mid) }));
}

// Pay from bank first, then pocket, then stash.
export function pay(cash, amount) {
  let left = amount;
  for (const k of ['bank', 'pocket', 'stash']) {
    const take = Math.min(cash[k], left);
    cash[k] -= take;
    left -= take;
  }
  return left; // >0 means unaffordable
}

// Suggest the slot to overwrite next in a bucket: first empty, else oldest.
export function suggestSlot(s, bucket) {
  const inB = s.saves.filter((x) => x.bucket === bucket);
  return inB.find((x) => !x.stamp) || [...inB].sort((a, b) => a.stamp.at - b.stamp.at)[0] || null;
}
