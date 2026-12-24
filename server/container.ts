import { AmbassadorTypesRepository } from './features/ambassador-types/ambassador-types.repository';
import { AmbassadorTypesService } from './features/ambassador-types/ambassador-types.service';
import { AmbassadorTypesController } from './features/ambassador-types/ambassador-types.controller';
import { CollegesRepository } from './features/colleges/colleges.repository';
import { CollegesService } from './features/colleges/colleges.service';
import { CollegesController } from './features/colleges/colleges.controller';
import { AppSettingsRepository } from './features/app-settings/app-settings.repository';
import { AppSettingsService } from './features/app-settings/app-settings.service';
import { AppSettingsController } from './features/app-settings/app-settings.controller';

import { AuditLogRepository } from './features/audit-log/audit-log.repository';
import { AuditLogService } from './features/audit-log/audit-log.service';
import { AuditLogController } from './features/audit-log/audit-log.controller';

import { MainAppAuditLogRepository } from './features/audit-log-main-app/audit-log-main-app.repository';
import { MainAppAuditLogService } from './features/audit-log-main-app/audit-log-main-app.service';
import { MainAppAuditLogController } from './features/audit-log-main-app/audit-log-main-app.controller';

import { PaymentDetailsRepository } from './features/payment-details/payment-details.repository';
import { PaymentDetailsService } from './features/payment-details/payment-details.service';
import { PaymentDetailsController } from './features/payment-details/payment-details.controller';

import { FailedJobsRepository } from './features/failed-jobs/failed-jobs.repository';
import { FailedJobsService } from './features/failed-jobs/failed-jobs.service';
import { FailedJobsController } from './features/failed-jobs/failed-jobs.controller';
import { DemoCollegeRepository } from './features/demo-college/demo-college.repository';
import { DemoCollegeService } from './features/demo-college/demo-college.service';
import { DemoCollegeController } from './features/demo-college/demo-college.controller';
import { writeAuditLogEntry } from './audit/audit-writer';
import { OpsMetricsRepository } from './features/ops-metrics/ops-metrics.repository';
import { OpsMetricsService } from './features/ops-metrics/ops-metrics.service';
import { OpsMetricsController } from './features/ops-metrics/ops-metrics.controller';

import { JobCheckpointsRepository } from './features/job-checkpoints/job-checkpoints.repository';
import { JobCheckpointsService } from './features/job-checkpoints/job-checkpoints.service';
import { JobCheckpointsController } from './features/job-checkpoints/job-checkpoints.controller';

import { BillingRepository } from './features/billing/billing.repository';
import { BillingService } from './features/billing/billing.service';
import { BillingController } from './features/billing/billing.controller';

import { EntitlementsRepository } from './features/entitlements/entitlements.repository';
import { EntitlementsService } from './features/entitlements/entitlements.service';

import { FeatureFlagsRepository } from './features/feature-flags/feature-flags.repository';
import { FeatureFlagsService } from './features/feature-flags/feature-flags.service';
import { FeatureFlagsController } from './features/feature-flags/feature-flags.controller';

import { MessagingRepository } from './features/messaging/messaging.repository';
import { MessagingService } from './features/messaging/messaging.service';
import { MessagingController } from './features/messaging/messaging.controller';

import { OrganizationsRepository } from './features/organizations/organizations.repository';
import { OrganizationsService } from './features/organizations/organizations.service';
import { OrganizationsController } from './features/organizations/organizations.controller';

import { OverviewRepository } from './features/overview/overview.repository';
import { OverviewService } from './features/overview/overview.service';
import { OverviewController } from './features/overview/overview.controller';

import { PayoutsRepository } from './features/payouts/payouts.repository';
import { PayoutsService } from './features/payouts/payouts.service';
import { PayoutsController } from './features/payouts/payouts.controller';

import { PlansRepository } from './features/plans/plans.repository';
import { PlansService } from './features/plans/plans.service';
import { PlansController } from './features/plans/plans.controller';

import { PlatformAuthRepository } from './features/platform-auth/platform-auth.repository';
import { PlatformAuthService } from './features/platform-auth/platform-auth.service';
import { PlatformAuthController } from './features/platform-auth/platform-auth.controller';

import { SubscriptionsRepository } from './features/subscriptions/subscriptions.repository';
import { SubscriptionsService } from './features/subscriptions/subscriptions.service';
import { SubscriptionsController } from './features/subscriptions/subscriptions.controller';

import { BookingsRepository } from './features/bookings/bookings.repository';
import { BookingsService } from './features/bookings/bookings.service';
import { BookingsController } from './features/bookings/bookings.controller';

import { InstitutionRepository } from './features/institution/institution.repository';
import { InstitutionService } from './features/institution/institution.service';
import { InstitutionController } from './features/institution/institution.controller';
import { PacksService } from './features/packs/packs.service';
import { PacksController } from './features/packs/packs.controller';

import { OrgOwnerNotifier } from './notifications/org-owner-notifier';

// ─── Repositories ──────────────────────────────────────────
export const ambassadorTypesRepository = new AmbassadorTypesRepository();
export const collegesRepository = new CollegesRepository();
export const appSettingsRepository = new AppSettingsRepository();
export const auditLogRepository = new AuditLogRepository();
export const mainAppAuditLogRepository = new MainAppAuditLogRepository();
export const paymentDetailsRepository = new PaymentDetailsRepository();
export const opsMetricsRepository = new OpsMetricsRepository();
export const jobCheckpointsRepository = new JobCheckpointsRepository();
export const billingRepository = new BillingRepository();
export const bookingsRepository = new BookingsRepository();
export const entitlementsRepository = new EntitlementsRepository();
export const featureFlagsRepository = new FeatureFlagsRepository();
export const institutionRepository = new InstitutionRepository();
export const messagingRepository = new MessagingRepository();
export const organizationsRepository = new OrganizationsRepository();
export const overviewRepository = new OverviewRepository();
export const payoutsRepository = new PayoutsRepository();
export const plansRepository = new PlansRepository();
export const platformAuthRepository = new PlatformAuthRepository();
export const subscriptionsRepository = new SubscriptionsRepository();

// ─── Services ───────────────────────────────────────────────
export const ambassadorTypesService = new AmbassadorTypesService(ambassadorTypesRepository);
export const collegesService = new CollegesService(collegesRepository);
export const appSettingsService = new AppSettingsService(appSettingsRepository);
export const auditLogService = new AuditLogService(auditLogRepository);
export const mainAppAuditLogService = new MainAppAuditLogService(mainAppAuditLogRepository);
export const paymentDetailsService = new PaymentDetailsService(paymentDetailsRepository);
export const failedJobsService = new FailedJobsService(new FailedJobsRepository());
export const opsMetricsService = new OpsMetricsService(opsMetricsRepository);
export const jobCheckpointsService = new JobCheckpointsService(jobCheckpointsRepository);
export const billingService = new BillingService(billingRepository);
export const bookingsService = new BookingsService(bookingsRepository);
export const entitlementsService = new EntitlementsService(entitlementsRepository);
export const featureFlagsService = new FeatureFlagsService(featureFlagsRepository, (ids) =>
  organizationsRepository.getOrganizationNames(ids)
);
export const institutionService = new InstitutionService(institutionRepository);
export const messagingService = new MessagingService(messagingRepository);
export const organizationsService = new OrganizationsService(organizationsRepository);
export const overviewService = new OverviewService(overviewRepository, () => institutionRepository.getPlatformStats());
export const payoutsService = new PayoutsService(payoutsRepository);
export const orgOwnerNotifier = new OrgOwnerNotifier(organizationsRepository, messagingService);
export const subscriptionsService = new SubscriptionsService(subscriptionsRepository, entitlementsService);
export const plansService = new PlansService(plansRepository, entitlementsService, subscriptionsRepository);
export const platformAuthService = new PlatformAuthService(platformAuthRepository);

// ─── Controllers ────────────────────────────────────────────
export const ambassadorTypesController = new AmbassadorTypesController(ambassadorTypesService);
export const collegesController = new CollegesController(collegesService);
export const appSettingsController = new AppSettingsController(appSettingsService);
export const auditLogController = new AuditLogController(auditLogService);
export const mainAppAuditLogController = new MainAppAuditLogController(mainAppAuditLogService);
export const paymentDetailsController = new PaymentDetailsController(paymentDetailsService);
export const failedJobsController = new FailedJobsController(failedJobsService);
export const opsMetricsController = new OpsMetricsController(opsMetricsService);
export const jobCheckpointsController = new JobCheckpointsController(jobCheckpointsService);
export const featureFlagsController = new FeatureFlagsController(featureFlagsService);
// Temporary: the demo college tab (Quizbuzz-new backend/src/modules/demo-college/README.md says how to remove it).
export const demoCollegeController = new DemoCollegeController(
  new DemoCollegeService(
    new DemoCollegeRepository(),
    (key, orgId, admin) => featureFlagsService.setOrgOverride(key, orgId, true, 'Demo college', null, admin),
    (admin, action, orgId, orgName, details) => writeAuditLogEntry(admin, action, 'ORGANIZATION', orgId, orgName, details)
  )
);
export const billingController = new BillingController(billingService);
export const bookingsController = new BookingsController(bookingsService);
export const institutionController = new InstitutionController(institutionService);
export const packsController = new PacksController(new PacksService());
export const messagingController = new MessagingController(messagingService);
export const organizationsController = new OrganizationsController(
  organizationsService,
  subscriptionsService,
  async (slug) => (await plansRepository.getPlanBySlug(slug))?.id ?? null
);
export const overviewController = new OverviewController(overviewService);
export const payoutsController = new PayoutsController(payoutsService);
export const plansController = new PlansController(plansService);
export const subscriptionsController = new SubscriptionsController(subscriptionsService);
export const platformAuthController = new PlatformAuthController(platformAuthService);

