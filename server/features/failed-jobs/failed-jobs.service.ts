import { AuditTargetType } from '@prisma/client';
import { AuditActor, writeAuditLogEntry } from '../../audit/audit-writer';
import type { FailedJobsRepository } from './failed-jobs.repository';

export class FailedJobsService {
  constructor(private repo: Pick<FailedJobsRepository, 'list' | 'act'>) {}

  list() {
    return this.repo.list();
  }

  async act(action: 'replay' | 'discard', target: { ids?: string[]; contestId?: string }, admin: AuditActor) {
    const result = await this.repo.act(action, target, admin.email);
    await writeAuditLogEntry(admin, `failed_jobs.${action}`, AuditTargetType.APP_SETTINGS, target.contestId ?? 'failed_jobs', 'Failed jobs', { ...target, count: result.count });
    return result;
  }
}
