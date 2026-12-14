import { create } from 'zustand';
import { dbFetchAll, dbUpdate } from '../lib/db';
import type { ContentApproval, ContentStatus, ApprovalHistoryEntry } from '../lib/lifecycle';
import { supabase, isDemoMode } from '../lib/supabase';

interface ApprovalState {
  approvals: ContentApproval[];
  loading: boolean;
  fetchApprovals: () => Promise<void>;
  getApproval: (contentType: string, contentId: string) => ContentApproval | undefined;
  createApproval: (approval: Omit<ContentApproval, 'id' | 'history'> & { history?: ApprovalHistoryEntry[] }) => Promise<ContentApproval>;
  updateStatus: (contentType: string, contentId: string, newStatus: ContentStatus, userName: string, comment?: string) => Promise<void>;
  addVote: (contentType: string, contentId: string, userId: string, vote: 'approve' | 'reject', userName: string, comment?: string) => Promise<void>;
  proposeEdit: (contentType: string, contentId: string, userName: string, editSummary: string) => Promise<void>;
  getPendingApprovals: () => ContentApproval[];
  getUrgentApprovals: () => ContentApproval[];
}

export const useApprovalStore = create<ApprovalState>()((set, get) => ({
  approvals: [],
  loading: false,

  fetchApprovals: async () => {
    set({ loading: true });
    const data = await dbFetchAll<ContentApproval>('approvals');
    set({ approvals: data, loading: false });
  },

  getApproval: (contentType, contentId) =>
    get().approvals.find((a) => a.content_type === contentType && a.content_id === contentId),

  createApproval: async (approval) => {
    const newApproval: ContentApproval = {
      ...approval,
      id: crypto.randomUUID(),
      history: approval.history || [{ timestamp: new Date().toISOString(), user_name: approval.proposed_by_name, action: 'created' }],
    };
    // Upsert to handle duplicates
    if (!isDemoMode) {
      const { data } = await supabase.from('approvals').upsert(newApproval, { onConflict: 'content_type,content_id' }).select().single();
      if (data) {
        set((s) => ({ approvals: [...s.approvals.filter((a) => !(a.content_type === newApproval.content_type && a.content_id === newApproval.content_id)), data] }));
        return data;
      }
    }
    set((s) => ({ approvals: [...s.approvals, newApproval] }));
    return newApproval;
  },

  updateStatus: async (contentType, contentId, newStatus, userName, comment) => {
    const approval = get().approvals.find((a) => a.content_type === contentType && a.content_id === contentId);
    if (!approval) return;
    const action = newStatus === 'approved' ? 'approved' as const : newStatus === 'proposed' ? 'proposed' as const : newStatus === 'archived' ? 'archived' as const : 'created' as const;
    const updates = {
      status: newStatus,
      history: [...approval.history, { timestamp: new Date().toISOString(), user_name: userName, action, comment }],
    };
    await dbUpdate('approvals', approval.id, updates);
    set((s) => ({ approvals: s.approvals.map((a) => a.id === approval.id ? { ...a, ...updates } : a) }));
  },

  addVote: async (contentType, contentId, userId, vote, userName, comment) => {
    const approval = get().approvals.find((a) => a.content_type === contentType && a.content_id === contentId);
    if (!approval) return;
    const approved = vote === 'approve' ? [...(approval.approved_by || []).filter((id) => id !== userId), userId] : (approval.approved_by || []).filter((id) => id !== userId);
    const rejected = vote === 'reject' ? [...(approval.rejected_by || []).filter((id) => id !== userId), userId] : (approval.rejected_by || []).filter((id) => id !== userId);
    const updates = {
      approved_by: approved, rejected_by: rejected,
      history: [...approval.history, { timestamp: new Date().toISOString(), user_name: userName, action: vote === 'approve' ? 'approved' as const : 'rejected' as const, comment }],
    };
    await dbUpdate('approvals', approval.id, updates);
    set((s) => ({ approvals: s.approvals.map((a) => a.id === approval.id ? { ...a, ...updates } : a) }));
  },

  proposeEdit: async (contentType, contentId, userName, editSummary) => {
    const approval = get().approvals.find((a) => a.content_type === contentType && a.content_id === contentId);
    if (!approval) return;
    const updates = {
      status: 'edit_proposed' as ContentStatus, edit_summary: editSummary, approved_by: [] as string[], rejected_by: [] as string[],
      history: [...approval.history, { timestamp: new Date().toISOString(), user_name: userName, action: 'edit_proposed' as const, comment: editSummary }],
    };
    await dbUpdate('approvals', approval.id, updates);
    set((s) => ({ approvals: s.approvals.map((a) => a.id === approval.id ? { ...a, ...updates } : a) }));
  },

  getPendingApprovals: () => get().approvals.filter((a) => a.status === 'proposed' || a.status === 'edit_proposed'),

  getUrgentApprovals: () => {
    const in24h = Date.now() + 24 * 60 * 60 * 1000;
    return get().approvals.filter((a) => (a.status === 'proposed' || a.status === 'edit_proposed') && a.deadline && new Date(a.deadline).getTime() <= in24h);
  },
}));
