/**
 * Login roles in the main app's org_members (Sprint 4). Only Owner, Admin and Viewer count against the plan's member limit
 * (main app: backend/src/common/plan-entitlements.ts COUNTED_MEMBER_ROLES); staff logins are free and shown apart.
 */
const LABELS: Record<string, string> = { OWNER: 'Owner', ADMIN: 'Admin', VIEWER: 'Viewer', TEACHER: 'Teacher', PRINCIPAL: 'Principal', OFFICE: 'Office', SUPPORT: 'Support' };
export type MemberRoleLabel = 'Owner' | 'Admin' | 'Viewer' | 'Teacher' | 'Principal' | 'Office' | 'Support';
export const memberRoleLabel = (role: string): MemberRoleLabel => (LABELS[role] ?? role) as MemberRoleLabel;

const count = (orgIdSql: string, roles: string[]) =>
  `(SELECT COUNT(*)::int FROM org_members WHERE "organizationId" = ${orgIdSql} AND "isActive" = true AND role IN (${roles.map((r) => `'${r}'`).join(', ')}))`;
export const countedMembersSql = (orgIdSql: string) => count(orgIdSql, ['OWNER', 'ADMIN', 'VIEWER']);
export const staffLoginsSql = (orgIdSql: string) => count(orgIdSql, ['TEACHER', 'PRINCIPAL', 'OFFICE', 'SUPPORT']);
