-- Objectif collectif de révision par matière.

ALTER TABLE subjects
  ADD COLUMN class_daily_goal integer NOT NULL DEFAULT 20
    CHECK (class_daily_goal BETWEEN 1 AND 200);
