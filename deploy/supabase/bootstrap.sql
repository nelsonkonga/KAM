-- À lancer une fois dans l'éditeur SQL Supabase, avant le premier démarrage de l'API.
-- Remplace change-me-app par le mot de passe de reunion_app, le même que DB_PASSWORD.
-- Lettres et chiffres, sans guillemet.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS citext;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_registry_maintenance') THEN
    CREATE ROLE reunion_registry_maintenance NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_app') THEN
    CREATE ROLE reunion_app LOGIN PASSWORD 'change-me-app';
  ELSE
    ALTER ROLE reunion_app WITH LOGIN PASSWORD 'change-me-app';
  END IF;
END $$;

-- L'API automatique de Supabase ne doit pas lire les réunions.
DO $$
DECLARE
  role_name text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon', 'authenticated']
  LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = role_name) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA public FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', role_name);
      EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', role_name);
    END IF;
  END LOOP;
END $$;
