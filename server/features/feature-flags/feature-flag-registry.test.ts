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

// Mirrors the main app's feature-flags.ts (Sprint 15, phone notifications): opt-in per org, never in a preset.
test('phone_notifications is an opt-in flag that needs the learner portal', () => {
  const entry = FEATURE_FLAG_REGISTRY.find((f) => f.key === 'phone_notifications');
  assert.ok(entry, 'phone_notifications is missing from the registry');
  assert.equal(entry.accessModel, 'OPT_IN');
  assert.equal(entry.supportsOrgOverride, true);
  assert.deepEqual(requiresOf('phone_notifications'), ['participant_portal']);
});

test('no org type turns phone notifications on by itself', () => {
  for (const [type, preset] of Object.entries(TYPE_FLAG_PRESET)) assert.ok(!preset.includes('phone_notifications'), type);
});

// Mirrors the main app's feature-flags.ts (Sprint 8-1, lecture changes): colleges only, coaching has no timetables yet.
test('timetable_ops is an opt-in flag that needs Academic Structure and only colleges get by type', () => {
  const entry = FEATURE_FLAG_REGISTRY.find((f) => f.key === 'timetable_ops');
  assert.ok(entry, 'timetable_ops is missing from the registry');
  assert.equal(entry.accessModel, 'OPT_IN');
  assert.equal(entry.supportsOrgOverride, true);
  assert.deepEqual(requiresOf('timetable_ops'), ['academics']);
  assert.deepEqual(Object.entries(TYPE_FLAG_PRESET).filter(([, p]) => p.includes('timetable_ops')).map(([t]) => t), ['EDUCATIONAL']);
});

// Mirrors the main app's feature-flags.ts (Sprint 8b, catch-up planner): on top of lecture changes, one college at a time.
test('catch_up_planner is an opt-in flag that needs lecture changes and no org type gets by itself', () => {
  const entry = FEATURE_FLAG_REGISTRY.find((f) => f.key === 'catch_up_planner');
  assert.ok(entry, 'catch_up_planner is missing from the registry');
  assert.equal(entry.accessModel, 'OPT_IN');
  assert.equal(entry.supportsOrgOverride, true);
  assert.deepEqual(requiresOf('catch_up_planner'), ['timetable_ops']);
  for (const [type, preset] of Object.entries(TYPE_FLAG_PRESET)) assert.ok(!preset.includes('catch_up_planner'), type);
});

// Mirrors the main app's feature-flags.ts (Sprint 7b, feedback rounds): opt-in per org, needs Academic Structure.
test('feedback is an opt-in flag that needs Academic Structure', () => {
  const entry = FEATURE_FLAG_REGISTRY.find((f) => f.key === 'feedback');
  assert.ok(entry, 'feedback is missing from the registry');
  assert.equal(entry.accessModel, 'OPT_IN');
  assert.equal(entry.supportsOrgOverride, true);
  assert.deepEqual(requiresOf('feedback'), ['academics']);
});

test('coaching and college types turn feedback rounds on, company types do not', () => {
  assert.ok(TYPE_FLAG_PRESET.COACHING.includes('feedback'));
  assert.ok(TYPE_FLAG_PRESET.EDUCATIONAL.includes('feedback'));
  assert.ok(!TYPE_FLAG_PRESET.COMPANY_HIRING.includes('feedback'));
  assert.ok(!TYPE_FLAG_PRESET.COMPANY_INTERNAL.includes('feedback'));
});
