-- Main-app (quizbuzz) database grant for setting an organization's time zone from ops.
--
-- organization_profiles."timezone" already exists (no main-app migration needed). Ops sets it
-- when creating an organization and from "Modify tenant details". INSERT covers orgs with no
-- profile row yet; every other column uses its default. SELECT comes from 001.
-- Creating an organization writes "profileType" in the same row, so 007 must be applied too.
--
-- Run against the MAIN APP database (quizbuzz), BEFORE deploying the ops app that uses it
-- (creating an organization writes the column):
--   psql "$MAIN_DATABASE_URL_AS_SUPERUSER" -f prisma/grants/014_quizbuzz_ops_org_timezone.sql
--
-- Safe to re-run: GRANT statements are idempotent in Postgres.

\set ON_ERROR_STOP on

GRANT INSERT (id, "organizationId", "timezone", "updatedAt") ON organization_profiles TO quizbuzz_ops_reader;
GRANT UPDATE ("timezone", "updatedAt") ON organization_profiles TO quizbuzz_ops_reader;
