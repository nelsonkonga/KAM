-- KAM schema. Instants are timestamptz (UTC). Identifiers are English.
-- Test data never lives in this folder.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS citext;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_app') THEN
    CREATE ROLE reunion_app LOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_registry_maintenance') THEN
    CREATE ROLE reunion_registry_maintenance NOLOGIN;
  END IF;
END $$;

COMMENT ON ROLE reunion_registry_maintenance IS
  'Maintenance only. May alter registry rows to simulate tampering. Never used by the API.';

CREATE TABLE students (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL,
  full_name text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 200),
  email citext NOT NULL UNIQUE CHECK (position('@' IN email::text) > 1),
  phone text,
  sms_consent boolean NOT NULL DEFAULT false,
  password_hash text NOT NULL CHECK (char_length(password_hash) > 20),
  email_verified boolean NOT NULL DEFAULT false,
  preferred_language text NOT NULL DEFAULT 'fr' CHECK (preferred_language IN ('fr', 'en')),
  active boolean NOT NULL DEFAULT true,
  departed_at timestamptz,
  last_active_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE classrooms (
  id bigserial PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  owner_id bigint NOT NULL,
  announcement_delay_blocks integer NOT NULL DEFAULT 96 CHECK (announcement_delay_blocks >= 0),
  final_reminder_minutes integer NOT NULL DEFAULT 60 CHECK (final_reminder_minutes >= 0),
  emergency_weekly_quota integer NOT NULL DEFAULT 1 CHECK (emergency_weekly_quota >= 0),
  saturation_alert_threshold numeric(4, 3) NOT NULL DEFAULT 0.800
    CHECK (saturation_alert_threshold >= 0 AND saturation_alert_threshold <= 1),
  access_retention_months integer NOT NULL DEFAULT 12 CHECK (access_retention_months >= 1),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  archived_at timestamptz,
  access_removed_at timestamptz,
  timezone text NOT NULL DEFAULT 'Europe/Paris',
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'archived' OR archived_at IS NOT NULL)
);

CREATE UNIQUE INDEX uq_single_classroom ON classrooms ((1));

ALTER TABLE students
  ADD CONSTRAINT students_class_fk
  FOREIGN KEY (class_id) REFERENCES classrooms (id)
  DEFERRABLE INITIALLY DEFERRED;

ALTER TABLE classrooms
  ADD CONSTRAINT classrooms_owner_fk
  FOREIGN KEY (owner_id) REFERENCES students (id)
  DEFERRABLE INITIALLY DEFERRED;

CREATE TABLE timetable_block (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  day_of_week integer NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
  start_block integer NOT NULL CHECK (start_block BETWEEN 0 AND 95),
  end_block integer NOT NULL CHECK (end_block BETWEEN 1 AND 96),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  CHECK (end_block > start_block)
);

CREATE TABLE project_group (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 200),
  chief_id bigint NOT NULL REFERENCES students (id),
  attendance_taker_id bigint REFERENCES students (id),
  status text NOT NULL CHECK (status IN ('proposed', 'validated', 'refused')),
  validated_by bigint REFERENCES students (id),
  typical_duration_blocks integer NOT NULL DEFAULT 4 CHECK (typical_duration_blocks > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE group_members (
  id bigserial PRIMARY KEY,
  group_id bigint NOT NULL REFERENCES project_group (id),
  student_id bigint NOT NULL REFERENCES students (id),
  role text NOT NULL CHECK (role IN ('member', 'deputy', 'chief')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  left_at timestamptz,
  CHECK (left_at IS NULL OR left_at >= joined_at)
);

CREATE UNIQUE INDEX uq_group_member_active
  ON group_members (group_id, student_id)
  WHERE left_at IS NULL;

CREATE UNIQUE INDEX uq_one_chief
  ON group_members (group_id)
  WHERE role = 'chief' AND left_at IS NULL;

CREATE TABLE admin_grants (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  student_id bigint NOT NULL REFERENCES students (id),
  nominated_by bigint REFERENCES students (id),
  nominated_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoked_by bigint REFERENCES students (id),
  CHECK (revoked_at IS NULL OR revoked_at >= nominated_at),
  CHECK (student_id <> nominated_by)
);

CREATE UNIQUE INDEX uq_active_admin
  ON admin_grants (class_id, student_id)
  WHERE revoked_at IS NULL;

CREATE TABLE meeting (
  id bigserial PRIMARY KEY,
  group_id bigint NOT NULL REFERENCES project_group (id),
  organizer_id bigint NOT NULL REFERENCES students (id),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text NOT NULL DEFAULT '',
  status text NOT NULL CHECK (status IN ('announced', 'cancelled', 'finished')),
  announced_at timestamptz NOT NULL,
  meeting_type text NOT NULL CHECK (meeting_type IN ('in_person', 'online')),
  location text NOT NULL CHECK (char_length(location) BETWEEN 1 AND 500),
  urgent boolean NOT NULL DEFAULT false,
  urgency_reason text,
  cancellation_reason text,
  cancelled_at timestamptz,
  intermediate_reminder boolean NOT NULL DEFAULT true,
  final_reminder boolean NOT NULL DEFAULT true,
  attendance_entry_deadline timestamptz NOT NULL DEFAULT now(),
  attendance_correction_deadline timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (NOT urgent OR urgency_reason IS NOT NULL),
  CHECK (status <> 'cancelled' OR (cancellation_reason IS NOT NULL AND cancelled_at IS NOT NULL))
);

CREATE TABLE meeting_participants (
  id bigserial PRIMARY KEY,
  meeting_id bigint NOT NULL REFERENCES meeting (id),
  student_id bigint NOT NULL REFERENCES students (id),
  conflict_accepted boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  removed_at timestamptz,
  removal_reason text,
  span tstzrange NOT NULL DEFAULT 'empty'::tstzrange,
  UNIQUE (meeting_id, student_id),
  CHECK (removed_at IS NULL OR removal_reason IS NOT NULL)
);

-- Half-open ranges: a meeting that ends when another starts does not overlap.
-- conflict_accepted rows and inactive rows stay out of the safety net.
ALTER TABLE meeting_participants
  ADD CONSTRAINT meeting_participants_no_overlap
  EXCLUDE USING gist (student_id WITH =, span WITH &&)
  WHERE (active AND NOT conflict_accepted);

CREATE TABLE notification (
  id bigserial PRIMARY KEY,
  meeting_id bigint REFERENCES meeting (id),
  vote_id bigint,
  student_id bigint NOT NULL REFERENCES students (id),
  notification_type text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('application', 'push', 'email', 'sms')),
  send_at timestamptz NOT NULL,
  sent_at timestamptz,
  status text NOT NULL CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  read_at timestamptz,
  title text NOT NULL,
  body text NOT NULL,
  dedupe_key text NOT NULL UNIQUE,
  provider_message_id text,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  -- At most one parent. Both null is reserved for alerts that are neither a meeting nor a vote.
  CHECK (meeting_id IS NULL OR vote_id IS NULL)
);

CREATE TABLE push_subscription (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth_key text NOT NULL,
  device text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_success_at timestamptz
);

CREATE TABLE attendance (
  id bigserial PRIMARY KEY,
  meeting_id bigint NOT NULL REFERENCES meeting (id),
  student_id bigint NOT NULL REFERENCES students (id),
  present boolean NOT NULL,
  recorded_by bigint NOT NULL REFERENCES students (id),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  correction_deadline timestamptz NOT NULL,
  correction_reason text,
  UNIQUE (meeting_id, student_id)
);

CREATE TABLE group_change_requests (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  from_group_id bigint REFERENCES project_group (id),
  to_group_id bigint NOT NULL REFERENCES project_group (id),
  departure_agreed_at timestamptz,
  departure_agreed_by bigint REFERENCES students (id),
  arrival_agreed_at timestamptz,
  arrival_agreed_by bigint REFERENCES students (id),
  student_confirmed_at timestamptz,
  decided_at timestamptz,
  status text NOT NULL CHECK (status IN ('pending', 'accepted', 'refused', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (from_group_id IS NULL OR from_group_id <> to_group_id)
);

CREATE TABLE vote (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  level text NOT NULL CHECK (level IN ('group', 'class')),
  group_id bigint REFERENCES project_group (id),
  launched_by bigint NOT NULL REFERENCES students (id),
  question text NOT NULL CHECK (char_length(question) BETWEEN 1 AND 500),
  options jsonb NOT NULL,
  purpose text NOT NULL DEFAULT 'ordinary' CHECK (purpose IN ('ordinary', 'chief_succession')),
  topic text NOT NULL DEFAULT 'ordinary' CHECK (topic = 'ordinary'),
  starts_at timestamptz NOT NULL,
  deadline timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('open', 'closed')),
  result_option text,
  tied boolean NOT NULL DEFAULT false,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (level = 'group' AND group_id IS NOT NULL)
    OR (level = 'class' AND group_id IS NULL)
  ),
  CHECK (deadline >= starts_at + interval '24 hours'),
  CHECK (deadline <= starts_at + interval '7 days'),
  CHECK (jsonb_typeof(options) = 'array'),
  CHECK (jsonb_array_length(options) >= 2)
);

ALTER TABLE notification
  ADD CONSTRAINT notification_vote_fk
  FOREIGN KEY (vote_id) REFERENCES vote (id);

CREATE TABLE vote_eligible (
  vote_id bigint NOT NULL REFERENCES vote (id),
  student_id bigint NOT NULL REFERENCES students (id),
  PRIMARY KEY (vote_id, student_id)
);

CREATE TABLE vote_ballot (
  vote_id bigint NOT NULL REFERENCES vote (id),
  student_id bigint NOT NULL REFERENCES students (id),
  option_key text NOT NULL,
  cast_at timestamptz NOT NULL,
  PRIMARY KEY (vote_id, student_id)
);

CREATE TABLE auth_tokens (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  purpose text NOT NULL CHECK (purpose IN ('email_verify', 'password_reset', 'email_change')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE registry_entries (
  id bigserial PRIMARY KEY,
  occurred_at timestamptz NOT NULL,
  event_type text NOT NULL,
  actor_id bigint REFERENCES students (id),
  payload jsonb NOT NULL,
  prev_hash text NOT NULL,
  hash text NOT NULL UNIQUE
);

COMMENT ON TABLE registry_entries IS
  'Append-only. The API role has SELECT only. Writes go through append_registry_entry.';

-- Genesis prev_hash, 64 zero hex digits. Documented and tested.
COMMENT ON COLUMN registry_entries.prev_hash IS
  'SHA-256 chain. The first row uses 0000000000000000000000000000000000000000000000000000000000000000.';
