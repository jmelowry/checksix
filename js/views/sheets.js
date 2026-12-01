import { I, KIND_ICON } from '../icons.js';
import { BUCKETS, LOCATIONS, SLOTS, esc, money, pad, ago, gateLabel, storyDone, unlocked, owns, fuzzyFind, normText } from '../logic.js';

const grab = '<div class="grab"></div>';
const close = '<button type="button" class="btn alt" data-act="closeSheet">Cancel</button>';
const num = (name, label, v) => `<label class="field"><span>${label}</span><input type="number" inputmode="numeric" min="0" step="1" name="${name}" value="${v}"></label>`;

const KIND_LABEL = { gear: 'Gear', vehicle: 'Vehicle', tool: 'Tool', property: 'Garage / property' };

// What the Add sheet may suggest: unlocked at current progress (spoiler wall) and not already owned.
export const addable = (s, D) => unlocked(D.catalog, s.progress).filter((c) => c.kind === 'vehicle' || !owns(s, c.id));

// Suggestion rows for the Add sheet. Empty query: newest unlocks first. Never mentions locked items.
export function addSuggestions(s, D, q = '', picked = '') {
  const pool = addable(s, D);
  const hits = q.trim() ? fuzzyFind(pool, q) : [...pool].sort((a, b) => b.unlock - a.unlock);
  const exact = hits.some((c) => normText(c.name) === normText(q));
  const rows = hits.slice(0, 5).map((c) => `<li class="tap ${picked === c.id ? 'on' : ''}" role="option" aria-selected="${picked === c.id}" data-act="pickItem" data-arg="${c.id}">
      <span class="tile t-dim">${KIND_ICON[c.kind] || I.bag}</span>
      <div class="grow"><b>${esc(c.name)}</b><small>${KIND_LABEL[c.kind] || c.kind}${c.price ? ` · ${money(c.price)}` : ''}</small></div>${picked === c.id ? I.check : ''}</li>`);
  if (q.trim() && !exact) {
    rows.push(`<li class="tap ${picked === '__custom' ? 'on' : ''}" role="option" aria-selected="${picked === '__custom'}" data-act="pickCustom">
      <span class="tile t-aqua">${I.plus}</span><div class="grow"><b>Add “${esc(q.trim())}”</b><small>As your own item</small></div>${picked === '__custom' ? I.check : ''}</li>`);
  }
  if (!rows.length) rows.push('<li class="muted">Type a name to add your own item.</li>');
  return rows.join('');
}

export const sheets = {
  // Compact search-first sheet. The kind picker only appears for your own (custom) items.
  addItem: (s, D) => `${grab}
    <h3>Track an item</h3>
    <form data-submit="addItem" class="add-form">
      <label class="field"><span>What is it?</span>
        <input type="search" name="q" data-fuzzy autocomplete="off" autocapitalize="words" enterkeyhint="done"
          placeholder="Search your unlocks, or type a name" aria-controls="add-sugg"></label>
      <input type="hidden" name="ref" value="">
      <ul class="group sugg" id="add-sugg" role="listbox" aria-label="Suggestions">${addSuggestions(s, D)}</ul>
      <div class="custom"><label class="field"><span>Kind</span><select name="kind">
        <option value="vehicle">Vehicle</option>
        ${SLOTS.map((sl) => `<option value="gear:${sl.id}">Gear · ${sl.label}</option>`).join('')}
        <option value="tool">Tool</option><option value="property">Garage / property</option></select></label></div>
      <label class="field"><span>Where is it?</span><select name="location">${Object.entries(LOCATIONS).map(([k, v]) => `<option value="${k}" ${k === 'locker' ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <div class="sheet-actions">${close}<button class="btn" type="submit">${I.plus} Add</button></div>
    </form>`,

  logRun: (s, D) => {
    const t = s.timer;
    const pb = D.playbooks.find((p) => p.id === t.id);
    const mins = Math.max(1, Math.round((Date.now() - t.start) / 60000));
    const [lo, hi] = pb?.payout || [null, null];
    const guess = lo != null && hi != null ? Math.round((lo + hi) / 2) : '';
    return `${grab}
    <h3>Log run</h3>
    <p class="foot" style="margin-top:-6px">${esc(t.name)}. Your logged runs set your own $/hour on Earn.</p>
    <form data-submit="logRun">
      <div class="grid2">
        ${num('min', `${I.clock} Minutes`, mins)}
        <label class="field"><span>${I.cash} Cash made</span><input type="number" inputmode="numeric" min="0" step="1" name="cash" value="${guess}" placeholder="0" required></label>
      </div>
      <div class="sheet-actions"><button type="button" class="btn alt danger" data-act="discardRun">Discard</button><button class="btn" type="submit">Log it</button></div>
    </form>`;
  },

  cash: (s) => `${grab}
    <h3>Cash</h3>
    <form data-submit="setCash">
      ${num('bank', `${I.shield} Bank / savings (protected)`, s.cash.bank)}
      <div class="grid2">${num('pocket', `${I.cash} Wallet`, s.cash.pocket)}${num('stash', 'Stash', s.cash.stash)}</div>
      <div class="sheet-actions">${close}<button class="btn" type="submit">Update</button></div>
    </form>`,

  ritual: (s) => `${grab}
    <h3>Wrap up session</h3>
    <form data-submit="ritual">
      <label class="field"><span>Story missions finished tonight</span>
        <select name="advance">${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}">${n === 0 ? 'None' : '+' + n}</option>`).join('')}</select></label>
      <label class="field"><span>Last manual save slot</span>
        <select name="slot"><option value="">Didn't save</option>
        ${s.saves.map((x) => `<option value="${x.slot}">Slot ${pad(x.slot)} · ${BUCKETS[x.bucket]}${x.stamp ? ' (overwrite)' : ''}</option>`).join('')}</select></label>
      <label class="field"><span>Save tag</span><input type="text" name="tag" maxlength="40" placeholder="e.g. Post-session, banked"></label>
      <div class="grid2">${num('bank', 'Bank now', s.cash.bank)}${num('pocket', 'Cash on hand now', s.cash.pocket + s.cash.stash)}</div>
      <small class="foot">Did your inventory change? Update it in Locker.</small>
      <div class="sheet-actions">${close}<button class="btn" type="submit">Log it</button></div>
    </form>`,

  slot: (s, D, n) => {
    const x = s.saves[n - 1];
    const st = x.stamp;
    return `${grab}
    <h3>Slot ${pad(n)}</h3>
    ${st ? `<div class="receipt" style="margin-top:0">
      <div class="kv"><span>Progress</span><b class="num">${gateLabel(D, Math.min(st.progress, s.progress))}</b></div>
      <div class="kv"><span>Protected / exposed</span><b class="num">${money(st.bank)} / ${money(st.exposed)}</b></div>
      <div class="kv"><span>${esc(st.tag || 'Untitled')}</span><b>${ago(st.at)}</b></div></div>` : ''}
    <form data-submit="stamp">
      <input type="hidden" name="slot" value="${n}">
      <label class="field"><span>Bucket</span><select name="bucket">${Object.entries(BUCKETS).map(([k, v]) => `<option value="${k}" ${k === x.bucket ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>Tag</span><input type="text" name="tag" maxlength="40" placeholder="e.g. Before the big job, stocked up"></label>
      <small class="foot">Records ${storyDone(D, s.progress) ? 'story complete' : gateLabel(D, s.progress)} and your current cash.</small>
      <div class="sheet-actions">${st ? `<button type="button" class="btn alt danger" data-act="clearSlot" data-arg="${n}">Clear</button>` : close}
        <button class="btn" type="submit">${st ? 'Overwrite' : 'Stamp save'}</button></div>
    </form>`;
  },

  menu: (s, D, _, env) => `${grab}
    <h3>Check Six</h3>
    <ul class="group">
      <li class="tap" tabindex="0" role="button" data-act="obStart"><span class="tile t-sun">${I.pin}</span><div class="grow"><b>Find my place again</b><small>Re-run setup without spoilers</small></div>${I.chevron}</li>
      <li class="tap" tabindex="0" role="button" data-act="exportCard"><span class="tile t-aqua">${I.save}</span><div class="grow"><b>Export save card</b><small>A picture to keep in Photos. Your whole board is inside it.</small></div>${I.chevron}</li>
      <li><label class="tap row-label"><span class="tile t-dim">${I.upload}</span><div class="grow"><b>Restore…</b><small>Choose a save card or JSON file</small></div>
        <input type="file" accept="image/*,.json,application/json" data-import hidden></label></li>
      <li class="tap" tabindex="0" role="button" data-act="exportJSON"><span class="tile t-dim">${I.locker}</span><div class="grow"><b>Export JSON</b><small>Plain-text backup</small></div>${I.chevron}</li>
      ${env.canInstall ? `<li class="tap" tabindex="0" role="button" data-act="install"><span class="tile t-sun">${I.plus}</span><div class="grow"><b>Install app</b></div>${I.chevron}</li>` : ''}
    </ul>
    <p class="foot">Data ${esc(D.meta.version)}${D.meta.status === 'placeholder' ? ' · <span class="t-warn">placeholder dataset</span>' : ''}
      · from community guides (${(D.sources || []).length} sources), may contain mistakes.
      <a href="https://github.com/jmelowry/checksix/blob/main/docs/DATA.md" target="_blank" rel="noopener" style="color:var(--gold)">Sources &amp; corrections</a><br>
      Storage: ${env.persisted ? 'persistent' : 'best-effort. Add to your Home Screen so it sticks.'} · Stays on this device.<br>
      Unofficial fan-made tool. Not affiliated with or endorsed by Rockstar Games or Take-Two.</p>
    <div class="sheet-actions"><button class="btn alt danger" data-act="reset">Reset board</button><button class="btn alt" data-act="closeSheet">Close</button></div>`,
};
