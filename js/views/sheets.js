import { BUCKETS, esc, money, pad, ago, gateLabel, storyDone } from '../logic.js';

const close = '<button type="button" class="ghost" data-act="closeSheet">Cancel</button>';
const num = (name, label, v) => `<label class="field"><span>${label}</span><input type="number" inputmode="numeric" min="0" step="1" name="${name}" value="${v}"></label>`;

export const sheets = {
  cash: (s) => `
    <h3>Cash on the board</h3>
    <form data-submit="setCash">
      ${num('bank', 'BuckMe bank / family savings (protected)', s.cash.bank)}
      <div class="grid2">${num('pocket', 'Pocket wallet', s.cash.pocket)}${num('stash', 'Floorboard stash', s.cash.stash)}</div>
      <div class="sheet-actions">${close}<button class="primary" type="submit">Update</button></div>
    </form>`,

  ritual: (s, D) => `
    <h3>End of session</h3>
    <form data-submit="ritual">
      <label class="field"><span>Story missions finished this session</span>
        <select name="advance">${[0, 1, 2, 3, 4, 5].map((n) => `<option value="${n}">${n === 0 ? 'None' : '+' + n}</option>`).join('')}</select></label>
      <label class="field"><span>Final manual save slot</span>
        <select name="slot"><option value="">Didn't save</option>
        ${s.saves.map((x) => `<option value="${x.slot}">SLOT ${pad(x.slot)} // ${x.bucket.toUpperCase()}${x.stamp ? ' (overwrite)' : ''}</option>`).join('')}</select></label>
      <label class="field"><span>Save tag</span><input type="text" name="tag" maxlength="40" placeholder="e.g. Post-session, banked"></label>
      <div class="grid2">${num('bank', 'Bank now', s.cash.bank)}${num('pocket', 'Pocket now', s.cash.pocket + s.cash.stash)}</div>
      <small>Car or gun changes go in Locker.</small>
      <div class="sheet-actions">${close}<button class="primary" type="submit">Wrap up</button></div>
    </form>`,

  slot: (s, D, n) => {
    const x = s.saves[n - 1];
    const st = x.stamp;
    return `
    <h3 class="mono">SLOT ${pad(n)} // ${x.bucket.toUpperCase()}</h3>
    ${st ? `<p class="muted" style="margin-top:0">${gateLabel(D, Math.min(st.progress, s.progress))} · ${money(st.bank)} safe · ${money(st.exposed)} exposed · ${ago(st.at)}<br>${esc(st.tag || '')}</p>` : ''}
    <form data-submit="stamp">
      <input type="hidden" name="slot" value="${n}">
      <label class="field"><span>Bucket</span><select name="bucket">${Object.entries(BUCKETS).map(([k, v]) => `<option value="${k}" ${k === x.bucket ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="field"><span>Tactical tag</span><input type="text" name="tag" maxlength="40" value="" placeholder="e.g. Pre-heist, full armor"></label>
      <p class="muted" style="margin:0 0 4px">Stamps ${storyDone(D, s.progress) ? 'story complete' : gateLabel(D, s.progress)} and the current cash split.</p>
      <div class="sheet-actions">${st ? `<button type="button" class="ghost danger" data-act="clearSlot" data-arg="${n}">Clear</button>` : close}
        <button class="primary" type="submit">${st ? 'Overwrite' : 'Stamp save'}</button></div>
    </form>`;
  },

  menu: (s, D, _, env) => `
    <h3>Field Ops</h3>
    <section class="card" style="margin-top:0">
      <h2>Backup</h2>
      <p class="muted" style="margin:0 0 10px">A save card is a PNG with your whole board encoded in its pattern. Save it to Photos, then restore by choosing it.</p>
      <button class="primary" data-act="exportCard">Export save card</button>
      <div class="sheet-actions">
        <label class="ghost" style="text-align:center;border-radius:10px;padding:8px;border:1px solid var(--line);background:var(--card-2);cursor:pointer">
          Restore…<input type="file" accept="image/*,.json,application/json" data-import hidden></label>
        <button class="ghost" data-act="exportJSON">Export JSON</button>
      </div>
    </section>
    ${env.canInstall ? '<button class="primary" data-act="install">Install app</button>' : ''}
    <section class="card">
      <h2>About</h2>
      <p class="muted" style="margin:0">Data ${esc(D.meta.version)}${D.meta.status === 'placeholder' ? ' <span class="tag warn">Placeholder</span>' : ''}<br>
      Storage: ${env.persisted ? 'persistent' : 'best-effort (install to home screen to keep it)'}<br>
      Everything stays on this device.</p>
    </section>
    <div class="sheet-actions"><button class="ghost danger" data-act="reset">Reset board</button><button class="ghost" data-act="closeSheet">Close</button></div>`,
};
