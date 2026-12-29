-- Visibility projection: occupied slots expose the group name and nothing else.
CREATE VIEW v_busy_slots AS
SELECT m.starts_at,
       m.ends_at,
       g.name AS group_name
FROM meeting m
JOIN project_group g ON g.id = m.group_id
WHERE m.status = 'announced';

COMMENT ON VIEW v_busy_slots IS
  'Class-visible busy slots. No title, description, or participants.';

-- Conflict and free-slot lookups.
CREATE INDEX idx_mp_student_active_span
  ON meeting_participants USING gist (student_id, span)
  WHERE active;

CREATE INDEX idx_meeting_announced_time
  ON meeting (starts_at, ends_at)
  WHERE status = 'announced';

CREATE INDEX idx_meeting_group ON meeting (group_id);
CREATE INDEX idx_meeting_organizer ON meeting (organizer_id);

CREATE INDEX idx_students_class ON students (class_id);
CREATE INDEX idx_timetable_class ON timetable_block (class_id);
CREATE INDEX idx_group_class ON project_group (class_id);
CREATE INDEX idx_group_chief ON project_group (chief_id);
CREATE INDEX idx_group_taker ON project_group (attendance_taker_id);
CREATE INDEX idx_member_student ON group_members (student_id);
CREATE INDEX idx_member_group ON group_members (group_id);
CREATE INDEX idx_admin_student ON admin_grants (student_id);
CREATE INDEX idx_admin_nominator ON admin_grants (nominated_by);
CREATE INDEX idx_admin_class ON admin_grants (class_id);
CREATE INDEX idx_participant_meeting ON meeting_participants (meeting_id);
CREATE INDEX idx_notification_student ON notification (student_id);
CREATE INDEX idx_notification_meeting ON notification (meeting_id);
CREATE INDEX idx_notification_vote ON notification (vote_id);
CREATE INDEX idx_notification_due ON notification (send_at) WHERE status = 'pending';
CREATE INDEX idx_attendance_meeting ON attendance (meeting_id);
CREATE INDEX idx_attendance_student ON attendance (student_id);
CREATE INDEX idx_change_student ON group_change_requests (student_id);
CREATE INDEX idx_change_to ON group_change_requests (to_group_id);
CREATE INDEX idx_vote_class ON vote (class_id);
CREATE INDEX idx_vote_group ON vote (group_id);
CREATE INDEX idx_ballot_student ON vote_ballot (student_id);
CREATE INDEX idx_push_student ON push_subscription (student_id);
CREATE INDEX idx_token_student ON auth_tokens (student_id);
CREATE INDEX idx_registry_actor ON registry_entries (actor_id);
CREATE INDEX idx_registry_type_time ON registry_entries (event_type, occurred_at);
