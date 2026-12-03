-- Run as a PostgreSQL administrator against hostel_management.
-- Separate migration/object ownership from the login used by the API process.
-- The application login receives DML only; schema and object DDL stays with hostel_owner.
BEGIN;

DO $create_owner$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'hostel_owner') THEN
    CREATE ROLE hostel_owner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END;
$create_owner$;

REASSIGN OWNED BY hostel_app TO hostel_owner;
ALTER SCHEMA hostel OWNER TO hostel_owner;

REVOKE CREATE ON SCHEMA hostel FROM hostel_app;
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA hostel FROM hostel_app CASCADE;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA hostel FROM hostel_app CASCADE;
REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA hostel FROM hostel_app CASCADE;
GRANT USAGE ON SCHEMA hostel TO hostel_app;

-- The runtime needs row reads/writes for app features. It receives no TRUNCATE,
-- REFERENCES, TRIGGER, sequence, function, or schema CREATE privileges.
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA hostel TO hostel_app;
REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLE hostel."_prisma_migrations" FROM hostel_app;

ALTER DEFAULT PRIVILEGES FOR ROLE hostel_owner IN SCHEMA hostel
  REVOKE ALL ON TABLES FROM hostel_app;
ALTER DEFAULT PRIVILEGES FOR ROLE hostel_owner IN SCHEMA hostel
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO hostel_app;
ALTER DEFAULT PRIVILEGES FOR ROLE hostel_owner IN SCHEMA hostel
  REVOKE ALL ON SEQUENCES FROM hostel_app;

DO $verify$
BEGIN
  IF has_schema_privilege('hostel_app', 'hostel', 'CREATE') THEN
    RAISE EXCEPTION 'hostel_app must not have CREATE on schema hostel';
  END IF;
  IF EXISTS (
    SELECT 1 FROM information_schema.role_table_grants
    WHERE grantee = 'hostel_app' AND table_schema = 'hostel'
      AND privilege_type IN ('TRUNCATE', 'REFERENCES', 'TRIGGER')
  ) THEN
    RAISE EXCEPTION 'hostel_app still has a non-DML table privilege';
  END IF;
END;
$verify$;

COMMIT;
