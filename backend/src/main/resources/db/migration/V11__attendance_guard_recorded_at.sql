-- Le verrou d'émargement doit suivre l'horloge applicative (recorded_at),
-- pas clock_timestamp() PostgreSQL.

CREATE OR REPLACE FUNCTION attendance_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.recorded_at > NEW.correction_deadline THEN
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
