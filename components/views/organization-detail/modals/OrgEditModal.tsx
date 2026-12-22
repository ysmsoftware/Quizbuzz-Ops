'use client';

import React from 'react';
import { Edit3, X } from 'lucide-react';
import { motion } from 'motion/react';
import { ORG_PROFILE_TYPES, type OrgProfileType } from '@/lib/constants/org-profile-types';
import { readTimeZone } from '@/lib/time-zone';
import TimeZoneField from './TimeZoneField';
import TypeChangeNotice from './TypeChangeNotice';

export interface OrgEditFields {
  name: string;
  logoUrl: string;
  profileType: OrgProfileType;
  /** '' while the saved value cannot be read and nothing else was picked. */
  timezone: string;
}

interface OrgEditModalProps {
  orgId: string;
  /** The saved type; null = never set (acts as Individual). */
  savedType: OrgProfileType | null;
  /** As saved; null = never set (India time). */
  savedTimeZone: string | null;
  isOpen: boolean;
  onClose: () => void;
  editFields: OrgEditFields;
  setEditFields: React.Dispatch<React.SetStateAction<OrgEditFields>>;
  isUpdating: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export default function OrgEditModal({
  orgId,
  savedType,
  savedTimeZone,
  isOpen,
  onClose,
  editFields,
  setEditFields,
  isUpdating,
  onSubmit,
}: OrgEditModalProps) {
  if (!isOpen) return null;

  const timeZone = readTimeZone(savedTimeZone);

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-card border border-border/50 shadow-2xl rounded-xl p-6 w-full max-w-md max-h-[90dvh] overflow-y-auto space-y-4 font-sans"
      >
        <div className="flex justify-between items-center pb-2 border-b border-border/40">
          <h3 className="font-bold text-foreground text-sm flex items-center gap-1.5">
            <Edit3 className="h-4 w-4 text-primary" /> Modify Tenant Details
          </h3>
          <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground rounded hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Display Name</label>
            <input
              type="text"
              required
              value={editFields.name}
              onChange={(e) => setEditFields(prev => ({ ...prev, name: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-secondary/20 focus:bg-card border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-foreground"
            />
          </div>

          <TimeZoneField value={editFields.timezone} onChange={(timezone) => setEditFields(prev => ({ ...prev, timezone }))}>
            {timeZone.state === 'invalid' && !editFields.timezone && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400">
                The saved value &ldquo;{savedTimeZone}&rdquo; is not a time zone, so India time is used. Choose one to fix it.
              </p>
            )}
            {editFields.timezone && editFields.timezone !== timeZone.zone && (
              <p className="text-[10px] text-amber-600 dark:text-amber-400" role="status">
                Scheduled tests will show new times.
              </p>
            )}
          </TimeZoneField>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Logo Image URL</label>
            <input
              type="url"
              placeholder="https://… (leave empty to remove the logo)"
              value={editFields.logoUrl}
              onChange={(e) => setEditFields(prev => ({ ...prev, logoUrl: e.target.value }))}
              className="w-full px-3 py-2 text-xs bg-secondary/20 focus:bg-card border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-foreground font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Organization type</label>
            <select
              value={editFields.profileType}
              onChange={(e) => setEditFields(prev => ({ ...prev, profileType: e.target.value as OrgProfileType }))}
              className="w-full px-3 py-2 text-xs bg-secondary/20 focus:bg-card border border-border/50 rounded-lg outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all text-foreground cursor-pointer"
            >
              {ORG_PROFILE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <p className="text-[10px] text-muted-foreground">
              Changes which features they get by default, their labels, and what they can do (companies can&apos;t take fees,
              give cash prizes or list contests publicly). The main app picks it up within a minute.
            </p>
            {editFields.profileType !== (savedType ?? 'INDIVIDUAL') && <TypeChangeNotice orgId={orgId} to={editFields.profileType} />}
          </div>

          <p className="text-[10px] text-muted-foreground">The URL slug is fixed. Change the plan from the Subscription tab.</p>

          <div className="flex justify-end gap-2 pt-2 border-t border-border/30">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-md border border-border/50 bg-card hover:bg-secondary text-muted-foreground cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-primary text-primary-foreground hover:bg-primary/95 transition-all cursor-pointer"
            >
              {isUpdating ? 'Saving profile...' : editFields.profileType !== (savedType ?? 'INDIVIDUAL') ? 'Confirm type change' : 'Save Changes'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
