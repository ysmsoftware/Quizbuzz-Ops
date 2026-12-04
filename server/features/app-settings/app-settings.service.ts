import { IAppSettingsRepository, AppSettingsRepository } from './app-settings.repository';
import { AppLogoResult, AuditRetention } from './app-settings.types';
import { AuditActor, writeAuditLogEntry } from '../../audit/audit-writer';
import { AuditTargetType } from '@prisma/client';

export interface IAppSettingsService {
  getAppLogo(): Promise<AppLogoResult>;
  uploadAppLogo(fileData: string, fileName: string, admin: AuditActor): Promise<AppLogoResult>;
  removeAppLogo(admin: AuditActor): Promise<void>;
  getAuditRetention(): Promise<AuditRetention>;
  setAuditRetention(days: number | null, admin: AuditActor, organizationId?: string): Promise<AuditRetention>;
}

export class AppSettingsService implements IAppSettingsService {
  constructor(private repo: IAppSettingsRepository = new AppSettingsRepository()) {}

  getAppLogo(): Promise<AppLogoResult> {
    return this.repo.getAppLogo();
  }

  async uploadAppLogo(fileData: string, fileName: string, admin: AuditActor): Promise<AppLogoResult> {
    const result = await this.repo.uploadAppLogo(fileData, fileName);
    await writeAuditLogEntry(admin, 'app_settings.logo_updated', AuditTargetType.APP_SETTINGS, 'app_settings_default', 'Application logo');
    return result;
  }

  async removeAppLogo(admin: AuditActor): Promise<void> {
    await this.repo.removeAppLogo();
    await writeAuditLogEntry(admin, 'app_settings.logo_removed', AuditTargetType.APP_SETTINGS, 'app_settings_default', 'Application logo');
  }

  getAuditRetention(): Promise<AuditRetention> {
    return this.repo.getAuditRetention();
  }

  async setAuditRetention(days: number | null, admin: AuditActor, organizationId?: string): Promise<AuditRetention> {
    const daysOf = (r: AuditRetention) => (organizationId ? r.organizations.find((o) => o.id === organizationId)?.days ?? null : r.defaultDays);
    const before = await this.repo.getAuditRetention();
    const after = await this.repo.setAuditRetention(days, organizationId);
    const name = [...after.organizations, ...before.organizations].find((o) => o.id === organizationId)?.name;
    await writeAuditLogEntry(
      admin,
      'app_settings.audit_retention_changed',
      organizationId ? AuditTargetType.ORGANIZATION : AuditTargetType.APP_SETTINGS,
      organizationId ?? 'app_settings_default',
      organizationId ? name ?? organizationId : 'Activity log: default period',
      { daysBefore: daysOf(before), daysAfter: daysOf(after), defaultDays: after.defaultDays }
    );
    return after;
  }
}

export default AppSettingsService;
