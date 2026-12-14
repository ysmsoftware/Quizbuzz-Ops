import assert from 'node:assert/strict';
import test from 'node:test';
import { FEATURE_FLAG_REGISTRY, requiresOf } from './feature-flag-registry';
import { TYPE_FLAG_PRESET } from '../../../lib/constants/org-profile-types';

// Mirrors the main app's feature-flags.ts / org-profile-type.ts (Sprint 7, live polls).
test('live_polls is an opt-in flag that needs Academic Structure', () => {
  const entry = FEATURE_FLAG_REGISTRY.find((f) => f.key === 'live_polls');
  assert.ok(entry, 'live_polls is missing from the registry');
  assert.equal(entry.accessModel, 'OPT_IN');
  assert.equal(entry.supportsOrgOverride, true);
  assert.deepEqual(requiresOf('live_polls'), ['academics']);
});

test('coaching and college types turn live polls on, company types do not', () => {
  assert.ok(TYPE_FLAG_PRESET.COACHING.includes('live_polls'));
  assert.ok(TYPE_FLAG_PRESET.EDUCATIONAL.includes('live_polls'));
  assert.ok(!TYPE_FLAG_PRESET.COMPANY_HIRING.includes('live_polls'));
  assert.ok(!TYPE_FLAG_PRESET.COMPANY_INTERNAL.includes('live_polls'));
});
