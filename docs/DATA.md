# Game data format

All game knowledge lives in [`data/game-data.json`](../data/game-data.json). The app makes no other network requests.

**Spoiler rule:** every entry has an `unlock` value, the number of story missions completed before the entry may appear. The app filters on this before rendering, so entries past your progress never reach the UI.

## `missions[]`

The story missions in order. Progress is "missions completed", so `missions[progress]` is the mission you're on.

| Field | Meaning |
|---|---|
| `chapter` | Chapter id (matches `chapters[].id`) |
| `ponr` | `true` if this mission is a point of no return. The Vault radar warns while you're on it. |
| `title` | Optional. If **every** mission in a chapter has a title, onboarding walks you forward one mission at a time, with each title blurred until you tap it. Otherwise it asks how many missions you've finished. |

## `catalog[]`

Inventory items you can own: `id`, `kind`, `slot` (for items that fill a kit slot), `name`, `tier`, `price`, `unlock`. Copy an existing entry for the allowed `kind` and `slot` values.

## `playbooks[]`

Ways to make money. They feed both the Ops and Earn tabs.

| Field | Meaning |
|---|---|
| `category` | Grouping on Earn, such as Vehicle boosting, Favors, Stashes… |
| `moods` | Session moods it fits: `stealth`, `balanced`, `heat`, `story`, `sandbox` |
| `minutes`, `heat` (1–5), `payout` `[low, high]` | Estimates used for $/hour |
| `requires` | Must own: `slot:<slot>`, `kind:<kind>`, or a catalog id |
| `recommends` | Catalog ids that would help (shown as wishlist tips) |
| `missable` | Can be lost at a chapter cutoff |
| `repeatable` | `false` for one-offs, such as story missions |
| `note` | One spoiler-safe line |

## `rules[]`

Thresholds for the what-if cart. For now that's just `{ "type": "min_bank", "amount": 100000, "label": "…" }`.
