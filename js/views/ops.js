import { I, KIND_ICON } from '../icons.js';
import { runButtons } from './runbtn.js';
import { MOODS, LOCATIONS, esc, money, payoutText, rankPlaybooks, kit, preflight, reqLabel, catalogItem } from '../logic.js';

const heat = (n) => `<span class="heat" aria-label="heat ${n} of 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const PF_ICON = { supplies: I.shield, special: I.bag, cash: I.cash, save: I.save, missables: I.bolt };

function playCard(p, s, D, best) {
  const nudges = p.gaps.map((id) => {
    const c = catalogItem(D, id, s.progress);
    const on = s.wishlist.includes(id);
    return `<button class="nudge ${on ? 'on' : ''}" data-act="wish" data-arg="${id}">${I.star} ${on ? 'Wishlisted' : 'Would help'}: ${esc(c.name)}</button>`;
  }).join('');
  return `
  <article class="play ${p.ready ? '' : 'blocked'} ${best ? 'best' : ''}">
    <div class="play-top">
      ${best ? '<span class="tag sun">Top play</span>' : ''}
      ${p.missable ? '<span class="tag warn">Missable</span>' : ''}
    </div>
    <h3>${esc(p.name)}</h3>
    <p class="play-note">${esc(p.note || '')}</p>
    <div class="stats">
      ${p.mine ? `<span class="stat">${I.clock}<b class="num">${money(p.perHour)}/hr</b><small>yours</small></span>` : p.minutes ? `<span class="stat">${I.clock}<b class="num">${p.minutes}m</b></span>` : ''}
      <span class="stat">${I.flame}${heat(p.heat)}</span>
      <span class="stat">${I.cash}<b class="num">${payoutText(p)}</b></span>
    </div>
    ${p.missing.length ? `<p class="need">${I.lock} Needs ${p.missing.map((r) => esc(reqLabel(D, r, s.progress))).join(', ')}</p>` : ''}
    ${nudges ? `<div class="nudges">${nudges}</div>` : ''}
    ${p.ready ? runButtons(p, s) : '<button class="btn alt" disabled>Done it</button>'}
  </article>`;
}

export function ops(s, D) {
  const plays = rankPlaybooks(s, D).slice(0, 3);
  const pf = preflight(s, D);
  const gaps = pf.filter((c) => !c.ok).length;
  const lo = kit(s);
  const loc = (i) => `<small class="loc">${I.pin} ${LOCATIONS[i.location] || 'Unplaced'}</small>`;
  return `
  <h1 class="ptitle">Ops<small>Tonight's plan</small></h1>
  <div class="chips scroll">${MOODS.map((m) => `<button class="chip ${s.mood === m.id ? 'on' : ''}" data-act="mood" data-arg="${m.id}">${m.label}</button>`).join('')}</div>

  <section>
    ${plays.length ? plays.map((p, i) => playCard(p, s, D, i === 0 && p.ready)).join('') : '<p class="empty">No plays unlocked for this mood yet.</p>'}
    <button class="btn alt" data-act="tab" data-arg="earn">${I.cash} See every way to earn right now ${I.chevron}</button>
  </section>

  <section>
    <h2>Pre-flight ${gaps ? `<span class="tag crit">${gaps} gap${gaps > 1 ? 's' : ''}</span>` : '<span class="tag ok">Cleared</span>'}</h2>
    <ul class="group">${pf.map((c) => `
      <li><span class="tile ${c.ok ? 't-aqua' : 't-red'}">${c.ok ? I.check : PF_ICON[c.id]}</span>
        <div class="grow"><b>${c.label}</b>${c.detail ? `<small>${esc(c.detail)}</small>` : ''}</div>
        ${c.ok ? '' : `<button class="chip sm" data-act="${c.fix}">${c.fixLabel}</button>`}
      </li>`).join('')}</ul>
  </section>

  <section>
    <h2>Kit <small>only what you own</small></h2>
    <ul class="group">
      ${lo.picks.map((p) => `<li><span class="tile ${p.item ? 't-sun' : 't-dim'}">${I.bag}</span>
        <div class="grow"><small class="over">${p.label}</small>${p.item ? `<b>${esc(p.item.name)}</b>${loc(p.item)}` : '<span class="muted">None owned</span>'}</div></li>`).join('')}
      <li><span class="tile ${lo.vehicle ? (lo.vehicle.status === 'hot' ? 't-red' : 't-sun') : 't-dim'}">${I.car}</span>
        <div class="grow"><small class="over">Vehicle</small>${lo.vehicle
          ? `<b>${esc(lo.vehicle.name)}</b><small>${lo.vehicle.status === 'hot' ? 'Hot, tracker on' : 'Registered'}${lo.vehicle.bay ? ` · Bay ${esc(lo.vehicle.bay)}` : ''}</small>`
          : '<span class="muted">None owned</span>'}</div></li>
      <li><span class="tile ${lo.tools.length ? 't-sun' : 't-dim'}">${KIND_ICON.tool}</span>
        <div class="grow"><small class="over">Tools</small>${lo.tools.length ? `<b>${lo.tools.map((t) => esc(t.name)).join(', ')}</b>` : '<span class="muted">None</span>'}</div></li>
    </ul>
    ${s.inventory.length ? '' : `<button class="btn alt" data-act="tab" data-arg="locker">Add gear in Locker ${I.chevron}</button>`}
  </section>`;
}
