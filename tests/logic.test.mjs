// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as L from '../js/logic.js';
import { defaults } from '../js/store.js';

const D = JSON.parse(readFileSync(new URL('./fixtures/game-data.json', import.meta.url)));
const state = (over = {}) => ({ ...defaults(), ...over });

test('spoiler firewall hides anything past progress', () => {
  const at0 = L.unlocked(D.catalog, 0).map((c) => c.id);
  assert.ok(at0.includes('g-light-1'));
  assert.ok(!at0.includes('g-special-2'));
  assert.equal(L.catalogItem(D, 'g-special-2', 0), null);
  assert.ok(L.catalogItem(D, 'g-special-2', 22));
});

test('playbook gaps never surface locked gear', () => {
  const s = state({ progress: 10, mood: 'heat', inventory: [{ kind: 'gear', slot: 'main' }, { kind: 'vehicle' }] });
  const big = L.rankPlaybooks(s, D).find((p) => p.id === 'pb-bigscore');
  assert.ok(big.ready);
  assert.deepEqual(big.gaps, ['t-jammer']); // g-special-1 unlocks at 16
});

test('cutoff radar fires only on the PONR mission itself', () => {
  const ponrIdx = D.missions.findIndex((m) => m.ponr);
  assert.equal(L.cutoffImminent(D, ponrIdx - 1), false);
  assert.equal(L.cutoffImminent(D, ponrIdx), true);
});

test('gate labels are chapter-relative', () => {
  assert.equal(L.gateLabel(D, 0), 'CH 0 · M 01');
  assert.equal(L.gateLabel(D, 3), 'CH 1 · M 01');
});

test('exposure levels and pay order', () => {
  const s = state({ cash: { bank: 1000, pocket: 6000, stash: 0 } });
  assert.equal(L.exposure(s, D).level, 'warn');
  const cash = { bank: 1000, pocket: 500, stash: 500 };
  assert.equal(L.pay(cash, 1800), 0);
  assert.deepEqual(cash, { bank: 0, pocket: 0, stash: 200 });
});

test('simulate warns when a purchase crosses a bank threshold', () => {
  const s = state({ progress: 12, cash: { bank: 120000, pocket: 0, stash: 0 }, wishlist: ['v-gt'], simPicks: ['v-gt'] });
  const r = L.simulate(s, D);
  assert.equal(r.bankAfter, 25000);
  assert.equal(r.warnings.length, 1);
});

test('bay conflicts detected', () => {
  const s = state({ inventory: [{ kind: 'vehicle', bay: '2', name: 'A' }, { kind: 'vehicle', bay: '2', name: 'B' }] });
  assert.deepEqual(L.bayConflicts(s), [{ bay: '2', names: ['A', 'B'] }]);
});

test('earn lists every unlocked method regardless of mood', () => {
  const s = state({ progress: 6, mood: 'stealth', tried: { 'pb-pickup': 2 } });
  const ids = L.earnMethods(s, D).map((m) => m.id);
  assert.ok(ids.includes('pb-quick'));        // not a stealth-mood play, still listed
  assert.ok(!ids.includes('pb-bigscore'));     // unlocks at 10: stays hidden
  const pickup = L.earnMethods(s, D).find((m) => m.id === 'pb-pickup');
  assert.equal(pickup.tried, 2);
  assert.equal(pickup.perHour, 18000);         // 4500 mid over 15 min
  assert.deepEqual(L.unseenEarn({ ...s, seenEarn: ids.slice(1) }, D), [ids[0]]);
});

test('onboarding locate maps chapter + finished count to progress', () => {
  const ch1 = L.chapterStart(D, 1);
  assert.equal(L.locate(D, 1, 0), ch1);
  assert.equal(L.locate(D, 1, 2), ch1 + 2);
  // finishing the whole chapter lands on the next chapter's first mission
  assert.equal(L.locate(D, 1, 99), L.chapterStart(D, 2));
  assert.equal(L.chapterHasTitles(D, 1), false);
});


// The game data is not in the public repo (see docs/DATA.md); this check runs only where it exists.
const hasData = existsSync(new URL('../data/data.sql', import.meta.url));
test('real data: built JSON matches the SQL source and stays spoiler-gateable', { skip: !hasData && 'data/data.sql not present (run npm run data:pull)' }, async () => {
  const { buildDatabase, exportAppData, formatJSON } = await import('../scripts/build-data.mjs');
  const fresh = exportAppData(buildDatabase());
  assert.equal(readFileSync(new URL('../data/game-data.json', import.meta.url), 'utf8'), formatJSON(fresh), 'run npm run data');
  const max = fresh.missions.length;
  for (const row of [...fresh.catalog, ...fresh.playbooks, ...fresh.rules]) {
    assert.ok(Number.isInteger(row.unlock) && row.unlock >= 0 && row.unlock <= max, `bad unlock on ${row.id}`);
    if (row.expires != null) assert.ok(row.missable && row.expires > row.unlock && row.expires <= max, `bad expires on ${row.id}`);
  }
  for (const m of fresh.missables) {
    assert.ok(Number.isInteger(m.unlock) && m.unlock >= 0 && m.unlock < m.expires && m.expires <= max, `bad window on ${m.id}`);
  }
  // a missable is listed inside its window and gone after it
  for (const pb of fresh.playbooks.filter((p) => p.expires != null)) {
    assert.ok(L.unlocked(fresh.playbooks, pb.unlock).includes(pb), `${pb.id} missing at unlock`);
    assert.ok(!L.unlocked(fresh.playbooks, pb.expires).includes(pb), `${pb.id} still listed after expiry`);
  }
  const ids = new Set(fresh.catalog.map((c) => c.id));
  for (const pb of fresh.playbooks) for (const r of [...pb.requires, ...pb.recommends]) {
    if (!r.includes(':')) assert.ok(ids.has(r), `${pb.id} references unknown item ${r}`);
  }
  // unknown payouts must not produce fake rates
  const R = L.earnMethods({ ...defaults(), progress: max }, fresh);
  for (const m of R) if (!m.payout || !m.minutes) assert.equal(m.perHour, null);
});

test('fuzzy find ranks sensibly and tolerates typos, initials and kind words', () => {
  const items = [
    { name: 'Port Gellhorn Station Garage', kind: 'property' }, { name: 'Slim Jim', kind: 'tool' },
    { name: 'Mitchell Auto Center', kind: 'property' }, { name: 'Dye pack jammer', kind: 'tool' },
  ];
  const top = (q) => L.fuzzyFind(items, q)[0]?.name;
  assert.equal(top('slim jim'), 'Slim Jim');
  assert.equal(top('slm jim'), 'Slim Jim');          // missing letter
  assert.equal(top('gellhron'), 'Port Gellhorn Station Garage'); // transposed letters
  assert.equal(top('pg'), 'Port Gellhorn Station Garage');       // initials
  assert.deepEqual(L.fuzzyFind(items, 'tool').map((i) => i.name).sort(), ['Dye pack jammer', 'Slim Jim']);
  assert.deepEqual(L.fuzzyFind(items, 'zzz'), []);
  assert.deepEqual(L.fuzzyFind(items, ''), []);
});

test('fuzzy find over unlocked items never reveals a locked one, even by exact name', async () => {
  const { addSuggestions, addable } = await import('../js/views/sheets.js');
  const locked = D.catalog.find((c) => c.unlock > 0);
  const s = state({ progress: locked.unlock - 1 });
  assert.ok(!L.fuzzyFind(addable(s, D), locked.name).includes(locked));
  assert.ok(!addSuggestions(s, D, locked.name).includes(`data-arg="${locked.id}"`));
  assert.ok(!addSuggestions(s, D, '').includes(`data-arg="${locked.id}"`));
  // and it appears once unlocked
  assert.ok(addSuggestions(state({ progress: locked.unlock }), D, locked.name).includes(`data-arg="${locked.id}"`));
});

test('missables show only inside their window, flag the next-mission ones, and sink when ticked', () => {
  const D2 = { ...D, missables: [
    { id: 'a', title: 'A', hint: '', kind: 'item', unlock: 4, expires: 5 },
    { id: 'b', title: 'B', hint: '', kind: 'job', unlock: 2, expires: 9 },
    { id: 'c', title: 'C', hint: '', kind: 'item', unlock: 6, expires: 8 },
  ] };
  const ids = (p, t = []) => L.openMissables(state({ progress: p, ticked: t }), D2).map((m) => `${m.id}${m.soon ? '!' : ''}${m.done ? '✓' : ''}`);
  assert.deepEqual(ids(1), []);
  assert.deepEqual(ids(4), ['a!', 'b']);          // a closes after the next mission
  assert.deepEqual(ids(5), ['b']);                // a is gone, c not open yet: never mentioned early
  assert.deepEqual(ids(8), ['b!']);
  assert.deepEqual(ids(4, ['a']), ['b', 'a!✓']);  // ticked sinks to the bottom (badge hidden in the UI)
  assert.equal(L.missablesPending(state({ progress: 4, ticked: ['a'] }), D2).length, 1);
});

test('your own timed runs set the rate and beat guide figures', () => {
  const s = state({ progress: 99, runs: { 'pb-quick': [{ min: 10, cash: 1000 }, { min: 20, cash: 2000 }] } });
  assert.deepEqual(L.myRate(s, 'pb-quick'), { rate: 100, runs: 2, min: 30, cash: 3000 });
  assert.equal(L.myRate(s, 'nope'), null);
  assert.equal(L.myRate(state({ runs: { x: [{ min: 0, cash: 500 }] } }), 'x'), null); // no zero-minute rates
  const m = L.earnMethods(s, D).find((p) => p.id === 'pb-quick');
  assert.ok(m.mine && m.perHour === 6000 && m.myRuns === 2);
  assert.equal(L.elapsed(65000), '1:05');
  assert.equal(L.elapsed(3725000), '1:02:05');
});

test('savings goals only count tiers unlocked so far', () => {
  const D2 = { ...D, rules: [
    { id: 'g1', type: 'savings_goal', amount: 5000, unlock: 1 },
    { id: 'g2', type: 'savings_goal', amount: 100000, unlock: 5 },
  ] };
  const at = (p, bank) => L.savingsGoal(state({ progress: p, cash: { bank, pocket: 0, stash: 0 } }), D2);
  assert.equal(at(0, 0), null);
  assert.deepEqual(at(1, 2500), { reached: false, n: 1, goal: 5000, pct: 50 });
  assert.equal(at(1, 9000).reached, true);         // goal 2 not unlocked yet, so it isn't hinted at
  assert.deepEqual(at(5, 52500), { reached: false, n: 2, goal: 100000, pct: 50 });
});

test('service worker precaches every app module, so the app works offline', async () => {
  const { readdirSync } = await import('node:fs');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const files = [
    ...readdirSync(new URL('../js/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `./js/${f}`),
    ...readdirSync(new URL('../js/views/', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `./js/views/${f}`),
  ];
  for (const f of files) assert.ok(sw.includes(`'${f}'`), `${f} missing from sw.js SHELL`);
});

test('app version and service worker cache name match', async () => {
  const { VERSION } = await import('../js/version.js');
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.ok(sw.includes(`const CACHE = '${VERSION}'`), 'bump js/version.js and sw.js together');
});

const BANNED = new Set(['gun', 'guns', 'pistol', 'rifle', 'shotgun', 'shooter', 'sniper', 'bullet', 'ammo', 'kill', 'killer', 'dead', 'death', 'blood',
  'drug', 'drugs', 'coke', 'cocaine', 'meth', 'weed', 'pill', 'pills', 'crack', 'dealer', 'gang', 'thug', 'murder', 'cartel', 'heist']);

test('callsigns: two clean words, no repeats, nothing off-limits', async () => {
  const { ADJECTIVES, NOUNS, randomName, isLegacyHandle } = await import('../server/names.js');
  for (const list of [ADJECTIVES, NOUNS]) {
    assert.equal(new Set(list.map((w) => w.toLowerCase())).size, list.length, 'duplicate word');
    for (const w of list) {
      assert.match(w, /^[A-Za-z]+( [A-Za-z]+)?$/, `odd characters in ${w}`); // never '.', used as a separator
      // Whole words only: "Hotshot" is fine, "Gun" isn't. Common sense over substring matching.
      for (const part of w.toLowerCase().split(' ')) assert.ok(!BANNED.has(part), `off-limits word ${w}`);
    }
  }
  assert.ok(ADJECTIVES.length * NOUNS.length >= 40000, 'room for 20k+ accounts with rare collisions');
  const adj = new Set(ADJECTIVES.map((w) => w.toLowerCase()));
  assert.deepEqual(NOUNS.filter((w) => adj.has(w.toLowerCase())), [], 'word in both lists');
  for (let i = 0; i < 200; i++) {
    const n = randomName();
    assert.ok(n.split(' ').length >= 2 && n.length <= 30, n);
  }
  assert.ok(isLegacyHandle('1ODB') && !isLegacyHandle('Neon Gator'));
});
