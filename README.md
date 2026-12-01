# Leonida Field Ops

A local-first PWA that works as an off-screen tactical co-pilot for GTA VI. It tracks cash exposure, loadouts built from gear you own, save hygiene across the 15 manual slots, and cutoff warnings. A hard spoiler firewall hides anything past your story progress.

No build step, no dependencies, no backend. Plain ES modules served as static files.

## Run locally

```bash
npm run serve
```

Then open http://localhost:8080. The service worker works on `localhost`, so you can test offline mode and installing the app here too. To try it on a phone on the same Wi-Fi, run `python3 -m http.server 8080` (it binds to all interfaces) and open `http://<mac-ip>:8080`. Off localhost, browsers only enable service workers and install over HTTPS, so expect those two to stay off on a LAN IP until the app is on GitHub Pages.

```bash
npm test
```

Runs the unit tests for the pure logic (spoiler gating, playbook ranking, simulate, pay order). It needs Node 22+.

## Layout

```
index.html              app shell
manifest.webmanifest    PWA manifest (all paths relative, so it also works under /<repo>/ on GH Pages)
sw.js                   network-first + offline cache; bump CACHE on release
css/app.css             Neo-Vice Tactical theme
js/app.js               boot, actions, forms, event delegation
js/store.js             state shape + localStorage persistence
js/logic.js             pure derivations; every data query goes through `unlocked()`
js/savecard.js          PNG save-card encode/decode
js/views/*.js           header, ops, locker, vault, sheets (template-string renderers)
data/game-data.json     ⚠ placeholder dataset; replace with curated entries
tests/                  node:test unit tests
DECISIONS.md            v1 answers to the spec's open questions
```

## Game data

`data/game-data.json` is **placeholder data for exercising the mechanics**. The mission counts, cutoffs, prices and unlock points in it are not real game facts. Here's how to curate it:

- `missions[]` can take an optional `title`. If every mission in a chapter has a title, onboarding switches from "how many have you finished?" to a one-at-a-time walk-through, where each title stays blurred until the player taps to reveal it.
- `missions[]` lists the story missions in order. The progress counter is "missions completed", so `missions[progress]` is the mission you're on. Set `ponr: true` on a mission to trigger the amber radar while you're on it.
- `catalog[]`, `playbooks[]` and `rules[]` each take `unlock: N`. The entry stays invisible until N story missions are done.
- Playbooks also feed the **Earn** tab, which lists every unlocked way to make money regardless of mood. Give each one a `category` (Stick-ups, Robberies, Vehicle boosting…). Set `"repeatable": false` on one-offs such as story missions so they're left out of the "best rate" and "never tried" nudges.
- Playbook `requires` and `recommends` accept `slot:<sidearm|primary|heavy|melee>`, `kind:<vehicle|tool>`, or a catalog id.

## Deploying to GitHub Pages (later)

Every path is already relative, and `.nojekyll` is in place. Push the repo, then set Pages to deploy from the default branch root. Before each release, bump `CACHE` in `sw.js`.

## Backlog

- OCR on pause and save screens (Tesseract.js), and hold-to-speak voice capture
- Separate Jason and Lucia boards (add a `who` field)
- Multi-step turn planning in Simulate
- QR phone-to-phone transfer
- Real curated dataset with a spoiler-safe naming review
