import { esc, money, exposure, hygiene, chapterFor, gateLabel, storyDone, cutoffImminent } from '../logic.js';

export function header(s, D) {
  const done = storyDone(D, s.progress);
  const ch = chapterFor(D, s.progress);
  const ex = exposure(s, D);
  const hy = hygiene(s, D);
  const pct = ex.total ? Math.round((ex.prot / ex.total) * 100) : 100;
  return `
  <div class="hdr-top">
    <div class="brand">LEONIDA <b>FIELD OPS</b></div>
    <button class="ghost sm" data-act="sheet" data-arg="ritual">End session</button>
    <button class="icon" data-act="sheet" data-arg="menu" aria-label="Menu">⋯</button>
  </div>
  <div class="gate">
    <button class="step" data-act="progress" data-arg="-1" aria-label="Undo one mission" ${s.progress === 0 ? 'disabled' : ''}>−</button>
    <div class="gate-mid">
      <div class="mono gate-id">${done ? 'STORY COMPLETE' : gateLabel(D, s.progress)}</div>
      <div class="gate-sub">${done ? 'All chapters unlocked' : `${esc(ch.name)} · mission [redacted]`}</div>
    </div>
    <button class="step wide" data-act="progress" data-arg="1" ${done ? 'disabled' : ''}>+1 Mission</button>
  </div>
  <div class="gauges">
    <button class="cashbar" data-act="sheet" data-arg="cash" aria-label="Edit cash">
      <div class="bar"><i class="prot" style="width:${pct}%"></i><i class="exp lvl-${ex.level}" style="width:${100 - pct}%"></i></div>
      <div class="bar-legend mono"><span class="t-mint">${money(ex.prot)} safe</span><span class="t-${ex.level}">${money(ex.exp)} exposed</span></div>
    </button>
    <button class="pill mono lvl-${hy.level}" data-act="tab" data-arg="vault">${hy.label}</button>
  </div>
  ${cutoffImminent(D, s.progress) ? `
  <div class="radar"><span>⚠ Point of no return on this mission. Sweep missables, bank cash, anchor-save.</span>
    <button data-act="tab" data-arg="vault">Radar</button></div>` : ''}`;
}
