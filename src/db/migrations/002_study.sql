ALTER TABLE tracker_problems ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active'
  CHECK (status IN ('active', 'suspended', 'archived'));

-- Untimed and legacy attempts have no measured mode or duration.
ALTER TABLE tracker_attempts
  ADD COLUMN IF NOT EXISTS mode text CHECK (mode IN ('mental', 'full_code')),
  ADD COLUMN IF NOT EXISTS duration_seconds integer CHECK (duration_seconds >= 0),
  ADD COLUMN IF NOT EXISTS is_unseen boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS optimal boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS retention double precision NOT NULL DEFAULT 0.90;

-- Recall has one owner. The temporary override expires at New York midnight.
CREATE TABLE IF NOT EXISTS tracker_settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  desired_retention double precision NOT NULL DEFAULT 0.82 CHECK (desired_retention BETWEEN 0.80 AND 0.85),
  review_only_threshold integer NOT NULL DEFAULT 5 CHECK (review_only_threshold > 0),
  curriculum text NOT NULL DEFAULT 'sprint' CHECK (curriculum IN ('sprint', 'standard')),
  review_only_day date
);
INSERT INTO tracker_settings (singleton) VALUES (true) ON CONFLICT DO NOTHING;
