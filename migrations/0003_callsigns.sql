-- Callsigns ("Neon Gator") replace 4-character codes; they must be unique, ignoring case.
-- Existing codes are upgraded lazily on next sign-in (server/names.js ensureName).
CREATE UNIQUE INDEX users_handle ON users(handle COLLATE NOCASE);
