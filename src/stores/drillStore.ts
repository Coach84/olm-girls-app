import { create } from 'zustand';
import { supabase, isDemoMode } from '../lib/supabase';
import type { Drill, DrillCategory } from '../types';

interface DrillState {
  drills: Drill[];
  loading: boolean;
  error: string | null;
  fetchDrills: () => Promise<void>;
  createDrill: (drill: Omit<Drill, 'id' | 'created_at' | 'updated_at'>) => Promise<Drill>;
  updateDrill: (id: string, updates: Partial<Drill>) => Promise<void>;
  deleteDrill: (id: string) => Promise<void>;
  getDrillsByCategory: (category: DrillCategory) => Drill[];
  searchDrills: (query: string) => Drill[];
}

export const useDrillStore = create<DrillState>()((set, get) => ({
  drills: [],
  loading: false,
  error: null,

  fetchDrills: async () => {
    set({ loading: true, error: null });
    try {
      const { data, error } = await supabase
        .from('drills')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        // In demo mode, just use local state
        console.warn('Supabase unavailable, using local drills:', error.message);
        set({ loading: false });
        return;
      }
      set({ drills: data || [], loading: false });
    } catch (error) {
      console.warn('Supabase unavailable, using local drills');
      set({ loading: false });
    }
  },

  createDrill: async (drill) => {
    if (isDemoMode) {
      const localDrill = {
        ...drill,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as Drill;
      set((state) => ({ drills: [localDrill, ...state.drills] }));
      return localDrill;
    }

    try {
      const { data, error } = await supabase
        .from('drills')
        .insert(drill)
        .select()
        .single();

      if (error) throw error;
      set((state) => ({ drills: [data, ...state.drills] }));
      return data;
    } catch {
      const localDrill = {
        ...drill,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as Drill;
      set((state) => ({ drills: [localDrill, ...state.drills] }));
      return localDrill;
    }
  },

  updateDrill: async (id, updates) => {
    if (!isDemoMode) {
      const { error } = await supabase
        .from('drills')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) console.warn('Supabase update failed:', error);
    }
    set((state) => ({
      drills: state.drills.map((d) => (d.id === id ? { ...d, ...updates, updated_at: new Date().toISOString() } : d)),
    }));
  },

  deleteDrill: async (id) => {
    if (!isDemoMode) {
      const { error } = await supabase.from('drills').delete().eq('id', id);
      if (error) console.warn('Supabase delete failed:', error);
    }
    set((state) => ({ drills: state.drills.filter((d) => d.id !== id) }));
  },

  getDrillsByCategory: (category) => {
    return get().drills.filter((d) => d.category === category);
  },

  searchDrills: (query) => {
    const lower = query.toLowerCase();
    return get().drills.filter(
      (d) =>
        d.title.toLowerCase().includes(lower) ||
        d.description.toLowerCase().includes(lower) ||
        d.tags.some((t) => t.toLowerCase().includes(lower))
    );
  },
}));
