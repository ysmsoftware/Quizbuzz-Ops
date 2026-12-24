'use client';

import React, { useState } from 'react';
import { AlertTriangle, Check, Circle, Download, KeyRound } from 'lucide-react';
import { useDemoCollege } from '@/lib/hooks/useDemoCollege';
import { errorMessage } from '@/lib/errors';
import { useToast } from '@/components/ui/Toast';
import CopyText from '@/components/ui/CopyText';
import type { DemoCollegeStatus, DemoLogins } from '@/server/features/demo-college/demo-college.types';
import DemoFillModal from '../demo-college/DemoFillModal';
import DemoTestersCard from '../demo-college/DemoTestersCard';
import { Card, INPUT, LABEL, PLAIN, PRIMARY } from '../demo-college/parts';

/** The steps the main app reports, in order. */
const STEPS = ['Structure', 'Staff', 'Learners', 'Subjects', 'Timetables', 'Past lectures', 'Swaps and cover', 'Questions', 'Tests', 'Polls', 'Syllabi', 'Catch-up plan', 'Feedback', 'Holidays and events', 'Notices', 'Files and packs', 'Finishing'];
const day = (offset: number) => new Date(Date.now() + 330 * 60_000 + offset * 86_400_000).toISOString().slice(0, 10);
const when = (iso: string, withDay = true) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...(withDay ? { weekday: 'short', day: 'numeric', month: 'short' } : {}), hour: 'numeric', minute: '2-digit' });

function downloadLogins(slug: string, l: DemoLogins) {
  const cell = (x: string) => `"${(/^[=+\-@]/.test(x) ? `'${x}` : x).replace(/"/g, '""')}"`;
  const how = { DEMO_PASSWORD: 'Demo password', OWN_PASSWORD: 'Their own password', EMAIL_CODE: 'Code sent by email', NONE: "Can't sign in (invented learner)" };
  const rows = [['Kind', 'Name', 'Title or class', 'Department', 'Role', 'Email', 'Signs in with', 'Tester'], ...l.staff.map((s) => ['Staff', s.name, s.title, s.department, s.role, s.email, how[s.signIn], s.tester ? 'Yes' : '']), ...l.learners.map((s) => ['Learner', s.name, s.class, '', '', s.email, how[s.signIn], s.tester ? 'Yes' : ''])];
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map(cell).join(',')).join('\r\n')}`], { type: 'text/csv' })), a = document.createElement('a');
  a.href = url; a.download = `${slug}-logins.csv`; a.click(); URL.revokeObjectURL(url);
}

function Ready({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex gap-2 text-xs text-foreground">
      {ok ? <Check aria-label="Done" className="h-4 w-4 shrink-0 text-emerald-500" /> : <Circle aria-label="To do" className="h-4 w-4 shrink-0 text-amber-500" />}
      <span>{children}</span>
    </li>
  );
}

function Checklist({ c }: { c: NonNullable<DemoCollegeStatus['checklist']> }) {
  const l = c.nextLecture;
  return (
    <Card title="Ready for Bluetooth attendance?">
      <ul className="space-y-2">
        <Ready ok={c.attendance}>{c.attendance ? 'Attendance is on.' : 'Attendance is off. Turn it on in the Features tab, and for the platform in Feature Flags.'}</Ready>
        <Ready ok={c.signingKey}>{c.signingKey ? 'The attendance signing key is set on the server.' : 'The attendance signing key isn’t set on the server, so phones can’t be set up.'}</Ready>
        <Ready ok={c.teacher}>{c.teacher ? 'A teacher is added.' : 'Add a teacher.'}</Ready>
        <Ready ok={c.learners > 0}>{c.learners ? `${c.learners} ${c.learners === 1 ? 'learner is' : 'learners are'} added.` : 'Add at least one learner.'}</Ready>
        <Ready ok={!!l}>{l ? <>The teacher&apos;s {new Date(l.startsAt) <= new Date() ? 'lecture now' : 'next lecture'}: <span className="font-semibold">{l.subject}</span>, {when(l.startsAt)} to {when(l.endsAt, false)}{l.room ? `, ${l.room}` : ''}.</> : 'The teacher has no lecture today or tomorrow.'}</Ready>
      </ul>
      <p className="text-xs text-muted-foreground">Each phone also needs the Qaselo classroom app installed.</p>
    </Card>
  );
}

/** Temporary: fill an empty college with demo data, then put real people on it. The main app does the work. */
export default function OrgDemoCollegeTab({ orgId, owner, canManage }: { orgId: string; owner?: string | null; canManage: boolean }) {
  if (!canManage) return <p className="p-12 text-center text-xs text-muted-foreground">Only a Super Admin can use this.</p>;
  return <DemoCollege orgId={orgId} owner={owner} />;
}

function DemoCollege({ orgId, owner }: { orgId: string; owner?: string | null }) {
  const { status, fill, testers, live, password, logins } = useDemoCollege(orgId), { toast } = useToast();
  const [confirming, setConfirming] = useState(false), [secret, setSecret] = useState<string | null>(null), [until, setUntil] = useState(day(7)), [testersError, setTestersError] = useState<string | null>(null);
  const s = status.data;

  if (status.isLoading) return <div className="p-12 text-center text-xs text-muted-foreground animate-pulse">Loading…</div>;
  if (!s) {
    return (
      <div className="p-12 text-center text-xs space-y-2">
        <AlertTriangle className="h-6 w-6 text-destructive/70 mx-auto" />
        <p className="font-semibold text-foreground">Couldn&apos;t reach the main app</p>
        <p className="text-muted-foreground">{errorMessage(status.error)}</p>
        <button onClick={() => status.refetch()} className={PLAIN}>Retry</button>
      </div>
    );
  }
  const run = async <T,>(what: Promise<T>, done?: (x: T) => void) => { try { const x = await what; done?.(x); } catch (e) { toast('That didn’t work', errorMessage(e), 'error'); } };
  const at = Math.max(0, STEPS.indexOf(s.step ?? '')), working = s.state === 'QUEUED' || s.state === 'RUNNING';

  return (
    <div className="space-y-6 font-sans">
      {secret && (
        <section aria-label="Demo password" className="border border-amber-500/40 bg-amber-500/10 rounded-xl p-5 space-y-2">
          <h3 className="text-sm font-bold text-foreground">Password for every demo staff login</h3>
          <CopyText value={secret} className="text-base font-bold text-foreground" />
          <p className="text-xs text-foreground">It works only for the invented staff. The owner{owner ? ` (${owner})` : ''} signs in with their own password; if they never set one, they use Forgot password.</p>
          <p className="text-xs text-muted-foreground">Copy it now. It&apos;s shown only this once. If you lose it, make a new one here after the filling is done.</p>
          <button onClick={() => setSecret(null)} className={PLAIN}>I&apos;ve copied it</button>
        </section>
      )}

      {(s.state === 'EMPTY' || s.state === 'FAILED') && (
        <Card title="Demo college" hint="Fills this organization with a complete invented college: staff, learners, timetables, attendance, tests, polls, notices and files. It works only on an empty organization, and emails nobody.">
          {s.state === 'FAILED' && (
            <div role="alert" className="border border-destructive/30 bg-destructive/5 rounded-lg p-3 text-xs space-y-1">
              <p className="font-semibold text-foreground">Filling stopped{s.step ? ` at “${s.step}”` : ''}</p>
              <p className="text-muted-foreground break-words">{s.error}</p>
              {!s.canFill && <p className="text-foreground">Create a new organization and fill that one.</p>}
            </div>
          )}
          {s.state === 'EMPTY' && s.reasons.length > 0 && <ul className="text-xs text-foreground space-y-1.5">{s.reasons.map((r) => <li key={r} className="flex gap-2"><AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />{r}</li>)}</ul>}
          <button onClick={() => setConfirming(true)} disabled={!s.canFill} className={PRIMARY}>Fill with demo data</button>
        </Card>
      )}

      {working && (
        <Card title="Filling with demo data" hint="This takes a few minutes. You can leave this page.">
          <div className="space-y-2 max-w-lg" role="status">
            <div className="h-2 rounded-full bg-secondary overflow-hidden"><div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${s.state === 'QUEUED' ? 2 : ((at + 1) / (STEPS.length + 1)) * 100}%` }} /></div>
            <p className="text-xs text-foreground">{s.state === 'QUEUED' ? 'Waiting to start' : `${s.step} (step ${at + 1} of ${STEPS.length})`}</p>
          </div>
        </Card>
      )}

      {s.state === 'READY' && s.checklist && (
        <>
          <DemoTestersCard key={s.testers.map((t) => t.email).join()} testers={s.testers} busy={testers.isPending} error={testersError}
            onSave={async (input) => { setTestersError(null); try { await testers.mutateAsync(input); toast('Testers saved', 'They can sign in now.', 'success'); return true; } catch (e) { setTestersError(errorMessage(e)); return false; } }} />
          <Checklist c={s.checklist} />
          <Card title="Keep lectures running" hint="Other teachers’ lectures start and end by themselves, so the college looks alive. Your testers’ own lectures are left for them.">
            {s.liveUntil ? (
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="text-foreground">On until <span className="font-semibold">{new Date(`${s.liveUntil}T00:00:00Z`).toLocaleDateString('en-IN', { timeZone: 'UTC', day: 'numeric', month: 'long' })}</span>.</span>
                <button onClick={() => run(live.mutateAsync(null))} disabled={live.isPending} className={PLAIN}>Turn off</button>
              </div>
            ) : (
              <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); void run(live.mutateAsync(until)); }}>
                <div className="space-y-1.5"><label htmlFor="demo-until" className={LABEL}>Until (14 days at most)</label><input id="demo-until" type="date" required min={day(0)} max={day(14)} value={until} onChange={(e) => setUntil(e.target.value)} className={INPUT} /></div>
                <button type="submit" disabled={live.isPending} className={PRIMARY}>Turn on</button>
              </form>
            )}
          </Card>
          <Card title="Logins" hint="Every staff member and learner, with their role, email and how they sign in. Invented learners can’t sign in, because a code can’t reach their address.">
            <div className="flex flex-wrap gap-2">
              <button onClick={() => run(logins.mutateAsync(), (l) => downloadLogins(s.slug, l))} disabled={logins.isPending} className={PRIMARY}><Download className="h-3.5 w-3.5" /> {logins.isPending ? 'Preparing…' : 'Download logins'}</button>
              <button onClick={() => { if (window.confirm('Make a new password for every demo staff login? The old one stops working.')) void run(password.mutateAsync(), (p) => { setSecret(p.password); window.scrollTo({ top: 0 }); }); }} disabled={password.isPending} className={PLAIN}><KeyRound className="h-3.5 w-3.5" /> New demo password</button>
            </div>
          </Card>
        </>
      )}

      {confirming && (
        <DemoFillModal org={{ name: s.name, slug: s.slug, owner }} busy={fill.isPending} onClose={() => setConfirming(false)}
          onConfirm={(slug) => run(fill.mutateAsync(slug), (r) => { setSecret(r.password); setConfirming(false); if (r.flagsFailed.length) toast('Some features stayed off', r.flagsFailed.join(', '), 'error'); })} />
      )}
    </div>
  );
}
