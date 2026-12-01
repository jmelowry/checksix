import { I } from '../icons.js';
import { BUCKETS, esc, money, pad, ago, gateLabel, storyDone } from '../logic.js';

const grab = '<div class="grab"></div>';
const close = '<button type="button" class="btn alt" data-act="closeSheet">Cancel</button>';
const num = (name, label, v) => `<label class="field"><span>${label}</span><input type="number" inputmode="numeric" min="0" step="1" name="${name}" value="${v}"></label>`;

export const sheets = {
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
