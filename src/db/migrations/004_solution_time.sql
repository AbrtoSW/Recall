-- A completed solution can be saved before the user rates an attempt.
ALTER TABLE tracker_solutions ADD COLUMN IF NOT EXISTS duration_seconds integer
  CHECK (duration_seconds >= 0);
