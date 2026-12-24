import { PlatformAdminRole } from '@prisma/client';
import { z } from 'zod';
import { requireRole } from '../../http/auth-guard';
import { okResponse } from '../../http/envelope';
import { parseRequest } from '../../http/validation';
import type { DemoCollegeService } from './demo-college.service';

const fillSchema = z.object({ confirmSlug: z.string().trim().min(1) }).strict();
const email = z.string().trim().toLowerCase().email('Enter a full email address.');
const testersSchema = z.object({ head: email.nullish(), teacher: email.nullish(), learners: z.array(email).max(10) }).strict();
const liveSchema = z.object({ until: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }).strict();

/** Super Admin only, reads included: the login list names every account. */
export class DemoCollegeController {
  constructor(private service: DemoCollegeService) {}
  private admin = () => requireRole([PlatformAdminRole.SUPER_ADMIN]);

  async status(orgId: string) {
    await this.admin();
    return okResponse(await this.service.status(orgId), 'Demo college status.');
  }
  async fill(req: Request, orgId: string) {
    const admin = await this.admin();
    return okResponse(await this.service.fill(orgId, (await parseRequest(req, fillSchema)).confirmSlug, admin), 'Filling started.');
  }
  async testers(req: Request, orgId: string) {
    const admin = await this.admin();
    return okResponse(await this.service.testers(orgId, await parseRequest(req, testersSchema), admin), 'Testers saved.');
  }
  async live(req: Request, orgId: string) {
    const admin = await this.admin();
    return okResponse(await this.service.live(orgId, (await parseRequest(req, liveSchema)).until, admin), 'Saved.');
  }
  async password(orgId: string) {
    const admin = await this.admin();
    return okResponse(await this.service.password(orgId, admin), 'Password changed.');
  }
  async logins(orgId: string) {
    const admin = await this.admin();
    return okResponse(await this.service.logins(orgId, admin), 'Logins.');
  }
}
