ALTER TABLE revise_settings
  ADD COLUMN IF NOT EXISTS remind_minute integer NOT NULL DEFAULT 0;

ALTER TABLE revise_settings
  DROP CONSTRAINT IF EXISTS revise_settings_remind_minute_check;

ALTER TABLE revise_settings
  ADD CONSTRAINT revise_settings_remind_minute_check
  CHECK (remind_minute BETWEEN 0 AND 59);
