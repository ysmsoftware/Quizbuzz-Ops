import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DemoCollegeService } from './demo-college.service';

const admin = { id: 'a1', email: 'ops@example.com', name: 'Ops', role: 'SUPER_ADMIN' as const };
function setup(over: Record<string, unknown> = {}) {
  const flags: string[] = [], audit: unknown[][] = [];
  const repo = { status: async () => ({ name: 'North College' }), fill: async () => ({ password: 'secret-pass-1' }), testers: async () => ({ testers: [] }), live: async () => ({ liveUntil: null }), password: async () => ({ password: 'secret-pass-2', changed: 80 }), logins: async () => ({ staff: [], learners: [] }), ...over };
  const service = new DemoCollegeService(repo as never, async (key) => { if (key === 'attendance' && over.flagFails) throw new Error('off'); flags.push(key); }, async (...x) => { audit.push(x); });
  return { service, flags, audit };
}
test('a fill turns the features on for that organization and returns the password once', async () => {
  const { service, flags, audit } = setup();
  assert.deepEqual(await service.fill('org1', 'north', admin), { password: 'secret-pass-1', flagsFailed: [] });
  assert.ok(flags.includes('attendance') && flags.includes('academics'));
  assert.equal(audit.length, 1);
});
test('a refused fill turns nothing on and records nothing', async () => {
  const { service, flags, audit } = setup({ fill: async () => { throw new Error('It already has learners.'); } });
  await assert.rejects(service.fill('org1', 'north', admin), /already has learners/);
  assert.deepEqual([flags, audit], [[], []]);
});
test('a feature that cannot be turned on is named and does not lose the password', async () => {
  const { service } = setup({ flagFails: true });
  assert.deepEqual(await service.fill('org1', 'north', admin), { password: 'secret-pass-1', flagsFailed: ['attendance'] });
});
test('no password reaches the audit log', async () => {
  const { service, audit } = setup();
  await service.fill('org1', 'north', admin); await service.password('org1', admin); await service.logins('org1', admin);
  assert.equal(audit.length, 3); assert.doesNotMatch(JSON.stringify(audit), /secret-pass/);
});
