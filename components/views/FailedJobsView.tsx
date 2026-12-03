'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { useCurrentAdmin } from '@/lib/hooks/useAuth';
import { useFailedJobs } from '@/lib/hooks/useFailedJobs';
import { errorMessage } from '@/lib/errors';
import type { FailedJobTarget } from '@/server/features/failed-jobs/failed-jobs.types';

const WHAT: Record<string, [one: string, many: string]> = {
  'submission-queue': ['submission not saved', 'submissions not saved'],
  'evaluation-queue': ['submission not marked', 'submissions not marked'],
};
const what = (queue: string, n: number) => `${n} ${(WHAT[queue] ?? ['job', 'jobs'])[n === 1 ? 0 : 1]}`;
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const BTN = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-border/50 px-3 py-1.5 text-xs font-semibold hover:bg-secondary/40 disabled:opacity-50';

/** Submissions and marking jobs that ran out of retries. They wait here, with the learner's answers, until someone replays them. */
export default function FailedJobsView() {
  const { query, act, busy } = useFailedJobs();
  const { admin } = useCurrentAdmin();
  const { toast } = useToast();
  const [confirming, setConfirming] = useState<string | null>(null);
  const data = query.data;
  const canReplay = admin?.role === 'SUPER_ADMIN' || admin?.role === 'SUPPORT';
  const canDiscard = admin?.role === 'SUPER_ADMIN';

  const run = async (action: 'replay' | 'discard', target: FailedJobTarget) => {
    setConfirming(null);
    try {
      const { count } = await act({ action, target });
      if (action === 'replay') toast('Replaying', `${count} put back in the queue. Any that fail again come back here within a minute.`, 'success');
      else toast('Discarded', `${count} taken off the list. Kept for 30 days.`, 'success');
    } catch (err) {
      toast('That didn’t work', errorMessage(err) || 'Nothing was changed. Try again.', 'error');
    }
  };

  return (
    <div className="space-y-6 font-sans">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-bold text-foreground"><AlertTriangle className="h-5 w-5 text-primary" /> Failed jobs</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Submissions that couldn&apos;t be saved or marked after every retry. The learners&apos; answers are safe here. Fix the cause first (usually the database), then replay. Replaying twice does no harm.
        </p>
      </div>

      {query.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm">
          <span>Couldn&apos;t reach the main app. {errorMessage(query.error)}</span>
          <button className={BTN} onClick={() => query.refetch()}>Try again</button>
        </div>
      )}
      {query.isLoading && <div className="h-32 animate-pulse rounded-xl border border-border/30 bg-card" />}

      {data && data.total === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-border/40 bg-card py-12 text-center">
          <CheckCircle2 className="h-6 w-6 text-emerald-500" />
          <p className="text-sm font-semibold">Nothing has failed</p>
          <p className="text-xs text-muted-foreground">Checked every minute. Ops is emailed when something lands here.</p>
        </div>
      )}

      {data && data.total > 0 && (
        <>
          <section aria-labelledby="fj-contests" className="rounded-xl border border-border/40 bg-card">
            <h2 id="fj-contests" className="border-b border-border/40 px-5 py-4 text-sm font-extrabold">By contest</h2>
            <ul className="divide-y divide-border/40">
              {data.byContest.map((g) => {
                const key = `${g.contestId}-${g.queue}`;
                return (
                  <li key={key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{g.title ?? 'Unknown contest'}</p>
                      <p className="text-xs text-muted-foreground">
                        {[g.organization, g.contestStatus, `since ${when(g.since)}`].filter(Boolean).join(' · ')}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-red-500">{what(g.queue, g.count)}</p>
                    </div>
                    {g.contestId && (
                      <div className="flex gap-2">
                        {canReplay && <button className={BTN} disabled={busy} onClick={() => run('replay', { contestId: g.contestId! })}><RotateCcw className="h-3.5 w-3.5" /> Replay {g.count > 1000 ? 'the first 1,000' : 'all'}</button>}
                        {canDiscard && (confirming === key
                          ? <button className={`${BTN} text-red-500`} disabled={busy} onClick={() => run('discard', { contestId: g.contestId! })}>Discard for good?</button>
                          : <button className={BTN} disabled={busy} onClick={() => setConfirming(key)}>Discard</button>)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="fj-rows" className="overflow-hidden rounded-xl border border-border/40 bg-card">
            <h2 id="fj-rows" className="border-b border-border/40 px-5 py-4 text-sm font-extrabold">Newest {data.rows.length}</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border/40 text-muted-foreground">
                    {['Learner', 'What', 'Answers', 'Failed', 'Error', ''].map((h) => <th key={h} className="px-5 py-2.5 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {data.rows.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3">{r.participant ? <>{r.participant.name}<span className="block text-muted-foreground">{r.participant.ref}</span></> : 'Unknown'}</td>
                      <td className="whitespace-nowrap px-5 py-3">{r.queue === 'submission-queue' ? 'Not saved' : 'Not marked'}</td>
                      <td className="px-5 py-3 tabular-nums">{r.answered ?? '—'}</td>
                      <td className="whitespace-nowrap px-5 py-3 tabular-nums">{when(r.failedAt)}<span className="block text-muted-foreground">{r.attemptsMade} {r.attemptsMade === 1 ? 'try' : 'tries'}</span></td>
                      <td className="max-w-xs truncate px-5 py-3 font-mono text-[11px]" title={r.error}>{r.error || '—'}</td>
                      <td className="px-5 py-3 text-right">
                        {canReplay && <button className={BTN} disabled={busy} aria-label={`Replay ${r.participant?.name ?? 'this job'}`} onClick={() => run('replay', { ids: [r.id] })}>Replay</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
