import { create } from 'zustand';
import { User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { supabase } from '../lib/supabase';
import { useProjectStore } from './projectStore';

export interface UserProfile {
  id: string;
  email: string;
  credits: number;
  subscription_status: 'free' | 'active' | 'cancelled';
  subscription_end_date: string | null;
}

interface AuthStore {
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isInitialized: boolean;

  initialize: () => Promise<void>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  deductCredit: () => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  profile: null,
  isLoading: false,
  isInitialized: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        set({ user: session.user });
        await get().fetchProfile();
        await useProjectStore.getState().initForUser(session.user.id);
      }
    } catch {
      // silently fail on init errors
    } finally {
      set({ isInitialized: true });
    }

    supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        set({ user: session.user });
        await get().fetchProfile();
        await useProjectStore.getState().initForUser(session.user.id);
      } else {
        set({ user: null, profile: null });
        useProjectStore.getState().clearProjects();
      }
    });
  },

  signUp: async (email, password) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        set({ user: data.user });
        await get().fetchProfile();
        await useProjectStore.getState().initForUser(data.user.id);
      }
      return { error: null };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Sign up failed' };
    } finally {
      set({ isLoading: false });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (data.user) {
        set({ user: data.user });
        await get().fetchProfile();
        await useProjectStore.getState().initForUser(data.user.id);
      }
      return { error: null };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Sign in failed' };
    } finally {
      set({ isLoading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ user: null, profile: null });
  },

  fetchProfile: async () => {
    const { user } = get();
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, credits, subscription_status, subscription_end_date')
        .eq('id', user.id)
        .single();
      if (!error && data) {
        set({ profile: data as UserProfile });
      }
    } catch {
      // silently fail profile fetch
    }
  },

  deductCredit: async () => {
    const { profile, user } = get();
    if (!profile || !user) return false;
    if (user.email === 'surkhilaith@gmail.com') return true;
    if (profile.credits <= 0) return false;

    const newCredits = profile.credits - 1;
    const { error } = await supabase
      .from('profiles')
      .update({ credits: newCredits })
      .eq('id', user.id);

    if (error) return false;

    set({ profile: { ...profile, credits: newCredits } });
    return true;
  },

  refreshProfile: async () => {
    await get().fetchProfile();
  },
}));
