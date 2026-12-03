import { PlatformAdminRole } from '@prisma/client';
import { getSessionAdmin, requireRole } from '../../http/auth-guard';
import { okResponse } from '../../http/envelope';
import { parseRequest } from '../../http/validation';
import type { FailedJobsService } from './failed-jobs.service';
import { failedJobTargetSchema } from './failed-jobs.validator';

export class FailedJobsController {
  constructor(private service: FailedJobsService) {}

  async list() {
    await getSessionAdmin();
    return okResponse(await this.service.list(), 'Failed jobs retrieved.');
  }

  /** Replay is safe to repeat, so Support may do it. Discard gives up on someone's answers: Super Admin only. */
  async act(req: Request, action: 'replay' | 'discard') {
    const admin = await requireRole(action === 'replay' ? [PlatformAdminRole.SUPER_ADMIN, PlatformAdminRole.SUPPORT] : [PlatformAdminRole.SUPER_ADMIN]);
    const target = await parseRequest(req, failedJobTargetSchema);
    return okResponse(await this.service.act(action, target, { id: admin.id, email: admin.email, name: admin.name, role: admin.role }), 'Done.');
  }
}
