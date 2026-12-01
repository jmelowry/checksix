# Decisions — Check Six

v1 answers to the spec's §6 open items. Each one is a default, picked to ship a working v0.1 quickly. Change them here first if you want something different.

| # | Question | v1 decision | Why |
|---|----------|-------------|-----|
| 1 | MVP input method | **1-tap playbook settlement + 10-second end-of-session ritual.** No OCR or voice. | OCR needs real pause and save screens to tune against. The hooks for it are listed in the README backlog. |
| 2 | Spoiler gate granularity | **Mission level.** Progress is one integer: story missions completed. Chapter is worked out from it. | The cutoff radar needs a warning exactly one mission ahead, and mission level makes that possible. `+1 Mission` is the only extra tap. |
| 3 | Jason / Lucia separation | **One household board.** | Simpler for v1. Splitting later only needs a `who` field on items and cash. |
| 4 | Game data sourcing | **Compiled by hand from community guides, stored as SQL** (`data/schema.sql` + `data/data.sql`). `npm run data` builds `data/checksix.db` and `data/game-data.json` (what the app loads). The data files are kept out of the public repo and stored in a private R2 bucket; the Worker serves only `game-data.json`. | Text SQL keeps PR diffs readable, every row cites a source and a confidence level, and nothing is invented: unknown payouts and times stay `NULL`. The app loads the small JSON rather than the `.db`, because reading SQLite in the browser would mean shipping about 1 MB of WebAssembly (sql.js) for a few hundred rows. Switching to that later is straightforward. |
| 5 | Spoiler naming policy | **Anything ahead of your progress isn't in the UI at all.** The next mission shows as `[redacted]`. Locked catalog items and playbooks are filtered out when the data is queried. The radar only looks one mission ahead and never shows how far away a cutoff is. | This is the strictest reading of the "hard firewall" pillar. |
| 6 | Tech stack | **Vanilla ES modules, no build step, no dependencies.** | Deploys as-is as Cloudflare Worker static assets (a ~25-line Worker adds the R2 data route), works offline with a small service worker, and needs no toolchain upkeep. |
| 7 | Simulate depth | **Toggle-and-preview cart.** | Multi-step turn planning stays in the backlog. |

## Other calls made while building

- **Playbook earnings go to pocket cash, not the bank.** A finished run makes you *more* exposed, so the pre-flight check and the cash bar then push you to bank it. That is the safety loop the spec describes. Flip `completeRun` in `js/app.js` if you'd rather credit the bank directly.
- **Persistence uses `localStorage`** (one JSON blob, key `checksix.state.v1`, with a fallback read of the pre-rename key `lfo.state.v1`), plus `navigator.storage.persist()`. The state is tiny. IndexedDB can come later if photos or OCR captures get stored.
- **The service worker is network-first with a cache fallback.** Local development never serves stale files, and the app still works fully offline. Bump `CACHE` in `sw.js` when you release.
- **Backups are save-card PNGs, not JSON files.** On iOS a PNG goes straight into Photos and comes back through the photo picker, so you never have to deal with the Files app. The bottom of the card is a grid of cells, one bit per 6px cell, holding `CHK6 | flags | len | crc32 | deflate-raw(state JSON)`. A board with some data in it comes to about 1 KB of payload. Tested: lossless round trip, a half-size resize, and JPEG re-encoding at quality 60 and 85 all decode correctly. Crops and screenshots of the card won't decode. JSON export is still there as a fallback.
  - *Why not a QR code:* one QR holds at most about 2.9 KB, and we'd need a library to read it back, because Safari has no `BarcodeDetector`. Scanning it with the iPhone camera would open Safari, which keeps separate storage from the installed PWA. QR could come back later as a phone-to-phone transfer.
- **Onboarding finds your place without spoilers.** It runs on first launch, and "Find my place again" in the ⋯ menu re-runs it. The steps are chapter, then mission, then cash, gear and latest save; everything after the chapter question can be skipped. You only step forward through things you've already played:
  - The chapter stepper never shows how many chapters exist.
  - If the dataset has mission titles, you're walked forward one mission at a time, and each title stays blurred until you tap it. Otherwise you enter how many missions of the chapter you've finished, and the app never shows the chapter's length.
  - When you're unsure, the guidance is always to pick the earlier spot, because that's the spoiler-safe direction.
  - "Restore from a save card" on the welcome screen lets you skip setup on a new phone.
- **The look is a fictional app on an in-world phone.** It's dark glass over a neon-dusk background, with a pink→orange→gold sunset gradient, rounded system type, Settings-style icon tiles, home-screen-style widgets for story, saves and cash, and a floating pill dock. All the icons and branding are original. It doesn't reproduce any real in-game app's UI.
- **Onboarding finds your place by count, then lets you confirm by name.** You enter how many missions of your chapter you've finished. You can then reveal the title of the one mission you're on, and no other, to check it. Chapter names never appear during onboarding. Placeholder test data now lives in `tests/fixtures/` so the tests don't change every time the real data does.
- **Every path is relative** (`./`), so the app works under `npm run serve`, `wrangler dev` and the deployed Worker without changes.
- **Hosting is a Cloudflare Worker with static assets.** The repo root is the asset directory and `.assetsignore` keeps `data/`, tests, scripts and docs out of the upload. `/data/game-data.json` is read from the private R2 bucket through a binding, so there's no public bucket and no CORS, and the app's fetch path didn't change.
