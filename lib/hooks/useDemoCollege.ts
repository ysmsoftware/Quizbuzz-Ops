'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/utils';
import type { DemoCollegeStatus, DemoLogins, DemoTester, DemoTestersInput } from '@/server/features/demo-college/demo-college.types';

/** Temporary demo college tab. The status is read every 3 seconds while a fill runs, and once a minute after it (for the next lecture). */
export function useDemoCollege(orgId: string) {
  const queryClient = useQueryClient();
  const base = `/api/v1/ops/organizations/${orgId}/demo-college`, key = ['organizations', 'demo-college', orgId];
  const send = <T,>(method: string, path: string, body: unknown = {}) => apiRequest<T>(`${base}/${path}`, { method, body: JSON.stringify(body) });
  const onSettled = () => queryClient.invalidateQueries({ queryKey: key });
  return {
    status: useQuery({ queryKey: key, queryFn: () => apiRequest<DemoCollegeStatus>(base), refetchInterval: (q) => (['QUEUED', 'RUNNING'].includes(q.state.data?.state ?? '') ? 3_000 : 60_000) }),
    fill: useMutation({ mutationFn: (confirmSlug: string) => send<{ password: string; flagsFailed: string[] }>('POST', 'fill', { confirmSlug }), onSettled }),
    testers: useMutation({ mutationFn: (input: DemoTestersInput) => send<{ testers: DemoTester[] }>('PUT', 'testers', input), onSettled }),
    live: useMutation({ mutationFn: (until: string | null) => send<{ liveUntil: string | null }>('PUT', 'live', { until }), onSettled }),
    password: useMutation({ mutationFn: () => send<{ password: string; changed: number }>('POST', 'password') }),
    logins: useMutation({ mutationFn: () => apiRequest<DemoLogins>(`${base}/logins`) }),
  };
}
