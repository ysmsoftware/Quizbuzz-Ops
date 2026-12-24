'use client';
import type { OrgProfileType } from '@/lib/constants/org-profile-types';

import { ContestStatus, ParticipantStatus, ParticipantPaymentStatus, Organization, Contest, Participant, SupportNote, OrganizationSubscription, SubscriptionOverride, PlanChangeEvent, UsageSnapshot } from '@/lib/types';
import { apiRequest } from '@/lib/api/utils';
import { orgLogoFallback } from '@/lib/format';

export interface GetOrganizationsResponse {
  data: Array<Organization & {
    contestCount: number;
    participantCount: number;
  }>;
  total: number;
  page: number;
  limit: number;
}

/** Row of GET /organizations/[orgId]/notes (author name is resolved server-side). */
interface RawNote {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  tags?: string[];
}

/** GET /organizations/[orgId]/subscription — only the parts the client reads. */
interface RawSubscriptionResponse {
  subscription: Pick<
    OrganizationSubscription,
    'id' | 'organizationId' | 'billingCycle' | 'periodMonths' | 'currentPeriodStart' | 'currentPeriodEnd' | 'graceDays' | 'restrictAt' | 'downgradeAt' | 'collectionMethod' | 'autoDebit' | 'lastPaymentError' | 'scheduledChange' | 'contractStart' | 'contractEnd' | 'poNumber' | 'contractNotes'
  > & { status: string };
  plan: { id?: string; slug: string; kind: OrganizationSubscription['planKind'] };
  overrides?: Array<Omit<SubscriptionOverride, 'value' | 'createdByAdminName'> & { value: unknown; createdByAdminName?: string }>;
  effectiveLimits: OrganizationSubscription['effectiveLimits'];
  changeHistory?: Array<{ id: string; fromPlanId: string; toPlanId: string; changedAt: string }>;
}

export type OrgSortField = 'createdAt' | 'name' | 'memberCount' | 'contestCount' | 'participantCount';

import type { OrgListMember, OrgProfileDetail, OrgContestDetail, OrgParticipantDetail } from '@/server/features/organizations/organizations.types';
import type { OrgInstitutionSummary } from '@/server/features/institution/institution.types';
import type { OrgPacksSummary } from '@/server/features/packs/packs.types';
import type { OrgFeatureAccess } from '@/server/features/feature-flags/feature-flags.types';

export interface GetOrganizationsParams {
  page?: number;
  limit?: number;
  search?: string;
  /** 'all' | 'active' | 'suspended' | 'deleted' (see ORG_STATUS_FILTERS). */
  status?: string;
  /** Plan slug (not id). */
  planSlug?: string;
  /** Only organizations that effectively have this institution feature ('any' = at least one). */
  feature?: string;
  /** An org type, or 'unset'. */
  type?: string;
  sort?: OrgSortField;
  order?: 'asc' | 'desc';
}

export async function getOrganizations(params: GetOrganizationsParams = {}): Promise<GetOrganizationsResponse> {
  const query = new URLSearchParams();
  if (params.page) query.append('page', params.page.toString());
  if (params.limit) query.append('limit', params.limit.toString());
  if (params.search) query.append('search', params.search);
  if (params.status && params.status !== 'all') query.append('status', params.status);
  if (params.planSlug && params.planSlug !== 'all') query.append('planSlug', params.planSlug);
  if (params.feature && params.feature !== 'all') query.append('feature', params.feature);
  if (params.type && params.type !== 'all') query.append('type', params.type);
  if (params.sort) query.append('sort', params.sort);
  if (params.order) query.append('order', params.order);

  const response = await apiRequest<{
    data: OrgListMember[];
    total: number;
    page: number;
    limit: number;
  }>(`/api/v1/ops/organizations?${query.toString()}`);

  const data = response.data.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    status: item.status,
    planId: item.plan.slug,
    hasSubscription: item.plan.hasSubscription,
    features: item.features ?? [],
    isDemo: item.isDemo,
    profileType: item.profileType,
    createdAt: item.createdAt,
    updatedAt: item.createdAt,
    memberCount: item.memberCount,
    membersCount: item.memberCount,
    contestCount: item.contestCount,
    participantCount: item.participantCount,
    registrations: item.registrations,
    ownerEmail: item.ownerEmail,
    ownerName: item.ownerName || item.ownerEmail.split('@')[0],
    contactPerson: {
      name: item.ownerName || item.ownerEmail.split('@')[0],
      email: item.ownerEmail,
      phone: '',
    },
    logoUrl: item.logoUrl || orgLogoFallback(item.name),
    notes: [],
  }));

  return {
    data,
    total: response.total,
    page: response.page,
    limit: response.limit,
  };
}

export async function getOrganizationNotes(orgId: string): Promise<SupportNote[]> {
  try {
    const notes = await apiRequest<RawNote[]>(`/api/v1/ops/organizations/${orgId}/notes`);
    return notes.map(n => ({
      id: n.id,
      authorName: n.authorName,
      body: n.body,
      createdAt: n.createdAt,
      tags: n.tags || [],
    }));
  } catch {
    return [];
  }
}

export async function getOrganizationDetail(orgId: string): Promise<Organization | null> {
  try {
    const [raw, notes] = await Promise.all([
      apiRequest<OrgProfileDetail>(`/api/v1/ops/organizations/${orgId}`),
      getOrganizationNotes(orgId),
    ]);
    return {
      id: raw.id,
      name: raw.name,
      slug: raw.slug,
      status: raw.isDeleted ? 'DELETED' : raw.isActive ? 'ACTIVE' : 'SUSPENDED',
      planId: raw.plan.slug,
      hasSubscription: raw.plan.hasSubscription,
      createdAt: raw.createdAt,
      updatedAt: raw.createdAt,
      memberCount: raw.memberCount,
      membersCount: raw.memberCount,
      ownerEmail: raw.ownerEmail,
      ownerName: raw.ownerName,
      contactPerson: {
        name: raw.ownerName,
        email: raw.ownerEmail,
        phone: '',
      },
      logoUrl: raw.logoUrl ?? orgLogoFallback(raw.name),
      hasCustomLogo: raw.hasCustomLogo,
      contestCount: raw.contestCount,
      participantCount: raw.participantCount,
      registrations: raw.registrations,
      profileType: raw.profileType,
      timezone: raw.timezone,
      suspendReason: raw.suspension?.reason,
      suspendedAt: raw.suspension?.suspendedAt,
      notes: notes,
    };
  } catch {
    return null;
  }
}

export interface CreateOrganizationInput {
  name: string;
  /** Optional: generated from the name when empty. Immutable once created. */
  slug?: string;
  ownerName: string;
  ownerEmail: string;
  /** Ops subscription plan id; the free starter plan when omitted. */
  planId?: string;
  /** Set now, the owner sees it read-only in onboarding; omit to let them choose. */
  profileType?: OrgProfileType;
  /** IANA name; the server defaults to Asia/Kolkata. */
  timezone?: string;
}

export async function createOrganization(input: CreateOrganizationInput): Promise<{ id: string; slug: string; createdAccount: boolean; planAssigned: boolean ; ownerNotified: boolean }> {
  return apiRequest(`/api/v1/ops/organizations`, {
    method: 'POST',
    body: JSON.stringify({ ...input, slug: input.slug || undefined, planId: input.planId || undefined, profileType: input.profileType || undefined }),
  });
}

import type { TypeChangePreview } from '@/server/features/organizations/organizations.service';
export type { TypeChangePreview };

/** What switching the org to `to` would change; read-only. */
export async function getTypeChangePreview(orgId: string, to: OrgProfileType) {
  return apiRequest<TypeChangePreview>(`/api/v1/ops/organizations/${orgId}/type-change?to=${to}`);
}

export async function updateOrganization(orgId: string, input: { name?: string; logoUrl?: string | null; profileType?: OrgProfileType; timezone?: string }): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function suspendOrganization(orgId: string, reason: string): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/suspend`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export async function activateOrganization(orgId: string): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/reactivate`, {
    method: 'POST',
    body: JSON.stringify({ reason: 'Suspension lifted by administrator' }),
  });
}

/** Soft delete: hidden from lists, admins locked out, reversible, owner NOT notified. */
export async function deleteOrganization(orgId: string, reason: string): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason }),
  });
}

export async function restoreOrganization(orgId: string, reason?: string): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/restore`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

export interface BulkSuspendResult {
  succeeded: string[];
  failed: Array<{ orgId: string; message: string }>;
}

/** Suspends every org it can and reports the rest, instead of stopping at the first failure. */
export async function bulkSuspendOrganizations(orgIds: string[], reason: string): Promise<BulkSuspendResult> {
  const results = await Promise.allSettled(orgIds.map((id) => suspendOrganization(id, reason)));
  const outcome: BulkSuspendResult = { succeeded: [], failed: [] };
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') outcome.succeeded.push(orgIds[i]);
    else outcome.failed.push({ orgId: orgIds[i], message: (r.reason as Error)?.message || 'Failed' });
  });
  return outcome;
}

export async function addOrganizationNote(
  orgId: string,
  note: { authorName: string; body: string; tags: string[] }
): Promise<SupportNote> {
  const result = await apiRequest<RawNote>(`/api/v1/ops/organizations/${orgId}/notes`, {
    method: 'POST',
    body: JSON.stringify({
      body: note.body,
      tags: note.tags,
    }),
  });

  return {
    id: result.id,
    authorName: result.authorName,
    body: result.body,
    createdAt: result.createdAt,
    tags: result.tags ?? [],
  };
}

export interface OrgMember {
  id: string;
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Viewer';
  joinedDate: string;
}

export async function getOrganizationMembers(orgId: string): Promise<OrgMember[]> {
  return apiRequest<OrgMember[]>(`/api/v1/ops/organizations/${orgId}/members`);
}

export interface OrgParticipantsParams {
  page?: number;
  limit?: number;
  search?: string;
  contestId?: string;
  status?: string;
  /** A payment status, or FREE for participants with no payment row. */
  paymentStatus?: string;
}

export interface OrgParticipantsPage {
  data: Participant[];
  total: number;
  page: number;
  limit: number;
}

/** One page of an organization's participants; filtering and paging happen on the server. */
export async function getOrganizationParticipants(orgId: string, params: OrgParticipantsParams = {}): Promise<OrgParticipantsPage> {
  const query = new URLSearchParams();
  (Object.entries(params) as Array<[string, string | number | undefined]>).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== 'all') query.set(key, String(value));
  });
  const res = await apiRequest<{ data: OrgParticipantDetail[]; total: number; page: number; limit: number }>(
    `/api/v1/ops/organizations/${orgId}/participants?${query.toString()}`
  );
  return {
    total: res.total,
    page: res.page,
    limit: res.limit,
    data: res.data.map((p) => ({
      id: p.id,
      organizationId: orgId,
      contestId: p.contestId,
      contestTitle: p.contestTitle,
      registrationRef: p.registrationRef,
      firstName: p.firstName,
      lastName: p.lastName,
      email: p.email,
      phone: p.phone,
      status: p.status as ParticipantStatus,
      registeredAt: p.registeredAt,
      paymentStatus: p.paymentStatus as ParticipantPaymentStatus,
      paymentAmount: p.paymentAmount,
    })),
  };
}

export interface OrgPayment {
  id: string;
  source: 'subscription' | 'contest_fee';
  referenceId: string;
  payeeName: string;
  description: string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';
  paymentMethod: string;
  date: string;
  // Present only for source: 'subscription' — full price breakdown for
  // rendering the row as a self-contained receipt.
  baseAmount?: number;
  gatewayFeeAmount?: number;
  gstAmount?: number;
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  periodMonths?: number;
  planName?: string;
}

export async function getOrganizationPayments(orgId: string): Promise<OrgPayment[]> {
  return apiRequest<OrgPayment[]>(`/api/v1/ops/organizations/${orgId}/payments`);
}

export interface ResendResult {
  sent: boolean;
}

/** Resends the BILLING_RECEIPT email for a specific subscription payment. */
export async function resendPaymentReceipt(orgId: string, paymentId: string): Promise<ResendResult> {
  return apiRequest<ResendResult>(`/api/v1/ops/organizations/${orgId}/payments/${paymentId}/resend-receipt`, {
    method: 'POST',
  });
}

/** Moves a subscription's end date or grace period. */
export interface AccessUpdate {
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  graceDays?: number;
  contractStart?: string | null;
  contractEnd?: string | null;
  poNumber?: string | null;
  contractNotes?: string | null;
  reason: string;
}

export async function updateSubscriptionAccess(
  orgId: string,
  input: AccessUpdate,
): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription/access`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

/** Resends the SUBSCRIPTION_RENEWAL_REMINDER email to the organization owner. */
export async function resendRenewalReminder(orgId: string): Promise<ResendResult> {
  return apiRequest<ResendResult>(`/api/v1/ops/organizations/${orgId}/subscription/resend-reminder`, {
    method: 'POST',
  });
}

export async function getOrganizationContests(orgId: string): Promise<Contest[]> {
  const rawList = await apiRequest<OrgContestDetail[]>(`/api/v1/ops/organizations/${orgId}/contests`);
  return rawList.map((c) => ({
    id: c.id,
    organizationId: orgId,
    orgId,
    title: c.title,
    slug: c.slug,
    description: '',
    status: c.status as ContestStatus,
    startTime: c.startTime,
    scheduledAt: c.startTime,
    duration: c.duration,
    durationMinutes: c.duration,
    endTime: c.endTime,
    registrationDeadline: c.registrationDeadline,
    registrationFee: c.registrationFee,
    currency: 'INR',
    maxParticipants: c.maxParticipants,
    timingMode: c.timingMode,
    audience: c.audience,
    questionSelection: c.questionSelection,
    quizMode: c.quizMode,
    participantCount: c.participantCount,
    registrations: c.registrations,
    revenueCollected: c.revenueCollected,
    createdAt: c.createdAt,
    updatedAt: c.createdAt,
  }));
}

export async function getOrganizationSubscription(orgId: string): Promise<OrganizationSubscription | null> {
  try {
    const res = await apiRequest<RawSubscriptionResponse>(`/api/v1/ops/organizations/${orgId}/subscription`);
    return {
      id: res.subscription.id,
      organizationId: res.subscription.organizationId,
      planId: res.plan.id || res.plan.slug,
      status: res.subscription.status.toLowerCase() as OrganizationSubscription['status'],
      billingCycle: res.subscription.billingCycle,
      periodMonths: res.subscription.periodMonths,
      currentPeriodStart: res.subscription.currentPeriodStart,
      currentPeriodEnd: res.subscription.currentPeriodEnd,
      graceDays: res.subscription.graceDays,
      collectionMethod: res.subscription.collectionMethod,
      autoDebit: res.subscription.autoDebit ?? null,
      lastPaymentError: res.subscription.lastPaymentError ?? null,
      scheduledChange: res.subscription.scheduledChange ?? null,
      contractStart: res.subscription.contractStart,
      contractEnd: res.subscription.contractEnd,
      poNumber: res.subscription.poNumber,
      contractNotes: res.subscription.contractNotes,
      restrictAt: res.subscription.restrictAt,
      downgradeAt: res.subscription.downgradeAt,
      planKind: res.plan.kind,
      overrides: (res.overrides || []).map((o) => ({
        id: o.id,
        field: o.field,
        value: typeof o.value === 'string' ? JSON.parse(o.value) : o.value,
        mode: o.mode,
        reason: o.reason,
        expiresAt: o.expiresAt,
        createdAt: o.createdAt,
        createdByAdminName: o.createdByAdminName ?? '',
      })),
      // Server-computed (server/features/subscriptions/effective-limits.ts) —
      // the frontend renders this rather than re-deriving it from raw
      // overrides, so there's exactly one place the fold logic lives.
      effectiveLimits: res.effectiveLimits,
    };
  } catch {
    return null;
  }
}

export async function assignInitialSubscriptionPlan(orgId: string, planId: string): Promise<OrganizationSubscription> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription`, {
    method: 'POST',
    body: JSON.stringify({ planId }),
  });
  return getOrganizationSubscription(orgId) as Promise<OrganizationSubscription>;
}

export interface PlanChangeInput {
  planId: string;
  reason?: string;
  billingCycle?: 'MONTHLY' | 'HALF_YEARLY' | 'ANNUAL';
  /** period_end keeps the current plan until its paid time runs out. */
  when?: 'now' | 'period_end';
}

export async function changeOrganizationPlan(orgId: string, input: PlanChangeInput): Promise<OrganizationSubscription> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription/change-plan`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return getOrganizationSubscription(orgId) as Promise<OrganizationSubscription>;
}

export async function cancelScheduledPlanChange(orgId: string): Promise<void> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription/scheduled-change`, { method: 'DELETE' });
}

export interface MigratePreview {
  total: number;
  movable: number;
  skipped: number;
  byMethod: Record<string, number>;
  autoDebitNeedingApproval: number;
  moved: number;
}

/** Moves everyone on a plan to another. dryRun only counts them. */
export function migratePlanSubscribers(planId: string, body: { toPlanId: string; when: 'now' | 'renewal'; dryRun: boolean; reason: string }) {
  return apiRequest<MigratePreview>(`/api/v1/ops/plans/${planId}/migrate`, { method: 'POST', body: JSON.stringify(body) });
}

export async function addSubscriptionOverride(
  orgId: string,
  override: Omit<SubscriptionOverride, 'id' | 'createdAt'>
): Promise<OrganizationSubscription> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription/overrides`, {
    method: 'POST',
    body: JSON.stringify({
      field: override.field,
      value: override.value,
      mode: override.mode,
      reason: override.reason,
      expiresAt: override.expiresAt,
    }),
  });
  return getOrganizationSubscription(orgId) as Promise<OrganizationSubscription>;
}

export async function removeSubscriptionOverride(
  orgId: string,
  overrideId: string,
  reason: string
): Promise<OrganizationSubscription> {
  await apiRequest(`/api/v1/ops/organizations/${orgId}/subscription/overrides/${overrideId}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason }),
  });
  return getOrganizationSubscription(orgId) as Promise<OrganizationSubscription>;
}

export async function getPlanChangeHistory(orgId: string): Promise<PlanChangeEvent[]> {
  const sub = await apiRequest<RawSubscriptionResponse>(`/api/v1/ops/organizations/${orgId}/subscription`).catch(() => null);
  if (!sub || !sub.changeHistory) return [];
  return sub.changeHistory.map((c) => ({
    id: c.id,
    organizationId: orgId,
    fromPlanId: c.fromPlanId,
    toPlanId: c.toPlanId,
    date: c.changedAt,
    adminName: 'Platform Administrator',
  }));
}

/**
 * Real, cycle-scoped usage — backed by GET /api/v1/ops/organizations/{orgId}/usage,
 * which queries the main app's DB directly (see OrganizationsRepository.getUsageSnapshot).
 *
 * This replaces the old client-side version, which counted every contest the
 * org had EVER created (not scoped to the billing period) and summed
 * participants across all contests against a PER-CONTEST limit — both wrong.
 * `subscription` is no longer needed as an input; the endpoint resolves the
 * current billing period itself.
 */
export async function getUsageSnapshot(orgId: string): Promise<UsageSnapshot> {
  return apiRequest<UsageSnapshot>(`/api/v1/ops/organizations/${orgId}/usage`);
}

/** id → name for a set of organizations, in one request. */
export async function getOrganizationNames(ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  return apiRequest<Record<string, string>>(`/api/v1/ops/organizations/names?ids=${encodeURIComponent(ids.join(','))}`);
}

/** Learners, groups, contests by mode, gradebook — how this organization uses institution mode. */
export async function getOrganizationInstitution(orgId: string): Promise<OrgInstitutionSummary> {
  return apiRequest<OrgInstitutionSummary>(`/api/v1/ops/organizations/${orgId}/institution`);
}

/** Quiz packs of this organization: count, confirmed enrolments, revenue. */
export async function getOrganizationPacks(orgId: string): Promise<OrgPacksSummary> {
  return apiRequest<OrgPacksSummary>(`/api/v1/ops/organizations/${orgId}/packs`);
}

/** Every per-organization flag with this organization's effective state, why, and what blocks it. */
export async function getOrganizationFeatures(orgId: string): Promise<OrgFeatureAccess[]> {
  return apiRequest<OrgFeatureAccess[]>(`/api/v1/ops/organizations/${orgId}/features`);
}
