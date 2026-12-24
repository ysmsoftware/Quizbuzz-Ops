'use client';

import React from 'react';

export const BUTTON = 'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
export const PRIMARY = `${BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`;
export const PLAIN = `${BUTTON} border border-border/50 bg-card hover:bg-secondary text-foreground`;
export const INPUT = 'w-full px-3 py-2 text-xs bg-secondary/20 focus:bg-card border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors text-foreground';
export const LABEL = 'text-[10px] font-bold uppercase tracking-wider text-muted-foreground block';

export function Card({ title, hint, children }: { title: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="bg-card border border-border/40 rounded-xl p-5 shadow-sm space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
