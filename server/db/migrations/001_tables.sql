-- Everything up to January 2027. Until then this file ran after every start, so each line can run on a database that has it all already.
-- From now on a file in this folder runs once. To change a table, add a new file: 002_what_it_does.sql. Never change an old one.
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

-- Version 3: not only coding problems, a page can be shown to others, the practice interview, and the text it became.
ALTER TABLE problems ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'code';
ALTER TABLE problems ADD COLUMN IF NOT EXISTS writeup TEXT;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS interview JSONB;
ALTER TABLE problems ADD COLUMN IF NOT EXISTS share_id UUID;
CREATE UNIQUE INDEX IF NOT EXISTS problems_by_share ON problems (share_id) WHERE share_id IS NOT NULL;

-- What the problem is, in easy words.
ALTER TABLE problems ADD COLUMN IF NOT EXISTS brief TEXT;

-- One row for each answer of the AI: how long it took and how big it was. Never what was asked or answered.
CREATE TABLE IF NOT EXISTS ai_calls (
  id UUID PRIMARY KEY,
  visitor UUID,
  job TEXT NOT NULL,
  model TEXT,
  first_ms INT,
  total_ms INT,
  read_tokens INT,
  wrote_tokens INT,
  ok BOOLEAN NOT NULL,
  good BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_calls_by_time ON ai_calls (created_at);

-- Answers for the example pages. Everybody asks the same things there, so the model has to work only once.
CREATE TABLE IF NOT EXISTS ai_answers (
  key TEXT PRIMARY KEY,
  text TEXT NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Deleting a problem takes its thoughts with it.
ALTER TABLE thoughts DROP CONSTRAINT IF EXISTS thoughts_problem_id_fkey;
ALTER TABLE thoughts ADD CONSTRAINT thoughts_problem_id_fkey FOREIGN KEY (problem_id) REFERENCES problems(id) ON DELETE CASCADE;

-- "Did you break the app?" What somebody wrote, until it is in my inbox and after.
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY,
  words TEXT NOT NULL,
  mail TEXT,
  about TEXT,
  place TEXT,
  browser TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  mailed_at TIMESTAMPTZ
);
