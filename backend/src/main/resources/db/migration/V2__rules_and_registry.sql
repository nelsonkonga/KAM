-- Protective triggers, exclusion already created in V1, immutable registry.

CREATE OR REPLACE FUNCTION class_is_archived(p_class_id bigint) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT COALESCE((SELECT status = 'archived' FROM classrooms WHERE id = p_class_id), false)
$$;

CREATE OR REPLACE FUNCTION assert_timezone(p_tz text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM now() AT TIME ZONE p_tz;
EXCEPTION
  WHEN invalid_parameter_value THEN
    RAISE EXCEPTION 'bad_timezone' USING ERRCODE = '22023';
  WHEN OTHERS THEN
    RAISE EXCEPTION 'bad_timezone' USING ERRCODE = '22023';
END;
$$;

CREATE OR REPLACE FUNCTION classrooms_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM assert_timezone(NEW.timezone);
  IF TG_OP = 'UPDATE' AND OLD.status = 'archived' THEN
    IF NEW IS DISTINCT FROM OLD THEN
      IF NEW.access_removed_at IS NOT DISTINCT FROM OLD.access_removed_at
         OR NEW.name IS DISTINCT FROM OLD.name
         OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
         OR NEW.announcement_delay_blocks IS DISTINCT FROM OLD.announcement_delay_blocks
         OR NEW.final_reminder_minutes IS DISTINCT FROM OLD.final_reminder_minutes
         OR NEW.emergency_weekly_quota IS DISTINCT FROM OLD.emergency_weekly_quota
         OR NEW.saturation_alert_threshold IS DISTINCT FROM OLD.saturation_alert_threshold
         OR NEW.access_retention_months IS DISTINCT FROM OLD.access_retention_months
         OR NEW.status IS DISTINCT FROM OLD.status
         OR NEW.archived_at IS DISTINCT FROM OLD.archived_at
         OR NEW.timezone IS DISTINCT FROM OLD.timezone THEN
        RAISE EXCEPTION 'class_archived' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  IF NEW.status = 'archived' AND NEW.archived_at IS NULL THEN
    RAISE EXCEPTION 'archived_at_required' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER classrooms_guard_trg
  BEFORE INSERT OR UPDATE ON classrooms
  FOR EACH ROW EXECUTE FUNCTION classrooms_guard();

CREATE OR REPLACE FUNCTION reject_archived_class() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  cid bigint;
  row_id bigint;
BEGIN
  IF TG_TABLE_NAME = 'timetable_block' THEN
    cid := COALESCE(NEW.class_id, OLD.class_id);
  ELSIF TG_TABLE_NAME = 'project_group' THEN
    cid := COALESCE(NEW.class_id, OLD.class_id);
  ELSIF TG_TABLE_NAME = 'group_members' THEN
    SELECT class_id INTO cid FROM project_group WHERE id = COALESCE(NEW.group_id, OLD.group_id);
  ELSIF TG_TABLE_NAME = 'meeting' THEN
    SELECT class_id INTO cid FROM project_group WHERE id = COALESCE(NEW.group_id, OLD.group_id);
  ELSIF TG_TABLE_NAME = 'meeting_participants' THEN
    SELECT g.class_id INTO cid
    FROM meeting m JOIN project_group g ON g.id = m.group_id
    WHERE m.id = COALESCE(NEW.meeting_id, OLD.meeting_id);
  ELSIF TG_TABLE_NAME = 'attendance' THEN
    SELECT g.class_id INTO cid
    FROM meeting m JOIN project_group g ON g.id = m.group_id
    WHERE m.id = COALESCE(NEW.meeting_id, OLD.meeting_id);
  ELSIF TG_TABLE_NAME = 'vote' THEN
    cid := COALESCE(NEW.class_id, OLD.class_id);
  ELSIF TG_TABLE_NAME = 'vote_ballot' THEN
    SELECT class_id INTO cid FROM vote WHERE id = COALESCE(NEW.vote_id, OLD.vote_id);
  ELSIF TG_TABLE_NAME = 'group_change_requests' THEN
    SELECT class_id INTO cid FROM project_group WHERE id = COALESCE(NEW.to_group_id, OLD.to_group_id);
  END IF;
  IF class_is_archived(cid) THEN
    RAISE EXCEPTION 'class_archived' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER timetable_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON timetable_block
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER group_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON project_group
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER member_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON group_members
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER meeting_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON meeting
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER participant_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON meeting_participants
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER attendance_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON attendance
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER vote_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON vote
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER ballot_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON vote_ballot
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();
CREATE TRIGGER change_archived_trg
  BEFORE INSERT OR UPDATE OR DELETE ON group_change_requests
  FOR EACH ROW EXECUTE FUNCTION reject_archived_class();

CREATE OR REPLACE FUNCTION meeting_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  tz text;
  gstatus text;
  local_start timestamp;
  local_end timestamp;
BEGIN
  SELECT c.timezone, g.status INTO tz, gstatus
  FROM project_group g
  JOIN classrooms c ON c.id = g.class_id
  WHERE g.id = NEW.group_id;
  IF gstatus IS DISTINCT FROM 'validated' THEN
    RAISE EXCEPTION 'group_not_validated' USING ERRCODE = '23514';
  END IF;
  local_start := NEW.starts_at AT TIME ZONE tz;
  local_end := NEW.ends_at AT TIME ZONE tz;
  IF date_part('second', local_start) <> 0
     OR mod(date_part('minute', local_start)::int, 15) <> 0
     OR date_part('second', local_end) <> 0
     OR mod(date_part('minute', local_end)::int, 15) <> 0
     OR NEW.ends_at <= NEW.starts_at THEN
    RAISE EXCEPTION 'meeting_not_aligned' USING ERRCODE = '23514';
  END IF;
  NEW.attendance_entry_deadline := NEW.ends_at + interval '24 hours';
  NEW.attendance_correction_deadline := NEW.ends_at + interval '72 hours';
  RETURN NEW;
END;
$$;

CREATE TRIGGER meeting_guard_trg
  BEFORE INSERT OR UPDATE OF starts_at, ends_at, group_id, status ON meeting
  FOR EACH ROW EXECUTE FUNCTION meeting_guard();

CREATE OR REPLACE FUNCTION participant_sync() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  m meeting%ROWTYPE;
BEGIN
  SELECT * INTO m FROM meeting WHERE id = NEW.meeting_id;
  NEW.span := tstzrange(m.starts_at, m.ends_at, '[)');
  -- Cancelled meetings and removed participants leave the exclusion constraint.
  -- Finished meetings stay in it: only cancellation frees a slot.
  NEW.active := m.status <> 'cancelled' AND NEW.removed_at IS NULL;
  RETURN NEW;
END;
$$;

CREATE TRIGGER participant_sync_trg
  BEFORE INSERT OR UPDATE ON meeting_participants
  FOR EACH ROW EXECUTE FUNCTION participant_sync();

CREATE OR REPLACE FUNCTION meeting_sync_participants() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
     OR NEW.ends_at IS DISTINCT FROM OLD.ends_at THEN
    UPDATE meeting_participants
       SET span = tstzrange(NEW.starts_at, NEW.ends_at, '[)'),
           active = (NEW.status <> 'cancelled' AND removed_at IS NULL)
     WHERE meeting_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER meeting_sync_participants_trg
  AFTER UPDATE OF status, starts_at, ends_at ON meeting
  FOR EACH ROW EXECUTE FUNCTION meeting_sync_participants();

CREATE OR REPLACE FUNCTION deputy_limit() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  n integer;
BEGIN
  IF NEW.role = 'deputy' AND NEW.left_at IS NULL THEN
    SELECT count(*) INTO n
    FROM group_members
    WHERE group_id = NEW.group_id
      AND role = 'deputy'
      AND left_at IS NULL
      AND id <> COALESCE(NEW.id, 0);
    IF n >= 2 THEN
      RAISE EXCEPTION 'too_many_deputies' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER deputy_limit_trg
  BEFORE INSERT OR UPDATE ON group_members
  FOR EACH ROW EXECUTE FUNCTION deputy_limit();

CREATE OR REPLACE FUNCTION admin_grant_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  owner bigint;
  current_id bigint;
  guard integer := 0;
BEGIN
  IF TG_OP = 'DELETE' THEN
    SELECT owner_id INTO owner FROM classrooms WHERE id = OLD.class_id;
    IF OLD.student_id = owner THEN
      RAISE EXCEPTION 'owner_irrevocable' USING ERRCODE = '42501';
    END IF;
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    SELECT owner_id INTO owner FROM classrooms WHERE id = NEW.class_id;
    IF NEW.student_id = owner AND NEW.revoked_at IS NOT NULL AND OLD.revoked_at IS NULL THEN
      RAISE EXCEPTION 'owner_irrevocable' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF NEW.nominated_by IS NOT NULL THEN
    IF NEW.nominated_by = NEW.student_id THEN
      RAISE EXCEPTION 'admin_cycle' USING ERRCODE = '23514';
    END IF;
    current_id := NEW.nominated_by;
    WHILE current_id IS NOT NULL LOOP
      IF current_id = NEW.student_id THEN
        RAISE EXCEPTION 'admin_cycle' USING ERRCODE = '23514';
      END IF;
      guard := guard + 1;
      IF guard > 1000 THEN
        RAISE EXCEPTION 'admin_cycle' USING ERRCODE = '23514';
      END IF;
      SELECT nominated_by INTO current_id
      FROM admin_grants
      WHERE class_id = NEW.class_id
        AND student_id = current_id
        AND revoked_at IS NULL
      ORDER BY id DESC
      LIMIT 1;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_grant_guard_trg
  BEFORE INSERT OR UPDATE OR DELETE ON admin_grants
  FOR EACH ROW EXECUTE FUNCTION admin_grant_guard();

CREATE OR REPLACE FUNCTION attendance_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF clock_timestamp() > NEW.correction_deadline THEN
    RAISE EXCEPTION 'attendance_locked' USING ERRCODE = '42501';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.present IS DISTINCT FROM OLD.present THEN
    IF NEW.correction_reason IS NULL OR char_length(btrim(NEW.correction_reason)) = 0 THEN
      RAISE EXCEPTION 'attendance_reason_required' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER attendance_guard_trg
  BEFORE INSERT OR UPDATE ON attendance
  FOR EACH ROW EXECUTE FUNCTION attendance_guard();

-- Registry chain. Genesis prev_hash is 64 zeros.
CREATE OR REPLACE FUNCTION registry_canonical(
  p_event_type text,
  p_occurred_at timestamptz,
  p_actor_id bigint,
  p_payload jsonb
) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT p_event_type || '|' ||
         to_char(p_occurred_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '|' ||
         coalesce(p_actor_id::text, '') || '|' ||
         p_payload::text
$$;

CREATE OR REPLACE FUNCTION registry_hash(p_prev text, p_canonical text) RETURNS text
LANGUAGE sql IMMUTABLE AS $$
  SELECT encode(digest(convert_to(p_prev || p_canonical, 'UTF8'), 'sha256'), 'hex')
$$;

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
    'member_added', 'member_role_changed', 'group_change_requested', 'vote_cast'
  )
$$;

CREATE OR REPLACE FUNCTION append_registry_entry(
  p_event_type text,
  p_actor_id bigint,
  p_payload jsonb,
  p_occurred_at timestamptz
) RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prev text;
  v_canonical text;
  v_hash text;
  v_id bigint;
  v_genesis constant text := '0000000000000000000000000000000000000000000000000000000000000000';
BEGIN
  IF p_event_type IS NULL OR p_payload IS NULL OR p_occurred_at IS NULL THEN
    RAISE EXCEPTION 'registry_invalid' USING ERRCODE = '23514';
  END IF;
  IF NOT registry_event_allowed(p_event_type) THEN
    RAISE EXCEPTION 'registry_unknown_event %', p_event_type USING ERRCODE = '23514';
  END IF;
  PERFORM pg_advisory_xact_lock(81421421);
  SELECT hash INTO v_prev FROM registry_entries ORDER BY id DESC LIMIT 1;
  IF v_prev IS NULL THEN
    v_prev := v_genesis;
  END IF;
  v_canonical := registry_canonical(p_event_type, p_occurred_at, p_actor_id, p_payload);
  v_hash := registry_hash(v_prev, v_canonical);
  INSERT INTO registry_entries (occurred_at, event_type, actor_id, payload, prev_hash, hash)
  VALUES (p_occurred_at, p_event_type, p_actor_id, p_payload, v_prev, v_hash)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION verify_registry_chain() RETURNS bigint
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  r registry_entries%ROWTYPE;
  prev text := '0000000000000000000000000000000000000000000000000000000000000000';
  expected text;
BEGIN
  FOR r IN SELECT * FROM registry_entries ORDER BY id LOOP
    expected := registry_hash(prev, registry_canonical(r.event_type, r.occurred_at, r.actor_id, r.payload));
    IF r.prev_hash IS DISTINCT FROM prev OR r.hash IS DISTINCT FROM expected THEN
      RETURN r.id;
    END IF;
    prev := r.hash;
  END LOOP;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION registry_reject_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user = 'reunion_registry_maintenance' THEN
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    END IF;
    IF TG_OP = 'UPDATE' THEN
      RETURN NEW;
    END IF;
    RETURN NULL;
  END IF;
  RAISE EXCEPTION 'registry_immutable' USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER registry_no_update
  BEFORE UPDATE ON registry_entries
  FOR EACH ROW EXECUTE FUNCTION registry_reject_mutation();

CREATE TRIGGER registry_no_delete
  BEFORE DELETE ON registry_entries
  FOR EACH ROW EXECUTE FUNCTION registry_reject_mutation();

CREATE TRIGGER registry_no_truncate
  BEFORE TRUNCATE ON registry_entries
  FOR EACH STATEMENT EXECUTE FUNCTION registry_reject_mutation();

REVOKE ALL ON FUNCTION append_registry_entry(text, bigint, jsonb, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION verify_registry_chain() FROM PUBLIC;
REVOKE ALL ON FUNCTION registry_canonical(text, timestamptz, bigint, jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION registry_hash(text, text) FROM PUBLIC;
