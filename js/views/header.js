import { I } from '../icons.js';
import { esc, money, exposure, hygiene, chapterFor, gateLabel, storyDone, cutoffImminent, cutoffNote, savingsGoal } from '../logic.js';

const RING = { ok: 1, warn: 0.55, crit: 0.2 };

function ring(level) {
  const c = 2 * Math.PI * 20;
  return `<svg class="ring" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="20" class="ring-bg"/>
    <circle cx="24" cy="24" r="20" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - RING[level])}"/>
  </svg>`;
}

export function header(s, D) {
  const done = storyDone(D, s.progress);
  const ch = chapterFor(D, s.progress);
  const ex = exposure(s, D);
  const hy = hygiene(s, D);
  const pct = ex.total ? Math.round((ex.prot / ex.total) * 100) : 100;
  const sg = savingsGoal(s, D);
  return `
  <div class="appbar">
    <div class="appid"><span class="glyph">${I.six}</span>Check Six</div>
    <button class="round" data-act="sheet" data-arg="ritual" aria-label="End session">${I.power}</button>
    <button class="round" data-act="sheet" data-arg="menu" aria-label="Menu">${I.more}</button>
  </div>
  <div class="widgets">
    <div class="w w-story">
      <span class="w-label">Story</span>
      <span class="w-big num">${done ? 'Complete' : gateLabel(D, s.progress).replace(' · ', ' <i>·</i> ')}</span>
      <span class="w-sub">${done ? 'Everything unlocked' : `${esc(ch.name)} · titles hidden`}</span>
      <div class="w-steps">
        <button class="round sm" data-act="progress" data-arg="-1" aria-label="Undo one mission" ${s.progress === 0 ? 'disabled' : ''}>${I.minus}</button>
        <button class="pillbtn" data-act="progress" data-arg="1" ${done ? 'disabled' : ''}>${I.plus} Mission done</button>
      </div>
    </div>
    <button class="w w-save lvl-${hy.level}" data-act="tab" data-arg="vault" aria-label="Save health: ${hy.label}">
      <span class="w-label">Saves</span>
      <span class="ring-wrap">${ring(hy.level)}<span class="ring-ico">${I.save}</span></span>
      <span class="w-sub">${hy.label}</span>
    </button>
  </div>
  <button class="w w-cash" data-act="sheet" data-arg="cash" aria-label="Edit cash">
    <div class="cash-row">
      <div><span class="w-label">${I.shield} Protected</span><span class="w-big num t-aqua">${money(ex.prot)}</span></div>
      <div class="right"><span class="w-label">Exposed ${I.cash}</span><span class="w-big num t-${ex.level}">${money(ex.exp)}</span></div>
    </div>
    <div class="bar"><i class="prot" style="width:${pct}%"></i><i class="exp lvl-${ex.level}" style="width:${100 - pct}%"></i></div>
    ${sg ? `<div class="goal"><span>${sg.reached ? `${I.check} Every savings goal so far reached` : `${I.star} Savings goal ${sg.n}: <b class="num">${money(sg.goal)}</b>`}</span><span class="num">${sg.pct}%</span></div>
    <div class="bar thin"><i class="goal-fill" style="width:${sg.pct}%"></i></div>` : ''}
  </button>
  ${cutoffImminent(D, s.progress) ? `
  <button class="radar" data-act="tab" data-arg="vault">
    <span class="tile t-amber">${I.alert}</span>
    <span><b>Point of no return</b><small>${esc(cutoffNote(D, s.progress) || 'This mission locks things behind you. Sweep, bank, save.')}</small></span>
    ${I.chevron}
  </button>` : ''}`;
}

export const tabbar = (tab, earnDot, vaultDot) => [
  ['ops', 'Ops', I.ops], ['earn', 'Earn', I.cash], ['locker', 'Locker', I.locker], ['vault', 'Vault', I.vault],
].map(([id, label, ico]) => {
  const dot = (id === 'earn' && earnDot) || (id === 'vault' && vaultDot);
  const aria = id === 'earn' && earnDot ? 'Earn, new ways unlocked' : id === 'vault' && vaultDot ? 'Vault, something closes after your next mission' : '';
  return `<button class="${tab === id ? 'on' : ''}" data-act="tab" data-arg="${id}" ${aria ? `aria-label="${aria}"` : ''}>
  ${ico}<span>${label}</span>${dot ? '<i class="dot-new"></i>' : ''}</button>`;
}).join('');
