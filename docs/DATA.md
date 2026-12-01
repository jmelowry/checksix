# Game data

> ⚠️ **Spoilers.** The data files cover the whole game: mission titles, chapter names and unlock points. The app only shows what's at or before your progress, but the files themselves hide nothing.

## How it's stored

Only the schema is in this repo. The data files are gitignored and live in a private Cloudflare R2 bucket (`checksix-data`). The bucket has no public access: a Pages Function (`functions/data/[[path]].js`) serves `game-data.json` to the app and nothing else.

| File | Where | What it is |
|---|---|---|
| [`data/schema.sql`](../data/schema.sql) | repo | Table definitions and conventions |
| `data/data.sql` | R2 `source/data.sql` | **The source of truth.** Plain-text `INSERT`s |
| `data/checksix.db` | R2 `source/checksix.db` | Built SQLite database, for querying with any SQLite tool |
| `data/game-data.json` | R2 `game-data.json` | Built file the app loads. Never edit it by hand |

Workflow (Node 22.13+ for the built-in `node:sqlite`; R2 commands need `wrangler login`):

```bash
npm run data:pull   # fetch data.sql from R2 and build the other two locally
npm run data        # rebuild checksix.db + game-data.json after editing data.sql
npm test            # also fails if game-data.json is out of date (skipped when data.sql is absent)
npm run data:push   # rebuild, then upload all three to R2; the live app picks it up on next load
```

## Rules for every row

- **`unlock`** is the number of story missions completed before the row may appear. The app filters on this before rendering anything. For example, `27` means "after the 27th story mission".
- **`source_ids`** must point at the `sources` table. Add a source row for anything new.
- **`confidence`** is `high` (several sources agree), `medium` (one specific source) or `low` (vague or inferred).
- **Don't invent numbers.** Leave `minutes`, `payout_low` or `payout_high` as `NULL` when no source states them. The app shows "Varies" rather than a made-up rate.
- **Write notes in your own words.** Don't paste text from guides or wikis. Mission titles and figures are facts and are fine.
- **Keep notes spoiler-free and actionable**, especially `ponr_note`, which appears on the radar.
- **Neutral wording:** describe methods as jobs, gear and supplies.

## Tables

- **`missions`**: play order in `seq` (103 missions, following IGN's chapter lists). Chapter 3 can mostly be played in any order, so `seq` there follows the Story Recap menu. Rows with `seq = NULL` and `status = 'disputed'` stay out of the app until someone confirms them in-game (none at the moment). `ponr = 1` makes the radar warn while that mission is next.
- **`methods`**: ways to make money. They feed the Earn and Ops tabs. `moods` is a JSON array of `stealth`, `balanced`, `heat`, `story` and `sandbox`. `requires` and `recommends` hold catalog ids (or `kind:<k>` / `slot:<s>`).
- **`catalog`**: things you can own: tools, garages (`kind = 'property'`, with `capacity`), and so on. `price = 0` means it's a free or story reward.
- **`missables`**: the "Before you move on" checklist. Each row is visible while `unlock <= progress < expires`. For something inside a mission, the window is just that mission (`unlock = seq - 1`, `expires = seq`), and the text says "next mission" without naming it, because the app keeps the next title hidden. Never write how far away a cutoff is.
- **`rules`**: `savings_goal` rows are the Family Savings goals, each shown once its tier is reached. `min_bank` rows (none right now) are thresholds for the what-if cart.
- **`meta`**: version, `pocket_limit` (when to nudge banking) and `pocket_cap`.

## Known gaps

- No source states run times, so there are no $/hour figures yet.
- The mission list now follows IGN (103). The two earlier lists (91 and 93) left out several short Chapter 2 missions. If your count looks off after updating, use *Find my place again* in the menu.
- Garage prices come from GTABase alone, and sources disagree on which BuckMe tier gives the garage discount, so the cart has no bank rules yet.
- Several unlock points are inferred (`confidence = 'low'`). Corrections from people playing are the most useful contribution.
