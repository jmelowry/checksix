import { I, KIND_ICON } from '../icons.js';
import { LOCATIONS, SLOTS, esc, money, unlocked, owns, simulate, fundingRoutes, bayConflicts } from '../logic.js';

const opts = (map, cur) => Object.entries(map).map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${v}</option>`).join('');
const GROUPS = [
  { kind: 'weapon', label: 'Arsenal' },
  { kind: 'vehicle', label: 'Fleet & garages' },
  { kind: 'tool', label: 'Specialist tools' },
  { kind: 'property', label: 'Properties' },
];

function itemRow(i) {
  const isCar = i.kind === 'vehicle';
  return `
  <li><span class="tile ${isCar && i.status === 'hot' ? 't-red' : 't-sun'}">${KIND_ICON[i.kind]}</span>
    <div class="grow">
      <b>${esc(i.name)}</b>
      <div class="item-ctl">
        ${i.kind === 'property' ? '' : `<select data-uid="${i.uid}" data-field="location" aria-label="Location">${opts(LOCATIONS, i.location)}</select>`}
        ${isCar ? `<select data-uid="${i.uid}" data-field="status" aria-label="Status">${opts({ registered: 'Registered', hot: 'Hot (tracker)' }, i.status)}</select>
          <input class="bay num" type="text" inputmode="numeric" placeholder="Bay" value="${esc(i.bay || '')}" data-uid="${i.uid}" data-field="bay" aria-label="Garage bay">` : ''}
      </div>
    </div>
    <button class="round sm ghosty" data-act="removeItem" data-arg="${i.uid}" aria-label="Remove ${esc(i.name)}">${I.x}</button>
  </li>`;
}

function inventory(s, D) {
  const avail = unlocked(D.catalog, s.progress).filter((c) => c.kind === 'vehicle' || !owns(s, c.id));
  const conflicts = bayConflicts(s);
  return `
  ${conflicts.map((c) => `<div class="note bad">${I.alert}<span>Bay ${esc(c.bay)} holds ${c.names.map(esc).join(' + ')}. Storing one overwrites the other.</span></div>`).join('')}
  ${GROUPS.map((g) => {
    const items = s.inventory.filter((i) => i.kind === g.kind);
    return `<section><h2>${g.label} <small>${items.length}</small></h2>
      ${items.length ? `<ul class="group">${items.map(itemRow).join('')}</ul>` : '<ul class="group"><li class="muted">Nothing tracked.</li></ul>'}</section>`;
  }).join('')}
  <section>
    <h2>Track an item</h2>
    <form data-submit="addItem" class="card">
      <label class="field"><span>From the unlocked catalog</span>
        <select name="ref"><option value="">Custom item…</option>
          ${avail.map((c) => `<option value="${c.id}">${esc(c.name)} · ${c.kind}</option>`).join('')}</select></label>
      <div class="grid2">
        <label class="field"><span>Custom name</span><input type="text" name="name" placeholder="optional"></label>
        <label class="field"><span>Custom kind</span><select name="kind">
          ${SLOTS.map((sl) => `<option value="weapon:${sl.id}">Weapon · ${sl.label}</option>`).join('')}
          <option value="vehicle">Vehicle</option><option value="tool">Tool</option><option value="property">Property</option></select></label>
      </div>
      <label class="field"><span>Where is it?</span><select name="location">${opts(LOCATIONS, 'locker')}</select></label>
      <button class="btn" type="submit">${I.plus} Add to locker</button>
      <small class="foot">Only track what matters: rare guns, cars and tools. Skip ammo and street drops.</small>
    </form>
  </section>`;
}

function catalog(s, D) {
  const items = unlocked(D.catalog, s.progress);
  return `<section><h2>Unlocked catalog <small>${items.length} items</small></h2>
    <ul class="group">${items.map((c) => {
      const own = owns(s, c.id);
      const wish = s.wishlist.includes(c.id);
      return `<li><span class="tile t-dim">${KIND_ICON[c.kind]}</span>
        <div class="grow"><b>${esc(c.name)}</b><small>${c.kind}${c.slot ? ' · ' + c.slot : ''} · tier ${c.tier}</small></div>
        <span class="num price">${money(c.price)}</span>
        ${own ? '<span class="tag ok">Owned</span>' : `<button class="round sm star ${wish ? 'on' : ''}" data-act="wish" data-arg="${c.id}" aria-label="${wish ? 'Remove from' : 'Add to'} wishlist">${I.star}</button>`}</li>`;
    }).join('')}</ul>
    <p class="foot">${I.lock} Later unlocks stay hidden until you get there.</p></section>`;
}

function sim(s, D) {
  const r = simulate(s, D);
  const routes = fundingRoutes(s, D, r.picked.length ? r.shortfall : r.wishShortfall);
  return `
  <section><h2>What-if cart <small>nothing changes in-game</small></h2>
    ${r.items.length ? `<ul class="group">${r.items.map((i) => `
      <li><label class="check"><input type="checkbox" data-sim="${i.id}" ${s.simPicks.includes(i.id) ? 'checked' : ''} aria-label="Simulate ${esc(i.name)}"><span>${I.check}</span></label>
        <div class="grow"><b>${esc(i.name)}</b><small>${i.kind}</small></div><span class="num price">${money(i.price)}</span>
        <button class="round sm ghosty" data-act="wish" data-arg="${i.id}" aria-label="Remove from wishlist">${I.x}</button></li>`).join('')}</ul>`
      : '<ul class="group"><li class="muted">Wishlist is empty. Star items in Catalog or from playbook tips.</li></ul>'}
  </section>
  ${r.items.length ? `
  <section class="receipt">
    <div class="kv"><span>Bank now</span><b class="num">${money(s.cash.bank)}</b></div>
    <div class="kv"><span>Selected</span><b class="num">−${money(r.cost)}</b></div>
    <div class="kv total"><span>Bank after</span><b class="num ${r.bankAfter < 0 ? 't-crit' : 't-aqua'}">${money(r.bankAfter)}</b></div>
    ${r.bankAfter < 0 && !r.shortfall ? `<div class="note warn">${I.alert}<span>Bank goes negative. Covering it pulls ${money(-r.bankAfter)} from exposed cash.</span></div>` : ''}
    ${r.shortfall ? `<div class="note bad">${I.alert}<span>Short ${money(r.shortfall)} even counting cash on hand.</span></div>` : ''}
    ${r.warnings.map((w) => `<div class="note bad">${I.alert}<span>${esc(w)}</span></div>`).join('')}
    ${r.picked.length && !r.shortfall && !r.warnings.length ? `<div class="note good">${I.check}<span>Affordable, no thresholds crossed.</span></div>` : ''}
    <button class="btn" data-act="commitPurchase" ${r.picked.length && !r.shortfall ? '' : 'disabled'}>I bought these</button>
  </section>` : ''}
  ${routes.length ? `
  <section><h2>Funding plan <small>matches your mood</small></h2>
    <p class="foot" style="margin-top:0">Short ${money(r.picked.length ? r.shortfall : r.wishShortfall)}${r.picked.length ? '' : ' for the whole wishlist'}. Missables first.</p>
    <ul class="group">${routes.map((p) => `<li><span class="tile t-sun">${I.bolt}</span><div class="grow"><b>${esc(p.name)}</b>
      <small class="num">≈ ${money(p.mid)} per ${p.minutes} min${p.missable ? ' · missable' : ''}</small></div><span class="tag sun num">×${p.runs}</span></li>`).join('')}</ul>
  </section>` : ''}`;
}

export function locker(s, D, view) {
  const tabs = { inventory: 'Inventory', catalog: 'Catalog', sim: 'Simulate' };
  return `
  <h1 class="ptitle">Locker<small>What you own and where it is</small></h1>
  <div class="seg">${Object.entries(tabs).map(([k, v]) => `<button class="${view === k ? 'on' : ''}" data-act="lockerView" data-arg="${k}">${v}${k === 'sim' && s.wishlist.length ? ` <span class="badge">${s.wishlist.length}</span>` : ''}</button>`).join('')}</div>
  ${view === 'catalog' ? catalog(s, D) : view === 'sim' ? sim(s, D) : inventory(s, D)}`;
}
