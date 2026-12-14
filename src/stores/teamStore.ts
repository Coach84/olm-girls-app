import { create } from 'zustand';
import { dbFetchAll, dbInsert, dbUpdate, dbDelete } from '../lib/db';
import type { Position } from '../types';

export interface PlayerProfile {
  id: string;
  name: string;
  position1: Position | '';
  position2: Position | '';
  position3: Position | '';
  is_registered: boolean;
  user_id?: string;
  notes: string;
}

export type ScenarioCategory = 'defensive' | 'offensive';

export interface FormationScenario {
  id: string;
  name: string;
  category: ScenarioCategory;
  description: string;
  player_positions: Record<string, { x: number; y: number }>;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

export const SUGGESTED_SCENARIOS: { name: string; category: ScenarioCategory; description: string }[] = [
  { name: 'Goal Kick', category: 'offensive', description: 'Positions when we have a goal kick' },
  { name: 'Playing Out from Back', category: 'offensive', description: 'Building from goalkeeper distribution' },
  { name: 'Possession in Opp Half', category: 'offensive', description: 'Shape when we have the ball in the opposition half' },
  { name: 'Throw-In Attacking Half', category: 'offensive', description: 'Positions for throw-ins in the attacking half' },
  { name: 'Corner Kick', category: 'offensive', description: 'Positions for our corner kicks' },
  { name: 'Free Kick (Wide)', category: 'offensive', description: 'Positions for free kicks in wide areas' },
  { name: 'Opp Goal Kick', category: 'defensive', description: 'Press/shape when opponent has a goal kick' },
  { name: 'Mid Block', category: 'defensive', description: 'Defensive shape sitting in the middle third' },
  { name: 'Low Block', category: 'defensive', description: 'Compact defending in our own third' },
  { name: 'Opp Throw-In Our Half', category: 'defensive', description: 'Shape for opposition throw-ins in our half' },
  { name: 'Defending Corners', category: 'defensive', description: 'Positions defending corner kicks' },
  { name: 'High Press', category: 'defensive', description: 'Pressing high up the pitch' },
];

interface TeamState {
  players: PlayerProfile[];
  scenarios: FormationScenario[];
  loading: boolean;
  fetchTeam: () => Promise<void>;
  addPlayer: (player: Omit<PlayerProfile, 'id'>) => Promise<void>;
  updatePlayer: (id: string, updates: Partial<PlayerProfile>) => Promise<void>;
  removePlayer: (id: string) => Promise<void>;
  getPlayersForPosition: (position: Position) => PlayerProfile[];
  addScenario: (scenario: Omit<FormationScenario, 'id' | 'created_at' | 'player_positions'>) => Promise<FormationScenario>;
  updateScenario: (id: string, updates: Partial<FormationScenario>) => Promise<void>;
  deleteScenario: (id: string) => Promise<void>;
  updateScenarioPlayerPosition: (scenarioId: string, positionKey: string, x: number, y: number) => Promise<void>;
}

export const useTeamStore = create<TeamState>()((set, get) => ({
  players: [],
  scenarios: [],
  loading: false,

  fetchTeam: async () => {
    set({ loading: true });
    const [players, scenarios] = await Promise.all([
      dbFetchAll<PlayerProfile>('team_players'),
      dbFetchAll<FormationScenario>('formation_scenarios'),
    ]);
    set({ players, scenarios, loading: false });
  },

  addPlayer: async (player) => {
    const local = { ...player, id: crypto.randomUUID() };
    const saved = await dbInsert<PlayerProfile>('team_players', local);
    set((s) => ({ players: [...s.players, saved || local] }));
  },

  updatePlayer: async (id, updates) => {
    await dbUpdate('team_players', id, updates);
    set((s) => ({ players: s.players.map((p) => p.id === id ? { ...p, ...updates } : p) }));
  },

  removePlayer: async (id) => {
    await dbDelete('team_players', id);
    set((s) => ({ players: s.players.filter((p) => p.id !== id) }));
  },

  getPlayersForPosition: (position) =>
    get().players.filter((p) => p.position1 === position || p.position2 === position || p.position3 === position),

  addScenario: async (scenario) => {
    const local: FormationScenario = { ...scenario, id: crypto.randomUUID(), player_positions: {}, created_at: new Date().toISOString() };
    const saved = await dbInsert<FormationScenario>("formation_scenarios", local as unknown as Record<string, unknown>);
    const result = saved || local;
    set((s) => ({ scenarios: [...s.scenarios, result] }));
    return result;
  },

  updateScenario: async (id, updates) => {
    await dbUpdate('formation_scenarios', id, updates);
    set((s) => ({ scenarios: s.scenarios.map((sc) => sc.id === id ? { ...sc, ...updates } : sc) }));
  },

  deleteScenario: async (id) => {
    await dbDelete('formation_scenarios', id);
    set((s) => ({ scenarios: s.scenarios.filter((sc) => sc.id !== id) }));
  },

  updateScenarioPlayerPosition: async (scenarioId, positionKey, x, y) => {
    const scenario = get().scenarios.find((s) => s.id === scenarioId);
    if (!scenario) return;
    const newPositions = { ...scenario.player_positions, [positionKey]: { x, y } };
    await dbUpdate('formation_scenarios', scenarioId, { player_positions: newPositions });
    set((s) => ({ scenarios: s.scenarios.map((sc) => sc.id === scenarioId ? { ...sc, player_positions: newPositions } : sc) }));
  },
}));
