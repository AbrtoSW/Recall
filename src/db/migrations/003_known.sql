-- An import schedules a first check without inventing an FSRS review.
-- After rating, the real card's due date takes precedence.
ALTER TABLE tracker_problems ADD COLUMN IF NOT EXISTS known_due date;
