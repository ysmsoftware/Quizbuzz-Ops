import type { AuditActor } from '../../audit/audit-writer';
import type { DemoCollegeRepository } from './demo-college.repository';
import type { DemoTestersInput } from './demo-college.types';

/** Every feature the demo college shows. The main app fills them; ops keeps its own record of who has what, so they are set here too. */
const FLAGS = ['participant_portal', 'institution_mode', 'academics', 'attendance', 'live_polls', 'study_materials', 'quiz_packs', 'gradebook', 'window_contests', 'question_pools', 'ai_question_generation', 'feedback', 'timetable_ops', 'catch_up_planner', 'phone_notifications', 'proctoring_photo_review'];

type SetFlag = (key: string, orgId: string, admin: AuditActor) => Promise<unknown>;
type Audit = (admin: AuditActor, action: string, orgId: string, orgName: string, details: Record<string, unknown>) => Promise<unknown>;

/** Temporary: fills an empty organization with a demo college (the work is done by the main app's modules/demo-college). */
export class DemoCollegeService {
  constructor(private repo: Pick<DemoCollegeRepository, 'status' | 'fill' | 'testers' | 'live' | 'password' | 'logins'>, private setFlag: SetFlag, private audit: Audit) {}

  status(orgId: string) {
    return this.repo.status(orgId);
  }

  private async record(admin: AuditActor, what: string, orgId: string, details: Record<string, unknown> = {}) {
    await this.audit(admin, `demo_college.${what}`, orgId, (await this.repo.status(orgId)).name, details);
  }

  async fill(orgId: string, confirmSlug: string, admin: AuditActor) {
    const { password } = await this.repo.fill(orgId, confirmSlug, admin.email);
    const flagsFailed: string[] = [];
    for (const key of FLAGS) await this.setFlag(key, orgId, admin).catch(() => flagsFailed.push(key));
    await this.record(admin, 'fill', orgId, { flagsFailed }).catch((err) => console.error('[demo-college] audit failed', err)); // the password is shown only once, so nothing after the fill may lose it
    return { password, flagsFailed };
  }

  async testers(orgId: string, input: DemoTestersInput, admin: AuditActor) {
    const result = await this.repo.testers(orgId, input);
    await this.record(admin, 'testers', orgId, { testers: result.testers.map((t) => ({ as: t.as, email: t.email })) });
    return result;
  }

  async live(orgId: string, until: string | null, admin: AuditActor) {
    const result = await this.repo.live(orgId, until);
    await this.record(admin, 'live', orgId, { until });
    return result;
  }

  async password(orgId: string, admin: AuditActor) {
    const result = await this.repo.password(orgId);
    await this.record(admin, 'password', orgId, { changed: result.changed }).catch((err) => console.error('[demo-college] audit failed', err));
    return result;
  }

  async logins(orgId: string, admin: AuditActor) {
    const result = await this.repo.logins(orgId);
    await this.record(admin, 'logins', orgId);
    return result;
  }
}
