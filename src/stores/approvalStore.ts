import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ContentApproval, ContentStatus, ApprovalHistoryEntry } from '../lib/lifecycle';

interface ApprovalState {
  approvals: ContentApproval[];
  getApproval: (contentType: string, contentId: string) => ContentApproval | undefined;
  createApproval: (approval: Omit<ContentApproval, 'id' | 'history'> & { history?: ApprovalHistoryEntry[] }) => ContentApproval;
  updateStatus: (contentType: string, contentId: string, newStatus: ContentStatus, userName: string, comment?: string) => void;
  addVote: (contentType: string, contentId: string, userId: string, vote: 'approve' | 'reject', userName: string, comment?: string) => void;
  proposeEdit: (contentType: string, contentId: string, userName: string, editSummary: string) => void;
  getPendingApprovals: () => ContentApproval[];
  getUrgentApprovals: () => ContentApproval[]; // deadline within 24 hours
}

export const useApprovalStore = create<ApprovalState>()(
  persist(
    (set, get) => ({
      approvals: [],

      getApproval: (contentType, contentId) =>
        get().approvals.find((a) => a.content_type === contentType && a.content_id === contentId),

      createApproval: (approval) => {
        const newApproval: ContentApproval = {
          ...approval,
          id: crypto.randomUUID(),
          history: approval.history || [
            {
              timestamp: new Date().toISOString(),
              user_name: approval.proposed_by_name,
              action: 'created',
            },
          ],
        };
        set((state) => ({ approvals: [...state.approvals, newApproval] }));
        return newApproval;
      },

      updateStatus: (contentType, contentId, newStatus, userName, comment) => {
        set((state) => ({
          approvals: state.approvals.map((a) => {
            if (a.content_type !== contentType || a.content_id !== contentId) return a;
            const action = newStatus === 'approved' ? 'approved' as const
              : newStatus === 'proposed' ? 'proposed' as const
              : newStatus === 'archived' ? 'archived' as const
              : 'created' as const;
            return {
              ...a,
              status: newStatus,
              history: [
                ...a.history,
                { timestamp: new Date().toISOString(), user_name: userName, action, comment },
              ],
            };
          }),
        }));
      },

      addVote: (contentType, contentId, userId, vote, userName, comment) => {
        set((state) => ({
          approvals: state.approvals.map((a) => {
            if (a.content_type !== contentType || a.content_id !== contentId) return a;
            const approved = vote === 'approve'
              ? [...(a.approved_by || []).filter((id) => id !== userId), userId]
              : (a.approved_by || []).filter((id) => id !== userId);
            const rejected = vote === 'reject'
              ? [...(a.rejected_by || []).filter((id) => id !== userId), userId]
              : (a.rejected_by || []).filter((id) => id !== userId);
            return {
              ...a,
              approved_by: approved,
              rejected_by: rejected,
              history: [
                ...a.history,
                {
                  timestamp: new Date().toISOString(),
                  user_name: userName,
                  action: vote === 'approve' ? 'approved' as const : 'rejected' as const,
                  comment,
                },
              ],
            };
          }),
        }));
      },

      proposeEdit: (contentType, contentId, userName, editSummary) => {
        set((state) => ({
          approvals: state.approvals.map((a) => {
            if (a.content_type !== contentType || a.content_id !== contentId) return a;
            return {
              ...a,
              status: 'edit_proposed' as ContentStatus,
              edit_summary: editSummary,
              approved_by: [],
              rejected_by: [],
              history: [
                ...a.history,
                {
                  timestamp: new Date().toISOString(),
                  user_name: userName,
                  action: 'edit_proposed' as const,
                  comment: editSummary,
                },
              ],
            };
          }),
        }));
      },

      getPendingApprovals: () =>
        get().approvals.filter((a) => a.status === 'proposed' || a.status === 'edit_proposed'),

      getUrgentApprovals: () => {
        const now = Date.now();
        const in24h = now + 24 * 60 * 60 * 1000;
        return get().approvals.filter(
          (a) =>
            (a.status === 'proposed' || a.status === 'edit_proposed') &&
            a.deadline &&
            new Date(a.deadline).getTime() <= in24h
        );
      },
    }),
    { name: 'olm-approvals' }
  )
);
