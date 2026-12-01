-- Main-app (quizbuzz) database grant for the ops org "Institution" tab's Academic structure card
-- (server/features/institution/institution.repository.ts getOrgSummary).
-- Read-only: ops never writes academic data.
--
-- The tables come from the Quizbuzz-new Sprint 3b academic_spine migration.
--
-- Run against the MAIN APP database (quizbuzz), after that migration has run:
--   psql "$MAIN_DATABASE_URL_AS_SUPERUSER" -f prisma/grants/011_quizbuzz_ops_academics.sql
--
-- Safe to re-run: GRANT statements are idempotent in Postgres.
--
-- To check first, run this as any user (false = the grant below is needed):
--   SELECT has_table_privilege('quizbuzz_ops_reader', 'class_subjects', 'SELECT');

GRANT SELECT ON subjects, class_subjects, class_subject_enrollments, programme_admissions TO quizbuzz_ops_reader;
