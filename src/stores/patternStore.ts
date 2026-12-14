import { create } from 'zustand';
import { dbFetchAll, dbInsert, dbUpdate, dbDelete } from '../lib/db';
import type { PatternOfPlay, PatternVote, PatternFrame } from '../types';

interface PatternState {
  patterns: PatternOfPlay[];
  votes: PatternVote[];
  loading: boolean;
  fetchPatterns: () => Promise<void>;
  createPattern: (pattern: Omit<PatternOfPlay, 'id' | 'created_at' | 'updated_at'>) => Promise<PatternOfPlay>;
  updatePattern: (id: string, updates: Partial<PatternOfPlay>) => Promise<void>;
  deletePattern: (id: string) => Promise<void>;
  updateFrames: (patternId: string, frames: PatternFrame[]) => Promise<void>;
  submitForVoting: (id: string, deadlineDays?: number) => Promise<void>;
  castVote: (patternId: string, userId: string, vote: PatternVote['vote'], comment?: string) => Promise<void>;
  getVotesForPattern: (patternId: string) => PatternVote[];
  getVoteResult: (patternId: string) => { approved: number; rejected: number; total: number; deadline?: string; passed: boolean };
}

export const usePatternStore = create<PatternState>()((set, get) => ({
  patterns: [],
  votes: [],
  loading: false,

  fetchPatterns: async () => {
    set({ loading: true });
    const [patterns, votes] = await Promise.all([
      dbFetchAll<PatternOfPlay>('patterns'),
      dbFetchAll<PatternVote>('pattern_votes'),
    ]);
    set({ patterns, votes, loading: false });
  },

  createPattern: async (pattern) => {
    const local: PatternOfPlay = { ...pattern, id: crypto.randomUUID(), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    const saved = await dbInsert<PatternOfPlay>("patterns", local as unknown as Record<string, unknown>);
    const result = saved || local;
    set((s) => ({ patterns: [result, ...s.patterns] }));
    return result;
  },

  updatePattern: async (id, updates) => {
    const updated = { ...updates, updated_at: new Date().toISOString() };
    await dbUpdate('patterns', id, updated);
    set((s) => ({ patterns: s.patterns.map((p) => p.id === id ? { ...p, ...updated } : p) }));
  },

  deletePattern: async (id) => {
    await dbDelete('patterns', id);
    set((s) => ({ patterns: s.patterns.filter((p) => p.id !== id), votes: s.votes.filter((v) => v.pattern_id !== id) }));
  },

  updateFrames: async (patternId, frames) => {
    await dbUpdate('patterns', patternId, { frames, updated_at: new Date().toISOString() });
    set((s) => ({ patterns: s.patterns.map((p) => p.id === patternId ? { ...p, frames, updated_at: new Date().toISOString() } : p) }));
  },

  submitForVoting: async (id, deadlineDays = 5) => {
    const deadline = new Date(); deadline.setDate(deadline.getDate() + deadlineDays);
    const updates = { status: 'voting' as const, vote_deadline: deadline.toISOString(), updated_at: new Date().toISOString() };
    await dbUpdate('patterns', id, updates);
    set((s) => ({ patterns: s.patterns.map((p) => p.id === id ? { ...p, ...updates } : p) }));
  },

  castVote: async (patternId, userId, vote, comment) => {
    const voteData = { pattern_id: patternId, user_id: userId, vote, comment, created_at: new Date().toISOString() };
    // Upsert: update if user already voted
    const existing = get().votes.find((v) => v.pattern_id === patternId && v.user_id === userId);
    if (existing) {
      await dbUpdate('pattern_votes', existing.id, { vote, comment, created_at: new Date().toISOString() });
      set((s) => ({ votes: s.votes.map((v) => v.id === existing.id ? { ...v, vote, comment } : v) }));
    } else {
      const saved = await dbInsert<PatternVote>('pattern_votes', { ...voteData, id: crypto.randomUUID() });
      set((s) => ({ votes: [...s.votes, saved || { ...voteData, id: crypto.randomUUID() }] }));
    }
  },

  getVotesForPattern: (patternId) => get().votes.filter((v) => v.pattern_id === patternId),

  getVoteResult: (patternId) => {
    const pattern = get().patterns.find((p) => p.id === patternId);
    const votes = get().votes.filter((v) => v.pattern_id === patternId);
    const approved = votes.filter((v) => v.vote === 'approve').length;
    const rejected = votes.filter((v) => v.vote === 'reject').length;
    return { approved, rejected, total: votes.length, deadline: pattern?.vote_deadline, passed: votes.length > 0 && approved > votes.length / 2 };
  },
}));
