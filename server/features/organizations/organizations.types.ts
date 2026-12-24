import type { MemberRoleLabel } from './member-roles';
import type { QuizMode } from './quiz-mode';
import type { RegistrationCounts } from '../../../lib/types';
import type { OrgProfileType } from '../../../lib/constants/org-profile-types';
import { PlatformAdminRole } from '@prisma/client';

export interface OrgListMember {
  id: string;
  name: string;
  slug: string;
  ownerName: string;
  ownerEmail: string;
  logoUrl: string;
  /** Institution flags this organization effectively has (grant active, global on). */
  features: string[];
  /** Temporary: filled by the demo college tab. */
  isDemo?: boolean;
  /** null = never set (acts as Individual). */
  profileType: OrgProfileType | null;
  memberCount: number; // Owner, Admin and Viewer only: what the plan's member limit counts
  staffLoginCount?: number; // Teacher, Principal, Office, Support logins: free, shown apart
  contestCount: number;
  participantCount: number;
  registrations: RegistrationCounts;
  status: 'ACTIVE' | 'SUSPENDED' | 'DELETED';
  plan: {
    slug: string;
    name: string;
    status: string;
    /** false = no OrganizationSubscription row; the plan shown is only the free default. */
    hasSubscription: boolean;
  };
  createdAt: string;
}

export interface OrgProfileDetail {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  /** False when logoUrl is only the generated avatar fallback (nothing uploaded/set). */
  hasCustomLogo: boolean;
  isActive: boolean;
  isDeleted: boolean;
  createdAt: string;
  ownerName: string;
  ownerEmail: string;
  memberCount: number; // Owner, Admin and Viewer only: what the plan's member limit counts
  staffLoginCount?: number; // Teacher, Principal, Office, Support logins: free, shown apart
  contestCount: number;
  participantCount: number;
  registrations: RegistrationCounts;
  onboardingStep: string;
  onboardingCompleted: boolean;
  /** Main app OrgProfileType; null = never set (acts as Individual). */
  profileType: OrgProfileType | null;
  /** Main app organization_profiles.timezone, as saved; null = never set (India time). */
  timezone: string | null;
  plan: {
    slug: string;
    name: string;
    status: string;
    /** false = no OrganizationSubscription row; the plan shown is only the free default. */
    hasSubscription: boolean;
  };
  suspension?: {
    reason: string;
    suspendedAt: string;
    suspendedBy: string;
  } | null;
}

export interface OrgMemberDetail {
  id: string;
  adminId: string;
  name: string;
  email: string;
  role: MemberRoleLabel;
  title: string | null; // the linked staff record's title (Sprint 4 staff logins)
  joinedDate: string;
}

export interface OrgContestDetail {
  id: string;
  title: string;
  slug: string;
  status: string;
  startTime: string;
  /** WINDOW contests: when the attempt window closes. SCHEDULED: startTime + duration. */
  endTime: string;
  registrationDeadline: string;
  duration: number;
  maxParticipants: number | null;
  registrationFee: number;
  participantCount: number;
  registrations: RegistrationCounts;
  revenueCollected: number;
  /** SCHEDULED: everyone starts together. WINDOW: each participant starts within [startTime, endTime]. */
  timingMode: 'SCHEDULED' | 'WINDOW';
  /** PUBLIC: listed. PRIVATE_LINK: link only. ASSIGNED: only learners the org assigns. */
  audience: 'PUBLIC' | 'PRIVATE_LINK' | 'ASSIGNED';
  /** ALL questions, one of several SETS, or a difficulty POOL draw. */
  questionSelection: 'ALL' | 'SETS' | 'POOL';
  /** Quiz settings (read-only): preset, attempts (null = unlimited) and how many sections. */
  quizMode: QuizMode;
  createdAt: string;
}

export interface OrgParticipantDetail {
  id: string;
  contestId: string;
  contestTitle: string;
  registrationRef: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: string;
  paymentStatus: string;
  paymentAmount: number;
  registeredAt: string;
}

export interface OrgPaymentDetail {
  id: string;
  source: 'subscription' | 'contest_fee';
  referenceId: string;
  payeeName: string;
  description: string;
  amount: number;
  status: 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED';
  paymentMethod: string;
  date: string;
  // Present only for source: 'subscription' — the full price breakdown that
  // produced `amount`, so the row can be rendered as a self-contained receipt.
  baseAmount?: number;
  gatewayFeeAmount?: number;
  gstAmount?: number;
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  periodMonths?: number;
  planName?: string;
}

export interface SupportNoteDetail {
  id: string;
  organizationId: string;
  authorId: string;
  authorName: string;
  body: string;
  tags: string[];
  createdAt: string;
}
