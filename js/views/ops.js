import { MOODS, LOCATIONS, esc, money, rankPlaybooks, loadout, preflight, reqLabel, catalogItem } from '../logic.js';

const heatDots = (n) => `<span class="heat" aria-label="heat ${n} of 5">${'●'.repeat(n)}${'○'.repeat(5 - n)}</span>`;
const where = (i) => `<span class="loc">${LOCATIONS[i.location] || 'Unplaced'}</span>`;

function playCard(p, s, D) {
  const nudges = p.gaps.map((id) => {
    const c = catalogItem(D, id, s.progress);
    const on = s.wishlist.includes(id);
    return `<button class="nudge" data-act="wish" data-arg="${id}">${on ? '★ On wishlist' : '+ Wishlist'}: ${esc(c.name)}</button>`;
  }).join('');
  return `
  <article class="play ${p.ready ? '' : 'blocked'}">
    <header><h3>${esc(p.name)}</h3>${p.missable ? '<span class="tag warn">Missable</span>' : ''}</header>
    <p class="muted">${esc(p.note || '')}</p>
    <div class="stats mono"><span>${p.minutes} min</span>${heatDots(p.heat)}<span>${money(p.payout[0])}–${money(p.payout[1])}</span></div>
    ${p.missing.length ? `<p class="need">Needs ${p.missing.map((r) => esc(reqLabel(D, r, s.progress))).join(', ')}</p>` : ''}
    ${nudges ? `<div class="nudges">${nudges}</div>` : ''}
    <button class="primary" data-act="completeRun" data-arg="${p.id}" ${p.ready ? '' : 'disabled'}>Complete run · +${money(p.mid)} est.</button>
  </article>`;
}

export function ops(s, D) {
  const plays = rankPlaybooks(s, D).slice(0, 3);
  const pf = preflight(s, D);
  const gaps = pf.filter((c) => !c.ok).length;
  const lo = loadout(s);
  return `
  <section class="card">
    <h2>Session intent</h2>
    <div class="chips">${MOODS.map((m) => `<button class="chip ${s.mood === m.id ? 'on' : ''}" data-act="mood" data-arg="${m.id}">${m.label}</button>`).join('')}</div>
  </section>

  <section>
    <h2>Playbook <small>${plays.length} opening${plays.length === 1 ? '' : 's'}</small></h2>
    ${plays.length ? plays.map((p) => playCard(p, s, D)).join('') : '<p class="empty">No plays unlocked for this intent yet.</p>'}
  </section>

  <section class="card">
    <h2>Pre-flight ${gaps ? `<span class="tag crit">${gaps} gap${gaps > 1 ? 's' : ''}</span>` : '<span class="tag ok">Cleared</span>'}</h2>
    <ul class="checks">${pf.map((c) => `
      <li class="${c.ok ? 'ok' : 'bad'}"><span class="dot"></span>
        <div><b>${c.label}</b>${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</div>
        ${c.ok ? '' : `<button class="ghost sm" data-act="${c.fix}">${c.fixLabel}</button>`}
      </li>`).join('')}</ul>
  </section>

  <section class="card">
    <h2>Loadout <small>owned gear only</small></h2>
    <ul class="list">
      ${lo.picks.map((p) => `<li><span class="slotname">${p.label}</span>
        <div class="grow">${p.item ? `<b>${esc(p.item.name)}</b>${where(p.item)}` : '<span class="muted">— none owned</span>'}</div></li>`).join('')}
      <li><span class="slotname">Vehicle</span><div class="grow">${lo.vehicle
        ? `<b>${esc(lo.vehicle.name)}</b> ${lo.vehicle.status === 'hot' ? '<span class="tag hot">Hot</span>' : '<span class="tag ok">Clean</span>'}${lo.vehicle.bay ? `<small class="mono">Bay ${esc(lo.vehicle.bay)}</small>` : ''}`
        : '<span class="muted">— none owned</span>'}</div></li>
      <li><span class="slotname">Tools</span><div class="grow">${lo.tools.length ? lo.tools.map((t) => esc(t.name)).join(', ') : '<span class="muted">— none</span>'}</div></li>
    </ul>
    ${s.inventory.length ? '' : '<button class="ghost" style="width:100%;margin-top:8px" data-act="tab" data-arg="locker">Add gear in Locker →</button>'}
  </section>`;
}
