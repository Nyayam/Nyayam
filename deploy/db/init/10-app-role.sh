#!/bin/sh
# Runs once, when the database volume is first initialised (official postgres entrypoint).
# Creates the least-privilege application login. Migrations (W02-04) run as the owner and grant
# nyayam_app only what it needs (e.g. INSERT/SELECT on audit.audit_log, DATABASE_SCHEMA §3).
set -eu
: "${KS_DB_APP_PASSWORD:?KS_DB_APP_PASSWORD must be set}"

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB"      -v app_password="$KS_DB_APP_PASSWORD" -v db_name="$POSTGRES_DB" <<'SQL'
CREATE ROLE nyayam_app LOGIN PASSWORD :'app_password';
REVOKE ALL ON DATABASE :"db_name" FROM PUBLIC;
GRANT CONNECT, TEMPORARY ON DATABASE :"db_name" TO nyayam_app;
SQL
