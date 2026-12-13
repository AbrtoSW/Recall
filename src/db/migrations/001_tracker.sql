CREATE TABLE IF NOT EXISTS tracker_problems (
  slug text PRIMARY KEY,
  title text NOT NULL,
  topic text NOT NULL,
  difficulty text NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  revision integer NOT NULL CHECK (revision > 0),
  card jsonb,
  due date,
  CHECK ((card IS NULL) = (due IS NULL))
);

CREATE TABLE IF NOT EXISTS tracker_solutions (
  slug text NOT NULL REFERENCES tracker_problems(slug),
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  revision integer NOT NULL,
  created_at timestamptz NOT NULL,
  code text NOT NULL,
  language text NOT NULL,
  notes text NOT NULL,
  PRIMARY KEY (slug, id),
  UNIQUE (slug, revision)
);

CREATE TABLE IF NOT EXISTS tracker_best (
  slug text PRIMARY KEY,
  solution_id uuid NOT NULL,
  FOREIGN KEY (slug, solution_id) REFERENCES tracker_solutions(slug, id)
);

CREATE TABLE IF NOT EXISTS tracker_attempts (
  slug text NOT NULL REFERENCES tracker_problems(slug),
  revision integer NOT NULL,
  created_at timestamptz NOT NULL,
  grade smallint NOT NULL CHECK (grade BETWEEN 1 AND 4),
  solution_id uuid,
  revlog jsonb NOT NULL,
  PRIMARY KEY (slug, revision),
  FOREIGN KEY (slug, solution_id) REFERENCES tracker_solutions(slug, id)
);
