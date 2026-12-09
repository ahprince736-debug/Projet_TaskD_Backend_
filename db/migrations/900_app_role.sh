#!/bin/bash
# Crée l'utilisateur applicatif taskd_app (exécuté après 001..005 au 1er démarrage).
set -e
psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" <<SQL
CREATE ROLE taskd_app LOGIN PASSWORD '${APP_DB_PASSWORD}';
GRANT CONNECT ON DATABASE ${POSTGRES_DB} TO taskd_app;
GRANT USAGE ON SCHEMA identity, offer TO taskd_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA identity, offer TO taskd_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA identity, offer
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO taskd_app;
SQL
