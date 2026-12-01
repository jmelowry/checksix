// Every way to make money unlocked at your progress. The point is discovery:
// surface methods you've never tried (e.g. stick-ups) and ones that just unlocked.
import { I } from '../icons.js';
import { esc, money, earnMethods, EARN_SORTS, reqLabel, catalogItem } from '../logic.js';

const CAT_ICON = {
  'Stick-ups': I.bolt, Robberies: I.vault, Heists: I.lock, 'Vehicle boosting': I.car,
  Favors: I.pin, Story: I.ops, Scouting: I.eye, 'Stashes & collectibles': I.star,
};
const heat = (n) => `<span class="heat" aria-label="heat ${n} of 5">${Array.from({ length: 5 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

function card(m, s, D, isNew, showCat = true) {
  const nudges = m.gaps.map((id) => {
    const on = s.wishlist.includes(id);
    return `<button class="nudge ${on ? 'on' : ''}" data-act="wish" data-arg="${id}">${I.star} ${on ? 'Wishlisted' : 'Would help'}: ${esc(catalogItem(D, id, s.progress).name)}</button>`;
  }).join('');
  return `
  <article class="earn ${m.ready ? '' : 'blocked'}">
    <div class="earn-head">
      <span class="tile ${m.ready ? 't-sun' : 't-dim'}">${CAT_ICON[m.category] || I.cash}</span>
      <div class="grow">${showCat ? `<small class="over">${esc(m.category)}</small>` : ''}<h3>${esc(m.name)}</h3></div>
      <div class="earn-rate"><b class="num">${money(m.perHour)}</b><small>per hour</small></div>
    </div>
    <div class="badges">
      ${isNew ? '<span class="tag sun">New</span>' : ''}
      ${m.repeatable === false ? '<span class="tag">One-off</span>' : !m.tried ? '<span class="tag fresh">Never tried</span>' : `<span class="tag">Done ×${m.tried}</span>`}
      ${m.missable ? '<span class="tag warn">Missable</span>' : ''}
      ${m.fitsMood ? '<span class="tag ok">Fits tonight</span>' : ''}
    </div>
    <p class="play-note">${esc(m.note || '')}</p>
    <div class="stats">
      <span class="stat">${I.clock}<b class="num">${m.minutes}m</b></span>
      <span class="stat">${I.flame}${heat(m.heat)}</span>
      <span class="stat">${I.cash}<b class="num">${money(m.payout[0])}–${money(m.payout[1]).slice(1)}</b></span>
    </div>
    ${m.missing.length ? `<p class="need">${I.lock} Needs ${m.missing.map((r) => esc(reqLabel(D, r, s.progress))).join(', ')}</p>` : ''}
    ${nudges ? `<div class="nudges">${nudges}</div>` : ''}
    ${m.ready ? `<button class="btn alt sm-btn" data-act="completeRun" data-arg="${m.id}">Done it · <span class="num">+${money(m.mid)}</span></button>` : ''}
  </article>`;
}

export function earn(s, D, sort, newIds) {
  const all = earnMethods(s, D).sort(EARN_SORTS[sort] || EARN_SORTS.type);
  const ready = all.filter((m) => m.ready);
  const grind = all.filter((m) => m.repeatable !== false);
  const untried = grind.filter((m) => !m.tried);
  const best = ready.filter((m) => m.repeatable !== false).sort(EARN_SORTS.pay)[0];
  let body = '';
  if (sort === 'type') {
    const cats = [...new Set(all.map((m) => m.category))];
    body = cats.map((c) => `<section><h2>${esc(c)}</h2>${all.filter((m) => m.category === c).map((m) => card(m, s, D, newIds.has(m.id), false)).join('')}</section>`).join('');
  } else {
    body = `<section>${all.map((m) => card(m, s, D, newIds.has(m.id))).join('')}</section>`;
  }
  return `
  <h1 class="ptitle">Earn<small>Every way to make money you've unlocked</small></h1>
  <div class="earn-sum">
    <div><b class="num">${all.length}</b><small>ways open</small></div>
    <div><b class="num">${ready.length}</b><small>ready now</small></div>
    <div><b class="num t-fresh">${untried.length}</b><small>never tried</small></div>
  </div>
  ${best ? `<div class="note good">${I.bolt}<span>Best repeatable rate right now: <b>${esc(best.name)}</b>, about ${money(best.perHour)}/hr.</span></div>` : ''}
  ${untried.length && untried.length < grind.length ?`<div class="note fresh">${I.eye}<span>You haven't tried ${untried.slice(0, 3).map((m) => `<b>${esc(m.name)}</b>`).join(', ')}${untried.length > 3 ? ` and ${untried.length - 3} more` : ''}.</span></div>` : ''}
  <div class="seg" style="margin-top:16px">${[['type', 'By type'], ['pay', 'Best pay'], ['heat', 'Lowest heat']].map(([k, v]) =>
    `<button class="${sort === k ? 'on' : ''}" data-act="earnSort" data-arg="${k}">${v}</button>`).join('')}</div>
  ${body || '<p class="empty">Nothing unlocked yet.</p>'}
  <p class="foot">${I.lock} More ways to earn open up as the story moves on. Rates are estimates.</p>`;
}
