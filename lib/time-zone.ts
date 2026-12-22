// An organization's time zone (main app: organization_profiles.timezone, a nullable IANA name).
// Shared by the server, the pickers and scripts/list-org-timezones.ts.

/** What the main app uses when nothing usable is saved. */
export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

// Intl still answers with the old name for some renamed cities (Node and Chrome say Asia/Calcutta).
const RENAMED: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Rangoon': 'Asia/Yangon',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Europe/Kiev': 'Europe/Kyiv',
};

/** Intl's spelling of the zone, with renamed cities updated; null when Intl does not accept it. */
function canonical(value: string): string | null {
  try {
    const zone = new Intl.DateTimeFormat('en-US', { timeZone: value.trim() }).resolvedOptions().timeZone;
    return RENAMED[zone] ?? zone;
  } catch {
    return null;
  }
}

/** The name to store, or null if it is not a zone name. Raw offsets ("+05:30") are not names. */
export function normalizeTimeZone(value: string): string | null {
  return /^\s*[A-Za-z]/.test(value) ? canonical(value) : null;
}

export interface SavedTimeZone {
  /** The zone actually in effect. */
  zone: string;
  /** invalid = something is saved that Intl cannot read. */
  state: 'default' | 'set' | 'invalid';
}

export function readTimeZone(saved: string | null | undefined): SavedTimeZone {
  if (!saved?.trim()) return { zone: DEFAULT_TIME_ZONE, state: 'default' };
  const zone = canonical(saved);
  return zone ? { zone, state: 'set' } : { zone: DEFAULT_TIME_ZONE, state: 'invalid' };
}

/** Saved and either unreadable or not India. */
export function isOutsideIndia(saved: string | null | undefined): boolean {
  const { zone, state } = readTimeZone(saved);
  return state === 'invalid' || zone !== DEFAULT_TIME_ZONE;
}

/** Every zone with its offset at `now`, for a searchable picker. */
export function timeZoneOptions(now: Date = new Date()): { value: string; label: string }[] {
  const zones = new Set(['UTC', ...Intl.supportedValuesOf('timeZone').map((z) => RENAMED[z] ?? z)]);
  return [...zones].sort().map((value) => {
    const offset = new Intl.DateTimeFormat('en-US', { timeZone: value, timeZoneName: 'longOffset' })
      .formatToParts(now)
      .find((p) => p.type === 'timeZoneName')?.value;
    return { value, label: `${value.replaceAll('_', ' ')} (${offset})` };
  });
}
