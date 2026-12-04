'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/api/utils';
import type { AuditRetention } from '@/server/features/app-settings/app-settings.types';

const KEY = ['ops', 'audit-retention'];
const URL = '/api/v1/ops/settings/audit-retention';

export function useAuditRetention() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => apiRequest<AuditRetention>(URL) });
  const save = useMutation({
    mutationFn: ({ days, orgId }: { days: number | null; orgId?: string }) =>
      apiRequest<AuditRetention>(orgId ? `${URL}/${orgId}` : URL, { method: 'PUT', body: JSON.stringify({ days }) }),
    onSuccess: (data) => queryClient.setQueryData(KEY, data),
  });
  return { query, save: save.mutateAsync, saving: save.isPending };
}
