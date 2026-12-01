#!/usr/bin/env node
// Builds data/checksix.db and data/game-data.json from data/schema.sql + data/data.sql.
// Uses Node's built-in SQLite (Node 22.13+), so there are no packages to install.
//   npm run data          rebuild both files
//   node scripts/build-data.mjs --check   exit 1 if game-data.json is stale (used by tests/CI)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const path = (p) => fileURLToPath(new URL(p, root));

export function buildDatabase(file = ':memory:') {
  if (file !== ':memory:' && existsSync(file)) rmSync(file);
  const db = new DatabaseSync(file);
  db.exec(readFileSync(path('data/schema.sql'), 'utf8'));
  db.exec(readFileSync(path('data/data.sql'), 'utf8'));
  return db;
}

const json = (s) => JSON.parse(s || '[]');

// Shape the app consumes (see js/logic.js). Only `listed` missions, in play order.
export function exportAppData(db) {
  const meta = Object.fromEntries(db.prepare('SELECT key, value FROM meta').all().map((r) => [r.key, r.value]));
  const num = (k) => (meta[k] == null ? undefined : Number(meta[k]));
  const missions = db.prepare("SELECT seq, chapter, title, ponr, ponr_note FROM missions WHERE status = 'listed' ORDER BY seq").all();
  missions.forEach((m, i) => { if (m.seq !== i + 1) throw new Error(`mission seq gap at ${m.title}`); });
  return {
    meta: {
      version: meta.version,
      status: meta.status,
      pocket_limit: num('pocket_limit'),
      pocket_cap: num('pocket_cap'),
      note: 'Generated from data/*.sql by scripts/build-data.mjs. Do not edit by hand. Contains spoilers; the app gates them by progress.',
    },
    sources: db.prepare('SELECT id, title, url, accessed FROM sources ORDER BY id').all().map((r) => ({ ...r })),
    chapters: db.prepare('SELECT id, name FROM chapters ORDER BY id').all().map((r) => ({ ...r })),
    missions: missions.map((m) => ({
      chapter: m.chapter, title: m.title,
      ...(m.ponr ? { ponr: true, ponr_note: m.ponr_note } : {}),
    })),
    catalog: db.prepare('SELECT * FROM catalog ORDER BY unlock, kind, price, name').all().map((c) => ({
      id: c.id, kind: c.kind, ...(c.slot ? { slot: c.slot } : {}), name: c.name, tier: c.tier, price: c.price,
      unlock: c.unlock, ...(c.capacity ? { capacity: c.capacity } : {}), ...(c.note ? { note: c.note } : {}), confidence: c.confidence,
    })),
    playbooks: db.prepare('SELECT * FROM methods ORDER BY unlock, id').all().map((m) => ({
      id: m.id, name: m.name, category: m.category, moods: json(m.moods), unlock: m.unlock, ...(m.expires != null ? { expires: m.expires } : {}),
      minutes: m.minutes, heat: m.heat,
      payout: m.payout_low == null && m.payout_high == null ? null : [m.payout_low, m.payout_high],
      requires: json(m.requires), recommends: json(m.recommends),
      ...(m.repeatable ? {} : { repeatable: false }), ...(m.missable ? { missable: true } : {}),
      note: m.note, confidence: m.confidence,
    })),
    rules: db.prepare('SELECT id, type, amount, unlock, label FROM rules').all().map((r) => ({ ...r })),
    missables: db.prepare('SELECT id, title, hint, kind, unlock, expires FROM missables ORDER BY unlock, expires, id').all().map((r) => ({ ...r })),
  };
}

// One entry per line keeps diffs readable.
export function formatJSON(data) {
  const lines = ['{'];
  const keys = Object.keys(data);
  keys.forEach((k, ki) => {
    const end = ki < keys.length - 1 ? ',' : '';
    const v = data[k];
    if (Array.isArray(v)) {
      lines.push(`  "${k}": [`);
      v.forEach((e, i) => lines.push(`    ${JSON.stringify(e)}${i < v.length - 1 ? ',' : ''}`));
      lines.push(`  ]${end}`);
    } else {
      lines.push(`  "${k}": ${JSON.stringify(v)}${end}`);
    }
  });
  lines.push('}');
  return lines.join('\n') + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path('data/game-data.json');
  if (process.argv.includes('--check')) {
    const fresh = formatJSON(exportAppData(buildDatabase()));
    if (readFileSync(out, 'utf8') !== fresh) {
      console.error('data/game-data.json is stale. Run: npm run data');
      process.exit(1);
    }
    console.log('game-data.json is up to date');
  } else {
    const db = buildDatabase(path('data/checksix.db'));
    const data = exportAppData(db);
    db.close();
    writeFileSync(out, formatJSON(data));
    console.log(`built data/checksix.db and data/game-data.json: ${data.missions.length} missions, ${data.playbooks.length} methods, ${data.catalog.length} catalog items`);
  }
}
