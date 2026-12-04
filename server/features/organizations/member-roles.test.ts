import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memberRoleLabel, countedMembersSql, staffLoginsSql } from './member-roles';

test('every login role has a label (the four staff roles of Sprint 4 included)', () => {
  assert.deepEqual(
    ['OWNER', 'ADMIN', 'VIEWER', 'TEACHER', 'PRINCIPAL', 'OFFICE', 'SUPPORT'].map(memberRoleLabel),
    ['Owner', 'Admin', 'Viewer', 'Teacher', 'Principal', 'Office', 'Support'],
  );
});

test('only Owner, Admin and Viewer count against the member limit; staff logins are counted apart', () => {
  const counted = countedMembersSql('o.id');
  assert.match(counted, /role IN \('OWNER', 'ADMIN', 'VIEWER'\)/);
  assert.match(counted, /"isActive" = true/);
  assert.match(staffLoginsSql('o.id'), /role IN \('TEACHER', 'PRINCIPAL', 'OFFICE', 'SUPPORT'\)/);
});
