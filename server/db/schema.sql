-- Runs at the first query after every start. Each line can run again without changing anything.
CREATE TABLE IF NOT EXISTS problems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  difficulty TEXT,
  topic TEXT,
  reconstruction TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS thoughts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  problem_id UUID REFERENCES problems(id),
  raw_thought TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Version 2: every visitor has a notebook of their own. Rows from before stay, and belong to nobody.
ALTER TABLE problems ADD COLUMN IF NOT EXISTS visitor UUID;
CREATE INDEX IF NOT EXISTS problems_by_visitor ON problems (visitor, created_at DESC);
CREATE INDEX IF NOT EXISTS thoughts_by_problem ON thoughts (problem_id, created_at);

-- Version 2 as a notes app: what kind of thought it was, the task, the solution, the talk with the AI, and when to look at a page again.
ALTER TABLE thoughts ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'idea';
ALTER TABLE problems ADD COLUMN IF NOT EXISTS statement TEXT;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS solution TEXT;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS cost TEXT;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS pinned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS chat JSONB;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS review_at TIMESTAMPTZ;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS review_step INT NOT NULL DEFAULT 0;

-- Deleting a problem takes its thoughts with it.
ALTER TABLE thoughts DROP CONSTRAINT IF EXISTS thoughts_problem_id_fkey;
ALTER TABLE thoughts ADD CONSTRAINT thoughts_problem_id_fkey FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE;
