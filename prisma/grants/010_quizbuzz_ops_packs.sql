-- Main-app (quizbuzz) database grant for the ops org "Packs" tab and the payments page's pack payments
-- (server/features/packs/packs.repository.ts, payment-details.repository.ts, organizations.repository.ts).
-- Read-only: ops never writes quiz packs.
--
-- The tables come from Quizbuzz-new migrations 20261128* (quiz packs) and pack_enrollments' payment link.
--
-- Run against the MAIN APP database (quizbuzz), after those migrations have run:
--   psql "$MAIN_DATABASE_URL_AS_SUPERUSER" -f prisma/grants/010_quizbuzz_ops_packs.sql
--
-- Safe to re-run: GRANT statements are idempotent in Postgres.
--
-- To check first, run this as any user (false = the grant below is needed):
--   SELECT has_table_privilege('quizbuzz_ops_reader', 'packs', 'SELECT');

GRANT SELECT ON packs, pack_enrollments TO quizbuzz_ops_reader;
