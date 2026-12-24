import type { OrgProfileType } from './constants/org-profile-types';
/**
 * TypeScript Types, Interfaces, and Enums for the Qaselo Ops Super Admin Dashboard.
 */

export type AdminRole = 'SUPER_ADMIN' | 'SUPPORT' | 'BILLING_ADMIN';

export interface AdminSession {
  id?: string;
  email: string;
  role: AdminRole;
  name: string;
  avatarUrl: string;
}

export type OrgStatus = 'ACTIVE' | 'SUSPENDED' | 'DELETED';

export interface ContactPerson {
  name: string;
  email: string;
  phone: string;
}

export interface SupportNote {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  tags: string[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  title?: string | null;
  joinedDate: string;
}

/** Everyone who started registering, split so support can see what didn't complete. */
export interface RegistrationCounts {
  total: number;
  confirmed: number;
  /** Unpaid: no attempt yet, or checkout still open. */
  pending: number;
  /** Unpaid: the last payment attempt failed or was cancelled. */
  failed: number;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: OrgStatus;
  planId: string;
  createdAt: string;
  updatedAt: string;
  membersCount: number; // Backwards compatibility for templates
  memberCount?: number; // Standard name
  staffLoginCount?: number;
  contactPerson: ContactPerson;
  ownerName: string;
  ownerEmail: string;
  logoUrl: string;
  /** False when logoUrl is only a generated avatar (no real logo set). */
  hasCustomLogo?: boolean;
  contestCount?: number;
  participantCount?: number;
  registrations?: RegistrationCounts;
  /** false = the plan shown is only the free default (no subscription record). */
  hasSubscription?: boolean;
  /** Temporary: filled by the demo college tab (list only). */
  isDemo?: boolean;
  /** Main app org type (detail view only). */
  /** null = never set (acts as Individual). */
  profileType?: OrgProfileType | null;
  /** Saved IANA time zone (detail view only); null = never set (India time). */
  timezone?: string | null;
  /** Institution flags this organization effectively has (list view only). */
  features?: string[];
  notes: SupportNote[];
  suspendReason?: string;
  suspendedAt?: string;
}

export type ContestStatus = 
  | 'DRAFT' 
  | 'PUBLISHED' 
  | 'REGISTRATION_CLOSED' 
  | 'LIVE' 
  | 'EVALUATION' 
  | 'RESULTS_OUT' 
  | 'COMPLETED' 
  | 'CANCELLED';

export interface Contest {
  id: string;
  organizationId: string; // The primary organization relation
  orgId: string;          // Backwards compatibility alias
  title: string;
  status: ContestStatus;
  startTime: string;      // Primary start date/time ISO string
  scheduledAt: string;    // Backwards compatibility alias
  duration: number;       // Duration in minutes
  registrationFee: number;
  currency: string;
  participantCount: number;
  registrations?: RegistrationCounts;
  revenueCollected: number;
  createdAt: string;
  // Real fields from the main DB (institution mode adds timing mode, audience and question selection).
  slug?: string;
  endTime?: string;
  registrationDeadline?: string;
  maxParticipants?: number | null;
  timingMode?: 'SCHEDULED' | 'WINDOW';
  audience?: 'PUBLIC' | 'PRIVATE_LINK' | 'ASSIGNED';
  questionSelection?: 'ALL' | 'SETS' | 'POOL';
  /** Quiz settings (read-only): preset, attempts (null = unlimited), sections. */
  quizMode?: { preset: 'EXAM' | 'PRACTICE' | 'QUIZ' | 'CUSTOM'; maxAttempts: number | null; sectionCount: number };
}

// Mirrors the main app's ParticipantStatus enum (ASSIGNED = added by the org to an
// assigned-learners contest, no registration/payment). Labels/tones: lib/constants/status.ts.
export type ParticipantStatus =
  | 'PENDING_PAYMENT'
  | 'ASSIGNED'
  | 'REGISTERED'
  | 'CHECKED_IN'
  | 'IN_WAITING'
  | 'IN_QUIZ'
  | 'SUBMITTED'
  | 'DISQUALIFIED'
  | 'ABSENT';

// Main-app PaymentStatus as returned by the API, plus FREE (no payment row — free or assigned).
export type ParticipantPaymentStatus = 'CREATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REFUNDED' | 'FREE';

export interface Participant {
  id: string;
  organizationId: string;
  contestId: string;
  contestTitle?: string;
  registrationRef?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: ParticipantStatus;
  paymentStatus: ParticipantPaymentStatus;
  paymentAmount: number;
  registeredAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string;
  currency: string;
  // Which cycles this plan can be purchased under, and each cycle's own
  // explicit price. Annual is never derived from monthly — some plans are
  // annual-only with a fixed rate unrelated to any monthly figure.
  allowsMonthly: boolean;
  allowsAnnual: boolean;
  allowsHalfYearly: boolean;
  monthlyPrice: number | null;
  annualPrice: number | null;
  halfYearlyPrice: number | null;
  isActive: boolean;
  isSellable: boolean;
  kind: 'FREE' | 'STANDARD' | 'CUSTOM';
  audience: 'ORGANIZER' | 'EDUCATION' | 'BUSINESS' | null;
  /** Set on a private plan: only this org can be put on it or buy it. */
  organizationId: string | null;
  limits: {
    maxContestsPerCycle: number | null; // null represents "unlimited"
    maxParticipantsPerContest: number | null;
    maxQuestionsPerContest: number | null;
    maxOrgMembers: number | null;
    maxLearners: number | null;
    maxCandidatesPerMonth: number | null;
    aiCreditsPerMonth: number | null;
  };
  features: {
    proctoring: boolean;
    customCertificateBranding: boolean;
    prioritySupport: boolean;
    analyticsExport: boolean;
    customDomain: boolean;
    learnerGroups: boolean;
    gradebook: boolean;
    ambassadorCampaigns: boolean;
    manualEmails: boolean;
  };
  createdAt: string;
  updatedAt: string;

  // Display-only convenience price for simple "starting at ₹X" labels
  // (e.g. plan-picker dropdowns) — the lower of whichever cycles are enabled.
  priceINR: number;
  organizationCount?: number;
}

/** ADDITIVE stacks on top of the current effective limit; ABSOLUTE replaces it. See server/features/subscriptions/effective-limits.ts. */
export type OverrideMode = 'ADDITIVE' | 'ABSOLUTE';

export interface SubscriptionOverride {
  id: string;
  field: string; // e.g. "maxContestsPerCycle"
  value: number | boolean | null; // null for Unlimited; a feature override is on or off
  mode: OverrideMode;
  reason: string;
  expiresAt: string | null; // nullable
  createdAt: string;
  createdByAdminName: string;
}

/** One limit field's resolved value + breakdown — computed server-side, never re-derived in a component. */
export interface EffectiveLimit {
  value: number | null;
  planValue: number | null;
  overridden: boolean;
}

export type EffectiveLimits = Record<
  | 'maxContestsPerCycle' | 'maxParticipantsPerContest' | 'maxQuestionsPerContest' | 'maxOrgMembers'
  | 'maxLearners' | 'maxCandidatesPerMonth' | 'aiCreditsPerMonth',
  EffectiveLimit
>;

export interface OrganizationSubscription {
  id: string;
  organizationId: string;
  planId: string;
  status: 'active' | 'past_due' | 'restricted' | 'expired' | 'cancelled';
  billingCycle?: 'MONTHLY' | 'HALF_YEARLY' | 'ANNUAL' | 'CUSTOM';
  periodMonths?: number;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  graceDays: number;
  collectionMethod: 'AUTO_DEBIT' | 'PAY_ONLINE' | 'OFFLINE' | 'COMPLIMENTARY';
  /** The live Razorpay mandate, when collectionMethod is AUTO_DEBIT. */
  autoDebit: { id: string; status: string; paymentMethod: string | null; nextChargeAt: string | null } | null;
  lastPaymentError: string | null;
  /** Waiting for the period end. */
  scheduledChange: { planId: string; billingCycle: string | null; reason: string | null; on: string } | null;
  contractStart: string | null;
  contractEnd: string | null;
  poNumber: string | null;
  contractNotes: string | null;
  /** From here nothing new can be created. Null on the Free plan. */
  restrictAt: string | null;
  /** From here Free limits apply. Null on the Free plan. */
  downgradeAt: string | null;
  planKind: 'FREE' | 'STANDARD' | 'CUSTOM';
  overrides: SubscriptionOverride[];
  effectiveLimits: EffectiveLimits;
}

export interface UsageSnapshot {
  contestsUsedThisCycle: number;
  /** The org's single fullest contest's participant count — the limit is per-contest, not an org-wide total. */
  maxParticipantsInAContest: number;
  /** The org's single fullest contest's question count — same per-contest reasoning as above. */
  maxQuestionsInAContest: number;
  memberCountUsed: number;
  /** AI credits spent this calendar month (the main app's ai_credit_accounts). */
  aiCreditsUsed: number;
  /** The org's whole AI credit pool: carried-over credits, monthly top-ups and bonuses, less spend. */
  aiCreditsBalance: number;
  periodStart: string | null;
  periodEnd: string | null;
}

export interface PlanChangeEvent {
  id: string;
  organizationId: string;
  fromPlanId: string;
  toPlanId: string;
  date: string;
  adminName: string;
}

export type PaymentStatus = 'PAID' | 'PENDING' | 'FAILED';

export interface BillingRecord {
  id: string;
  orgId: string;
  planId: string;
  amountINR: number;
  status: PaymentStatus;
  paymentDate: string;
  transactionId: string;
  invoiceUrl?: string;
}

export interface AuditLog {
  id: string;
  adminEmail: string;
  adminRole: AdminRole;
  action: string;
  target: string;
  timestamp: string;
  details: string;
}

export interface Payment {
  id: string;
  organizationId: string;
  organizationName: string; // denormalized for display
  contestId: string;
  contestTitle: string;
  participantName: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'AUTHORIZED' | 'PAID' | 'FAILED' | 'REFUNDED';
  provider: 'RAZORPAY' | 'MANUAL' | 'FREE';
  paidAt: string | null;
  refundedAt: string | null;
  refundReason: string | null;
  createdAt: string;
}

/** Free-form JSON an audit writer attached to the entry (before/after values, ids, ip…). */
export type AuditMetadata = Record<string, any> | null; // eslint-disable-line @typescript-eslint/no-explicit-any -- values are heterogeneous JSON read by audit-describe

export interface AuditLogEntry {
  id: string;
  actorAdminName: string;
  actorAdminRole: AdminRole | 'SYSTEM';
  action: string; // e.g. "org.suspended", "plan.updated", "override.added", "payment.refunded", "org.impersonated", "pricing_config.updated"
  // Real backend uses Prisma's AuditTargetType enum casing (e.g. "ORGANIZATION", "SUBSCRIPTION"),
  // widened to string here since mocked domains (bookings, feature flags) still write lowercase values.
  targetType: string;
  targetId: string;
  targetLabel: string; // human-readable, e.g. org name
  metadata: AuditMetadata; // a small before/after or details object
  requestId?: string | null;
  createdAt: string;
}

/** Main app's own audit_logs table, read cross-DB — see lib/api/mainAppAuditLog.ts. */
export interface MainAppAuditLogEntry {
  id: string;
  requestId: string | null;
  organizationId: string | null;
  actorId: string | null;
  actorType: 'ADMIN' | 'PARTICIPANT' | 'SYSTEM' | 'WEBHOOK';
  actorLabel: string;
  action: string; // e.g. "contest.published", "payment.captured", "auth.admin_login"
  targetType: string; // main app's own AuditTargetType enum casing (e.g. "CONTEST", "PAYMENT")
  targetId: string;
  targetLabel: string;
  metadata: AuditMetadata;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

/**
 * Main app's own scheduled_jobs summary row (per BullMQ job — one certificate,
 * one submission, etc.), read cross-DB — see lib/api/jobCheckpoints.ts.
 * Populated by the checkpoint-drain worker, batched out of Redis every
 * ~10min (or sooner if the checkpoint stream fills up) — NOT written
 * synchronously per job, so this view can lag live activity by that window.
 * queueWaitMs/processingMs/totalMs are null until the relevant timestamps
 * are set (e.g. totalMs is null while a job is still ACTIVE).
 */
export interface ScheduledJobSummary {
  id: string;
  organizationId: string;
  contestId: string | null;
  bullJobId: string | null;
  queue: string;
  name: string;
  status: 'WAITING' | 'ACTIVE' | 'COMPLETED' | 'FAILED' | 'DELAYED';
  scheduledFor: string | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  error: string | null;
  retryCount: number;
  createdAt: string;
  queueWaitMs: number | null;
  processingMs: number | null;
  totalMs: number | null;
}

/** One stage's timing within a job — the waterfall detail behind a ScheduledJobSummary row. */
export interface JobCheckpointStage {
  id: string;
  jobId: string;
  queue: string;
  requestId: string | null;
  entityType: string | null;
  entityId: string | null;
  stage: string; // e.g. "render_html", "generate_pdf", "upload_storage"
  status: 'OK' | 'ERROR';
  startedAt: string;
  endedAt: string;
  durationMs: number;
  createdAt: string;
}

export interface PricingConfig {
  id: string;
  currency: string;
  baseBookingFee: number;
  perParticipantCost: number;
  perQuestionCost: number;
  perInstanceHourCost: number;
  participantsPerInstance: number;
  elastiCachePerDayCost: number;
  addOns: {
    proctoring: { enabled: boolean; flatCost: number };
    certificates: { enabled: boolean; perParticipantCost: number };
    prioritySupport: { enabled: boolean; flatCost: number };
  };
  marginMultiplier: number;
  updatedAt: string;
  updatedByAdminName: string;
}

export interface BookingPricingBreakdown {
  baseFee: number;
  computeCost: number;
  cacheCost: number;
  questionCost: number;
  addOnsCost: number;
  subtotal: number;
  margin: number;
  /** What the booking charges before GST: the Event Pass price, or the cost-plus total on older bookings. */
  total: number;
  /** The Event Pass quote the price came from. Absent on bookings made before it. */
  eventPass?: import('@/lib/pricing/event-pass').EventPassQuote;
  /** Our cost plus margin, kept as a floor check. */
  costFloor?: number;
}

export interface ContestBooking {
  id: string;
  status: 'quoted' | 'paid' | 'provisioned' | 'completed' | 'cancelled';
  organizationId: string | null;
  organizationName?: string;
  organizationEmail?: string;
  contestName: string;
  durationMinutes: number;
  questionCount: number;
  participantCount: number;
  addOnsSelected: {
    proctoring: boolean;
    certificates: boolean;
    prioritySupport: boolean;
  };
  pricingBreakdown: BookingPricingBreakdown;
  desiredStartTime: string | null;
  quotedAt: string;
  paidAt: string | null;
  provisionedAt: string | null;
  cancelledAt: string | null;
  createdByAdminName: string;
  paymentMethod?: string;
  paymentReference?: string;
  cancellationReason?: string;
}

export interface InfraStatus {
  mode: 'idle' | 'live';
  modeChangedAt: string;
  activeAsgInstanceCount: number;
  minAsgInstanceCount: number;
  maxAsgInstanceCount: number;
  elastiCacheStatus: 'not_provisioned' | 'provisioning' | 'available' | 'destroying';
  currentLiveContestIds: string[];
  estimatedMonthToDateCostUsd: number;
  estimatedMonthToDateCostBreakdown: {
    permanentInfra: number;
    ephemeralInfra: number;
  };
}

export interface ScalingConfig {
  instanceCount: number;
  maxWsConnectionsPerInstance: number;
  redisClusterSize: number;
  queueConcurrency: number;
  workerInstances: number;
  wsHeartbeatIntervalMs: number;
  quizSessionTtlSeconds: number;
  rateLimitWindowSeconds: number;
  rateLimitMax: number;
  otpRateLimit: number;
}

export type OpsMessageChannel = 'EMAIL' | 'WHATSAPP';
export type OpsMessageStatus = 'QUEUED' | 'PROCESSING' | 'SENT' | 'DELIVERED' | 'FAILED';
export type OpsMessageTemplate =
  | 'BILLING_PAYMENT_SUCCESS'
  | 'BILLING_RECEIPT'
  | 'BILLING_PAYMENT_FAILED'
  | 'BILLING_AUTOPAY_STOPPED'
  | 'SUBSCRIPTION_RENEWAL_REMINDER'
  | 'INVOICE_ISSUED'
  | 'INVOICE_REMINDER'
  | 'CONTRACT_ENDING'
  | 'SUBSCRIPTION_PAST_DUE'
  | 'SUBSCRIPTION_RESTRICTED'
  | 'SUBSCRIPTION_EXPIRED'
  | 'SUBSCRIPTION_CANCELLED'
  | 'SUBSCRIPTION_PLAN_CHANGED'
  | 'SUBSCRIPTION_LIMIT_INCREASED'
  | 'SUBSCRIPTION_LIMIT_DECREASED'
  | 'PAYOUT_ACCOUNT_LINKED'
  | 'PAYOUT_ACCOUNT_STATUS_CHANGED'
  | 'ORG_SUSPENDED'
  | 'ORG_REACTIVATED'
  | 'ORG_CREATED'
  | 'CUSTOM';

export interface OpsMessage {
  id: string;
  organizationId: string;
  channel: OpsMessageChannel;
  template: OpsMessageTemplate;
  recipient: string;
  subject: string | null;
  params: unknown;
  status: OpsMessageStatus;
  providerMsgId: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  failureReason: string | null;
  retryCount: number;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MessageTemplateDescriptor {
  id: OpsMessageTemplate;
  name: string;
  variables: string[];
}

export type FeatureFlagSeverity = 'STANDARD' | 'WARNING' | 'CRITICAL';

export interface FeatureFlag {
  id: string;
  key: string;
  label: string;
  description: string;
  isEnabled: boolean;
  scope: 'global';
  severity: FeatureFlagSeverity;
  supportsOrgOverride: boolean;
  /** GLOBAL = on for everyone unless overridden. OPT_IN = off for every org until granted; the global switch only makes it grantable (and OFF is a kill switch). */
  accessModel: 'GLOBAL' | 'OPT_IN';
  /** Other flags that must also be on for this one to do anything. */
  requires: string[];
  /** Flags that stop working if this one is switched off. */
  dependents: string[];
  /** Organizations that currently have it ON through an active (non-expired) override. */
  grantedOrgCount: number;
  /** The global value as the main app (which enforces flags) holds it. */
  mirror: { state: 'IN_SYNC' | 'OUT_OF_SYNC' | 'UNKNOWN'; mainValue: boolean | null };
  updatedAt: string;
  updatedByAdminName: string;
}

export interface FeatureFlagOrgOverride {
  id: string;
  flagKey: string;
  organizationId: string;
  organizationName: string | null;
  isEnabled: boolean;
  reason: string;
  createdByName: string;
  expiresAt: string | null;
  /** Past its expiry: the main app ignores it. */
  isExpired: boolean;
  /** Does the main app hold the same override? null = couldn't check. */
  mirrored: boolean | null;
  createdAt: string;
}

/** Result of a flag write: did it also reach the main app, and anything the operator should know. */
export interface FlagWriteOutcome {
  mirror: { ok: boolean; error?: string };
  warnings: string[];
}

export interface FlagSyncReport {
  key: string;
  inSync: boolean;
  global: { ops: boolean; main: boolean | null };
  missingInMain: string[];
  mismatched: Array<{ organizationId: string; ops: { isEnabled: boolean; expiresAt: string | null }; main: { isEnabled: boolean; expiresAt: string | null } }>;
  extraInMain: string[];
}

export type AmbassadorApplicationFieldType = 'TEXT' | 'EMAIL' | 'PHONE' | 'NUMBER' | 'SELECT' | 'DATE';

export interface AmbassadorApplicationFieldDef {
  key: string;
  label: string;
  type: AmbassadorApplicationFieldType;
  required: boolean;
  options?: string[];
  // Live-fetched options instead of the static `options` list above — the main app's
  // DynamicApplicationFields renderer pulls the current College/Department catalog for
  // these instead of reading `options`. `dependsOnKey`, only meaningful for 'departments',
  // names the sibling field whose selected college id filters the department list.
  optionsSource?: 'colleges' | 'departments';
  dependsOnKey?: string;
}

export interface AmbassadorType {
  id: string;
  key: string;
  label: string;
  description: string | null;
  proofFieldLabel: string;
  applicationFields: AmbassadorApplicationFieldDef[];
  isActive: boolean;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AmbassadorTypeOrgAccess {
  id: string;
  organizationId: string;
  ambassadorTypeId: string;
  isEnabled: boolean;
  updatedByName: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  collegeId: string;
  name: string;
  isActive: boolean;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface College {
  id: string;
  name: string;
  state: string | null;
  district: string | null;
  city: string | null;
  isActive: boolean;
  departmentCount: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface UnlistedCollege {
  name: string;
  count: number;
}

export interface UnlistedDepartment {
  collegeId: string | null;
  college: string | null;
  department: string;
  count: number;
}

/**
 * Live process/fleet metrics read from the main app's /api/v1/ops/metrics/*
 * endpoints (see lib/api/opsMetrics.ts) — real numbers straight from each
 * running instance via a shared-Redis heartbeat fan-in, not estimates or
 * mock data like InfraMonitoringView's InfraStatus/ScalingConfig.
 */
export interface OpsInstanceHeartbeat {
  instanceId: string;
  role: 'backend' | 'worker';
  reportedAt: string;
  uptimeSec: number;
  memory: {
    rssMb: number;
    heapUsedMb: number;
    heapTotalMb: number;
    externalMb: number;
    heapLimitMb: number;
    heapUsedPct: number;
    /** Hard container memory limit (cgroup) — the OOM-kill line RSS must stay under. null = unlimited; absent = older main-app build. */
    containerLimitMb?: number | null;
  };
  ws?: {
    activeConnections: number;
    maxConnections: number;
    draining: boolean;
  };
  redisHost: string;
}

export interface OpsFleetSnapshot {
  reportingInstances: number;
  totals: {
    activeConnections: number;
    rssMb: number;
    heapUsedMb: number;
  };
  instances: OpsInstanceHeartbeat[];
}

export interface OpsLiveContestSummary {
  contestId: string;
  organizationId: string;
  title: string;
  status: string;
}

export interface OpsRedisCounts {
  waiting: number;
  active: number;
  submitted: number;
  disconnected: number;
}

export interface OpsLiveParticipantRow {
  participantId: string;
  name: string;
  phase: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  answeredCount: number;
  violationCount: number;
  trustScore: number;
  isFlagged: boolean;
  lastActivityAt: string;
  isAlive: boolean;
}

export interface OpsContestLiveSnapshot {
  counts: OpsRedisCounts;
  participants: OpsLiveParticipantRow[];
}
