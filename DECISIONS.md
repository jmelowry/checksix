# Decisions — Leonida Field Ops

v1 answers to the spec's §6 open items. Each one is a default, picked to ship a working v0.1 quickly. Change them here first if you want something different.

| # | Question | v1 decision | Why |
|---|----------|-------------|-----|
| 1 | MVP input method | **1-tap playbook settlement + 10-second end-of-session ritual.** No OCR or voice. | OCR needs real pause and save screens to tune against. The hooks for it are listed in the README backlog. |
| 2 | Spoiler gate granularity | **Mission level.** Progress is one integer: story missions completed. Chapter is worked out from it. | The cutoff radar needs a warning exactly one mission ahead, and mission level makes that possible. `+1 Mission` is the only extra tap. |
| 3 | Jason / Lucia separation | **One household board.** | Simpler for v1. Splitting later only needs a `who` field on items and cash. |
| 4 | Game data sourcing | **A lean JSON file curated by hand** (`data/game-data.json`). | The current file is *placeholder* data for testing the mechanics (`meta.status: "placeholder"`). Replace it with verified entries. |
| 5 | Spoiler naming policy | **Anything ahead of your progress isn't in the UI at all.** The next mission shows as `[redacted]`. Locked catalog items and playbooks are filtered out when the data is queried. The radar only looks one mission ahead and never shows how far away a cutoff is. | This is the strictest reading of the "hard firewall" pillar. |
| 6 | Tech stack | **Vanilla ES modules, no build step, no dependencies.** | Deploys to GitHub Pages as-is, works offline with a small service worker, and needs no toolchain upkeep. |
| 7 | Simulate depth | **Toggle-and-preview cart.** | Multi-step turn planning stays in the backlog. |

## Other calls made while building

- **Playbook earnings go to pocket cash, not the bank.** A finished run makes you *more* exposed, so the pre-flight check and the cash bar then push you to bank it. That is the safety loop the spec describes. Flip `completeRun` in `js/app.js` if you'd rather credit the bank directly.
- **Persistence uses `localStorage`** (one JSON blob, key `lfo.state.v1`), plus `navigator.storage.persist()`. The state is tiny. IndexedDB can come later if photos or OCR captures get stored.
- **The service worker is network-first with a cache fallback.** Local development never serves stale files, and the app still works fully offline. Bump `CACHE` in `sw.js` when you release.
- **Backups are save-card PNGs, not JSON files.** On iOS a PNG goes straight into Photos and comes back through the photo picker, so you never have to deal with the Files app. The bottom of the card is a grid of cells, one bit per 6px cell, holding `LFO1 | flags | len | crc32 | deflate-raw(state JSON)`. A board with some data in it comes to about 1 KB of payload. Tested: lossless round trip, a half-size resize, and JPEG re-encoding at quality 60 and 85 all decode correctly. Crops and screenshots of the card won't decode. JSON export is still there as a fallback.
  - *Why not a QR code:* one QR holds at most about 2.9 KB, and we'd need a library to read it back, because Safari has no `BarcodeDetector`. Scanning it with the iPhone camera would open Safari, which keeps separate storage from the installed PWA. QR could come back later as a phone-to-phone transfer.
- **Every path is relative** (`./`), so the app works at `localhost:8080/` and at `<user>.github.io/<repo>/` without any changes.
