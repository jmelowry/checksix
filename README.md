<p align="center">
  <img src="icons/icon-192.png" width="88" alt="Check Six icon: a watch face with the hand on six">
</p>

<h1 align="center">Check Six</h1>

<p align="center">
  <b>A spoiler-free second-screen app for GTA VI that watches your back.</b><br>
  It tracks cash you haven't banked, saves you haven't made, points of no return you're about to cross,<br>
  and ways to make money you forgot existed.
</p>

<p align="center">
  <a href="https://jmelowry.github.io/checksix/"><b>Open the app →</b></a>
  &nbsp;·&nbsp; Works offline &nbsp;·&nbsp; Installs to your home screen &nbsp;·&nbsp; No account, no tracking
</p>

<p align="center">
  <img src="docs/screenshots/ops.jpg" width="200" alt="Ops: story progress, save health, protected vs exposed cash, tonight's top play">
  <img src="docs/screenshots/earn.jpg" width="200" alt="Earn: every unlocked way to make money, with never-tried and new badges">
  <img src="docs/screenshots/vault.jpg" width="200" alt="Vault: the 15 manual save slots, grouped by purpose">
  <img src="docs/screenshots/onboarding.jpg" width="200" alt="Onboarding: finding your place without spoilers">
</p>

---

## Why this exists

I built this for the way I play. I lose track of cash I haven't banked, I overwrite a save I needed, and I forget whole ways of making money exist (I never did stick-ups in GTA V, so I never think of them). I keep it open on my phone next to the TV.

It's opinionated and fairly niche. It isn't a guide or a walkthrough, and it won't tell you how to beat anything. If you play the same way, it might help you too.

## What it does

- **Spoiler wall.** Set how far you are in the story and the app hides everything past that point. Future missions, unlocks and anything a mission locks behind it never appear, not even as a count.
- **Finds your place without spoilers.** Starting mid-game? Setup asks which chapter you're in and how far you've got, without naming anything you haven't reached.
- **Earn.** Every way to make money you've unlocked so far, with $/hour, heat and the gear it needs. Methods you've never tried get flagged, and ones that just unlocked get a "New" badge.
- **Ops.** Pick a mood for the session (stealth, balanced, high heat…) and get a few plays that fit it. There's also a pre-flight check (armor, cash banked, save made) and a loadout built only from gear you own.
- **Vault.** A plan for the 15 manual save slots: chapter anchors, pre-mission checkpoints and sandbox forks. It warns you one mission before a point of no return.
- **Locker.** Where your rare guns, cars and tools actually are, which garage bay each car is in (with a warning when two share one), and a what-if cart for purchases.
- **Save cards.** Back up your whole board as a picture in your Photos app, and restore by choosing it again. No files to manage.

## ⚠️ Early days: the game data is placeholder

The app's mechanics work, but `data/game-data.json` currently holds **made-up sample data**: mission counts, cutoffs, prices and payouts are invented to exercise the features. I'm filling in real data as I play. Corrections are very welcome as PRs, and [docs/DATA.md](docs/DATA.md) explains the format. Please keep contributions spoiler-safe.

## Use it on your phone

Open **[jmelowry.github.io/checksix](https://jmelowry.github.io/checksix/)**, then:
- **iPhone:** Safari → Share → *Add to Home Screen*
- **Android:** Chrome → ⋮ → *Install app*

Everything stays on your device. There's no backend and no analytics.

## Run it locally

No build step and no dependencies: plain HTML, CSS and ES modules.

```bash
npm run serve   # http://localhost:8080
npm test        # logic tests (Node 22+)
```

Design notes and trade-offs are in [DECISIONS.md](DECISIONS.md).

## Disclaimer

Unofficial fan project. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. *Grand Theft Auto* is a trademark of Take-Two Interactive.

## License

[MIT](LICENSE)
