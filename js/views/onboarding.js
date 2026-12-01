// First-run (and re-runnable) setup that locates the player without spoilers.
// Rules: never render a chapter's length, the number of chapters, a chapter's name, or any
// mission title beyond the single one the player says they're on (blurred until tapped).
import { I, KIND_ICON } from '../icons.js';
import * as account from '../account.js';
import { saveLabel, signInLabel } from '../passkey.js';
import { esc, pad, money, unlocked, owns, minChapter, chapterLen, chapterStart, chapterHasTitles, locate, gateLabel, storyDone } from '../logic.js';

export const OB_STEPS = ['welcome', 'chapter', 'mission', 'cash', 'gear', 'save', 'done'];

export function newOnboarding(s, D) {
  const done = storyDone(D, s.progress);
  const m = D.missions[Math.min(s.progress, D.missions.length - 1)];
  return {
    step: 'welcome',
    chapter: s.onboarded ? m.chapter : minChapter(D),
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
  ${ob.rerun ? '' : `${account.supported() ? `<button class="btn-text ob-restore" data-act="signIn">${I.lock} Already saved your board? ${signInLabel()}</button>` : ''}
  <label class="btn-text ob-restore">${I.upload} Restore from a save card<input type="file" accept="image/*,.json,application/json" data-import hidden></label>`}`;
}

// Onboarding never shows chapter titles: the stepper passes through chapters you haven't reached.
const chLabel = (id) => (id === 0 ? 'Prologue' : `Chapter ${id}`);

function chapter(ob, D) {
  return `
  <div class="ob-q"><h2>Which chapter are you in?</h2>
    <p>Check the chapter title card or your pause menu. Numbers only, no names.</p></div>
  <div class="ob-stepper">
    <button class="round lg" data-act="obChapter" data-arg="-1" ${ob.chapter <= minChapter(D) ? 'disabled' : ''} aria-label="Previous chapter">${I.minus}</button>
    <div class="ob-val"><b>${ob.chapter === 0 ? 'P' : ob.chapter}</b><small>${chLabel(ob.chapter)}</small></div>
    <button class="round lg" data-act="obChapter" data-arg="1" aria-label="Next chapter">${I.plus}</button>
  </div>
  ${nav('mission', `I'm in ${chLabel(ob.chapter)}`)}`;
}

// Count first (never shows the chapter's length), then optionally confirm by revealing the
// title of the one mission the player says they're on. Nothing else is ever named.
function mission(ob, D) {
  const label = chLabel(ob.chapter);
  const len = chapterLen(D, ob.chapter);
  const atEnd = ob.k >= len;
  const current = !atEnd && chapterHasTitles(D, ob.chapter) ? D.missions[chapterStart(D, ob.chapter) + ob.k] : null;
  return `
  <div class="ob-q"><h2>How many ${label} story missions have you finished?</h2>
    <p>Count completed story missions in this chapter. Side activities don't count.</p></div>
  <div class="ob-stepper">
    <button class="round lg" data-act="obCount" data-arg="-1" ${ob.k === 0 ? 'disabled' : ''} aria-label="Fewer">${I.minus}</button>
    <div class="ob-val"><b>${ob.k}</b><small>finished</small></div>
    <button class="round lg" data-act="obCount" data-arg="1" ${atEnd ? 'disabled' : ''} aria-label="More">${I.plus}</button>
  </div>
  ${current ? `
  <button class="ob-title ${ob.reveal ? 'shown' : ''}" data-act="obReveal" aria-label="Reveal the title of the mission you're on">
    <small>Check: the mission you're on now</small>
    <b>${ob.reveal ? esc(current.title) : 'Tap to reveal its title'}</b>
    ${!ob.reveal ? `<span class="ob-eye">${I.eye}</span>` : ''}
  </button>
  <p class="ob-safe">Only reveal it if you've at least started your current mission. If the name doesn't match, adjust the count.</p>` : ''}
  ${atEnd ? `<p class="ob-safe">That's the whole chapter, so we'll put you at the start of the next one.</p>` : ''}
  ${nav('cash', 'Lock it in')}
  <p class="ob-safe">Not sure? Pick the lower number. Being placed too early is always spoiler-safe, and you can tap <b>Mission done</b> later.</p>`;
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
  const groups = [['gear', 'Gear'], ['vehicle', 'Vehicles'], ['tool', 'Tools'], ['property', 'Properties']];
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
  ${account.supported() && !account.info().signedIn ? `
  <div class="ob-card ob-offer">
    <span class="tile t-sun">${I.shield}</span>
    <div><b>Keep it safe?</b>
      <small>Optional, and there's no email or password. Your board follows you to your other devices and survives cleared storage.
      <button class="linkish" data-act="sheet" data-arg="passkeyInfo">How it works</button></small></div>
  </div>
  <div class="ob-nav">
    <button class="btn" data-act="obFinishAccount">${I.shield} ${saveLabel()}</button>
    <button class="btn alt" data-act="obFinish">Open my board</button>
  </div>` : '<div class="ob-nav"><button class="btn" data-act="obFinish">Open my board</button></div>'}`;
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
