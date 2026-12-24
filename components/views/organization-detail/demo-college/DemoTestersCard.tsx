'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { DemoTester, DemoTestersInput } from '@/server/features/demo-college/demo-college.types';
import { BUTTON, Card, INPUT, LABEL, PLAIN, PRIMARY } from './parts';

const ROLE = { HEAD: 'Head of department', TEACHER: 'Teacher', LEARNER: 'Learner' } as const;
const SIGN_IN = { DEMO_PASSWORD: 'Demo password', OWN_PASSWORD: 'Their own password', EMAIL_CODE: 'Code sent to this email', NONE: '' } as const;

/** Real people's emails on the demo teacher, head and learners. They all share one class. */
export default function DemoTestersCard({ testers, onSave, busy, error }: { testers: DemoTester[]; onSave: (input: DemoTestersInput) => Promise<boolean>; busy: boolean; error: string | null }) {
  const saved = () => ({ head: testers.find((t) => t.as === 'HEAD')?.email ?? '', teacher: testers.find((t) => t.as === 'TEACHER')?.email ?? '', learners: testers.filter((t) => t.as === 'LEARNER').map((t) => t.email) });
  const [editing, setEditing] = useState(testers.length === 0);
  const [form, setForm] = useState(() => { const s = saved(); return { ...s, learners: s.learners.length ? s.learners : ['', ''] }; });
  const learner = (i: number, value: string) => setForm({ ...form, learners: form.learners.map((x, k) => (k === i ? value : x)) });

  const hint = 'Add real emails to test on real phones, one learner per phone. They share one class, with a lecture every hour from 8:30 AM to 8 PM, every day.';
  if (!editing) {
    return (
      <Card title="Testers" hint={hint}>
        <ul className="divide-y divide-border/20 border-y border-border/20">
          {testers.map((t) => (
            <li key={t.email} className="py-2.5 grid gap-0.5 sm:grid-cols-[160px_1fr_auto] sm:gap-4 text-xs">
              <span className="text-muted-foreground">{ROLE[t.as]}</span>
              <span className="min-w-0"><span className="font-semibold text-foreground break-all">{t.email}</span> <span className="text-muted-foreground">as {t.name}</span></span>
              <span className="text-muted-foreground">{SIGN_IN[t.signIn]}</span>
            </li>
          ))}
        </ul>
        <button type="button" className={PLAIN} onClick={() => { const s = saved(); setForm({ ...s, learners: s.learners.length ? s.learners : [''] }); setEditing(true); }}>Change testers</button>
      </Card>
    );
  }
  return (
    <Card title="Testers" hint={hint}>
      <form className="space-y-4 max-w-lg" onSubmit={async (e) => { e.preventDefault(); if (await onSave({ head: form.head.trim() || null, teacher: form.teacher.trim() || null, learners: form.learners.map((x) => x.trim()).filter(Boolean) })) setEditing(false); }}>
        {(['teacher', 'head'] as const).map((k) => (
          <div key={k} className="space-y-1.5">
            <label htmlFor={`demo-${k}`} className={LABEL}>{k === 'head' ? 'Head of department (optional)' : 'Teacher'}</label>
            <input id={`demo-${k}`} type="email" autoComplete="off" placeholder="name@example.com" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={INPUT} />
          </div>
        ))}
        <fieldset className="space-y-2">
          <legend className={`${LABEL} mb-1.5`}>Learners</legend>
          {form.learners.map((value, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label={`Learner ${i + 1} email`} type="email" autoComplete="off" placeholder="name@example.com" value={value} onChange={(e) => learner(i, e.target.value)} className={INPUT} />
              <button type="button" aria-label={`Remove learner ${i + 1}`} onClick={() => setForm({ ...form, learners: form.learners.filter((_, k) => k !== i) })} className={`${BUTTON} px-2.5 text-muted-foreground hover:bg-secondary hover:text-foreground`}><X className="h-3.5 w-3.5" /></button>
            </div>
          ))}
          {form.learners.length < 10 && <button type="button" onClick={() => setForm({ ...form, learners: [...form.learners, ''] })} className={`${BUTTON} px-2 text-primary hover:bg-primary/5`}><Plus className="h-3.5 w-3.5" /> Add a learner</button>}
        </fieldset>
        {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={busy} className={PRIMARY}>{busy ? 'Saving…' : 'Save testers'}</button>
          {testers.length > 0 && <button type="button" onClick={() => setEditing(false)} disabled={busy} className={PLAIN}>Cancel</button>}
        </div>
      </form>
    </Card>
  );
}
