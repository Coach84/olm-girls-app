import { create } from 'zustand';
import { persist } from 'zustand/middleware';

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
  createChallenge: (c: Omit<Challenge, 'id' | 'created_at'>) => void;
  deleteChallenge: (id: string) => void;
  logTraining: (log: Omit<TrainingLog, 'id' | 'created_at'>) => void;
  deleteLog: (id: string) => void;
  getLogsForPlayer: (playerId: string) => TrainingLog[];
  getLogsForChallenge: (challengeId: string) => TrainingLog[];
  getLeaderboard: (month?: string) => { player_name: string; player_id: string; total_minutes: number; total_sessions: number }[];
  getActiveChallenge: () => Challenge | undefined;
}

export const useChallengeStore = create<ChallengeState>()(
  persist(
    (set, get) => ({
      challenges: [],
      logs: [],

      createChallenge: (c) => {
        set((state) => ({
          challenges: [...state.challenges, { ...c, id: crypto.randomUUID(), created_at: new Date().toISOString() }],
        }));
      },

      deleteChallenge: (id) => set((state) => ({ challenges: state.challenges.filter((c) => c.id !== id) })),

      logTraining: (log) => {
        set((state) => ({
          logs: [{ ...log, id: crypto.randomUUID(), created_at: new Date().toISOString() }, ...state.logs],
        }));
      },

      deleteLog: (id) => set((state) => ({ logs: state.logs.filter((l) => l.id !== id) })),

      getLogsForPlayer: (playerId) => get().logs.filter((l) => l.player_id === playerId),

      getLogsForChallenge: (challengeId) => get().logs.filter((l) => l.challenge_id === challengeId),

      getLeaderboard: (month) => {
        const logs = month
          ? get().logs.filter((l) => l.date.startsWith(month))
          : get().logs;

        const map = new Map<string, { player_name: string; player_id: string; total_minutes: number; total_sessions: number }>();
        for (const log of logs) {
          const existing = map.get(log.player_id) || { player_name: log.player_name, player_id: log.player_id, total_minutes: 0, total_sessions: 0 };
          existing.total_minutes += log.duration_minutes;
          existing.total_sessions += 1;
          map.set(log.player_id, existing);
        }
        return Array.from(map.values()).sort((a, b) => b.total_minutes - a.total_minutes);
      },

      getActiveChallenge: () => {
        const now = new Date().toISOString();
        return get().challenges.find((c) => c.start_date <= now && c.end_date >= now);
      },
    }),
    { name: 'olm-challenges' }
  )
);
