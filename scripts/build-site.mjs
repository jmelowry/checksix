#!/usr/bin/env node
// Copies only the app's own files into dist/ for Cloudflare Pages. An allowlist, so data/,
// docs, tests and anything else in the repo can never end up in the upload.
// Game data is not here: functions/data/[[path]].js serves it from the private R2 bucket.
import { cpSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = `${root}dist`;
const SITE = ['index.html', 'privacy.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons', 'admin'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const p of SITE) cpSync(`${root}${p}`, `${out}/${p}`, { recursive: true });
// Without a 404.html, Pages answers every unknown path with index.html (SPA mode). Return real 404s.
writeFileSync(`${out}/404.html`, '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · Check Six</title><body style="background:#0B0A12;color:#eee;font:16px system-ui;display:grid;place-items:center;min-height:90vh"><p>Not found. <a href="/" style="color:#2EF2C8">Open Check Six</a></p>\n');
console.log(`built dist/: ${SITE.join(', ')}, 404.html`);
