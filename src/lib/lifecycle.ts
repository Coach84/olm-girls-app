/**
 * Unified content lifecycle system
 * Applies to: Drills, Sessions, Patterns of Play, Team Setup Scenarios
 */

export type ContentStatus = 'draft' | 'proposed' | 'approved' | 'edit_proposed' | 'archived';

export const STATUS_CONFIG: Record<ContentStatus, { label: string; color: string; bgColor: string; icon: string }> = {
  draft: { label: 'Draft', color: 'text-gray-600', bgColor: 'bg-gray-100', icon: '📝' },
  proposed: { label: 'Proposed', color: 'text-blue-700', bgColor: 'bg-blue-100', icon: '🔵' },
  approved: { label: 'Approved', color: 'text-green-700', bgColor: 'bg-green-100', icon: '✅' },
  edit_proposed: { label: 'Edit Proposed', color: 'text-amber-700', bgColor: 'bg-amber-100', icon: '✏️' },
  archived: { label: 'Archived', color: 'text-gray-500', bgColor: 'bg-gray-50', icon: '📦' },
};

export interface ContentApproval {
  id: string;
  content_type: 'drill' | 'session' | 'pattern' | 'scenario';
  content_id: string;
  content_title: string;
  status: ContentStatus;
  proposed_by: string;
  proposed_by_name: string;
  proposed_at: string;
  deadline?: string; // ISO date — 1 hour before session for drills/sessions
  approved_by?: string[];
  rejected_by?: string[];
  edit_summary?: string; // What changed in an edit proposal
  history: ApprovalHistoryEntry[];
}

export interface ApprovalHistoryEntry {
  timestamp: string;
  user_name: string;
  action: 'created' | 'proposed' | 'approved' | 'rejected' | 'edit_proposed' | 'edit_approved' | 'archived' | 'commented';
  comment?: string;
}

/**
 * Calculate approval deadline for a session drill
 * Returns 1 hour before the session date, or 24 hours from now if no session date
 */
export function calculateSessionDeadline(sessionDate?: string): string {
  if (sessionDate) {
    const d = new Date(sessionDate);
    // Assume session starts at the typical time — 1 hour before
    // Monday training ~6pm, Thursday ~6pm
    d.setHours(17, 0, 0, 0); // 5pm = 1 hour before 6pm start
    return d.toISOString();
  }
  // Default: 24 hours from now
  const d = new Date();
  d.setHours(d.getHours() + 24);
  return d.toISOString();
}

/**
 * Calculate approval deadline for patterns (5 days default)
 */
export function calculatePatternDeadline(days: number = 5): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

/**
 * Format a deadline for display
 */
export function formatDeadline(deadline: string): string {
  const d = new Date(deadline);
  const now = new Date();
  const diff = d.getTime() - now.getTime();

  if (diff < 0) return 'Overdue';
  if (diff < 3600000) return `${Math.round(diff / 60000)} min left`;
  if (diff < 86400000) return `${Math.round(diff / 3600000)} hours left`;
  return `${Math.round(diff / 86400000)} days left`;
}

/**
 * Check if deadline has passed
 */
export function isDeadlinePassed(deadline: string): boolean {
  return new Date(deadline).getTime() < Date.now();
}

/**
 * Get allowed status transitions
 */
export function getAllowedTransitions(current: ContentStatus): ContentStatus[] {
  switch (current) {
    case 'draft': return ['proposed', 'archived'];
    case 'proposed': return ['approved', 'draft']; // approved or back to draft
    case 'approved': return ['edit_proposed', 'archived'];
    case 'edit_proposed': return ['approved', 'draft']; // approve edit or revert
    case 'archived': return ['draft']; // can restore
    default: return [];
  }
}
