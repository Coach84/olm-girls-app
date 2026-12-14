import { create } from 'zustand';
import { dbFetchAll, dbInsert, dbDelete } from '../lib/db';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  target_group: 'all' | 'position' | 'individual';
  target_positions?: string[];
  target_player_ids?: string[];
  start_date: string;
  end_date: string;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export interface TrainingLog {
  id: string;
  player_id: string;
  player_name: string;
  challenge_id?: string;
  activity: string;
  duration_minutes: number;
  notes?: string;
  date: string;
  created_at: string;
}

interface ChallengeState {
  challenges: Challenge[];
  logs: TrainingLog[];
  loading: boolean;
  fetchChallenges: () => Promise<void>;
  createChallenge: (c: Omit<Challenge, 'id' | 'created_at'>) => Promise<void>;
  deleteChallenge: (id: string) => Promise<void>;
  logTraining: (log: Omit<TrainingLog, 'id' | 'created_at'>) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
  getLogsForPlayer: (playerId: string) => TrainingLog[];
  getLeaderboard: (month?: string) => { player_name: string; player_id: string; total_minutes: number; total_sessions: number }[];
  getActiveChallenge: () => Challenge | undefined;
}

export const useChallengeStore = create<ChallengeState>()((set, get) => ({
  challenges: [],
  logs: [],
  loading: false,

  fetchChallenges: async () => {
    set({ loading: true });
    const [challenges, logs] = await Promise.all([
      dbFetchAll<Challenge>('challenges'),
      dbFetchAll<TrainingLog>('training_logs'),
    ]);
    set({ challenges, logs, loading: false });
  },

  createChallenge: async (c) => {
    const local = { ...c, id: crypto.randomUUID(), created_at: new Date().toISOString() };
    const saved = await dbInsert<Challenge>('challenges', local);
    set((s) => ({ challenges: [...s.challenges, saved || local] }));
  },

  deleteChallenge: async (id) => {
    await dbDelete('challenges', id);
    set((s) => ({ challenges: s.challenges.filter((c) => c.id !== id) }));
  },

  logTraining: async (log) => {
    const local = { ...log, id: crypto.randomUUID(), created_at: new Date().toISOString() };
    const saved = await dbInsert<TrainingLog>('training_logs', local);
    set((s) => ({ logs: [saved || local, ...s.logs] }));
  },

  deleteLog: async (id) => {
    await dbDelete('training_logs', id);
    set((s) => ({ logs: s.logs.filter((l) => l.id !== id) }));
  },

  getLogsForPlayer: (playerId) => get().logs.filter((l) => l.player_id === playerId),

  getLeaderboard: (month) => {
    const logs = month ? get().logs.filter((l) => l.date.startsWith(month)) : get().logs;
    const map = new Map<string, { player_name: string; player_id: string; total_minutes: number; total_sessions: number }>();
    for (const log of logs) {
      const e = map.get(log.player_id) || { player_name: log.player_name, player_id: log.player_id, total_minutes: 0, total_sessions: 0 };
      e.total_minutes += log.duration_minutes;
      e.total_sessions += 1;
      map.set(log.player_id, e);
    }
    return Array.from(map.values()).sort((a, b) => b.total_minutes - a.total_minutes);
  },

  getActiveChallenge: () => {
    const now = new Date().toISOString();
    return get().challenges.find((c) => c.start_date <= now && c.end_date >= now);
  },
}));
