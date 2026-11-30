/** Read-only picture of an organization's quiz packs (from the main app's DB). Money is in rupees. */
export interface OrgPackRow {
  id: string;
  title: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  priceRupees: number;
  /** Confirmed enrolments: everything except unpaid (PENDING_PAYMENT) and cancelled. */
  enrollments: number;
  revenue: number;
  createdAt: string;
}

export interface OrgPacksSummary {
  total: number;
  /** PUBLISHED packs. */
  live: number;
  enrollments: number;
  revenue: number;
  packs: OrgPackRow[];
}
