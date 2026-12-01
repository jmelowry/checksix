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
  <li><div class="grow">
    <div class="row"><b>${esc(i.name)}</b>
      ${isCar ? (i.status === 'hot' ? '<span class="tag hot">Hot</span>' : '<span class="tag ok">Registered</span>') : ''}
      ${i.slot ? `<small class="mono">${i.slot}</small>` : ''}</div>
    <div class="item-ctl">
      ${i.kind === 'property' ? '' : `<select data-uid="${i.uid}" data-field="location" aria-label="Location">${opts(LOCATIONS, i.location)}</select>`}
      ${isCar ? `<select data-uid="${i.uid}" data-field="status" aria-label="Status">${opts({ registered: 'Registered', hot: 'Hot (tracker)' }, i.status)}</select>
        <input class="bay mono" type="text" inputmode="numeric" placeholder="Bay" value="${esc(i.bay || '')}" data-uid="${i.uid}" data-field="bay" aria-label="Garage bay">` : ''}
    </div></div>
    <button class="icon" data-act="removeItem" data-arg="${i.uid}" aria-label="Remove ${esc(i.name)}">✕</button>
  </li>`;
}

function inventory(s, D) {
  const avail = unlocked(D.catalog, s.progress).filter((c) => c.kind === 'vehicle' || !owns(s, c.id));
  const conflicts = bayConflicts(s);
  return `
  ${conflicts.map((c) => `<div class="warnbox">Bay ${esc(c.bay)} holds ${c.names.map(esc).join(' + ')}. Storing one overwrites the other.</div>`).join('')}
  ${GROUPS.map((g) => {
    const items = s.inventory.filter((i) => i.kind === g.kind);
    return `<section class="card"><h2>${g.label} <small>${items.length}</small></h2>
      ${items.length ? `<ul class="list">${items.map(itemRow).join('')}</ul>` : '<p class="muted" style="margin:0">Nothing tracked.</p>'}</section>`;
  }).join('')}
  <section class="card">
    <h2>Track an item</h2>
    <form data-submit="addItem">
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
      <button class="primary" type="submit">Add to locker</button>
    </form>
    <small>Exception-only. Track rare guns, cars and tools, not ammo or street drops.</small>
  </section>`;
}

function catalog(s, D) {
  const items = unlocked(D.catalog, s.progress);
  return `<section class="card"><h2>Unlocked catalog <small>${items.length} items</small></h2>
    <ul class="list">${items.map((c) => {
      const own = owns(s, c.id);
      const wish = s.wishlist.includes(c.id);
      return `<li><div class="grow"><b>${esc(c.name)}</b><small class="mono">${c.kind}${c.slot ? ' · ' + c.slot : ''} · T${c.tier}</small></div>
        <span class="mono">${money(c.price)}</span>
        ${own ? '<span class="tag ok">Owned</span>' : `<button class="ghost sm ${wish ? 't-grad' : ''}" data-act="wish" data-arg="${c.id}">${wish ? '★' : '☆'}</button>`}</li>`;
    }).join('')}</ul>
    <small>Later unlocks stay behind the spoiler wall until you advance.</small></section>`;
}

function sim(s, D) {
  const r = simulate(s, D);
  const routes = fundingRoutes(s, D, r.picked.length ? r.shortfall : r.wishShortfall);
  return `
  <section class="card"><h2>What-if cart <small>nothing changes in-game</small></h2>
    ${r.items.length ? `<ul class="list">${r.items.map((i) => `
      <li><input type="checkbox" data-sim="${i.id}" ${s.simPicks.includes(i.id) ? 'checked' : ''} aria-label="Simulate ${esc(i.name)}">
        <div class="grow"><b>${esc(i.name)}</b><small>${i.kind}</small></div><span class="mono">${money(i.price)}</span>
        <button class="icon" data-act="wish" data-arg="${i.id}" aria-label="Remove from wishlist">✕</button></li>`).join('')}</ul>`
      : '<p class="muted" style="margin:0">Wishlist is empty. Star items in Catalog or from playbook nudges.</p>'}
  </section>
  ${r.items.length ? `
  <section class="card"><h2>Preview</h2>
    <div class="kv mono"><span>Bank now</span><span>${money(s.cash.bank)}</span></div>
    <div class="kv mono"><span>Selected cost</span><span>−${money(r.cost)}</span></div>
    <div class="kv mono total"><span>Bank after</span><span class="${r.bankAfter < 0 ? 't-crit' : 't-mint'}">${money(r.bankAfter)}</span></div>
    ${r.bankAfter < 0 && !r.shortfall ? `<div class="warnbox">Bank goes negative. Covering it would pull ${money(-r.bankAfter)} from exposed cash.</div>` : ''}
    ${r.shortfall ? `<div class="warnbox">Short ${money(r.shortfall)} even counting pocket + stash.</div>` : ''}
    ${r.warnings.map((w) => `<div class="warnbox">${esc(w)}</div>`).join('')}
    ${r.picked.length && !r.shortfall && !r.warnings.length ? '<div class="okbox">Affordable with no threshold breaches.</div>' : ''}
    <button class="primary" data-act="commitPurchase" ${r.picked.length && !r.shortfall ? '' : 'disabled'}>I bought these</button>
  </section>` : ''}
  ${routes.length ? `
  <section class="card"><h2>Funding planner <small>mood-matched</small></h2>
    <p class="muted" style="margin:0 0 6px">Shortfall ${money(r.picked.length ? r.shortfall : r.wishShortfall)}${r.picked.length ? '' : ' for the whole wishlist'}. Missables first.</p>
    <ul class="list">${routes.map((p) => `<li><div class="grow"><b>${esc(p.name)}</b>${p.missable ? ' <span class="tag warn">Missable</span>' : ''}
      <small class="mono">≈ ${money(p.mid)} / ${p.minutes} min</small></div><span class="mono">×${p.runs}</span></li>`).join('')}</ul>
  </section>` : ''}`;
}

export function locker(s, D, view) {
  const tabs = { inventory: 'Inventory', catalog: 'Catalog', sim: 'Simulate' };
  return `
  <section><div class="seg">${Object.entries(tabs).map(([k, v]) => `<button class="${view === k ? 'on' : ''}" data-act="lockerView" data-arg="${k}">${v}${k === 'sim' && s.wishlist.length ? ` (${s.wishlist.length})` : ''}</button>`).join('')}</div></section>
  ${view === 'catalog' ? catalog(s, D) : view === 'sim' ? sim(s, D) : inventory(s, D)}`;
}
