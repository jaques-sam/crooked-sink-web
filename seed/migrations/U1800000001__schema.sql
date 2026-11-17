-- Crooked Sink schema. Everything the band edits lives in these tables (admin UI -> Tables).

-- One row (id = 1): site-wide texts, links and the Shows switch.
CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  shows_enabled INTEGER NOT NULL DEFAULT 0 CHECK (shows_enabled IN (0, 1)),
  tagline TEXT NOT NULL DEFAULT '',
  intro TEXT NOT NULL DEFAULT '',
  story TEXT NOT NULL DEFAULT '',
  genres TEXT NOT NULL DEFAULT '',        -- comma separated
  requirements TEXT NOT NULL DEFAULT '',  -- comma separated
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  calendly_url TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  tiktok_url TEXT NOT NULL DEFAULT '',
  youtube_url TEXT NOT NULL DEFAULT '',
  spotify_url TEXT NOT NULL DEFAULT '',
  map_lat REAL NOT NULL DEFAULT 51.0543,
  map_lon REAL NOT NULL DEFAULT 3.7174
) STRICT;

CREATE TABLE members (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  bio TEXT NOT NULL DEFAULT '',
  photo TEXT CHECK (jsonschema('std.FileUpload', photo)),
  video_url TEXT NOT NULL DEFAULT ''      -- YouTube link or .mp4/.webm URL
) STRICT;

CREATE TABLE tracks (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  title TEXT NOT NULL,
  original_artist TEXT NOT NULL DEFAULT '',
  our_version TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  audio TEXT CHECK (jsonschema('std.FileUpload', audio))
) STRICT;

CREATE TABLE slides (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  alt TEXT NOT NULL DEFAULT '',
  image TEXT CHECK (jsonschema('std.FileUpload', image))
) STRICT;

CREATE TABLE shows (
  id INTEGER PRIMARY KEY,
  date TEXT NOT NULL CHECK (date GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]T[0-9][0-9]:[0-9][0-9]'), -- 2026-12-31T20:00
  venue TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  tickets_url TEXT NOT NULL DEFAULT '',
  image TEXT CHECK (jsonschema('std.FileUpload', image))
) STRICT;

-- Monthly poll. Visitors may only INSERT votes (see config.textproto); counts are public via poll_tally.
CREATE TABLE poll_options (
  id INTEGER PRIMARY KEY,
  position INTEGER NOT NULL DEFAULT 0,
  label TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
) STRICT;

CREATE TABLE poll_votes (
  id INTEGER PRIMARY KEY,
  option_id INTEGER NOT NULL REFERENCES poll_options (id) ON DELETE CASCADE,
  visitor TEXT NOT NULL CHECK (length(visitor) BETWEEN 8 AND 64),
  month TEXT NOT NULL DEFAULT (strftime('%Y-%m', 'now'))
) STRICT;
CREATE UNIQUE INDEX poll_votes_one_per_month ON poll_votes (visitor, month);

-- SQLite forbids strftime('now') in CHECK, so the "current month only, active option only" rule is a trigger.
CREATE TRIGGER poll_votes_rules BEFORE INSERT ON poll_votes
WHEN NEW.month <> strftime('%Y-%m', 'now')
  OR NOT EXISTS (SELECT 1 FROM poll_options WHERE id = NEW.option_id AND active = 1)
BEGIN SELECT RAISE(ABORT, 'vote not allowed'); END;

-- TrailBase can't expose aggregate views, so a trigger keeps the per-month counts. A new month starts at zero by itself.
CREATE TABLE poll_tally (
  id INTEGER PRIMARY KEY,
  month TEXT NOT NULL,
  option_id INTEGER NOT NULL REFERENCES poll_options (id) ON DELETE CASCADE,
  votes INTEGER NOT NULL DEFAULT 0,
  UNIQUE (month, option_id)
) STRICT;

CREATE TRIGGER poll_votes_count AFTER INSERT ON poll_votes BEGIN
  INSERT INTO poll_tally (month, option_id, votes) VALUES (NEW.month, NEW.option_id, 1)
  ON CONFLICT (month, option_id) DO UPDATE SET votes = votes + 1;
END;

-- Booking requests from the contact form: anonymous visitors can only create; the band reads them in the admin.
-- `website` is a honeypot: humans never fill it, bots that do get a 400.
CREATE TABLE bookings (
  id INTEGER PRIMARY KEY,
  created TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M', 'now')),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  email TEXT NOT NULL CHECK (length(email) BETWEEN 3 AND 200 AND email LIKE '%_@_%'),
  event_date TEXT NOT NULL DEFAULT '' CHECK (length(event_date) <= 10),
  venue TEXT NOT NULL DEFAULT '' CHECK (length(venue) <= 200),
  event_type TEXT NOT NULL DEFAULT 'other' CHECK (event_type IN ('wedding', 'corporate', 'private', 'festival', 'other')),
  message TEXT NOT NULL DEFAULT '' CHECK (length(message) <= 2000),
  website TEXT NOT NULL DEFAULT '' CHECK (website = '')
) STRICT;
