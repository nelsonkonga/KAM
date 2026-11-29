-- Sur Supabase, pgcrypto est dans le schéma extensions.
-- append_registry_entry était SECURITY DEFINER avec search_path = public,
-- donc digest() était introuvable et l'inscription échouait au registre.

CREATE OR REPLACE FUNCTION registry_hash(p_prev text, p_canonical text) RETURNS text
LANGUAGE sql IMMUTABLE
SET search_path = public
AS $$
  SELECT encode(digest(convert_to(p_prev || p_canonical, 'UTF8'), 'sha256'::text), 'hex')
$$;

DO $$
DECLARE
  path text := 'public';
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN
    path := 'public, extensions';
  END IF;
  EXECUTE format('ALTER FUNCTION registry_hash(text, text) SET search_path TO %s', path);
  EXECUTE format(
    'ALTER FUNCTION append_registry_entry(text, bigint, jsonb, timestamptz) SET search_path TO %s',
    path
  );
  EXECUTE format('ALTER FUNCTION verify_registry_chain() SET search_path TO %s', path);
END $$;
