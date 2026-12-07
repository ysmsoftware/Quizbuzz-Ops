import { TYPE_FLAG_PRESET } from '../../../lib/constants/org-profile-types';
import { queryMainDb } from '../../db/main-db-pool';
import { INSTITUTION_FLAG_KEYS } from '../../../lib/constants/institution';
import { confirmedRegistrationSql } from '../organizations/confirmed-registration.sql';
import { OrgInstitutionSummary, InstitutionPlatformStats } from './institution.types';

// The org's type as the main app reads it (not set = INDIVIDUAL, which has no preset).
const orgTypeSql = (orgRef: string): string =>
  `(SELECT p."profileType"::text FROM organization_profiles p WHERE p."organizationId" = ${orgRef})`;

// The type's preset flags as a SQL array, built from the shared constant (static values, no input).
const typePresetSql = (orgRef: string): string => `(CASE ${orgTypeSql(orgRef)}
    ${Object.entries(TYPE_FLAG_PRESET).filter(([, keys]) => keys.length > 0)
      .map(([type, keys]) => `WHEN '${type}' THEN ARRAY[${keys.map((k) => `'${k}'`).join(',')}]::text[]`).join(' ')}
    ELSE ARRAY[]::text[] END)`;

/**
 * SQL for "an organization effectively has OPT_IN flag X": the global switch is on AND either the org
 * has a live (not expired) override that is enabled, or it has none and X is in its type's preset.
 * Evaluated on the main app's mirrored tables — the ones it actually enforces — so it is also correct
 * for grants written outside Ops (e.g. a seed script). All five institution flags are OPT_IN.
 */
export const effectiveOptInKeysSql = (orgRef: string, keysParam: string): string => `
  ARRAY(
    SELECT g.key
    FROM platform_feature_flags g
    LEFT JOIN organization_feature_flag_overrides f
      ON f.key = g.key AND f."organizationId" = ${orgRef}
      AND (f."expiresAt" IS NULL OR f."expiresAt" > (NOW() AT TIME ZONE 'UTC'))
    WHERE g.key = ANY(${keysParam}::text[]) AND g."isEnabled"
      AND COALESCE(f."isEnabled", g.key = ANY(${typePresetSql(orgRef)}))
    ORDER BY g.key
  )`;

const toInt = (v: unknown) => Number(v ?? 0);

export class InstitutionRepository {
  async getOrgSummary(orgId: string): Promise<OrgInstitutionSummary> {
    const [learners, groups, groupLearners, contests, assigned, gradebook, marksheets, academics, staff, timetable] = await Promise.all([
      queryMainDb(
        `SELECT
           COUNT(*) FILTER (WHERE "isDeleted" = false)::int AS contacts,
           COUNT(*) FILTER (WHERE "isDeleted" = false AND "learnerStatus" = 'ACTIVE')::int AS "activeLearners",
           COUNT(*) FILTER (WHERE "isDeleted" = false AND "learnerStatus" = 'ALUMNI')::int AS alumni,
           COUNT(*) FILTER (WHERE "isDeleted" = false AND "portalAccess")::int AS "portalEnabled",
           MAX("portalLastLoginAt") AS "lastPortalLogin"
         FROM contacts WHERE "organizationId" = $1`,
        [orgId]
      ),
      queryMainDb(
        `SELECT COUNT(*)::int AS total, COALESCE(MAX(depth) + 1, 0)::int AS levels FROM learner_groups WHERE "organizationId" = $1`,
        [orgId]
      ),
      queryMainDb(
        `SELECT COUNT(DISTINCT "contactId")::int AS n FROM learner_group_memberships WHERE "organizationId" = $1 AND "leftAt" IS NULL`,
        [orgId]
      ),
      queryMainDb(
        `SELECT "timingMode", audience, "questionSelection", status, COUNT(*)::int AS n
         FROM contests WHERE "organizationId" = $1 AND "isDeleted" = false GROUP BY 1, 2, 3, 4`,
        [orgId]
      ),
      queryMainDb(
        `SELECT p.status, COUNT(*)::int AS n
         FROM participants p JOIN contests c ON c.id = p."contestId"
         WHERE p."organizationId" = $1 AND c.audience = 'ASSIGNED' AND c."isDeleted" = false AND ${confirmedRegistrationSql('p')} GROUP BY p.status`,
        [orgId]
      ),
      queryMainDb(
        `SELECT
           (SELECT COUNT(*) FROM gradebook_categories WHERE "organizationId" = $1 AND "archivedAt" IS NULL)::int AS categories,
           (SELECT COUNT(*) FROM academic_terms WHERE "organizationId" = $1)::int AS terms,
           (SELECT COUNT(*) FROM contests WHERE "organizationId" = $1 AND "isDeleted" = false AND "includeInGradebook")::int AS "contestsIncluded"`,
        [orgId]
      ),
      queryMainDb(`SELECT status, COUNT(*)::int AS n FROM marksheets WHERE "organizationId" = $1 GROUP BY status`, [orgId]),
      // Sprint 3b academic structure: the tree by kind, catalogue, calendar, this semester's subjects and enrolments.
      queryMainDb(
        `SELECT
           (SELECT COUNT(*) FROM learner_groups WHERE "organizationId" = $1 AND kind = 'DEPARTMENT')::int AS departments,
           (SELECT COUNT(*) FROM learner_groups WHERE "organizationId" = $1 AND kind = 'PROGRAMME')::int AS courses,
           (SELECT COUNT(*) FROM learner_groups WHERE "organizationId" = $1 AND kind IN ('YEAR', 'DIVISION', 'BATCH'))::int AS classes,
           (SELECT COUNT(*) FROM subjects WHERE "organizationId" = $1 AND "archivedAt" IS NULL)::int AS subjects,
           (SELECT COUNT(*) FROM academic_terms WHERE "organizationId" = $1 AND "closedAt" IS NULL)::int AS "openTerms",
           (SELECT COUNT(*) FROM class_subjects cs JOIN academic_terms t ON t.id = cs."termId" WHERE cs."organizationId" = $1 AND t."closedAt" IS NULL)::int AS "classSubjects",
           (SELECT COUNT(*) FROM class_subject_enrollments e JOIN class_subjects cs ON cs.id = e."classSubjectId" JOIN academic_terms t ON t.id = cs."termId"
             WHERE e."organizationId" = $1 AND e."leftAt" IS NULL AND t."closedAt" IS NULL)::int AS enrollments,
           (SELECT COUNT(*) FROM programme_admissions WHERE "organizationId" = $1 AND status = 'STUDYING')::int AS admissions`,
        [orgId]
      ),
      // Sprint 4a staff directory: total, with a login, inactive, active with no open subject.
      queryMainDb(
        `SELECT
           COUNT(*) FILTER (WHERE "isActive")::int AS total,
           COUNT(*) FILTER (WHERE "isActive" AND "orgMemberId" IS NOT NULL)::int AS "withLogin",
           COUNT(*) FILTER (WHERE NOT "isActive")::int AS inactive,
           COUNT(*) FILTER (WHERE "isActive" AND kind IN ('TEACHER','LAB_ASSISTANT','HEAD','GUEST')
             AND NOT EXISTS (SELECT 1 FROM teaching_assignments ta WHERE ta."staffId" = staff.id AND ta."endsAt" IS NULL))::int AS unassigned
         FROM staff WHERE "organizationId" = $1`,
        [orgId]
      ),
      // Sprint 5a: live timetables, lecture slots (drafts included), notices sent.
      queryMainDb(
        `SELECT
           (SELECT COUNT(*) FROM timetables WHERE "organizationId" = $1 AND status = 'LIVE')::int AS live,
           (SELECT COUNT(*) FROM timetable_slots WHERE "organizationId" = $1)::int AS slots,
           (SELECT COUNT(*) FROM notices WHERE "organizationId" = $1)::int AS notices`,
        [orgId]
      ),
    ]);

    const c = {
      total: 0,
      byTimingMode: { SCHEDULED: 0, WINDOW: 0 },
      byAudience: { PUBLIC: 0, PRIVATE_LINK: 0, ASSIGNED: 0 },
      byQuestionSelection: { ALL: 0, SETS: 0, POOL: 0 },
      liveWindow: 0,
    };
    for (const r of contests) {
      const n = toInt(r.n);
      c.total += n;
      c.byTimingMode[r.timingMode as 'SCHEDULED' | 'WINDOW'] += n;
      c.byAudience[r.audience as 'PUBLIC' | 'PRIVATE_LINK' | 'ASSIGNED'] += n;
      c.byQuestionSelection[r.questionSelection as 'ALL' | 'SETS' | 'POOL'] += n;
      if (r.timingMode === 'WINDOW' && r.status === 'LIVE') c.liveWindow += n;
    }

    const byStatus = (rows: Array<{ status: string; n: unknown }>) =>
      Object.fromEntries(rows.map((r) => [r.status, toInt(r.n)]));
    const assignedByStatus = byStatus(assigned);
    const marksheetByStatus = byStatus(marksheets);
    const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

    const l = learners[0] ?? {};
    return {
      learners: {
        contacts: toInt(l.contacts),
        activeLearners: toInt(l.activeLearners),
        alumni: toInt(l.alumni),
        portalEnabled: toInt(l.portalEnabled),
        lastPortalLogin: l.lastPortalLogin ? new Date(l.lastPortalLogin).toISOString() : null,
      },
      groups: { total: toInt(groups[0]?.total), levels: toInt(groups[0]?.levels), learnersInGroups: toInt(groupLearners[0]?.n) },
      contests: c,
      assigned: { total: sum(assignedByStatus), byStatus: assignedByStatus },
      academics: {
        departments: toInt(academics[0]?.departments),
        courses: toInt(academics[0]?.courses),
        classes: toInt(academics[0]?.classes),
        subjects: toInt(academics[0]?.subjects),
        openTerms: toInt(academics[0]?.openTerms),
        classSubjects: toInt(academics[0]?.classSubjects),
        enrollments: toInt(academics[0]?.enrollments),
        admissions: toInt(academics[0]?.admissions),
        staff: {
          total: toInt(staff[0]?.total),
          withLogin: toInt(staff[0]?.withLogin),
          inactive: toInt(staff[0]?.inactive),
          unassigned: toInt(staff[0]?.unassigned),
        },
        timetable: {
          live: toInt(timetable[0]?.live),
          slots: toInt(timetable[0]?.slots),
          notices: toInt(timetable[0]?.notices),
        },
      },
      gradebook: {
        categories: toInt(gradebook[0]?.categories),
        terms: toInt(gradebook[0]?.terms),
        contestsIncluded: toInt(gradebook[0]?.contestsIncluded),
        marksheets: { total: sum(marksheetByStatus), byStatus: marksheetByStatus },
      },
    };
  }

  /** Platform-wide adoption numbers for the Overview page (organizations not deleted). */
  async getPlatformStats(): Promise<InstitutionPlatformStats> {
    const [adoption, totals] = await Promise.all([
      queryMainDb(
        `SELECT f.key, COUNT(DISTINCT f."organizationId")::int AS n
         FROM organization_feature_flag_overrides f
         JOIN platform_feature_flags g ON g.key = f.key
         JOIN organizations o ON o.id = f."organizationId" AND o."isDeleted" = false
         WHERE f.key = ANY($1::text[]) AND f."isEnabled" AND g."isEnabled"
           AND (f."expiresAt" IS NULL OR f."expiresAt" > (NOW() AT TIME ZONE 'UTC'))
         GROUP BY f.key`,
        [INSTITUTION_FLAG_KEYS]
      ),
      queryMainDb(
        `SELECT
           (SELECT COUNT(*) FROM contacts c JOIN organizations o ON o.id = c."organizationId" AND o."isDeleted" = false
              WHERE c."isDeleted" = false AND c."learnerStatus" = 'ACTIVE')::int AS "activeLearners",
           (SELECT COUNT(*) FROM contacts c JOIN organizations o ON o.id = c."organizationId" AND o."isDeleted" = false
              WHERE c."isDeleted" = false AND c."portalAccess")::int AS "portalEnabled",
           (SELECT COUNT(*) FROM learner_groups lg JOIN organizations o ON o.id = lg."organizationId" AND o."isDeleted" = false)::int AS groups,
           (SELECT COUNT(*) FROM contests c JOIN organizations o ON o.id = c."organizationId" AND o."isDeleted" = false
              WHERE c."isDeleted" = false AND c."timingMode" = 'WINDOW')::int AS "windowContests",
           (SELECT COUNT(*) FROM contests c JOIN organizations o ON o.id = c."organizationId" AND o."isDeleted" = false
              WHERE c."isDeleted" = false AND c."timingMode" = 'WINDOW' AND c.status = 'LIVE')::int AS "liveWindowContests"`
      ),
    ]);

    const orgsByFeature = Object.fromEntries(INSTITUTION_FLAG_KEYS.map((k) => [k, 0]));
    adoption.forEach((r) => (orgsByFeature[r.key] = toInt(r.n)));
    const t = totals[0] ?? {};
    return {
      orgsByFeature,
      activeLearners: toInt(t.activeLearners),
      portalEnabled: toInt(t.portalEnabled),
      groups: toInt(t.groups),
      windowContests: toInt(t.windowContests),
      liveWindowContests: toInt(t.liveWindowContests),
    };
  }
}
export default InstitutionRepository;
