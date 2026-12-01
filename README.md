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
  <a href="https://check-six.pages.dev/"><b>Open the app →</b></a>
  &nbsp;·&nbsp; Works offline &nbsp;·&nbsp; Installs to your home screen &nbsp;·&nbsp; No account needed
</p>

<p align="center">
  <img src="docs/screenshots/ops.jpg" width="200" alt="Ops: story progress, save health, protected vs exposed cash, tonight's top play">
  <img src="docs/screenshots/earn.jpg" width="200" alt="Earn: every unlocked way to make money, with never-tried and new badges">
  <img src="docs/screenshots/vault.jpg" width="200" alt="Vault: the 15 manual save slots, grouped by purpose">
  <img src="docs/screenshots/onboarding.jpg" width="200" alt="Onboarding: finding your place without spoilers">
</p>

---

## Why this exists

I built this for the way I play. I lose track of cash I haven't banked, I overwrite a save I needed, and I forget whole ways of making money exist. I keep it open on my phone next to the TV.

It's opinionated and fairly niche. It isn't a guide or a walkthrough, and it won't tell you how to beat anything. If you play the same way, it might help you too.

## What it does

- **Spoiler wall.** Set how far you are in the story and the app hides everything past that point. Future missions, unlocks and anything a mission locks behind it never appear, not even as a count.
- **Finds your place without spoilers.** Starting mid-game? Setup asks which chapter you're in and how far you've got, without naming anything you haven't reached.
- **Earn.** Every way to make money you've unlocked so far, with $/hour, heat and the gear it needs. Methods you've never tried get flagged, and ones that just unlocked get a "New" badge.
- **Ops.** Pick a mood for the session (stealth, balanced, high heat…) and get a few plays that fit it. There's also a pre-flight check (supplies stocked, cash banked, save made) and a kit built only from what you own.
- **Vault.** A plan for the 15 manual save slots: chapter anchors, pre-mission checkpoints and sandbox forks. It warns you one mission before a point of no return.
- **Before you move on.** A checklist of things you can still lose for good right now: one-time pickups, outfits, timed jobs and choices. It only lists what's open at your progress, and marks anything that closes after your next mission.
- **Your own $/hour.** Time a run, log what you made, and Earn ranks methods by your real rate instead of a guess.
- **Savings goals.** The cash widget tracks your next Family Savings goal, including the bonuses for hitting them in time.
- **Locker.** Your inventory and where everything actually is, which garage bay each car is in (with a warning when two share one), and a what-if cart for purchases.
- **Save cards.** Back up your whole board as a picture in your Photos app, and restore by choosing it again. No files to manage.
- **Optional account.** Sign in with a passkey (Face ID or Touch ID, no email or password) and your board follows you between devices. Signed-in players can send feedback from the menu.

## Where the game data comes from

The story order, unlock points, points of no return, ways to earn and garage prices are compiled from community guides and wikis, and every row cites its source. The schema is in [`data/schema.sql`](data/schema.sql); the data itself is kept out of this repo and served to the app from private storage.

It's early, so expect gaps and mistakes. Where no source gives a payout or run time, the app shows "Varies" rather than guessing. Corrections from people playing are the most useful contribution: open an issue with what you saw in-game. [docs/DATA.md](docs/DATA.md) explains how the data is stored.

## Use it on your phone

Open **[check-six.pages.dev](https://check-six.pages.dev/)**, then:
- **iPhone:** Safari → Share → *Add to Home Screen*
- **Android:** Chrome → ⋮ → *Install app*

Without an account, your board stays on your device. An account is optional and passkey-only, and stores your board so it can sync. The app also sends anonymous usage totals (which screens get used, load times) with no IDs or cookies; you can turn that off in the menu, and it's off if your browser sends Do Not Track or Global Privacy Control. Details are in the [privacy page](https://check-six.pages.dev/privacy.html).

## Run it locally

The app is plain HTML, CSS and ES modules with no build step. It's hosted on Cloudflare Pages, with Pages Functions for accounts, sync, feedback and stats, a D1 database, and R2 for the game data. The only package is `@simplewebauthn/server`, for verifying passkeys. The game data isn't in this repo, so a fresh clone runs the tests (Node 22.13+) but not the app with real data.

```bash
npm test          # logic tests; the real-data check is skipped without data.sql
npm run dev       # wrangler pages dev, http://localhost:8788 (local D1 + R2)
npm run deploy    # copy the app files into dist/ and deploy to Pages
npm run stats     # anonymous usage summary from D1
npm run db:migrate  # apply migrations/ to the live D1 database
```

There's an admin console at `/admin/`. It uses the same passkey sign-in, and only account IDs in the `ADMIN_USER_IDS` secret can use it.

Design notes and trade-offs are in [DECISIONS.md](DECISIONS.md).

## Disclaimer

Unofficial fan project. Not affiliated with or endorsed by Rockstar Games or Take-Two Interactive. *Grand Theft Auto* is a trademark of Take-Two Interactive.

## License

[MIT](LICENSE)
