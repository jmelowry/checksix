-- Feedback from signed-in players only. Deleted with the account.
CREATE TABLE feedback (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('idea', 'bug', 'data', 'other')),
  message    TEXT NOT NULL,
  chapter    INTEGER NOT NULL DEFAULT 0,
  version    TEXT,
  status     TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'done')),
  note       TEXT,                          -- admin's private note
  created_at INTEGER NOT NULL
);
CREATE INDEX feedback_status ON feedback(status, created_at);
CREATE INDEX feedback_user ON feedback(user_id);
