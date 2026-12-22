/**
 * Read-only: organizations whose saved time zone is not India, or cannot be read.
 *   npm run orgs:timezones      (reads MAIN_DATABASE_URL from .env)
 */
import { mainDbPool } from '../server/db/main-db-pool';
import { isOutsideIndia, readTimeZone } from '../lib/time-zone';

async function main() {
  const client = await mainDbPool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const { rows } = await client.query<{ id: string; name: string; timezone: string }>(
      `SELECT o.id, o.name, p."timezone"
         FROM organizations o
         JOIN organization_profiles p ON p."organizationId" = o.id
        WHERE o."isDeleted" = false AND p."timezone" IS NOT NULL
        ORDER BY o.name`
    );
    await client.query('COMMIT');

    const listed = rows.filter((r) => isOutsideIndia(r.timezone));
    for (const r of listed) {
      const invalid = readTimeZone(r.timezone).state === 'invalid';
      console.log([r.id, r.name, invalid ? `${JSON.stringify(r.timezone)} (invalid, using India time)` : r.timezone].join('\t'));
    }
    console.log(`${listed.length} organization(s) with a non-India or invalid time zone.`);
  } finally {
    client.release();
    await mainDbPool.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
