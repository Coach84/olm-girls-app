import { create } from 'zustand';
import { persist } from 'zustand/middleware';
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
  playerPositions: Record<string, { x: number; y: number }>;
  created_by: string;
  created_by_name: string;
  created_at: string;
}

// Suggested scenarios coaches can quickly add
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
  addPlayer: (player: Omit<PlayerProfile, 'id'>) => void;
  updatePlayer: (id: string, updates: Partial<PlayerProfile>) => void;
  removePlayer: (id: string) => void;
  getPlayersForPosition: (position: Position) => PlayerProfile[];
  addScenario: (scenario: Omit<FormationScenario, 'id' | 'created_at' | 'playerPositions'>) => FormationScenario;
  updateScenario: (id: string, updates: Partial<FormationScenario>) => void;
  deleteScenario: (id: string) => void;
  updateScenarioPlayerPosition: (scenarioId: string, positionKey: string, x: number, y: number) => void;
}

export const useTeamStore = create<TeamState>()(
  persist(
    (set, get) => ({
      players: [],
      scenarios: [],

      addPlayer: (player) => {
        set((state) => ({
          players: [...state.players, { ...player, id: crypto.randomUUID() }],
        }));
      },

      updatePlayer: (id, updates) => {
        set((state) => ({
          players: state.players.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        }));
      },

      removePlayer: (id) => {
        set((state) => ({
          players: state.players.filter((p) => p.id !== id),
        }));
      },

      getPlayersForPosition: (position) => {
        return get().players.filter(
          (p) => p.position1 === position || p.position2 === position || p.position3 === position
        );
      },

      addScenario: (scenario) => {
        const newScenario: FormationScenario = {
          ...scenario,
          id: crypto.randomUUID(),
          playerPositions: {},
          created_at: new Date().toISOString(),
        };
        set((state) => ({ scenarios: [...state.scenarios, newScenario] }));
        return newScenario;
      },

      updateScenario: (id, updates) => {
        set((state) => ({
          scenarios: state.scenarios.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        }));
      },

      deleteScenario: (id) => {
        set((state) => ({
          scenarios: state.scenarios.filter((s) => s.id !== id),
        }));
      },

      updateScenarioPlayerPosition: (scenarioId, positionKey, x, y) => {
        set((state) => ({
          scenarios: state.scenarios.map((s) =>
            s.id === scenarioId
              ? { ...s, playerPositions: { ...s.playerPositions, [positionKey]: { x, y } } }
              : s
          ),
        }));
      },
    }),
    { name: 'olm-team-v2' } // new key to avoid loading stale defaults
  )
);
