-- flyway:executeInTransaction=false
-- Supabase peut réactiver le RLS sans politique. reunion_app n'est pas
-- propriétaire des tables : chaque INSERT est alors refusé.
-- Politique explicite, hors transaction, sans toucher flyway_schema_history.

SET lock_timeout = '5s';

GRANT USAGE ON SCHEMA public TO reunion_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO reunion_app;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON registry_entries FROM reunion_app;
GRANT SELECT ON registry_entries TO reunion_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO reunion_app;
GRANT EXECUTE ON FUNCTION append_registry_entry(text, bigint, jsonb, timestamptz) TO reunion_app;

DO $$
DECLARE
  table_name text;
BEGIN
  FOR table_name IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND c.relname <> 'flyway_schema_history'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS reunion_app_all ON public.%I', table_name);
    EXECUTE format(
      'CREATE POLICY reunion_app_all ON public.%I FOR ALL TO reunion_app USING (true) WITH CHECK (true)',
      table_name
    );
  END LOOP;
END $$;
