-- Court Captain Fantasy Hoops: initial PostgreSQL schema.
-- Apply to a PostgreSQL database (for example, Neon) using its SQL editor.
-- PINs are stored as plain text by request; see database/README.md for the risk.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_name TEXT NOT NULL UNIQUE,
  pin_code TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_user_name_not_blank CHECK (length(trim(user_name)) > 0),
  CONSTRAINT users_pin_code_not_blank CHECK (length(trim(pin_code)) > 0)
);

CREATE TABLE IF NOT EXISTS player_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_name TEXT NOT NULL,
  week INTEGER NOT NULL CHECK (week > 0),
  points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
  rebounds INTEGER NOT NULL DEFAULT 0 CHECK (rebounds >= 0),
  assists INTEGER NOT NULL DEFAULT 0 CHECK (assists >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT player_scores_name_week_unique UNIQUE (player_name, week),
  -- Supports a composite foreign key from picks, ensuring picked stats belong to that week.
  CONSTRAINT player_scores_id_week_unique UNIQUE (id, week),
  CONSTRAINT player_scores_name_not_blank CHECK (length(trim(player_name)) > 0)
);

CREATE TABLE IF NOT EXISTS user_picks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week INTEGER NOT NULL CHECK (week > 0),
  player_slot SMALLINT NOT NULL CHECK (player_slot BETWEEN 1 AND 7),
  player_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_picks_player_week_fk
    FOREIGN KEY (player_id, week) REFERENCES player_scores(id, week) ON DELETE RESTRICT,
  CONSTRAINT user_picks_slot_unique UNIQUE (user_id, week, player_slot),
  CONSTRAINT user_picks_player_unique UNIQUE (user_id, week, player_id)
);

CREATE TABLE IF NOT EXISTS user_scoring (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week INTEGER NOT NULL CHECK (week > 0),
  total_points NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (total_points >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT user_scoring_user_week_unique UNIQUE (user_id, week)
);

CREATE INDEX IF NOT EXISTS player_scores_week_idx ON player_scores (week);
CREATE INDEX IF NOT EXISTS user_picks_user_week_idx ON user_picks (user_id, week);
CREATE INDEX IF NOT EXISTS user_scoring_week_idx ON user_scoring (week);

-- Keep user_scoring totals in sync in the application when picks or player scores change.
-- The seven picks are stored as seven user_picks rows (player_slot 1 through 7).
