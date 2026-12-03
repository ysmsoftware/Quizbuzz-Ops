import { callMainApp } from '../app-settings/app-settings.repository';
import type { FailedJobsList } from './failed-jobs.types';

type Target = { ids?: string[]; contestId?: string };

/** The main app owns the table and the queues, so every read and action is a live call (shared secret, see callMainApp). */
export class FailedJobsRepository {
  list(): Promise<FailedJobsList> {
    return callMainApp<FailedJobsList>('/api/v1/ops/failed-jobs');
  }

  act(action: 'replay' | 'discard', target: Target, by: string): Promise<{ count: number }> {
    return callMainApp<{ count: number }>(`/api/v1/ops/failed-jobs/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...target, by }),
    });
  }
}
