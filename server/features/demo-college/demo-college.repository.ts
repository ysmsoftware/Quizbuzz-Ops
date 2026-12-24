import { AppError } from '../../http/errors';
import { callMainApp as callSettings } from '../app-settings/app-settings.repository';
import type { DemoCollegeStatus, DemoLogins, DemoTester, DemoTestersInput } from './demo-college.types';

/** The main app's own words are written for this screen, so drop the prefix callMainApp puts before them. */
async function callMainApp<T>(...args: Parameters<typeof callSettings>): Promise<T> {
  try {
    return await callSettings<T>(...args);
  } catch (err) {
    if (err instanceof AppError) err.message = err.message.replace(/^Main app settings endpoint returned \d+: /, '');
    throw err;
  }
}

const send = <T>(method: string, orgId: string, path: string, body: unknown) =>
  callMainApp<T>(`/api/v1/ops/demo-college/${encodeURIComponent(orgId)}/${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** The main app owns the college, so every read and action is a live call (shared secret, see callMainApp). */
export class DemoCollegeRepository {
  status(orgId: string) {
    return callMainApp<DemoCollegeStatus>(`/api/v1/ops/demo-college/${encodeURIComponent(orgId)}`);
  }
  fill(orgId: string, confirmSlug: string, startedBy: string) {
    return send<{ password: string }>('POST', orgId, 'fill', { confirmSlug, startedBy });
  }
  testers(orgId: string, input: DemoTestersInput) {
    return send<{ testers: DemoTester[] }>('PUT', orgId, 'testers', input);
  }
  live(orgId: string, until: string | null) {
    return send<{ liveUntil: string | null }>('PUT', orgId, 'live', { until });
  }
  password(orgId: string) {
    return send<{ password: string; changed: number }>('POST', orgId, 'password', {});
  }
  logins(orgId: string) {
    return callMainApp<DemoLogins>(`/api/v1/ops/demo-college/${encodeURIComponent(orgId)}/logins`);
  }
}
