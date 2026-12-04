'use client';

import { useState } from 'react';
import Link from 'next/link';
import { History } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { useCurrentAdmin } from '@/lib/hooks/useAuth';
import { useAuditRetention } from '@/lib/hooks/useAuditRetention';
import { errorMessage } from '@/lib/errors';

const BTN = 'inline-flex items-center whitespace-nowrap rounded-md border border-border/50 px-3 py-1.5 text-xs font-semibold hover:bg-secondary/40 disabled:opacity-50';

/**
 * How many days the main app keeps its activity log. Without `org`: the default, and who has their own period.
 * With `org`: that organization's own period, or the default.
 */
export default function AuditRetentionCard({ org }: { org?: { id: string; name: string } }) {
  const { query, save, saving } = useAuditRetention();
  const { admin } = useCurrentAdmin();
  const { toast } = useToast();
  // null = not edited yet, so the fields show what is saved.
  const [draft, setDraft] = useState<{ own: boolean; days: string } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const data = query.data;

  if (query.isLoading) return <div className="h-28 animate-pulse rounded-xl border border-border/30 bg-card" />;
  if (!data) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm">
        <span>Couldn&apos;t load how long the activity log is kept. {errorMessage(query.error)}</span>
        <button className={BTN} onClick={() => query.refetch()}>Try again</button>
      </div>
    );
  }

  const ownDays = org ? data.organizations.find((o) => o.id === org.id)?.days : undefined;
  const savedDays = org ? ownDays ?? data.defaultDays : data.defaultDays;
  const saved = { own: ownDays !== undefined, days: String(savedDays) };
  const form = draft ?? saved;
  const editsDays = !org || form.own;
  const days = editsDays ? Number(form.days) : data.defaultDays;
  const valid = Number.isInteger(days) && days >= data.minDays && days <= data.maxDays;
  const changed = form.own !== saved.own || (editsDays && form.days !== saved.days);
  const canEdit = admin?.role === 'SUPER_ADMIN';

  const edit = (next: Partial<typeof form>) => {
    setDraft({ ...form, ...next });
    setConfirming(false);
  };
  const submit = async () => {
    // Fewer days deletes entries for good, so it takes a second click.
    if (days < savedDays && !confirming) return setConfirming(true);
    try {
      await save({ days: editsDays ? days : null, orgId: org?.id });
      setDraft(null);
      setConfirming(false);
      toast('Saved', `${org ? org.name : 'Every organization without its own period'}: entries are kept ${days} days.`, 'success');
    } catch (err) {
      toast('Not saved', errorMessage(err) || 'Nothing was changed. Try again.', 'error');
    }
  };

  return (
    <section aria-label="How long the activity log is kept" className="space-y-4 rounded-xl border border-border/40 bg-card p-5 shadow-sm">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground"><History className="h-4 w-4 text-primary" /> How long the activity log is kept</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {org
            ? 'What people in this organization did in the app. Older entries are deleted every night.'
            : 'For every organization that doesn’t have its own period. Older entries are deleted every night. An organization’s own period is set on its page, under Overview.'}
        </p>
      </div>

      <form className="flex flex-wrap items-center gap-3 text-xs" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {org && (
          <label className="flex items-center gap-2 font-semibold">
            <input type="checkbox" checked={form.own} disabled={!canEdit || saving} onChange={(e) => edit({ own: e.target.checked })} />
            Own period
          </label>
        )}
        {editsDays ? (
          <label className="flex items-center gap-2">
            <span className="sr-only">Days to keep entries</span>
            <input
              type="number" inputMode="numeric" min={data.minDays} max={data.maxDays} step={1} value={form.days} disabled={!canEdit || saving}
              onChange={(e) => edit({ days: e.target.value })}
              aria-invalid={!valid} aria-describedby="retention-hint"
              className="h-8 w-24 rounded-md border border-border/60 bg-background px-2 text-xs tabular-nums text-foreground"
            />
            days
          </label>
        ) : (
          <span className="text-muted-foreground">Uses the default, {data.defaultDays} days</span>
        )}
        {canEdit && changed && (
          <>
            <button type="submit" className={`${BTN} ${confirming ? 'text-red-500' : ''}`} disabled={!valid || saving}>{confirming ? 'Yes, delete older entries' : 'Save'}</button>
            <button type="button" className={BTN} disabled={saving} onClick={() => { setDraft(null); setConfirming(false); }}>Cancel</button>
          </>
        )}
      </form>

      <p id="retention-hint" role={confirming || !valid ? 'alert' : undefined} className={`text-xs ${confirming || !valid ? 'font-semibold text-red-500' : 'text-muted-foreground'}`}>
        {!valid
          ? `Enter a whole number from ${data.minDays} to ${data.maxDays}.`
          : confirming
            ? `Entries older than ${days} days will be deleted at the next clean-up. They can't be brought back.`
            : canEdit ? `From ${data.minDays} to ${data.maxDays} days. A longer period only helps from now on: entries already deleted don't come back.` : 'Only a Super Admin can change this.'}
      </p>

      {!org && data.organizations.length > 0 && (
        <div className="border-t border-border/30 pt-3">
          <h4 className="text-xs font-semibold text-foreground">Organizations with their own period</h4>
          <ul className="mt-2 divide-y divide-border/30 text-xs">
            {data.organizations.map((o) => (
              <li key={o.id} className="flex justify-between gap-3 py-2">
                <Link href={`/dashboard/organizations/${o.id}`} className="truncate font-medium text-primary hover:underline">{o.name}</Link>
                <span className="whitespace-nowrap tabular-nums">{o.days} days</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
