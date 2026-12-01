import * as store from './store.js';
import { earn } from './views/earn.js';
import { pay, simulate, catalogItem, fuzzyFind, normText, earnMethods, unseenEarn, missablesPending, elapsed, esc, money, pad, storyDone, gateLabel, chapterFor, maxChapter, minChapter, chapterLen, locate } from './logic.js';
import { openSheet, closeSheet, toast } from './ui.js';
import { header, tabbar } from './views/header.js';
import { onboarding, newOnboarding, OB_STEPS } from './views/onboarding.js';
import { ops } from './views/ops.js';
import { locker } from './views/locker.js';
import { vault } from './views/vault.js';
import { sheets, addSuggestions, addable } from './views/sheets.js';
import { encodeCard, decodeCard } from './savecard.js';
import * as account from './account.js';
import * as telemetry from './telemetry.js';
import { VERSION } from './version.js';

let D;
const ui = { tab: 'ops', lockerView: 'inventory', ob: null, earnSort: 'type', earnNew: new Set() };
const env = { canInstall: false, persisted: false, installEvt: null };
const $ = (id) => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);

// Live run timers: every [data-elapsed] element shows time since its start timestamp.
function tick() {
  document.querySelectorAll('[data-elapsed]').forEach((el) => { el.textContent = elapsed(Date.now() - +el.dataset.elapsed); });
}
setInterval(tick, 1000);

function render() {
  const t0 = performance.now();
  renderInner();
  telemetry.time('render', performance.now() - t0);
}

function renderInner() {
  const s = store.get();
  telemetry.setContext({ chapter: s.onboarded ? chapterFor(D, s.progress).id : 0 });
  if (!s.onboarded && !ui.ob) ui.ob = newOnboarding(s, D);
  document.body.classList.toggle('ob-mode', !!ui.ob);
  if (ui.ob) {
    $('hdr').innerHTML = '';
    $('main').innerHTML = onboarding(ui.ob, s, D);
    return;
  }
  $('hdr').innerHTML = header(s, D);
  $('main').innerHTML = ui.tab === 'locker' ? locker(s, D, ui.lockerView)
    : ui.tab === 'vault' ? vault(s, D)
      : ui.tab === 'earn' ? earn(s, D, ui.earnSort, ui.earnNew)
        : ops(s, D);
  const t = s.timer;
  $('runpill').hidden = !t;
  document.body.classList.toggle('timing', !!t);
  $('runpill').innerHTML = t ? `<span class="rp-dot"></span><span class="rp-name">${esc(t.name)}</span><b class="num" data-elapsed="${t.start}"></b><button class="chip sm" data-act="stopRun">Stop</button>` : '';
  tick();
  $('tabbar').innerHTML = tabbar(ui.tab, unseenEarn(s, D).length > 0, missablesPending(s, D).some((m) => m.soon));
}

const newItem = (c, location) => ({
  uid: uid(), ref: c.id, kind: c.kind, slot: c.slot, name: c.name, tier: c.tier,
  location: location || (c.kind === 'vehicle' ? 'garage' : 'locker'), status: 'registered', bay: '',
});
const obGo = (fn) => { fn(ui.ob); render(); window.scrollTo(0, 0); };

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
const stampName = (ext) => `checksix-${new Date().toISOString().slice(0, 10)}.${ext}`;

const actions = {
  tab: (t) => {
    if (t === 'earn') {
      // "New" only after the first visit; otherwise a fresh board would badge everything.
      const s = store.get();
      ui.earnNew = new Set(s.seenEarn.length ? unseenEarn(s, D) : []);
      store.quiet((st) => { st.seenEarn = [...new Set([...st.seenEarn, ...unseenEarn(st, D)])]; });
    }
    telemetry.count(`tab:${t}`);
    ui.tab = t; closeSheet(); render(); window.scrollTo(0, 0);
  },
  earnSort: (k) => { telemetry.count(`sort:${k}`); ui.earnSort = k; render(); },
  lockerView: (v) => { telemetry.count(`view:${v}`); ui.lockerView = v; render(); },
  sheet: (arg) => {
    const [name, n] = arg.split(':');
    telemetry.count(`sheet:${name}`);
    openSheet(sheets[name](store.get(), D, n && +n, env));
  },
  closeSheet,
  pickItem: (id) => {
    const f = addForm(); const c = catalogItem(D, id, store.get().progress);
    if (!f || !c) return;
    f.ref.value = c.id; f.q.value = c.name; f.classList.remove('is-custom');
    refreshSugg(f, c.id);
  },
  pickCustom: () => {
    const f = addForm(); if (!f) return;
    f.ref.value = '__custom'; f.classList.add('is-custom');
    refreshSugg(f, '__custom');
  },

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
  mood: (m) => { telemetry.count(`mood:${m}`); store.update((s) => { s.mood = m; }); },

  startRun: (id) => {
    const pb = earnMethods(store.get(), D).find((p) => p.id === id);
    if (!pb || store.get().timer) return;
    store.update((s) => { s.timer = { id, name: pb.name, start: Date.now() }; });
    toast(`Timing ${pb.name}`);
  },
  stopRun: () => { if (store.get().timer) openSheet(sheets.logRun(store.get(), D)); },
  discardRun: () => { closeSheet(); store.update((s) => { s.timer = null; }); toast('Run discarded'); },
  completeRun: (id) => {
    const pb = earnMethods(store.get(), D).find((p) => p.id === id);
    if (!pb) return;
    withUndo(pb.mid ? `+${money(pb.mid)} to pocket · supplies need a refill` : 'Run logged · update your cash', (s) => {
      s.cash.pocket += pb.mid;
      s.tried = { ...s.tried, [id]: (s.tried[id] || 0) + 1 };
      s.supplies = 'refill';
      s.hygiene.runs += 1;
    }, `Ran ${pb.name}${pb.mid ? ` (+${money(pb.mid)} est.)` : ''}`);
    if (!pb.mid) openSheet(sheets.cash(store.get(), D));
  },
  wish: (id) => store.update((s) => {
    s.wishlist = s.wishlist.includes(id) ? s.wishlist.filter((x) => x !== id) : [...s.wishlist, id];
    s.simPicks = s.simPicks.filter((x) => s.wishlist.includes(x));
  }),

  restock: () => store.update((s) => { s.supplies = 'ready'; }, 'Restocked supplies'),
  moveSpecial: () => store.update((s) => {
    s.inventory.filter((i) => i.slot === 'special' && i.location === 'locker').forEach((i) => { i.location = 'trunk'; });
  }, 'Moved special gear to trunk'),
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
      r.picked.forEach((c) => st.inventory.push(newItem(c)));
      const bought = new Set(r.picked.map((c) => c.id));
      st.wishlist = st.wishlist.filter((x) => !bought.has(x));
      st.simPicks = [];
    }, `Bought ${r.picked.map((c) => c.name).join(', ')}`);
  },

  // ----- onboarding -----
  obStart: () => { closeSheet(); ui.ob = newOnboarding(store.get(), D); render(); window.scrollTo(0, 0); },
  obCancel: () => { ui.ob = null; render(); },
  obNext: (step) => obGo((ob) => { ob.step = step; ob.reveal = false; }),
  obBack: () => obGo((ob) => { ob.step = OB_STEPS[Math.max(0, OB_STEPS.indexOf(ob.step) - 1)]; ob.reveal = false; }),
  // Clamp silently at the last chapter: the stepper never displays how many exist.
  obChapter: (d) => obGo((ob) => { ob.chapter = Math.max(minChapter(D), Math.min(maxChapter(D), ob.chapter + +d)); ob.k = 0; ob.reveal = false; }),
  obCount: (d) => obGo((ob) => { ob.k = Math.max(0, Math.min(chapterLen(D, ob.chapter), ob.k + +d)); ob.reveal = false; }),
  obReveal: () => obGo((ob) => { ob.reveal = true; }),
  obGear: (id) => obGo((ob) => { ob.gear = ob.gear.includes(id) ? ob.gear.filter((x) => x !== id) : [...ob.gear, id]; }),
  obFinish: () => {
    const ob = ui.ob;
    const p = locate(D, ob.chapter, ob.k);
    ui.ob = null;
    ui.tab = 'ops';
    store.update((s) => {
      s.progress = p;
      s.cash = { bank: +ob.bank || 0, pocket: +ob.pocket || 0, stash: 0 };
      ob.gear.forEach((id) => { const c = catalogItem(D, id, p); if (c) s.inventory.push(newItem(c)); });
      if (ob.slot) stampSlot(s, ob.slot, ob.tag || 'Set up in Check Six');
      else if (!ob.rerun) s.hygiene = { runs: 0, missions: 0, lastSaveAt: null, lastSlot: null };
      s.onboarded = true;
    }, `Placed at ${storyDone(D, p) ? 'story complete' : gateLabel(D, p)}`);
    window.scrollTo(0, 0);
  },

  // Finish setup first so the account starts with the finished board, then ask for the passkey.
  // Cancelling the prompt just leaves you on your board; the menu offers it again later.
  obFinishAccount: () => { actions.obFinish(); actions.createAccount(); },

  clearSlot: (n) => { closeSheet(); withUndo(`Cleared slot ${pad(n)}`, (s) => { s.saves[n - 1].stamp = null; }); },

  exportCard: async () => {
    try {
      const blob = await encodeCard(store.get(), D);
      const file = new File([blob], stampName('png'), { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Check Six save card' });
      } else {
        download(blob, file.name);
      }
    } catch (e) {
      if (e.name !== 'AbortError') toast(`Export failed: ${e.message}`);
    }
  },
  exportJSON: () => download(new Blob([store.snapshot()], { type: 'application/json' }), stampName('json')),
  install: async () => { env.installEvt?.prompt(); closeSheet(); },

  // ----- optional passkey account -----
  createAccount: async () => {
    try {
      const handle = await account.createAccount();
      telemetry.count('feature:accountCreated');
      refreshMenu();
      toast(`Welcome, ${handle}. Your board now saves automatically.`);
    } catch (e) { passkeyError(e); }
  },
  signIn: async () => {
    try {
      const r = await account.signIn();
      telemetry.count('feature:signIn');
      if (r === 'pulled') { ui.ob = null; closeSheet(); render(); toast('Signed in. Board loaded from your account.'); }
      else if (r === 'pushed') { refreshMenu(); toast('Signed in. This board is now saved to your account.'); }
    } catch (e) { passkeyError(e); }
  },
  rollName: async () => {
    try {
      const name = await account.rollName();
      refreshMenu();
      toast(`You're now ${name}`);
    } catch (e) { toast(e.message); }
  },
  signOut: async () => {
    await account.signOut();
    refreshMenu();
    toast('Signed out. Your board stays on this device.');
  },
  confirmDelete: () => openSheet(sheets.deleteAccount()),
  deleteAccount: async () => {
    try {
      await account.deleteAccount();
      closeSheet();
      toast('Account deleted. Your board stays on this device.');
    } catch (e) { toast(e.message); }
  },
  resolve: async (choice) => {
    const server = pendingConflict;
    pendingConflict = null;
    closeSheet();
    if (!server) return;
    await account.resolve(choice, server);
    ui.ob = null; render();
    toast(choice === 'account' ? 'Loaded the board from your account' : 'Saved this device\'s board to your account');
  },
  toggleTelemetry: () => { telemetry.setEnabled(!telemetry.enabled()); refreshMenu(); },
  feedback: () => openSheet(sheets.feedback(store.get(), D)),
  reset: () => {
    if (!confirm('Wipe the whole board on this device? Export a save card first if unsure.')) return;
    closeSheet();
    store.reset();
  },
};

let pendingConflict = null;
function onConflict(server) {
  pendingConflict = server;
  openSheet(sheets.conflict(store.get(), D, server));
}
function refreshMenu() {
  if (document.querySelector('#sheet [data-sheet="menu"]')) openSheet(sheets.menu(store.get(), D, null, env));
}
function passkeyError(e) {
  // NotAllowedError covers both "cancelled" and "timed out" in every browser; keep it gentle.
  if (e?.name === 'NotAllowedError' || e?.name === 'AbortError') return toast('No problem. You can do this any time from the menu.');
  if (e?.name === 'SecurityError' || e?.name === 'NotSupportedError') return toast('This browser can\'t save a passkey here. Try Safari, Chrome or your password manager\'s app.');
  toast(e?.message || 'Something went wrong. Try again from the menu.');
}

// Add sheet helpers (the sheet is static HTML; only the suggestion list re-renders while typing).
const addForm = () => document.querySelector('#sheet .add-form');
function refreshSugg(f, picked = f.ref.value) {
  f.querySelector('#add-sugg').innerHTML = addSuggestions(store.get(), D, f.q.value, picked);
}
function onFuzzyInput(f) {
  const q = f.q.value.trim();
  const none = q && !fuzzyFind(addable(store.get(), D), q).length;
  f.ref.value = none ? '__custom' : ''; // nothing unlocked matches → it's your own item
  f.classList.toggle('is-custom', !!none);
  refreshSugg(f);
}

const forms = {
  obCash: (f) => obGo((ob) => { ob.bank = +f.bank || 0; ob.pocket = +f.pocket || 0; ob.step = 'gear'; }),
  obSave: (f) => obGo((ob) => { ob.slot = f.slot ? +f.slot : null; ob.tag = f.tag || ''; ob.step = 'done'; }),
  setCash: (f) => store.update((s) => { s.cash = { bank: +f.bank || 0, pocket: +f.pocket || 0, stash: +f.stash || 0 }; }, 'Updated cash'),
  logRun: (f) => {
    const t = store.get().timer;
    if (!t) return;
    const min = Math.max(1, Math.round(+f.min || 0));
    const cash = Math.max(0, Math.round(+f.cash || 0));
    store.update((s) => {
      s.runs = { ...s.runs, [t.id]: [...(s.runs?.[t.id] || []), { min, cash, at: Date.now() }].slice(-50) };
      s.cash.pocket += cash;
      s.tried = { ...s.tried, [t.id]: (s.tried[t.id] || 0) + 1 };
      s.supplies = 'refill';
      s.hygiene.runs += 1;
      s.timer = null;
    }, `Ran ${t.name}: ${money(cash)} in ${min} min`);
    toast(`${money(cash)} in ${min} min logged`);
  },
  addItem: (f) => {
    const q = (f.q || '').trim();
    let c = f.ref && f.ref !== '__custom' ? catalogItem(D, f.ref, store.get().progress) : null;
    if (!c && !f.ref && q) { // typed but didn't tap: accept an exact name, otherwise ask
      const hits = fuzzyFind(addable(store.get(), D), q);
      c = hits.find((h) => normText(h.name) === normText(q)) || null;
      if (!c && hits.length) { toast('Tap a suggestion, or “Add” to make it your own item'); return false; }
    }
    const [kind, slot] = (f.kind || 'vehicle').split(':');
    const name = c ? c.name : q;
    if (!name) { toast('Search for something, or type a name'); return false; }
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
  feedback: (f) => {
    const text = (f.message || '').trim();
    if (text.length < 3) { toast('Write a little more first'); return false; }
    fetch('/api/feedback', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message: text.slice(0, 2000), kind: f.kind, chapter: chapterFor(D, store.get().progress).id, v: VERSION }) })
      .then(async (r) => toast(r.ok ? 'Thanks! Feedback sent.' : (await r.json().catch(() => ({}))).error || 'Could not send feedback'))
      .catch(() => toast('Offline. Try again when connected.'));
    telemetry.count('feature:feedback');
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
    ui.ob = null;
    store.importJSON(JSON.stringify({ ...obj, onboarded: true }));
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
    if (!['tab', 'sheet', 'earnSort', 'lockerView', 'mood', 'closeSheet'].includes(b.dataset.act)) telemetry.count(`act:${b.dataset.act}`);
    actions[b.dataset.act](b.dataset.arg);
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target;
    if ((e.key === 'Enter' || e.key === ' ') && el.matches('li[role=button][data-act]')) { e.preventDefault(); el.click(); }
  });
  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-fuzzy]')) onFuzzyInput(e.target.form);
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.uid && el.dataset.field) {
      store.update((s) => { const it = s.inventory.find((i) => i.uid === el.dataset.uid); if (it) it[el.dataset.field] = el.value.trim(); });
    } else if (el.dataset.tick) {
      const id = el.dataset.tick;
      store.update((s) => { s.ticked = el.checked ? [...new Set([...(s.ticked || []), id])] : (s.ticked || []).filter((x) => x !== id); });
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
    // A form handler returns false to keep its sheet open (e.g. to ask for a clearer pick).
    if (forms[f.dataset.submit](Object.fromEntries(new FormData(f))) !== false) closeSheet();
  });
  $('sheet').addEventListener('click', (e) => { if (e.target.id === 'sheet') closeSheet(); }); // backdrop tap
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); env.installEvt = e; env.canInstall = true; });
}

async function boot() {
  const t0 = performance.now();
  D = await (await fetch('./data/game-data.json', { cache: 'no-cache' })).json();
  telemetry.time('data', performance.now() - t0);
  store.load();
  store.subscribe(render);
  bind();
  render();
  telemetry.time('boot', performance.now());
  telemetry.start();
  account.init({ store, onChange: refreshMenu, onConflict });
  env.persisted = (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('SW failed', e));
}

boot().catch((e) => { $('main').innerHTML = `<p class="empty">Failed to start: ${e.message}</p>`; console.error(e); });
