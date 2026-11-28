-- Viability is a signal, never a lock. Snapshots are replaceable history of that signal.
CREATE TABLE viability_snapshot (
  id bigserial PRIMARY KEY,
  class_id bigint NOT NULL REFERENCES classrooms (id),
  computed_at timestamptz NOT NULL,
  result jsonb NOT NULL,
  exact boolean NOT NULL
);

CREATE INDEX idx_viability_class_time ON viability_snapshot (class_id, computed_at DESC);

-- One alert per upward crossing of the saturation threshold. Re-armed below it.
CREATE TABLE saturation_alert_state (
  class_id bigint NOT NULL REFERENCES classrooms (id),
  student_id bigint NOT NULL REFERENCES students (id),
  armed boolean NOT NULL DEFAULT true,
  PRIMARY KEY (class_id, student_id)
);

GRANT USAGE ON SCHEMA public TO reunion_app;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO reunion_app;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON registry_entries FROM reunion_app;
GRANT SELECT ON registry_entries TO reunion_app;
GRANT SELECT ON v_busy_slots TO reunion_app;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO reunion_app;

GRANT UPDATE, DELETE, TRUNCATE ON registry_entries TO reunion_registry_maintenance;

GRANT EXECUTE ON FUNCTION append_registry_entry(text, bigint, jsonb, timestamptz) TO reunion_app;
GRANT EXECUTE ON FUNCTION verify_registry_chain() TO reunion_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO reunion_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO reunion_app;
