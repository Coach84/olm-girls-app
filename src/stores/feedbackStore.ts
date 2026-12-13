import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Feedback, UserRole } from '../types';
import { moderateContent } from '../services/moderation';

interface FeedbackState {
  feedback: Feedback[];
  submitFeedback: (input: {
    target_type: Feedback['target_type'];
    target_id?: string;
    user_id: string;
    user_name: string;
    user_role: UserRole;
    content: string;
    rating?: number;
  }) => Promise<{ success: boolean; error?: string }>;
  getFeedbackFor: (targetType: string, targetId?: string) => Feedback[];
  approveFeedback: (id: string) => void;
  rejectFeedback: (id: string, reason: string) => void;
  deleteFeedback: (id: string) => void;
}

export const useFeedbackStore = create<FeedbackState>()(
  persist(
    (set, get) => ({
      feedback: [],

      submitFeedback: async (input) => {
        // Moderate content before saving
        const modResult = await moderateContent(input.content);
        if (!modResult.approved) {
          return { success: false, error: modResult.reason || 'Content blocked by moderation.' };
        }

        const newFeedback: Feedback = {
          id: crypto.randomUUID(),
          target_type: input.target_type,
          target_id: input.target_id,
          user_id: input.user_id,
          user_name: input.user_name,
          user_role: input.user_role,
          content: input.content,
          rating: input.rating,
          moderation_status: 'approved', // auto-approved if passed moderation
          created_at: new Date().toISOString(),
        };

        set((state) => ({ feedback: [newFeedback, ...state.feedback] }));
        return { success: true };
      },

      getFeedbackFor: (targetType, targetId) =>
        get().feedback.filter(
          (f) =>
            f.target_type === targetType &&
            (targetId ? f.target_id === targetId : !f.target_id) &&
            f.moderation_status === 'approved'
        ),

      approveFeedback: (id) => {
        set((state) => ({
          feedback: state.feedback.map((f) =>
            f.id === id ? { ...f, moderation_status: 'approved' as const } : f
          ),
        }));
      },

      rejectFeedback: (id, reason) => {
        set((state) => ({
          feedback: state.feedback.map((f) =>
            f.id === id ? { ...f, moderation_status: 'rejected' as const, moderation_reason: reason } : f
          ),
        }));
      },

      deleteFeedback: (id) => {
        set((state) => ({ feedback: state.feedback.filter((f) => f.id !== id) }));
      },
    }),
    { name: 'olm-feedback' }
  )
);
