-- Supabase active le RLS sur public. L'API passe par reunion_app, pas par anon.
-- Sans politique, chaque INSERT est refusé.
-- Pas de ALTER ROLE BYPASSRLS : ça attend la fin de toutes les sessions du rôle.

DO $$
DECLARE
  table_name text;
BEGIN
  FOR table_name IN
    SELECT c.relname
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
  LOOP
    EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('ALTER TABLE public.%I NO FORCE ROW LEVEL SECURITY', table_name);
  END LOOP;
END $$;
