'use client';

import React, { useMemo } from 'react';
import { SearchSelect } from '@/components/ui/SearchSelect';
import { timeZoneOptions } from '@/lib/time-zone';

interface TimeZoneFieldProps {
  /** '' = nothing picked (the saved value could not be read). */
  value: string;
  onChange: (value: string) => void;
  /** Help or warning lines shown under the picker. */
  children?: React.ReactNode;
}

/** Organization time zone picker, used by the create and edit organization modals. */
export default function TimeZoneField({ value, onChange, children }: TimeZoneFieldProps) {
  const options = useMemo(() => {
    const all = timeZoneOptions();
    // A saved zone this browser does not list (an alias such as Etc/UTC) still has to show.
    return !value || all.some((o) => o.value === value) ? all : [{ value, label: value }, ...all];
  }, [value]);

  return (
    <div className="space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Time zone</label>
      <SearchSelect
        options={options}
        value={value}
        onChange={onChange}
        placeholder="Choose a time zone"
        searchPlaceholder="Search city or region…"
        className="[&>button]:rounded-lg [&>button]:border-border/50 [&>button]:bg-secondary/20 [&>button]:px-3"
      />
      {children}
    </div>
  );
}
