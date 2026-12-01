import { I } from '../icons.js';
import { money } from '../logic.js';

// Start/stop + "Done it" for a ready money method. Shared by Ops play cards and Earn cards.
export function runButtons(m, s, small = false) {
  const sz = small ? ' sm-btn' : '';
  const t = s.timer;
  if (t && t.id === m.id) {
    return `<div class="run-row"><span class="running">${I.clock}<b class="num" data-elapsed="${t.start}"></b></span>
      <button class="btn${sz}" data-act="stopRun">Stop & log</button></div>`;
  }
  const done = `<button class="btn${small ? ' alt' : ''}${sz}" data-act="completeRun" data-arg="${m.id}">Done it${m.mid ? ` · <span class="num">+${money(m.mid)}</span>` : ''}</button>`;
  return `<div class="run-row">
    <button class="btn alt${sz}" data-act="startRun" data-arg="${m.id}" ${t ? 'disabled title="Another run is being timed"' : ''}>${I.clock} Start run</button>${done}</div>`;
}

