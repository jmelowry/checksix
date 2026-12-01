// First-run (and re-runnable) setup that locates the player without spoilers.
// Rules: never render a chapter's length, the number of chapters, or any mission
// title the player hasn't said they've reached. Titles (when the dataset has them)
// are blurred until the player taps to reveal the one they're asked about.
import { I, KIND_ICON } from '../icons.js';
import { esc, pad, money, unlocked, owns, chapterName, chapterLen, chapterStart, chapterHasTitles, locate, gateLabel, storyDone } from '../logic.js';

export const OB_STEPS = ['welcome', 'chapter', 'mission', 'cash', 'gear', 'save', 'done'];

export function newOnboarding(s, D) {
  const done = storyDone(D, s.progress);
  const m = D.missions[Math.min(s.progress, D.missions.length - 1)];
  return {
    step: 'welcome',
    chapter: s.onboarded ? m.chapter : 0,
    k: s.onboarded && !done ? s.progress - chapterStart(D, m.chapter) : 0,
    reveal: false,
    bank: s.cash.bank,
    pocket: s.cash.pocket + s.cash.stash,
    gear: [],
    slot: null,
    tag: '',
    rerun: s.onboarded,
  };
}

const dots = (step) => `<div class="ob-dots">${OB_STEPS.slice(1, -1).map((x) => `<i class="${x === step ? 'on' : OB_STEPS.indexOf(x) < OB_STEPS.indexOf(step) ? 'past' : ''}"></i>`).join('')}</div>`;
const nav = (next, label = 'Continue', skip) => `
  <div class="ob-nav">
    <button class="btn" data-act="obNext" data-arg="${next}">${label}</button>
    ${skip ? `<button class="btn-text" data-act="obNext" data-arg="${skip}">Skip for now</button>` : ''}
  </div>`;
const shell = (ob, body) => `
  <div class="ob">
    <div class="ob-top">
      ${ob.step !== 'welcome' && ob.step !== 'done' ? `<button class="round" data-act="obBack" aria-label="Back">${I.back}</button>` : '<span></span>'}
      ${ob.step !== 'welcome' && ob.step !== 'done' ? dots(ob.step) : ''}
      ${ob.rerun ? `<button class="round" data-act="obCancel" aria-label="Cancel">${I.x}</button>` : '<span></span>'}
    </div>
    ${body}
  </div>`;

function welcome(ob) {
  return `
  <div class="ob-hero">
    <div class="ob-glyph">${I.six}</div>
    <h1>${ob.rerun ? 'Find your place again' : 'Check Six'}</h1>
    <p>Watches your back in GTA VI: cash, gear, saves and cutoffs.</p>
  </div>
  <div class="ob-card">
    <div class="ob-promise"><span class="tile t-aqua">${I.lock}</span>
      <div><b>No spoilers, ever.</b><small>We'll work out where you are by asking about what you've already played. Nothing ahead of you gets named or counted.</small></div></div>
    <div class="ob-promise"><span class="tile t-sun">${I.bolt}</span>
      <div><b>About a minute.</b><small>Every step after this one can be skipped.</small></div></div>
  </div>
  ${nav('chapter', "Let's go")}
  ${ob.rerun ? '' : `<label class="btn-text ob-restore">${I.upload} Restore from a save card<input type="file" accept="image/*,.json,application/json" data-import hidden></label>`}`;
}

function chapter(ob, D) {
  return `
  <div class="ob-q"><h2>Which chapter are you in?</h2>
    <p>Check the chapter title card or your pause menu. Chapters only, no mission names yet.</p></div>
  <div class="ob-stepper">
    <button class="round lg" data-act="obChapter" data-arg="-1" ${ob.chapter === 0 ? 'disabled' : ''} aria-label="Previous chapter">${I.minus}</button>
    <div class="ob-val"><b>${ob.chapter === 0 ? 'P' : ob.chapter}</b><small>${esc(chapterName(D, ob.chapter))}</small></div>
    <button class="round lg" data-act="obChapter" data-arg="1" aria-label="Next chapter">${I.plus}</button>
  </div>
  ${nav('mission', `I'm in ${esc(chapterName(D, ob.chapter))}`)}`;
}

function mission(ob, D) {
  const name = esc(chapterName(D, ob.chapter));
  if (chapterHasTitles(D, ob.chapter)) {
    // Walk forward one mission at a time; only the asked-about title can be revealed.
    const m = D.missions[chapterStart(D, ob.chapter) + ob.k];
    if (!m) return walkDone(ob, D);
    return `
    <div class="ob-q"><h2>Have you finished this one?</h2>
      <p>${name}, story mission ${ob.k + 1}. Reveal the title only if you've at least started it.</p></div>
    <button class="ob-title ${ob.reveal ? 'shown' : ''}" data-act="obReveal">
      <small>${name} · Mission ${pad(ob.k + 1)}</small>
      <b>${ob.reveal ? esc(m.title) : 'Tap to reveal title'}</b>
      ${!ob.reveal ? `<span class="ob-eye">${I.eye}</span>` : ''}
    </button>
    <div class="ob-nav">
      <button class="btn" data-act="obWalk" data-arg="done">${I.check} Finished it</button>
      <button class="btn alt" data-act="obNext" data-arg="cash">I'm on this one</button>
      ${ob.k > 0 ? '<button class="btn-text" data-act="obWalk" data-arg="back">Oops, go back one</button>' : ''}
    </div>
    <p class="ob-safe">Not sure? Choose <b>I'm on this one</b>. Being placed too early is always spoiler-safe.</p>`;
  }
  const len = chapterLen(D, ob.chapter);
  const atEnd = ob.k >= len;
  return `
  <div class="ob-q"><h2>How many ${name} story missions have you finished?</h2>
    <p>Count the completed story missions in this chapter from your pause-menu mission list. Side activities don't count.</p></div>
  <div class="ob-stepper">
    <button class="round lg" data-act="obCount" data-arg="-1" ${ob.k === 0 ? 'disabled' : ''} aria-label="Fewer">${I.minus}</button>
    <div class="ob-val"><b>${ob.k}</b><small>finished</small></div>
    <button class="round lg" data-act="obCount" data-arg="1" ${atEnd ? 'disabled' : ''} aria-label="More">${I.plus}</button>
  </div>
  ${atEnd ? `<p class="ob-safe">That's the whole chapter, so we'll put you at the start of whatever comes next.</p>` : ''}
  ${nav('cash', 'Lock it in')}
  <p class="ob-safe">Not sure? Pick the lower number. Being placed too early is always spoiler-safe, and you can tap <b>Mission done</b> later.</p>`;
}

function walkDone(ob, D) {
  return `
  <div class="ob-q"><h2>Chapter wrapped</h2><p>You've finished all of ${esc(chapterName(D, ob.chapter))}. We'll place you at the start of what comes next.</p></div>
  ${nav('cash')}`;
}

function cash(ob) {
  return `
  <div class="ob-q"><h2>What's in the accounts?</h2><p>Rough numbers are fine. This powers the exposure meter.</p></div>
  <form data-submit="obCash" class="ob-card">
    <label class="field"><span>${I.shield} Bank / savings (protected)</span><input type="number" inputmode="numeric" min="0" name="bank" value="${ob.bank}"></label>
    <label class="field"><span>${I.cash} Cash on hand + stashes (exposed)</span><input type="number" inputmode="numeric" min="0" name="pocket" value="${ob.pocket}"></label>
    <button class="btn" type="submit">Continue</button>
  </form>
  <div class="ob-nav"><button class="btn-text" data-act="obNext" data-arg="gear">Skip for now</button></div>`;
}

function gear(ob, s, D, progress) {
  const items = unlocked(D.catalog, progress).filter((c) => !owns(s, c.id));
  const groups = [['weapon', 'Weapons'], ['vehicle', 'Vehicles'], ['tool', 'Tools'], ['property', 'Properties']];
  return `
  <div class="ob-q"><h2>Anything you'd hate to lose?</h2><p>Tap what you own. Only stuff you've unlocked is listed. You can add more later in Locker.</p></div>
  ${groups.map(([k, label]) => {
    const list = items.filter((c) => c.kind === k);
    return list.length ? `<div class="ob-group"><h3>${KIND_ICON[k]} ${label}</h3><div class="chips">${list.map((c) =>
      `<button class="chip ${ob.gear.includes(c.id) ? 'on' : ''}" data-act="obGear" data-arg="${c.id}">${esc(c.name)}</button>`).join('')}</div></div>` : '';
  }).join('') || '<p class="empty">Nothing unlocked to pick yet.</p>'}
  ${nav('save', ob.gear.length ? `Add ${ob.gear.length} item${ob.gear.length > 1 ? 's' : ''}` : 'Continue', 'save')}`;
}

function save(ob, s) {
  return `
  <div class="ob-q"><h2>Where's your latest manual save?</h2><p>Pick the slot number from the game's save screen.</p></div>
  <form data-submit="obSave">
    <div class="ob-slots">${s.saves.map((x) => `
      <label class="ob-slot"><input type="radio" name="slot" value="${x.slot}" ${ob.slot === x.slot ? 'checked' : ''}><span>${pad(x.slot)}</span></label>`).join('')}</div>
    <label class="field"><span>Tag (optional)</span><input type="text" name="tag" maxlength="40" value="${esc(ob.tag)}" placeholder="e.g. Before the big job"></label>
    <button class="btn" type="submit">Continue</button>
  </form>
  <div class="ob-nav"><button class="btn-text" data-act="obNext" data-arg="done">I haven't saved / not sure</button></div>`;
}

function done(ob, D, progress) {
  return `
  <div class="ob-hero">
    <div class="ob-glyph">${I.check}</div>
    <h1>You're set</h1>
    <p>${storyDone(D, progress) ? 'Story complete' : gateLabel(D, progress)}</p>
  </div>
  <div class="ob-card">
    <div class="kv"><span>Protected</span><b class="t-aqua num">${money(ob.bank)}</b></div>
    <div class="kv"><span>Exposed</span><b class="num">${money(ob.pocket)}</b></div>
    <div class="kv"><span>New gear tracked</span><b class="num">${ob.gear.length}</b></div>
    <div class="kv"><span>Latest save</span><b class="num">${ob.slot ? 'Slot ' + pad(ob.slot) : '—'}</b></div>
  </div>
  <div class="ob-nav"><button class="btn" data-act="obFinish">Open my board</button></div>`;
}

export function onboarding(ob, s, D) {
  const progress = locate(D, ob.chapter, ob.k);
  const body = {
    welcome: () => welcome(ob),
    chapter: () => chapter(ob, D),
    mission: () => mission(ob, D),
    cash: () => cash(ob),
    gear: () => gear(ob, s, D, progress),
    save: () => save(ob, s),
    done: () => done(ob, D, progress),
  }[ob.step]();
  return shell(ob, body);
}
