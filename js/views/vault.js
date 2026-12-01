import { I } from '../icons.js';
import { BUCKETS, esc, money, pad, ago, gateLabel, cutoffImminent, cutoffNote, exposure, hygiene, unlocked, suggestSlot, openMissables } from '../logic.js';

function slotCard(x, s, D, next) {
  const st = x.stamp;
  const cls = ['slot', x.bucket, st ? 'filled' : '', s.hygiene.lastSlot === x.slot ? 'last' : '', next ? 'next' : ''].join(' ');
  return `<button class="${cls}" data-act="sheet" data-arg="slot:${x.slot}" aria-label="Slot ${x.slot}">
    <span class="sid num">${pad(x.slot)}</span>
    ${st ? `<span class="sch num">${gateLabel(D, Math.min(st.progress, s.progress))}</span>
      <span class="stag">${esc(st.tag || 'Untitled')}</span><small>${ago(st.at)}</small>`
    : `<small class="sempty">${next ? 'Use next' : 'Empty'}</small>`}
  </button>`;
}

const MISS_ICON = { item: I.bag, job: I.bolt, scene: I.eye, choice: I.alert, money: I.cash };

// Only what's open at the current progress; ticked items sink to the bottom.
function missableList(s, D) {
  const list = openMissables(s, D);
  if (!list.length) return '';
  const left = list.filter((m) => !m.done).length;
  return `<section><h2>Before you move on ${left ? `<span class="tag warn">${left} open</span>` : '<span class="tag ok">All handled</span>'}</h2>
    <ul class="group miss">${list.map((m) => `
      <li class="${m.done ? 'done' : ''}">
        <label class="check"><input type="checkbox" data-tick="${m.id}" ${m.done ? 'checked' : ''} aria-label="Handled: ${esc(m.title)}"><span>${I.check}</span></label>
        <div class="grow"><b>${esc(m.title)}</b><small>${esc(m.hint)}</small></div>
        ${m.soon && !m.done ? '<span class="tag crit">Next mission</span>' : `<span class="tile t-dim">${MISS_ICON[m.kind] || I.bolt}</span>`}
      </li>`).join('')}</ul>
    <p class="foot">${I.lock} Only shows what you can still get at this point. Nothing ahead of you is listed.</p></section>`;
}

export function vault(s, D) {
  const imminent = cutoffImminent(D, s.progress);
  const ex = exposure(s, D);
  const hy = hygiene(s, D);
  // Missables come only from unlocked playbooks, so the sweep list never leaks.
  const missables = unlocked(D.playbooks, s.progress).filter((p) => p.missable);
  const row = (ok, ico, title, sub, fix) => `<li><span class="tile ${ok ? 't-aqua' : 't-red'}">${ok ? I.check : ico}</span>
    <div class="grow"><b>${title}</b><small>${sub}</small></div>${!ok && fix ? fix : ''}</li>`;
  return `
  <h1 class="ptitle">Vault<small>15 manual slots, used on purpose</small></h1>
  <section class="radar-card ${imminent ? 'amber' : ''}">
    <div class="radar-head"><span class="tile ${imminent ? 't-amber' : 't-aqua'}">${imminent ? I.alert : I.check}</span>
      <div><b>${imminent ? 'Point of no return' : 'Radar clear'}</b>
      <small>${imminent ? `${esc(cutoffNote(D, s.progress) || "The mission you're on locks things behind you.")} Before you start it:` : 'Nothing locks on your current mission. The radar only ever looks one mission ahead.'}</small></div></div>
    ${imminent ? `<ul class="group flat">
      ${row(!missables.length, I.bolt, 'Sweep missables', missables.map((m) => esc(m.name)).join(', ') || 'None tracked')}
      ${row(ex.exp <= ex.limit, I.cash, 'Bank exposed cash', `${money(ex.exp)} exposed`, '<button class="chip sm" data-act="depositAll">Deposited</button>')}
      ${row(hy.level === 'ok', I.save, 'Lock an anchor save', 'Use a chapter-anchor slot')}
    </ul>` : ''}
  </section>
  ${missableList(s, D)}
  ${Object.entries(BUCKETS).map(([b, label]) => {
    const next = suggestSlot(s, b);
    return `<section><h2>${label}</h2><div class="slots">
      ${s.saves.filter((x) => x.bucket === b).map((x) => slotCard(x, s, D, next?.slot === x.slot)).join('')}</div></section>`;
  }).join('')}
  <section><h2>Activity</h2>
    <ul class="group">${s.log.length ? s.log.slice(0, 10).map((l) => `<li><div class="grow">${esc(l.msg)}</div><small>${ago(l.at)}</small></li>`).join('') : '<li class="muted">Nothing yet.</li>'}</ul>
  </section>`;
}
