import { FeatureFlagSeverity } from '@prisma/client';

/**
 * The single source of truth for which system-wide feature flags exist.
 *
 * This file answers "what flags exist" (type-checked, code-reviewed, ships
 * with a deploy). The database is the source of truth for "is it on right
 * now" (isEnabled) and "who has an org-level override" — that's live
 * operator state and must never be touched by anything in this file.
 *
 * HOW TO ADD A NEW FLAG:
 *   1. Add an entry below with a unique `key`. TypeScript will catch
 *      duplicate/malformed entries at compile time (see the `satisfies`
 *      check at the bottom of this file).
 *   2. Pick `accessModel` correctly — this is the part that's easy to get
 *      wrong (see the doc comment on `AccessModel` below and
 *      Quizbuzz-new/backend/DECISIONS.md's "Feature flags: two access
 *      models, not one" section for the incident this taxonomy was born
 *      from — ambassador_program_enabled leaked to every organization for
 *      days because it was wired as GLOBAL when it needed to be OPT_IN).
 *   3. If `accessModel: 'OPT_IN'`, you MUST also add the key to
 *      OPT_IN_ONLY_FLAGS in Quizbuzz-new/backend/src/common/feature-flags.ts.
 *      This file cannot enforce that for you — it lives in a different repo/
 *      deployment, and `isFeatureEnabled()` (the function that actually
 *      computes the effective on/off value) lives entirely on that side. This
 *      registry only tracks metadata and the DB row; ops-next never itself
 *      decides whether a given organization has the feature.
 *   4. Add real enforcement call site(s) for it in this repo and/or
 *      Quizbuzz-new using isFeatureEnabled(key) / isFeatureEnabled(key, {
 *      organizationId }) — see server/features/feature-flags/is-feature-enabled.ts.
 *   5. Ship the deploy. syncFeatureFlagRegistry() (sync-feature-flags.ts)
 *      runs automatically on every server boot (instrumentation.ts) and will
 *      insert the new row with `defaultEnabled` as its starting value — no
 *      manual seed script, no SSH session, no SQL. It'll show up in the
 *      Feature Flags tab on the next deploy.
 *
 * HOW TO REMOVE A FLAG:
 *   1. Remove (or stop calling) its enforcement call site(s) in code.
 *   2. Delete its entry from this array and ship the deploy.
 *   3. The next boot's sync marks the DB row `deprecatedAt` (never deletes
 *      it — feature_flag_org_overrides has a DB-level FK back to it, and the
 *      audit trail should stay addressable). It disappears from the active
 *      Feature Flags list automatically; its history is preserved.
 *   4. If you re-add the same `key` later, the next sync un-deprecates it
 *      and metadata (label/description/severity/supportsOrgOverride) is
 *      refreshed from this file — but `isEnabled` picks up wherever it was
 *      last left in the database, not `defaultEnabled` again.
 */
/**
 * The two ways a flag's global toggle and its per-org overrides combine into
 * one effective on/off value for a given organization. Every flag is exactly
 * one of these — there is no third option, and picking the wrong one is a
 * real, previously-shipped bug (see the HOW TO ADD A NEW FLAG note above).
 *
 * GLOBAL  — "follows the global switch unless this one org has an override."
 *   no override                       -> the global value (ON for everyone when global is on)
 *   override=false                    -> OFF for that one org
 *   override=true                     -> ON for that org, even when global is off
 *   (An active override wins outright — this is what the main app's
 *   computeEffectiveFlagState really does; see server/.../flag-state.ts.)
 *   Use for infrastructure/vendor-integration flags where the sane default
 *   is "just work" — Razorpay, proctoring, certificate delivery, analytics.
 *   An org override exists only to carve out an exception.
 *
 * OPT_IN  — "off for everyone unless this one org has been explicitly
 *   granted access; the global toggle is a pure availability gate / kill
 *   switch, never a default."
 *   global=false + anything           -> OFF, unconditionally (kill switch
 *                                         always wins, even over an active
 *                                         override — "turn this off for the
 *                                         whole platform" must never be
 *                                         silently bypassed by a stale grant)
 *   global=true  + no override        -> OFF (no silent inherit — this is
 *                                         exactly the case that leaked
 *                                         ambassador_program_enabled to every
 *                                         org before this model existed)
 *   global=true  + override=true      -> ON  for that one org
 *   Use for features being rolled out to specific customers/pilots rather
 *   than the whole platform — e.g. ambassador_program_enabled.
 *
 * Enforced in Quizbuzz-new/backend/src/common/effective-flag-state.ts as
 * computeEffectiveFlagState (GLOBAL) and computeOptInFlagState (OPT_IN) —
 * isFeatureEnabled() there picks the right one per key via OPT_IN_ONLY_FLAGS.
 * This registry's `accessModel` is documentation of that decision, not the
 * enforcement itself (see step 3 above).
 */
export type FeatureFlagAccessModel = 'GLOBAL' | 'OPT_IN';

export interface FeatureFlagRegistryEntry {
  /** Stable slug. Never change an existing key — it's the join key to
   *  FeatureFlagOrgOverride, Quizbuzz-new's platform_feature_flags/
   *  organization_feature_flag_overrides tables, and PlatformAuditLog
   *  history. Add a new key and deprecate the old one instead. */
  key: string;
  label: string;
  description: string;
  /** Only used the first time this key is seen — the starting value for a
   *  brand-new flag. Ignored on every later sync; the DB row's current
   *  isEnabled is never overwritten once it exists. */
  defaultEnabled: boolean;
  severity: FeatureFlagSeverity;
  supportsOrgOverride: boolean;
  /**
   * Other flags that must ALSO be on for this one to do anything (the main app checks them
   * together, e.g. LEARNER_GROUP_FLAGS / GRADEBOOK_FLAGS in backend/src/common/feature-flags.ts).
   * Used by the dashboard to warn when a grant would have no effect.
   */
  requires?: readonly string[];
  /** See FeatureFlagAccessModel above. Purely documentation/display here —
   *  the real enforcement lives in Quizbuzz-new/backend's OPT_IN_ONLY_FLAGS. */
  accessModel: FeatureFlagAccessModel;
}

export const FEATURE_FLAG_REGISTRY: readonly FeatureFlagRegistryEntry[] = [
  {
    key: 'maintenance_mode',
    label: 'Maintenance Mode',
    description: 'Activates maintenance window platform-wide. All live operations are suspended.',
    defaultEnabled: false,
    severity: FeatureFlagSeverity.CRITICAL,
    supportsOrgOverride: false,
    accessModel: 'GLOBAL', // no org override possible either way — platform-wide only
  },
  {
    key: 'new_registrations_paused',
    label: 'Pause Registrations',
    description: 'Temporarily pause registration for new contest participants across the platform.',
    defaultEnabled: false,
    severity: FeatureFlagSeverity.WARNING,
    supportsOrgOverride: false,
    accessModel: 'GLOBAL', // same — platform-wide only, no per-org variation
  },
  {
    key: 'proctoring_enabled_platform_wide',
    label: 'Platform-wide AI Proctoring',
    description: 'Enables AI proctoring services across all qualified organization contests.',
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'GLOBAL', // on for everyone; override carves out an exception
  },
  {
    key: 'plan_enforcement',
    label: 'Enforce Subscription Plans',
    description:
      'On: plan limits, plan features and restriction after a lapse are enforced. Off: nothing is refused, and each would-be refusal is logged as WOULD_BLOCK in the plan usage log. This is also the kill switch.',
    defaultEnabled: false,
    severity: FeatureFlagSeverity.WARNING,
    supportsOrgOverride: true,
    accessModel: 'GLOBAL',
  },
  {
    key: 'razorpay_gateway_active',
    label: 'Razorpay Payment Gateway',
    description: 'Accept live candidate registration payments via Razorpay merchant portal.',
    defaultEnabled: true,
    severity: FeatureFlagSeverity.WARNING,
    supportsOrgOverride: true,
    accessModel: 'GLOBAL',
  },
  {
    key: 'auto_debit',
    label: 'Auto-debit subscriptions',
    description:
      'Lets every organization’s owner choose automatic renewal (UPI AutoPay, card or eMandate through Razorpay Subscriptions) for monthly and 6-month plans. On is the normal state. Off is a kill switch: nobody can set up new automatic renewals, and mandates already running keep charging.',
    // Standard subscription behaviour: available to everyone, chosen by the owner at checkout. No per-organization switch.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.WARNING,
    supportsOrgOverride: false,
    accessModel: 'GLOBAL',
  },
  {
    key: 'ai_top_ups',
    label: 'AI credit top-ups',
    description: 'Lets the organization’s owner buy one-time AI credit packs from the Billing page. Turn on only where AI question generation is live.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
  {
    key: 'ambassador_program_enabled',
    label: 'Ambassador Program',
    description:
      'Enables the campus ambassador / incentive program for an organization — applications, campaigns, and the ambassador dashboard in the main app.',
    defaultEnabled: false,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    // Rolled out per-org, not platform-wide — off by default, on only for
    // orgs with an explicit override. Mirrored in OPT_IN_ONLY_FLAGS on the
    // main-app side; see the AccessModel doc comment above.
    accessModel: 'OPT_IN',
  },
  {
    key: 'window_contests',
    label: 'Window Contests',
    description:
      'Lets an organization create contests that stay open for a time window, where each participant starts on their own and gets the full duration (online-assessment style).',
    // OPT_IN: global=true only makes it grantable — an org still needs its own
    // override to get it. Mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
  {
    key: 'participant_portal',
    label: 'Participant Portal',
    description:
      'Gives an organization a learner portal (/portal): learners the org grants access to log in with an email OTP and see their upcoming, available, completed and missed tests.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side. Turning the
    // global off is the kill switch for every org at once.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
  {
    key: 'institution_mode',
    label: 'Institution Mode (Learner Groups)',
    description:
      'Lets an organization organize learners into groups (e.g. Department → Year → Batch), promote them with history kept, mark alumni, and assign tests to whole groups.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['participant_portal'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'question_pools',
    label: 'Question Sets & Pools',
    description:
      'Lets an organization serve each participant one of several question sets, or a random per-difficulty draw from a larger question pool, instead of the same questions for everyone.',
    defaultEnabled: true, // OPT_IN: only grantable globally; each org needs its own override
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
  {
    key: 'gradebook',
    label: 'Gradebook',
    description:
      'Gives an organization a gradebook: exam categories and weights, a learner × test grid with weighted totals, per-learner reports and CSV export.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['participant_portal'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'quiz_packs',
    label: 'Quiz Packs',
    description:
      'Lets an organization bundle many quizzes into one pack with modules, a cohort or on-purchase start and a one-a-day drip, assign it to learners or groups, and list it on a public syllabus page. Pack quizzes are taken in the participant portal.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['participant_portal'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'study_materials',
    label: 'Study Materials',
    description:
      'Lets an organization share notes, slides and PDFs with learners: folders linked to a learner group, a pack module or a contest, with download, release-date and trash controls. Learners open them from the Materials tab of the participant portal. Storage counts against the plan.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['participant_portal'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'academics',
    label: 'Academic Structure',
    description:
      'Lets an institution set up its college as one tree (departments, courses, years, divisions, practical batches), with academic years and terms, a subject catalogue, the subjects each class studies each term, who teaches them (and lab assistants), and rosters that follow the class automatically. Learners see their subjects in the portal.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['institution_mode'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'attendance',
    label: 'Attendance',
    description:
      'Lets teachers and lab assistants take attendance on a started lecture: a rotating QR that learners scan from the portal, or by hand. Learners see their attendance per subject; heads and admins see registers and export them. Needs Academic Structure.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 6).
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['academics'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'live_polls',
    label: 'Live Polls',
    description:
      'Lets teachers run anonymous polls in a lecture, prepared ahead or typed on the spot, with an understanding check at the end. Learners answer from the portal; counts update live. Nobody can see who answered what. Needs Academic Structure.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 7).
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['academics'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'feedback',
    label: 'Feedback rounds',
    description:
      'Heads ask learners for anonymous feedback about teaching, once, weekly, monthly or after lectures. Results show only when 5 or more learners answered.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 7b).
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['academics'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'timetable_ops',
    label: 'Lecture Changes and Cover',
    description:
      'Lets teachers swap or hand over a lecture for one date, heads approve it, cover an absent teacher and add extra lectures. Learners and teachers see the changed lecture. Colleges only: it needs a live timetable. Needs Academic Structure.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 8-1). In the college preset, not in coaching.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['academics'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'catch_up_planner',
    label: 'Catch-up Planner',
    description:
      'Shows heads which lectures of other subjects can go to a subject that is behind before its exam, and applies the ones they tick. Both teachers are told. Colleges only. Needs Lecture Changes and Cover.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 8b). In no org type's preset.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['timetable_ops'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'phone_notifications',
    label: 'Phone Notifications',
    description:
      'Sends learners a phone notification (web push) for what lands in their bell: new tests, results, notices. Learners choose which ones in the portal; the org can turn each kind off. The bell itself works without this. Needs the Learner Portal, and the server needs its VAPID keys set.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side (Sprint 15). In no type preset: ops turns it on per org.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    requires: ['participant_portal'],
    accessModel: 'OPT_IN',
  },
  {
    key: 'ai_question_generation',
    label: 'AI Question Generation',
    description:
      'Lets org staff upload material to a library and generate draft questions with AI (text, math, code, diagrams), filling gaps the question bank can\'t cover. Drafts need teacher review; usage is metered in AI credits.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
  {
    key: 'question_types_v2',
    label: 'New Question Types',
    description:
      'Lets org staff create question types beyond single-answer multiple choice: true/false, multi-select (with partial-marking presets), numeric, short text and fill in the blanks. Questions and contests already using them keep working if this is turned off.',
    // GLOBAL on purpose: every org gets every type (selling point). Kept as a flag so ops can turn
    // one org, or everyone, off — e.g. when a future type needs a staged rollout.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'GLOBAL',
  },
  {
    key: 'proctoring_photo_review',
    label: 'Proctoring photo review',
    description:
      'After a contest ends, the organizer can run a photo review: our own detector (the same one as the live check, no outside AI) re-checks every saved photo and sorts participants into Strong evidence / Needs review / Clear. Free; it only suggests, the organizer decides.',
    // OPT_IN, mirrored in OPT_IN_ONLY_FLAGS on the main-app side.
    defaultEnabled: true,
    severity: FeatureFlagSeverity.STANDARD,
    supportsOrgOverride: true,
    accessModel: 'OPT_IN',
  },
] as const satisfies readonly FeatureFlagRegistryEntry[];

// Fails the build (not just a runtime surprise) if a copy-paste ever
// introduces two entries with the same key.
const duplicateKeys = FEATURE_FLAG_REGISTRY.map((f) => f.key).filter(
  (key, index, all) => all.indexOf(key) !== index
);
if (duplicateKeys.length > 0) {
  throw new Error(`FEATURE_FLAG_REGISTRY has duplicate key(s): ${duplicateKeys.join(', ')}`);
}

// Every `requires` must point at a real flag (and not at itself).
for (const flag of FEATURE_FLAG_REGISTRY) {
  for (const dep of (flag as FeatureFlagRegistryEntry).requires ?? []) {
    if (dep === flag.key || !FEATURE_FLAG_REGISTRY.some((f) => f.key === dep)) {
      throw new Error(`FEATURE_FLAG_REGISTRY: '${flag.key}' requires unknown flag '${dep}'`);
    }
  }
}

export function requiresOf(flagKey: string): readonly string[] {
  return (FEATURE_FLAG_REGISTRY.find((f) => f.key === flagKey) as FeatureFlagRegistryEntry | undefined)?.requires ?? [];
}

/** Flags that list `flagKey` in their `requires` — turning `flagKey` off silently disables these too. */
export function dependentsOf(flagKey: string): string[] {
  return (FEATURE_FLAG_REGISTRY as readonly FeatureFlagRegistryEntry[])
    .filter((f) => f.requires?.includes(flagKey))
    .map((f) => f.key);
}
