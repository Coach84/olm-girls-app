import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase, isDemoMode } from '../lib/supabase';
import type { Profile, UserRole } from '../types';

interface AuthState {
  user: Profile | null;
  loading: boolean;
  error: string | null;
  signUp: (email: string, password: string, name: string, role: UserRole) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  checkSession: () => Promise<void>;
  clearError: () => void;
}

const DEMO_USERS: Record<string, Profile> = {
  'coach': {
    id: 'demo-coach-001',
    user_id: 'demo-auth-001',
    name: 'Mark (Demo Coach)',
    role: 'coach',
    approved: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  'player': {
    id: 'demo-player-001',
    user_id: 'demo-auth-002',
    name: 'Sophie (Demo Player)',
    role: 'player',
    approved: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  'parent': {
    id: 'demo-parent-001',
    user_id: 'demo-auth-003',
    name: 'Demo Parent',
    role: 'parent',
    approved: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      loading: false,
      error: null,

      signUp: async (email, password, name, role) => {
        set({ loading: true, error: null });

        if (isDemoMode) {
          set({
            loading: false,
            error: 'Demo mode: Registration simulated. Use demo@olm.com / demo to sign in as a coach.',
          });
          return;
        }

        try {
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password,
          });

          if (authError) throw authError;
          if (!authData.user) throw new Error('Sign up failed');

          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .insert({
              user_id: authData.user.id,
              name,
              role,
              approved: false,
            })
            .select()
            .single();

          if (profileError) throw profileError;

          set({ user: profile, loading: false });
        } catch (error) {
          set({ error: (error as Error).message, loading: false });
        }
      },

      signIn: async (email, password) => {
        set({ loading: true, error: null });

        // Demo mode logins
        if (isDemoMode || (email === 'demo@olm.com' && password === 'demo')) {
          if (email === 'demo@olm.com' || email === 'coach@demo.com') {
            set({ user: DEMO_USERS.coach, loading: false });
            return;
          }
          if (email === 'player@demo.com') {
            set({ user: DEMO_USERS.player, loading: false });
            return;
          }
          if (email === 'parent@demo.com') {
            set({ user: DEMO_USERS.parent, loading: false });
            return;
          }
          // Any email in demo mode -> coach
          set({ user: { ...DEMO_USERS.coach, name: email.split('@')[0] }, loading: false });
          return;
        }

        try {
          const { data: authData, error: authError } =
            await supabase.auth.signInWithPassword({ email, password });

          if (authError) throw authError;
          if (!authData.user) throw new Error('Sign in failed');

          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', authData.user.id)
            .single();

          if (profileError) throw profileError;

          if (!profile.approved) {
            await supabase.auth.signOut();
            throw new Error(
              'Your account is pending approval from a coach. Please check back later.'
            );
          }

          set({ user: profile, loading: false });
        } catch (error) {
          set({ error: (error as Error).message, loading: false });
        }
      },

      signOut: async () => {
        if (!isDemoMode) {
          await supabase.auth.signOut();
        }
        set({ user: null, loading: false, error: null });
      },

      checkSession: async () => {
        if (isDemoMode) {
          // In demo mode, keep any persisted user from localStorage
          set({ loading: false });
          return;
        }

        try {
          const { data: { session } } = await supabase.auth.getSession();

          if (!session?.user) {
            set({ user: null, loading: false });
            return;
          }

          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', session.user.id)
            .single();

          if (profile?.approved) {
            set({ user: profile, loading: false });
          } else {
            set({ user: null, loading: false });
          }
        } catch {
          set({ user: null, loading: false });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'olm-auth',
      partialize: (state) => ({ user: state.user }),
    }
  )
);
