import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isDemoMode } from '../lib/supabase';
import type { TrainingSession, SessionDrill, Drill } from '../types';

interface SessionWithDrills extends TrainingSession {
  session_drills: (SessionDrill & { drill?: Drill })[];
}

interface SessionState {
  sessions: SessionWithDrills[];
  loading: boolean;
  error: string | null;
  fetchSessions: () => Promise<void>;
  createSession: (
    session: Omit<TrainingSession, 'id' | 'created_at' | 'updated_at' | 'session_drills'>,
    drills: { drill_id: string; drill?: Drill; duration_override?: number; coach_lead_name?: string; notes?: string }[]
  ) => Promise<SessionWithDrills>;
  updateSession: (id: string, updates: Partial<TrainingSession>) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  addDrillToSession: (sessionId: string, drill: Drill, overrides?: Partial<SessionDrill>) => void;
  removeDrillFromSession: (sessionId: string, drillIndex: number) => void;
  reorderDrills: (sessionId: string, fromIndex: number, toIndex: number) => void;
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      sessions: [],
      loading: false,
      error: null,

      fetchSessions: async () => {
        set({ loading: true, error: null });

        if (isDemoMode) {
          set({ loading: false });
          return;
        }

        try {
          const { data, error } = await supabase
            .from('training_sessions')
            .select(`
              *,
              session_drills (
                *,
                drill:drills (*)
              )
            `)
            .order('created_at', { ascending: false });

          if (error) throw error;
          set({ sessions: (data as SessionWithDrills[]) || [], loading: false });
        } catch (error) {
          console.warn('Error fetching sessions:', error);
          set({ loading: false });
        }
      },

      createSession: async (session, drillEntries) => {
        if (isDemoMode) {
          const localSession: SessionWithDrills = {
            ...session,
            id: crypto.randomUUID(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            session_drills: drillEntries.map((d, i) => ({
              id: crypto.randomUUID(),
              session_id: '',
              drill_id: d.drill_id,
              drill: d.drill,
              order_index: i,
              duration_override: d.duration_override,
              coach_lead_name: d.coach_lead_name,
              notes: d.notes,

            })),
          };
          localSession.session_drills.forEach((sd) => (sd.session_id = localSession.id));
          set((state) => ({ sessions: [localSession, ...state.sessions] }));
          return localSession;
        }

        const { data: sessionData, error: sessionError } = await supabase
          .from('training_sessions')
          .insert(session)
          .select()
          .single();

        if (sessionError) throw sessionError;

        const sessionDrills = drillEntries.map((d, i) => ({
          session_id: sessionData.id,
          drill_id: d.drill_id,
          order_index: i,
          duration_override: d.duration_override,
          coach_lead_name: d.coach_lead_name,
          notes: d.notes,
        }));

        const { error: drillsError } = await supabase
          .from('session_drills')
          .insert(sessionDrills);

        if (drillsError) throw drillsError;

        // Re-fetch to get full data
        const { data: fullSession } = await supabase
          .from('training_sessions')
          .select(`*, session_drills (*, drill:drills (*))`)
          .eq('id', sessionData.id)
          .single();

        const result = (fullSession as SessionWithDrills) || { ...sessionData, session_drills: [] };
        set((state) => ({ sessions: [result, ...state.sessions] }));
        return result;
      },

      updateSession: async (id, updates) => {
        if (!isDemoMode) {
          const { error } = await supabase
            .from('training_sessions')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', id);
          if (error) throw error;
        }

        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === id ? { ...s, ...updates, updated_at: new Date().toISOString() } : s
          ),
        }));
      },

      deleteSession: async (id) => {
        if (!isDemoMode) {
          const { error } = await supabase.from('training_sessions').delete().eq('id', id);
          if (error) throw error;
        }
        set((state) => ({ sessions: state.sessions.filter((s) => s.id !== id) }));
      },

      addDrillToSession: (sessionId, drill, overrides) => {
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const newDrill: SessionDrill & { drill?: Drill } = {
              id: crypto.randomUUID(),
              session_id: sessionId,
              drill_id: drill.id,
              drill,
              order_index: s.session_drills.length,

              ...overrides,
            };
            return { ...s, session_drills: [...s.session_drills, newDrill] };
          }),
        }));
      },

      removeDrillFromSession: (sessionId, drillIndex) => {
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const updated = s.session_drills.filter((_, i) => i !== drillIndex);
            return { ...s, session_drills: updated.map((d, i) => ({ ...d, order_index: i })) };
          }),
        }));
      },

      reorderDrills: (sessionId, fromIndex, toIndex) => {
        set((state) => ({
          sessions: state.sessions.map((s) => {
            if (s.id !== sessionId) return s;
            const items = [...s.session_drills];
            const [moved] = items.splice(fromIndex, 1);
            items.splice(toIndex, 0, moved);
            return { ...s, session_drills: items.map((d, i) => ({ ...d, order_index: i })) };
          }),
        }));
      },
    }),
    {
      name: 'olm-sessions',
      partialize: (state) => ({ sessions: state.sessions }),
    }
  )
);
