import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PatternOfPlay, PatternVote, PatternFrame } from '../types';

interface PatternState {
  patterns: PatternOfPlay[];
  votes: PatternVote[];
  createPattern: (pattern: Omit<PatternOfPlay, 'id' | 'created_at' | 'updated_at'>) => PatternOfPlay;
  updatePattern: (id: string, updates: Partial<PatternOfPlay>) => void;
  deletePattern: (id: string) => void;
  updateFrames: (patternId: string, frames: PatternFrame[]) => void;
  submitForVoting: (id: string, deadlineDays?: number) => void;
  castVote: (patternId: string, userId: string, vote: PatternVote['vote'], comment?: string) => void;
  getVotesForPattern: (patternId: string) => PatternVote[];
  getVoteResult: (patternId: string) => { approved: number; rejected: number; total: number; deadline?: string; passed: boolean };
}

export const usePatternStore = create<PatternState>()(
  persist(
    (set, get) => ({
      patterns: [],
      votes: [],

      createPattern: (pattern) => {
        const newPattern: PatternOfPlay = {
          ...pattern,
          id: crypto.randomUUID(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        set((state) => ({ patterns: [...state.patterns, newPattern] }));
        return newPattern;
      },

      updatePattern: (id, updates) => {
        set((state) => ({
          patterns: state.patterns.map((p) =>
            p.id === id ? { ...p, ...updates, updated_at: new Date().toISOString() } : p
          ),
        }));
      },

      deletePattern: (id) => {
        set((state) => ({
          patterns: state.patterns.filter((p) => p.id !== id),
          votes: state.votes.filter((v) => v.pattern_id !== id),
        }));
      },

      updateFrames: (patternId, frames) => {
        set((state) => ({
          patterns: state.patterns.map((p) =>
            p.id === patternId ? { ...p, frames, updated_at: new Date().toISOString() } : p
          ),
        }));
      },

      submitForVoting: (id, deadlineDays = 5) => {
        const deadline = new Date();
        deadline.setDate(deadline.getDate() + deadlineDays);
        set((state) => ({
          patterns: state.patterns.map((p) =>
            p.id === id
              ? { ...p, status: 'voting' as const, vote_deadline: deadline.toISOString(), updated_at: new Date().toISOString() }
              : p
          ),
        }));
      },

      castVote: (patternId, userId, vote, comment) => {
        const existing = get().votes.find(
          (v) => v.pattern_id === patternId && v.user_id === userId
        );
        if (existing) {
          // Update existing vote
          set((state) => ({
            votes: state.votes.map((v) =>
              v.pattern_id === patternId && v.user_id === userId
                ? { ...v, vote, comment, created_at: new Date().toISOString() }
                : v
            ),
          }));
        } else {
          set((state) => ({
            votes: [
              ...state.votes,
              {
                id: crypto.randomUUID(),
                pattern_id: patternId,
                user_id: userId,
                vote,
                comment,
                created_at: new Date().toISOString(),
              },
            ],
          }));
        }
      },

      getVotesForPattern: (patternId) => {
        return get().votes.filter((v) => v.pattern_id === patternId);
      },

      getVoteResult: (patternId) => {
        const pattern = get().patterns.find((p) => p.id === patternId);
        const votes = get().votes.filter((v) => v.pattern_id === patternId);
        const approved = votes.filter((v) => v.vote === 'approve').length;
        const rejected = votes.filter((v) => v.vote === 'reject').length;
        const total = votes.length;
        const passed = total > 0 && approved > total / 2;
        return { approved, rejected, total, deadline: pattern?.vote_deadline, passed };
      },
    }),
    { name: 'olm-patterns' }
  )
);
