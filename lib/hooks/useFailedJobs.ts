'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/utils';
import type { FailedJobsList, FailedJobTarget } from '@/server/features/failed-jobs/failed-jobs.types';

const KEY = ['ops', 'failed-jobs'];

export function useFailedJobs() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => apiRequest<FailedJobsList>('/api/v1/ops/failed-jobs'), refetchInterval: 30_000 });
  const action = useMutation({
    mutationFn: ({ action, target }: { action: 'replay' | 'discard'; target: FailedJobTarget }) =>
      apiRequest<{ count: number }>(`/api/v1/ops/failed-jobs/${action}`, { method: 'POST', body: JSON.stringify(target) }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KEY }),
  });
  return { query, act: action.mutateAsync, busy: action.isPending };
}
