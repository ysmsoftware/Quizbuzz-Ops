-- Main-app (quizbuzz) database grant for the ops org "Institution" tab's timetable and notice counts
-- (server/features/institution/institution.repository.ts getOrgSummary).
-- Read-only: ops never writes timetables or notices.
--
-- The tables come from the Quizbuzz-new Sprint 5a migrations (timetables, timetable_slots, notices).
--
-- Run against the MAIN APP database (quizbuzz), after those migrations have run and BEFORE this
-- ops-next version is deployed (without it the Institution tab fails with "permission denied"):
--   psql "$MAIN_DATABASE_URL_AS_SUPERUSER" -f prisma/grants/013_quizbuzz_ops_timetable.sql
--
-- Safe to re-run: GRANT statements are idempotent in Postgres.
--
-- To check first, run this as any user (false = the grant below is needed):
--   SELECT has_table_privilege('quizbuzz_ops_reader', 'timetables', 'SELECT');

GRANT SELECT ON timetables, timetable_slots, notices TO quizbuzz_ops_reader;
