-- flyway:executeInTransaction=false
-- Module Réviser : matières versionnées, progression personnelle, signalements.

CREATE OR REPLACE FUNCTION registry_event_allowed(p_event_type text) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT p_event_type IN (
    'meeting_announced', 'meeting_cancelled', 'meeting_moved',
    'participant_added', 'participant_removed',
    'notification_sent', 'notification_failed', 'notification_retried',
    'email_delivery_status', 'push_sent', 'push_expired',
    'attendance_recorded', 'attendance_corrected',
    'vote_launched', 'vote_closed', 'non_voter_recorded',
    'admin_granted', 'admin_revoked',
    'ownership_transferred', 'ownership_succession',
    'class_param_changed', 'timetable_changed',
    'group_proposed', 'group_validated', 'group_refused',
    'chief_designated', 'chief_unreachable_noted',
    'group_change_accepted', 'conflict_accepted',
    'member_removed', 'student_departed',
    'access_expired', 'access_reopened',
    'login', 'login_failed', 'password_changed', 'email_changed',
    'member_added', 'member_role_changed', 'group_change_requested', 'vote_cast',
    'subject_imported', 'subject_published', 'subject_restored', 'subject_deleted',
    'subject_manager_granted', 'subject_manager_revoked'
  )
$$;

CREATE TABLE subjects (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 80),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  published_version_id bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (class_id, slug)
);

CREATE TABLE subject_versions (
  id bigserial PRIMARY KEY,
  subject_id bigint NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
  version_number integer NOT NULL CHECK (version_number >= 1),
  pack jsonb NOT NULL,
  fingerprint text NOT NULL,
  author_id bigint NOT NULL REFERENCES students (id),
  notes text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, version_number)
);

ALTER TABLE subjects
  ADD CONSTRAINT subjects_published_version_fk
  FOREIGN KEY (published_version_id) REFERENCES subject_versions (id);

CREATE TABLE subject_media (
  id bigserial PRIMARY KEY,
  subject_id bigint NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
  version_id bigint NOT NULL REFERENCES subject_versions (id) ON DELETE CASCADE,
  filename text NOT NULL CHECK (filename ~ '^[A-Za-z0-9._-]{1,120}$' AND filename NOT LIKE '%..%'),
  mime_type text NOT NULL CHECK (mime_type IN ('image/webp', 'image/png', 'image/jpeg', 'image/gif', 'image/svg+xml')),
  bytes bytea NOT NULL,
  byte_size integer NOT NULL CHECK (byte_size > 0 AND byte_size <= 2097152),
  UNIQUE (version_id, filename)
);

CREATE TABLE subject_managers (
  subject_id bigint NOT NULL REFERENCES subjects (id) ON DELETE CASCADE,
  student_id bigint NOT NULL REFERENCES students (id),
  granted_by bigint NOT NULL REFERENCES students (id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  PRIMARY KEY (subject_id, student_id, granted_at)
);

CREATE TABLE review_events (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  subject_id bigint NOT NULL REFERENCES subjects (id),
  item_id text NOT NULL,
  client_event_id uuid NOT NULL,
  client_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  result text NOT NULL CHECK (result IN ('correct', 'incorrect', 'partial', 'skipped', 'again', 'hard', 'good', 'easy')),
  confidence text CHECK (confidence IS NULL OR confidence IN ('low', 'medium', 'high')),
  duration_ms integer CHECK (duration_ms IS NULL OR duration_ms >= 0),
  mode text NOT NULL CHECK (mode IN ('practice', 'exam', 'review', 'fsrs')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  UNIQUE (student_id, client_event_id)
);

CREATE INDEX idx_review_events_student_subject ON review_events (student_id, subject_id, id);

CREATE TABLE card_state (
  student_id bigint NOT NULL REFERENCES students (id),
  subject_id bigint NOT NULL REFERENCES subjects (id),
  item_id text NOT NULL,
  due_at timestamptz,
  stability double precision,
  difficulty double precision,
  reps integer NOT NULL DEFAULT 0,
  lapses integer NOT NULL DEFAULT 0,
  last_result text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, subject_id, item_id)
);

CREATE TABLE exam_attempts (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  subject_id bigint NOT NULL REFERENCES subjects (id),
  format_id text NOT NULL,
  started_at timestamptz NOT NULL,
  finished_at timestamptz,
  duration_seconds integer,
  score numeric(6, 2),
  max_score numeric(6, 2),
  grade_on_20 numeric(5, 2),
  item_ids jsonb NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  official_replay boolean NOT NULL DEFAULT false
);

CREATE TABLE revise_settings (
  student_id bigint NOT NULL REFERENCES students (id),
  subject_id bigint NOT NULL REFERENCES subjects (id),
  exam_at date,
  exam_label text,
  score_correct numeric(6, 3) NOT NULL DEFAULT 0.5,
  score_wrong numeric(6, 3) NOT NULL DEFAULT -1,
  score_blank numeric(6, 3) NOT NULL DEFAULT 0,
  daily_goal integer NOT NULL DEFAULT 20 CHECK (daily_goal BETWEEN 1 AND 200),
  new_per_day integer NOT NULL DEFAULT 10 CHECK (new_per_day BETWEEN 0 AND 100),
  retention numeric(4, 3) NOT NULL DEFAULT 0.900 CHECK (retention BETWEEN 0.700 AND 0.990),
  review_limit integer NOT NULL DEFAULT 80 CHECK (review_limit BETWEEN 1 AND 400),
  remind boolean NOT NULL DEFAULT false,
  remind_hour integer NOT NULL DEFAULT 19 CHECK (remind_hour BETWEEN 0 AND 23),
  quiet_start integer,
  quiet_end integer,
  timezone text NOT NULL DEFAULT 'Europe/Paris',
  last_reminded_on date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (student_id, subject_id)
);

CREATE TABLE content_reports (
  id bigserial PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES students (id),
  subject_id bigint NOT NULL REFERENCES subjects (id),
  item_id text NOT NULL,
  message text NOT NULL CHECK (char_length(message) BETWEEN 4 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by bigint REFERENCES students (id)
);

CREATE INDEX idx_content_reports_subject ON content_reports (subject_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON subjects, subject_versions, subject_media, subject_managers,
  review_events, card_state, exam_attempts, revise_settings, content_reports TO reunion_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO reunion_app;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'subjects', 'subject_versions', 'subject_media', 'subject_managers',
    'review_events', 'card_state', 'exam_attempts', 'revise_settings', 'content_reports'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I NO FORCE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS reunion_app_all ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY reunion_app_all ON public.%I FOR ALL TO reunion_app USING (true) WITH CHECK (true)',
      table_name
    );
  END LOOP;
END $$;
