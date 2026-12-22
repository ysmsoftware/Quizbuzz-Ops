import assert from 'node:assert/strict';
import test from 'node:test';
import type { IOrganizationsRepository } from './organizations.repository';
import { isOutsideIndia, normalizeTimeZone, readTimeZone, timeZoneOptions } from '../../../lib/time-zone';
import { createOrgSchema, updateOrgSchema } from './organizations.validator';

// env.ts requires this at import; every database call below is faked.
process.env.BILLING_HANDOFF_SECRET ??= 'test';

// The service module opens the queue's Redis connection on import; close it so the run can end.
test.after(async () => (await import('../../lib/redis')).redis.disconnect());

async function captureAudits() {
  const { prisma } = await import('../../db/ops-prisma');
  const audits: any[] = [];
  // writeAuditLogEntry swallows errors, so capture the row it actually writes.
  Object.defineProperty(prisma, 'platformAuditLog', {
    configurable: true,
    value: { create: async ({ data }: any) => { audits.push(data); return data; } },
  });
  return audits;
}

const actor = { id: 'a1', email: 'ops@example.com', name: 'Ops', role: 'SUPER_ADMIN' };
const newOrg = { name: 'Test Org', ownerName: 'Test Owner', ownerEmail: 'owner@example.com' };

test('India is stored as Asia/Kolkata, never the legacy Asia/Calcutta', () => {
  for (const input of ['Asia/Calcutta', 'Asia/Kolkata', ' asia/kolkata ']) {
    assert.equal(normalizeTimeZone(input), 'Asia/Kolkata', input);
  }
  assert.equal(normalizeTimeZone('US/Eastern'), 'America/New_York');
  assert.equal(normalizeTimeZone('Asia/Katmandu'), 'Asia/Kathmandu');
  assert.equal(normalizeTimeZone('UTC'), 'UTC');
});

test('values Intl does not know, blanks and raw offsets are refused', () => {
  for (const input of ['India', '', '   ', '+05:30', 'Asia/Nowhere']) {
    assert.equal(normalizeTimeZone(input), null, JSON.stringify(input));
  }
});

test('reading a saved value: unset and blank are the default, unreadable is invalid, both use India time', () => {
  assert.deepEqual(readTimeZone(null), { zone: 'Asia/Kolkata', state: 'default' });
  assert.deepEqual(readTimeZone('  '), { zone: 'Asia/Kolkata', state: 'default' });
  assert.deepEqual(readTimeZone('India'), { zone: 'Asia/Kolkata', state: 'invalid' });
  assert.deepEqual(readTimeZone('Asia/Calcutta'), { zone: 'Asia/Kolkata', state: 'set' });
  assert.deepEqual(readTimeZone('Europe/London'), { zone: 'Europe/London', state: 'set' });
});

test('the report lists set non-India zones and invalid values only', () => {
  for (const saved of [null, '', 'Asia/Kolkata', 'Asia/Calcutta']) assert.equal(isOutsideIndia(saved), false, String(saved));
  for (const saved of ['India', 'Europe/London', 'UTC']) assert.equal(isOutsideIndia(saved), true, saved);
});

test('the picker offers Asia/Kolkata (not Calcutta) and UTC, with current offsets', () => {
  const options = timeZoneOptions(new Date('2026-01-15T00:00:00Z'));
  const values = options.map((o) => o.value);
  assert.ok(values.includes('UTC'));
  assert.ok(!values.includes('Asia/Calcutta'));
  assert.equal(new Set(values).size, values.length);
  assert.equal(options.find((o) => o.value === 'Asia/Kolkata')?.label, 'Asia/Kolkata (GMT+05:30)');
  assert.equal(options.find((o) => o.value === 'America/New_York')?.label, 'America/New York (GMT-05:00)');
});

test('create: the zone defaults to Asia/Kolkata, is canonicalised, and a bad one is rejected', () => {
  assert.equal(createOrgSchema.parse(newOrg).timezone, 'Asia/Kolkata');
  assert.equal(createOrgSchema.parse({ ...newOrg, timezone: 'Asia/Calcutta' }).timezone, 'Asia/Kolkata');
  const bad = createOrgSchema.safeParse({ ...newOrg, timezone: 'India' });
  assert.match(bad.error?.issues[0].message ?? '', /time zone/i);
});

test('update: a zone alone is a valid change; a bad one is rejected; omitted stays omitted', () => {
  assert.equal(updateOrgSchema.parse({ timezone: 'Asia/Calcutta' }).timezone, 'Asia/Kolkata');
  assert.equal(updateOrgSchema.safeParse({ name: 'New name', timezone: 'India' }).success, false);
  assert.equal(updateOrgSchema.parse({ name: 'New name' }).timezone, undefined);
});

async function serviceWith(saved: string | null) {
  const { OrganizationsService } = await import('./organizations.service');
  const writes: [string, string][] = [];
  const audits = await captureAudits();
  const repo = {
    getOrganizationDetail: async () => ({ name: 'Test Org', profileType: null, timezone: saved }),
    setMainDbTimeZone: async (orgId: string, zone: string) => { writes.push([orgId, zone]); },
  } as unknown as IOrganizationsRepository;
  return { service: new OrganizationsService(repo), writes, audits };
}

test('changing the zone writes it and audits from and to', async () => {
  const { service, writes, audits } = await serviceWith(null);
  await service.updateOrganization('org1', actor, { timezone: 'Europe/London' });
  assert.deepEqual(writes, [['org1', 'Europe/London']]);
  assert.equal(audits.length, 1);
  assert.equal(audits[0].action, 'org.timezone_changed');
  assert.equal(audits[0].targetId, 'org1');
  assert.deepEqual(audits[0].metadata, { before: 'Asia/Kolkata', after: 'Europe/London' });
});

test('choosing the zone already in effect writes nothing', async () => {
  for (const saved of [null, '', 'Asia/Kolkata', 'Asia/Calcutta']) {
    const { service, writes, audits } = await serviceWith(saved);
    await service.updateOrganization('org1', actor, { timezone: 'Asia/Kolkata' });
    assert.deepEqual([writes, audits], [[], []], String(saved));
  }
});

test('an unreadable saved value is repaired, and the audit keeps what it was', async () => {
  const { service, writes, audits } = await serviceWith('India');
  await service.updateOrganization('org1', actor, { timezone: 'Asia/Kolkata' });
  assert.deepEqual(writes, [['org1', 'Asia/Kolkata']]);
  assert.deepEqual(audits[0].metadata, { before: 'India', after: 'Asia/Kolkata' });
});

test('creating an organization passes the zone on and records it', async () => {
  const { OrganizationsService } = await import('./organizations.service');
  const { orgOwnerNotifier } = await import('../../notifications/org-owner-notifier');
  const audits = await captureAudits();
  test.mock.method(orgOwnerNotifier, 'notify', async () => true);
  let passed: any;
  const repo = {
    isSlugTaken: async () => false,
    createOrganizationWithOwner: async (input: any) => { passed = input; return { organizationId: 'org1', adminId: 'u1', createdAdmin: true }; },
  } as unknown as IOrganizationsRepository;

  await new OrganizationsService(repo).createOrganization(actor, createOrgSchema.parse({ ...newOrg, timezone: 'Asia/Dubai' }));

  assert.equal(passed.timezone, 'Asia/Dubai');
  assert.equal(audits[0].metadata.timezone, 'Asia/Dubai');
});

async function fakeMainDb() {
  const { mainDbPool } = await import('../../db/main-db-pool');
  const queries: { sql: string; params: any[] }[] = [];
  test.mock.method(mainDbPool, 'connect', async () => ({
    query: async (sql: string, params: any[] = []) => { queries.push({ sql, params }); return { rows: [] }; },
    release: () => {},
  }));
  const { OrganizationsRepository } = await import('./organizations.repository');
  return { repo: new OrganizationsRepository(), queries };
}

test('setting the zone upserts only that column, so a missing profile row is created', async () => {
  const { repo, queries } = await fakeMainDb();
  await repo.setMainDbTimeZone('org1', 'Europe/London');
  assert.equal(queries.length, 1);
  assert.match(queries[0].sql, /INSERT INTO organization_profiles \(id, "organizationId", "timezone", "updatedAt"\)/);
  assert.match(queries[0].sql, /ON CONFLICT \("organizationId"\) DO UPDATE SET "timezone" = EXCLUDED\."timezone", "updatedAt" = NOW\(\)/);
  assert.deepEqual(queries[0].params.slice(1), ['org1', 'Europe/London']);
});

test('a new organization without a type still gets a profile row holding its zone', async () => {
  const { repo, queries } = await fakeMainDb();
  await repo.createOrganizationWithOwner({ name: 'Test Org', slug: 'test-org', ownerFirstName: 'Test', ownerLastName: 'Owner', ownerEmail: 'owner@example.com', timezone: 'Asia/Dubai' });
  const insert = queries.find((q) => q.sql.includes('INSERT INTO organization_profiles'));
  assert.ok(insert, 'no profile insert');
  assert.deepEqual(insert.params.slice(2), [null, 'Asia/Dubai']);
});

/**
 * Runs the real guard: only next/headers, which works inside a Next request alone, is replaced.
 * Its exports cannot be redefined, so the module is swapped before anything loads the guard.
 */
let sessionToken = '';
require.cache[require.resolve('next/headers')] = {
  exports: { cookies: async () => ({ get: () => ({ value: sessionToken }) }) },
} as unknown as NodeJS.Module;

async function controllerAs(role: string) {
  const { env } = await import('../../config/env');
  const { signJwt } = await import('../../utils/jwt');
  const { OrganizationsController } = await import('./organizations.controller');
  sessionToken = signJwt({ id: 'a1', email: 'ops@example.com', name: 'Ops', role }, env.OPS_JWT_ACCESS_SECRET, 60);

  const calls: any[] = [];
  const service = {
    updateOrganization: async (...args: any[]) => { calls.push(args[2]); },
    createOrganization: async (_actor: unknown, input: any) => { calls.push(input); return { id: 'org1' }; },
  } as any;
  const request = (body: object) => new Request('http://localhost/api', { method: 'POST', body: JSON.stringify(body) });
  return { controller: new OrganizationsController(service), calls, request };
}

test('only a Super Admin can change or set an organization zone', async () => {
  for (const role of ['SUPPORT', 'BILLING_ADMIN']) {
    const { controller, calls, request } = await controllerAs(role);
    await assert.rejects(controller.update(request({ timezone: 'Asia/Dubai' }), 'org1'), /Access denied/, role);
    await assert.rejects(controller.create(request({ ...newOrg, timezone: 'Asia/Dubai' })), /Access denied/, role);
    assert.deepEqual(calls, [], role);
  }
  const { controller, calls, request } = await controllerAs('SUPER_ADMIN');
  await controller.update(request({ timezone: 'Asia/Dubai' }), 'org1');
  assert.equal(calls[0].timezone, 'Asia/Dubai');
});

test('organization detail returns the zone exactly as saved, unreadable or unset', async () => {
  const { OrganizationsService } = await import('./organizations.service');
  for (const saved of ['India', null]) {
    const repo = {
      getOrganizationDetail: async () => ({ id: 'org1', name: 'Test Org', isActive: true, createdAt: new Date(0), timezone: saved }),
      getSubscriptionForOrg: async () => null,
    } as unknown as IOrganizationsRepository;
    const detail = await new OrganizationsService(repo).getOrganizationDetail('org1');
    assert.equal(detail?.timezone, saved);
  }
});

test('organization detail reads the saved zone from the profile row', async () => {
  const { repo, queries } = await fakeMainDb();
  await repo.getOrganizationDetail('org1');
  assert.match(queries[0].sql, /SELECT "timezone" FROM organization_profiles WHERE "organizationId" = o\.id\) as "timezone"/);
});
