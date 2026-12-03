-- Main-app (quizbuzz) database grant for the ops org "Institution" tab's Staff counts
-- (server/features/institution/institution.repository.ts getOrgSummary).
-- Read-only: ops never writes staff data.
--
-- The tables come from the Quizbuzz-new Sprint 4a staff_directory migration (staff, teaching_assignments).
--
-- Run against the MAIN APP database (quizbuzz), after that migration has run:
--   psql "$MAIN_DATABASE_URL_AS_SUPERUSER" -f prisma/grants/012_quizbuzz_ops_staff.sql
--
-- Safe to re-run: GRANT statements are idempotent in Postgres.
--
-- To check first, run this as any user (false = the grant below is needed):
--   SELECT has_table_privilege('quizbuzz_ops_reader', 'staff', 'SELECT');

GRANT SELECT ON staff, teaching_assignments TO quizbuzz_ops_reader;
