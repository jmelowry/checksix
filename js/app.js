import * as store from './store.js';
import { pay, simulate, catalogItem, rankPlaybooks, money, pad, storyDone, gateLabel } from './logic.js';
import { openSheet, closeSheet, toast } from './ui.js';
import { header } from './views/header.js';
import { ops } from './views/ops.js';
import { locker } from './views/locker.js';
import { vault } from './views/vault.js';
import { sheets } from './views/sheets.js';
import { encodeCard, decodeCard } from './savecard.js';

let D;
const ui = { tab: 'ops', lockerView: 'inventory' };
const env = { canInstall: false, persisted: false, installEvt: null };
const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);

function render() {
  const s = store.get();
  $('hdr').innerHTML = header(s, D);
  $('main').innerHTML = ui.tab === 'locker' ? locker(s, D, ui.lockerView) : ui.tab === 'vault' ? vault(s, D) : ops(s, D);
  document.querySelectorAll('#tabbar button').forEach((b) => b.classList.toggle('on', b.dataset.arg === ui.tab));
}

// Run a mutation with a one-tap undo toast.
function withUndo(msg, fn, logMsg) {
  const before = store.snapshot();
  store.update(fn, logMsg);
  toast(msg, { label: 'Undo', run: () => store.replace(before) });
}

function stampSlot(s, n, tag, bucket) {
  const x = s.saves[n - 1];
  if (bucket) x.bucket = bucket;
  x.stamp = { at: Date.now(), progress: s.progress, bank: s.cash.bank, exposed: s.cash.pocket + s.cash.stash, tag: tag || '' };
  s.hygiene = { runs: 0, missions: 0, lastSaveAt: Date.now(), lastSlot: n };
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const stampName = (ext) => `field-ops-${new Date().toISOString().slice(0, 10)}.${ext}`;

const actions = {
  tab: (t) => { ui.tab = t; closeSheet(); render(); window.scrollTo(0, 0); },
  lockerView: (v) => { ui.lockerView = v; render(); },
  sheet: (arg) => {
    const [name, n] = arg.split(':');
    openSheet(sheets[name](store.get(), D, n && +n, env));
  },
  closeSheet,

  progress: (d) => {
    const s = store.get();
    const delta = +d;
    const p = Math.max(0, Math.min(D.missions.length, s.progress + delta));
    if (p === s.progress) return;
    withUndo(delta > 0 ? 'Mission complete' : 'Progress rolled back', (st) => {
      st.progress = p;
      if (delta > 0) st.hygiene.missions += 1;
    }, delta > 0 ? `Finished a story mission → ${storyDone(D, p) ? 'story complete' : gateLabel(D, p)}` : 'Rolled progress back one mission');
  },
  mood: (m) => store.update((s) => { s.mood = m; }),

  completeRun: (id) => {
    const pb = rankPlaybooks(store.get(), D).find((p) => p.id === id);
    if (!pb) return;
    withUndo(`+${money(pb.mid)} to pocket · armor needs refill`, (s) => {
      s.cash.pocket += pb.mid;
      s.armor = 'refill';
      s.hygiene.runs += 1;
    }, `Ran ${pb.name} (+${money(pb.mid)} est.)`);
  },
  wish: (id) => store.update((s) => {
    s.wishlist = s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id];
    s.simPicks = s.simPicks.filter((x) => s.wishlist.includes(x));
  }),

  restock: () => store.update((s) => { s.armor = 'ready'; s.meds = 'ready'; }, 'Restocked armor & meds'),
  moveHeavy: () => store.update((s) => {
    s.inventory.filter((i) => i.slot === 'heavy' && i.location === 'locker').forEach((i) => { i.location = 'trunk'; });
  }, 'Moved heavy weapons to trunk'),
  depositAll: () => {
    const s = store.get();
    const amt = s.cash.pocket + s.cash.stash;
    withUndo(`Banked ${money(amt)}`, (st) => { st.cash.bank += amt; st.cash.pocket = 0; st.cash.stash = 0; }, `Banked ${money(amt)}`);
  },
  gotoVault: () => actions.tab('vault'),

  removeItem: (id) => {
    const it = store.get().inventory.find((i) => i.uid === id);
    withUndo(`Removed ${it.name}`, (s) => { s.inventory = s.inventory.filter((i) => i.uid !== id); });
  },
  commitPurchase: () => {
    const s = store.get();
    const r = simulate(s, D);
    withUndo(`Bought ${r.picked.length} item(s) for ${money(r.cost)}`, (st) => {
      pay(st.cash, r.cost);
      r.picked.forEach((c) => st.inventory.push({
        uid: uid(), ref: c.id, kind: c.kind, slot: c.slot, name: c.name, tier: c.tier,
        location: c.kind === 'vehicle' ? 'garage' : 'locker', status: 'registered', bay: '',
      }));
      const bought = new Set(r.picked.map((c) => c.id));
      st.wishlist = st.wishlist.filter((x) => !bought.has(x));
      st.simPicks = [];
    }, `Bought ${r.picked.map((c) => c.name).join(', ')}`);
  },

  clearSlot: (n) => { closeSheet(); withUndo(`Cleared slot ${pad(n)}`, (s) => { s.saves[n - 1].stamp = null; }); },

  exportCard: async () => {
    try {
      const blob = await encodeCard(store.get(), D);
      const file = new File([blob], stampName('png'), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Field Ops save card' });
      } else {
        download(blob, file.name);
      }
    } catch (e) {
      if (e.name !== 'AbortError') toast(`Export failed: ${e.message}`);
    }
  },
  exportJSON: () => download(new Blob([store.snapshot()], { type: 'application/json' }), stampName('json')),
  install: async () => { env.installEvt?.prompt(); closeSheet(); },
  reset: () => {
    if (!confirm('Wipe the whole board on this device? Export a save card first if unsure.')) return;
    closeSheet();
    store.reset();
  },
};

const forms = {
  setCash: (f) => store.update((s) => { s.cash = { bank: +f.bank || 0, pocket: +f.pocket || 0, stash: +f.stash || 0 }; }, 'Updated cash'),
  addItem: (f) => {
    const c = f.ref ? catalogItem(D, f.ref, store.get().progress) : null;
    const [kind, slot] = (f.kind || 'tool').split(':');
    const name = c ? c.name : f.name.trim();
    if (!name) return toast('Pick a catalog item or type a name');
    store.update((s) => s.inventory.push({
      uid: uid(), ref: c?.id || null, kind: c?.kind || kind, slot: c ? c.slot : slot, name, tier: c?.tier || 1,
      location: f.location, status: 'registered', bay: '',
    }), `Tracking ${name}`);
    toast(`Added ${name}`);
  },
  stamp: (f) => {
    const n = +f.slot;
    store.update((s) => stampSlot(s, n, f.tag, f.bucket), `Saved to slot ${pad(n)}${f.tag ? ` · ${f.tag}` : ''}`);
    toast(`Slot ${pad(n)} stamped`);
  },
  ritual: (f) => {
    const adv = +f.advance || 0;
    store.update((s) => {
      s.progress = Math.min(D.missions.length, s.progress + adv);
      s.hygiene.missions += adv;
      s.cash.bank = +f.bank || 0;
      s.cash.pocket = +f.pocket || 0;
      s.cash.stash = 0;
      if (f.slot) stampSlot(s, +f.slot, f.tag || 'End of session');
    }, `Session wrapped${adv ? `, +${adv} mission${adv > 1 ? 's' : ''}` : ''}${f.slot ? `, saved in slot ${pad(f.slot)}` : ''}`);
    toast('Session logged. See you next time.');
  },
};

async function importFile(file) {
  try {
    const obj = file.type.startsWith('image/') ? await decodeCard(file) : JSON.parse(await file.text());
    if (!confirm('Replace this board with the backup?')) return;
    store.importJSON(JSON.stringify(obj));
    closeSheet();
    toast('Board restored');
  } catch (e) {
    toast(`Restore failed: ${e.message}`);
  }
}

function bind() {
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || !actions[b.dataset.act]) return;
    e.preventDefault();
    actions[b.dataset.act](b.dataset.arg);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.uid && el.dataset.field) {
      store.update((s) => { const it = s.inventory.find((i) => i.uid === el.dataset.uid); if (it) it[el.dataset.field] = el.value.trim(); });
    } else if (el.dataset.sim) {
      store.update((s) => { s.simPicks = el.checked ? [...s.simPicks, el.dataset.sim] : s.simPicks.filter((x) => x !== el.dataset.sim); });
    } else if (el.matches('[data-import]') && el.files[0]) {
      importFile(el.files[0]);
    }
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (!forms[f.dataset.submit]) return;
    e.preventDefault();
    closeSheet();
    forms[f.dataset.submit](Object.fromEntries(new FormData(f)));
  });
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); }); // backdrop tap
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); env.installEvt = e; env.canInstall = true; });
}

async function boot() {
  D = await (await fetch('./data/game-data.json')).json();
  store.load();
  store.subscribe(render);
  bind();
  render();
  env.persisted = (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW failed', e));
}

boot().catch((e) => { $('main').innerHTML = `<p class="empty">Failed to start: ${e.message}</p>`; console.error(e); });
