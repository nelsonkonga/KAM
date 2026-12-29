#!/bin/bash
set -euo pipefail
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" \
  -v app_password="$DB_APP_PASSWORD" <<'SQL'
SELECT CASE
  WHEN EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'reunion_app') THEN 'SELECT 1'
  ELSE format('CREATE ROLE reunion_app LOGIN PASSWORD %L', :'app_password')
END
\gexec
SQL
