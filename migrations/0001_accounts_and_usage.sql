-- Accounts are passkey-only and optional. No email, no password, no names: a user is a random id.
CREATE TABLE users (
  id         TEXT PRIMARY KEY,              -- random, base64url
  handle     TEXT NOT NULL,                 -- short code shown in passkey managers, e.g. "K7QP"
  created_at INTEGER NOT NULL
);

CREATE TABLE credentials (
  id          TEXT PRIMARY KEY,             -- WebAuthn credential id (base64url)
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  public_key  TEXT NOT NULL,                -- base64url COSE key
  counter     INTEGER NOT NULL DEFAULT 0,
  transports  TEXT,                         -- JSON array
  created_at  INTEGER NOT NULL,
  last_used   INTEGER
);
CREATE INDEX credentials_user ON credentials(user_id);

-- Session tokens live only in an HttpOnly cookie; we store their SHA-256.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- One-time WebAuthn challenges, keyed by a short-lived cookie.
CREATE TABLE challenges (
  id         TEXT PRIMARY KEY,
  challenge  TEXT NOT NULL,
  user_id    TEXT,                          -- set for registration
  expires_at INTEGER NOT NULL
);

-- The player's board, as the same JSON the app keeps in localStorage.
CREATE TABLE boards (
  user_id    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Abuse limits. key = SHA-256(daily salt + IP + action); raw IPs are never stored.
CREATE TABLE throttle (
  key        TEXT PRIMARY KEY,
  n          INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Anonymous usage: daily totals only. No user ids, no IPs, nothing per person.
CREATE TABLE usage (
  day        TEXT NOT NULL,                 -- YYYY-MM-DD (UTC)
  version    TEXT NOT NULL,
  chapter    INTEGER NOT NULL,              -- 0 = not set up yet
  mode       TEXT NOT NULL,                 -- 'installed' | 'browser'
  name       TEXT NOT NULL,                 -- e.g. tab:earn, act:startRun, session
  n          INTEGER NOT NULL,
  PRIMARY KEY (day, version, chapter, mode, name)
);

-- Timings, bucketed so percentiles can be estimated without storing samples.
CREATE TABLE perf (
  day     TEXT NOT NULL,
  version TEXT NOT NULL,
  name    TEXT NOT NULL,                    -- boot, data, render
  n       INTEGER NOT NULL,
  sum_ms  INTEGER NOT NULL,
  max_ms  INTEGER NOT NULL,
  b100    INTEGER NOT NULL DEFAULT 0,       -- < 100 ms
  b300    INTEGER NOT NULL DEFAULT 0,       -- < 300
  b1000   INTEGER NOT NULL DEFAULT 0,       -- < 1 s
  b3000   INTEGER NOT NULL DEFAULT 0,       -- < 3 s
  bslow   INTEGER NOT NULL DEFAULT 0,       -- >= 3 s
  PRIMARY KEY (day, version, name)
);
