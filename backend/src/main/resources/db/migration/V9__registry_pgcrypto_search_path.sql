-- Sur Supabase, pgcrypto est dans extensions. Pas d'ALTER FUNCTION :
-- ça attend la fin des sessions qui utilisent la fonction, et l'API ne démarre pas.

CREATE OR REPLACE FUNCTION registry_hash(p_prev text, p_canonical text) RETURNS text
LANGUAGE sql IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT encode(digest(convert_to(p_prev || p_canonical, 'UTF8'), 'sha256'::text), 'hex')
$$;

CREATE OR REPLACE FUNCTION append_registry_entry(
  p_event_type text,
  p_actor_id bigint,
  p_payload jsonb,
  p_occurred_at timestamptz
) RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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
SET search_path = public, extensions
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
