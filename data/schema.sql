-- Check Six game data. Source of truth is this file plus data.sql (plain text, PR-friendly).
-- `npm run data` builds data/checksix.db and data/game-data.json from them.
--
-- Conventions
--   unlock      = story missions completed before the row may appear in the app (spoiler wall).
--   confidence  = high (several sources agree) | medium (one specific source) | low (inferred / vague source)
--   source_ids  = comma-separated ids from `sources`
--   JSON columns hold small arrays as text, e.g. '["balanced","heat"]'.

CREATE TABLE meta (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE sources (
  id       TEXT PRIMARY KEY,
  title    TEXT NOT NULL,
  url      TEXT NOT NULL,
  accessed TEXT NOT NULL,           -- YYYY-MM-DD
  notes    TEXT
);

CREATE TABLE chapters (
  id   INTEGER PRIMARY KEY,
  name TEXT NOT NULL
);

-- seq is the play-order position (1-based). Rows with seq NULL are candidates that not every
-- source lists; they stay in the database for verification but are not exported to the app.
CREATE TABLE missions (
  id         INTEGER PRIMARY KEY,
  seq        INTEGER UNIQUE,
  chapter    INTEGER NOT NULL REFERENCES chapters(id),
  title      TEXT NOT NULL,
  ponr       INTEGER NOT NULL DEFAULT 0,  -- 1 = anchor-save before starting this one
  ponr_note  TEXT,                        -- spoiler-free, actionable advice shown on the radar
  status     TEXT NOT NULL DEFAULT 'listed' CHECK (status IN ('listed', 'disputed')),
  alt_titles TEXT,                        -- other spellings seen in sources
  source_ids TEXT NOT NULL
);

CREATE TABLE methods (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  category    TEXT NOT NULL,
  moods       TEXT NOT NULL,              -- JSON array
  repeatable  INTEGER NOT NULL DEFAULT 1,
  unlock      INTEGER NOT NULL,
  expires     INTEGER,                    -- missables: gone once this many missions are done (NULL = never)
  minutes     INTEGER,                    -- NULL = unknown
  heat        INTEGER NOT NULL CHECK (heat BETWEEN 1 AND 5),
  payout_low  INTEGER,                    -- NULL = unknown
  payout_high INTEGER,
  requires    TEXT NOT NULL DEFAULT '[]', -- JSON array: catalog ids, "kind:<k>", "slot:<s>"
  recommends  TEXT NOT NULL DEFAULT '[]',
  missable    INTEGER NOT NULL DEFAULT 0,
  note        TEXT NOT NULL,
  confidence  TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  source_ids  TEXT NOT NULL
);

-- Things you can lose for good. Shown only while unlock <= progress < expires, so the checklist
-- never mentions anything ahead of the player. For something inside a mission, the window is just
-- that mission (unlock = seq - 1, expires = seq) and the text must not name it: the app keeps the
-- next mission's title hidden. Nothing in the app ever says how far away `expires` is.
CREATE TABLE missables (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,               -- short, spoiler-safe
  hint       TEXT NOT NULL,               -- what to do, in our own words
  kind       TEXT NOT NULL CHECK (kind IN ('item', 'job', 'scene', 'choice', 'money')),
  unlock     INTEGER NOT NULL,
  expires    INTEGER NOT NULL,            -- gone once this many missions are done
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  source_ids TEXT NOT NULL
);

CREATE TABLE catalog (
  id         TEXT PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('gear', 'vehicle', 'tool', 'property')),
  slot       TEXT,
  name       TEXT NOT NULL,
  tier       INTEGER NOT NULL DEFAULT 1,
  price      INTEGER NOT NULL,            -- 0 = free / story reward
  unlock     INTEGER NOT NULL,
  capacity   INTEGER,                     -- garage spots
  note       TEXT,
  confidence TEXT NOT NULL CHECK (confidence IN ('high', 'medium', 'low')),
  source_ids TEXT NOT NULL
);

CREATE TABLE rules (
  id         TEXT PRIMARY KEY,
  type       TEXT NOT NULL,               -- 'min_bank'
  amount     INTEGER NOT NULL,
  unlock     INTEGER NOT NULL,
  label      TEXT NOT NULL,
  confidence TEXT NOT NULL,
  source_ids TEXT NOT NULL
);
