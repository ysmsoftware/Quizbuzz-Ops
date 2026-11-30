'use client';

import React from 'react';
import { format, parseISO } from 'date-fns';
import { AlertTriangle } from 'lucide-react';
import { useOrgPacks } from '@/lib/hooks/useOrganizations';
import { formatInr, formatNumber } from '@/lib/format';

const STATUS_LABEL = { DRAFT: 'Draft', PUBLISHED: 'Live', ARCHIVED: 'Closed' } as const;

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground block">{label}</span>
      <span className="text-xl font-bold font-mono text-foreground block leading-tight">{value}</span>
    </div>
  );
}

/** Read-only: this organization's quiz packs, confirmed enrolments and revenue (from the main app's DB). */
export default function OrgPacksTab({ orgId }: { orgId: string }) {
  const { data, isLoading, isError, error, refetch } = useOrgPacks(orgId);

  if (isLoading) return <div className="p-12 text-center text-xs text-muted-foreground animate-pulse">Loading packs...</div>;
  if (isError || !data) {
    return (
      <div className="p-12 text-center text-xs space-y-2">
        <AlertTriangle className="h-6 w-6 text-destructive/70 mx-auto" />
        <p className="font-semibold text-foreground">Couldn&apos;t load packs</p>
        <p className="text-muted-foreground">{(error as Error | null)?.message}</p>
        <button onClick={() => refetch()} className="px-3 py-1.5 font-semibold rounded-md border border-border/50 bg-card hover:bg-secondary cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="bg-card border border-border/40 rounded-xl p-5 shadow-sm grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Stat label="Packs" value={formatNumber(data.total)} />
        <Stat label="Live" value={formatNumber(data.live)} />
        <Stat label="Enrolments" value={formatNumber(data.enrollments)} />
        <Stat label="Revenue" value={formatInr(data.revenue)} />
      </div>

      {data.packs.length === 0 ? (
        <p className="p-8 text-center text-xs text-muted-foreground">This organization has no quiz packs yet.</p>
      ) : (
        <div className="bg-card border border-border/40 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[10px] uppercase tracking-wider text-muted-foreground border-b border-border/30">
              <tr>
                <th className="py-3 px-4">Pack</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Price</th>
                <th className="py-3 px-4 text-right">Enrolments</th>
                <th className="py-3 px-4 text-right">Revenue</th>
                <th className="py-3 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {data.packs.map((p) => (
                <tr key={p.id}>
                  <td className="py-2.5 px-4 font-medium text-foreground max-w-[260px] truncate" title={p.title}>{p.title}</td>
                  <td className="py-2.5 px-4">{STATUS_LABEL[p.status]}</td>
                  <td className="py-2.5 px-4 font-mono">{p.priceRupees > 0 ? formatInr(p.priceRupees) : 'Free'}</td>
                  <td className="py-2.5 px-4 font-mono text-right">{formatNumber(p.enrollments)}</td>
                  <td className="py-2.5 px-4 font-mono text-right">{formatInr(p.revenue)}</td>
                  <td className="py-2.5 px-4 text-muted-foreground">{format(parseISO(p.createdAt), 'dd MMM yyyy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
