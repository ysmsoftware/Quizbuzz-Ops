// Mirrors Quizbuzz-new/backend/src/modules/failed-jobs/failed-jobs.repository.ts `list()`.
export interface FailedJobsList {
  total: number;
  byContest: {
    contestId: string | null;
    queue: string;
    count: number;
    since: string;
    title: string | null;
    contestStatus: string | null;
    organization: string | null;
  }[];
  rows: {
    id: string;
    queue: string;
    contestId: string | null;
    error: string;
    attemptsMade: number;
    failedAt: string;
    participant: { name: string; ref: string } | null;
    answered: number | null;
  }[];
}

export type FailedJobTarget = { ids: string[] } | { contestId: string };
