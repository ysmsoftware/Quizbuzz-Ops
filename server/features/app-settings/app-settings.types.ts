export interface AppLogoResult {
  appLogoUrl: string | null;
}

/** How long the main app keeps its activity log (audit_logs). Mirrors PlatformSettingsService.getAuditRetention() there. */
export interface AuditRetention {
  defaultDays: number;
  /** Only the organizations with their own period. */
  organizations: { id: string; name: string; days: number }[];
  minDays: number;
  maxDays: number;
}
