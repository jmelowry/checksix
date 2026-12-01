import { BUCKETS, esc, money, pad, ago, gateLabel, cutoffImminent, exposure, hygiene, unlocked, suggestSlot } from '../logic.js';

function slotCard(x, s, D, next) {
  const st = x.stamp;
  const cls = ['slot', x.bucket, st ? 'filled' : '', s.hygiene.lastSlot === x.slot ? 'last' : '', next ? 'next' : ''].join(' ');
  return `<button class="${cls}" data-act="sheet" data-arg="slot:${x.slot}">
    <span class="sid">SLOT ${pad(x.slot)} // ${x.bucket.toUpperCase()}</span>
    ${st ? `<span class="mono">${gateLabel(D, Math.min(st.progress, s.progress))}</span>
      <span class="stag">${esc(st.tag || '—')}</span><small>${ago(st.at)}</small>`
    : `<small>${next ? 'Use next' : 'Empty'}</small>`}
  </button>`;
}

export function vault(s, D) {
  const imminent = cutoffImminent(D, s.progress);
  const ex = exposure(s, D);
  const hy = hygiene(s, D);
  // Missables come only from unlocked playbooks, so the sweep list never leaks.
  const missables = unlocked(D.playbooks, s.progress).filter((p) => p.missable);
  return `
  <section class="card">
    <h2>Cutoff radar ${imminent ? '<span class="tag warn">Amber</span>' : '<span class="tag ok">Clear</span>'}</h2>
    ${imminent ? `
      <p style="margin:0 0 8px">The mission you're on is a <b>point of no return</b>. Before you start it:</p>
      <ul class="checks">
        <li class="${missables.length ? 'bad' : 'ok'}"><span class="dot"></span><div><b>Sweep missables</b><small>${missables.map((m) => esc(m.name)).join(', ') || 'None tracked'}</small></div></li>
        <li class="${ex.exp <= ex.limit ? 'ok' : 'bad'}"><span class="dot"></span><div><b>Bank exposed cash</b><small>${money(ex.exp)} exposed</small></div>${ex.exp > ex.limit ? '<button class="ghost sm" data-act="depositAll">Deposited</button>' : ''}</li>
        <li class="${hy.level === 'ok' ? 'ok' : 'bad'}"><span class="dot"></span><div><b>Lock an anchor save</b><small>Use a chapter-anchor slot</small></div></li>
      </ul>`
    : '<p class="muted" style="margin:0">No point of no return on the current mission. The radar looks one mission ahead, never further.</p>'}
  </section>
  ${Object.entries(BUCKETS).map(([b, label]) => {
    const next = suggestSlot(s, b);
    return `<section><h2>${label}</h2><div class="slots">
      ${s.saves.filter((x) => x.bucket === b).map((x) => slotCard(x, s, D, next?.slot === x.slot)).join('')}</div></section>`;
  }).join('')}
  <section class="card"><h2>Activity</h2>
    ${s.log.length ? `<ul class="list log">${s.log.slice(0, 10).map((l) => `<li><div class="grow">${esc(l.msg)}</div><small>${ago(l.at)}</small></li>`).join('')}</ul>` : '<p class="muted" style="margin:0">Nothing yet.</p>'}
  </section>`;
}
