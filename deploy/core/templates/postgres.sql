-- Review once only on a NEW dedicated cluster, UTF8 / C locale.
-- psql -v ON_ERROR_STOP=1. No password in SQL/history: set using interactive \password.
-- First query pg_roles/pg_database; if either exists, verify attributes/owner/locale
-- and stop on disagreement. Never DROP, ALTER ownership or CREATE again blindly.
CREATE ROLE commons_synapse LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE commons_synapse OWNER commons_synapse ENCODING 'UTF8'
  LC_COLLATE='C' LC_CTYPE='C' TEMPLATE template0;
REVOKE ALL ON DATABASE commons_synapse FROM PUBLIC;
