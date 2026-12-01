#!/usr/bin/env node
// Prints a usage summary from the anonymous totals in D1.  npm run stats [-- --days 30] [-- --local]
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const days = Number(args[args.indexOf('--days') + 1]) || 14;
const where = `day >= date('now', '-${days} days')`;
const q = (sql) => JSON.parse(execFileSync('wrangler', ['d1', 'execute', 'checksix', args.includes('--local') ? '--local' : '--remote', '--json', '--command', sql],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }))[0].results;
const table = (title, rows) => { console.log(`\n${title}`); rows.length ? console.table(rows) : console.log('  (none yet)'); };

console.log(`Check Six usage, last ${days} days (anonymous daily totals)`);
table('Sessions by day', q(`SELECT day, SUM(n) sessions, SUM(CASE WHEN mode='installed' THEN n END) installed FROM usage WHERE name='session' AND ${where} GROUP BY day ORDER BY day DESC`));
table('Sessions by chapter', q(`SELECT chapter, SUM(n) sessions FROM usage WHERE name='session' AND ${where} GROUP BY chapter ORDER BY chapter`));
table('Tabs', q(`SELECT name, SUM(n) n FROM usage WHERE name LIKE 'tab:%' AND ${where} GROUP BY name ORDER BY n DESC`));
table('Features and actions (top 25)', q(`SELECT name, SUM(n) n FROM usage WHERE (name LIKE 'act:%' OR name LIKE 'feature:%' OR name LIKE 'sheet:%' OR name LIKE 'sort:%' OR name LIKE 'mood:%' OR name LIKE 'view:%') AND ${where} GROUP BY name ORDER BY n DESC LIMIT 25`));
table('Performance (ms)', q(`SELECT name, version, SUM(n) n, ROUND(1.0*SUM(sum_ms)/SUM(n)) avg, MAX(max_ms) max,
  ROUND(100.0*SUM(b100+b300)/SUM(n)) pct_under_300, SUM(bslow) over_3s FROM perf WHERE ${where} GROUP BY name, version ORDER BY version DESC, name`));
table('Versions', q(`SELECT version, SUM(n) sessions FROM usage WHERE name='session' AND ${where} GROUP BY version ORDER BY version DESC`));
