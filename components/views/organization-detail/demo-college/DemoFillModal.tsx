'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { INPUT, PLAIN, PRIMARY } from './parts';

/** Type the slug to confirm. Filling can't be undone. */
export default function DemoFillModal({ org, onClose, onConfirm, busy }: { org: { name: string; slug: string; owner?: string | null }; onClose: () => void; onConfirm: (slug: string) => void; busy: boolean }) {
  const [slug, setSlug] = useState('');
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" onKeyDown={(e) => e.key === 'Escape' && !busy && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-labelledby="demo-fill-title" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="bg-card border border-border/50 shadow-2xl rounded-xl p-6 w-full max-w-md space-y-4 font-sans">
        <h3 id="demo-fill-title" className="font-bold text-sm text-foreground pb-2 border-b border-border/40">Fill {org.name} with demo data?</h3>
        <div className="text-xs text-muted-foreground leading-relaxed space-y-2">
          {org.owner && <p>Owner: <span className="font-semibold text-foreground break-all">{org.owner}</span></p>}
          <p>This adds 8 departments, about 80 staff, 670 learners, 18 timetables, three weeks of attendance, tests, polls, notices and files. Every person is invented.</p>
          <p className="font-semibold text-foreground">It can&apos;t be undone.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onConfirm(slug.trim()); }} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="demo-slug" className="text-xs text-muted-foreground block">Type <span className="font-mono font-bold text-foreground">{org.slug}</span> to confirm</label>
            <input id="demo-slug" autoFocus autoComplete="off" value={slug} onChange={(e) => setSlug(e.target.value)} className={INPUT} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} disabled={busy} className={PLAIN}>Cancel</button>
            <button type="submit" disabled={busy || slug.trim() !== org.slug} className={PRIMARY}>{busy ? 'Starting…' : 'Fill with demo data'}</button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
