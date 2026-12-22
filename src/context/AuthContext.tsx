import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: 'coordinator' | 'admin' | 'faculty' | 'student';
  department: string;
  division?: string;
  linkedTeacherName?: string;
}

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  resendConfirmation: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signInDemo: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USER_KEY = 'classrescue_demo_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      const savedDemo = localStorage.getItem(DEMO_USER_KEY);
      if (savedDemo) {
        const parsed = JSON.parse(savedDemo);
        setUser(parsed.user);
        setProfile(parsed.profile);
      }
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email || '');
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchProfile(session.user.id, session.user.email || '');
      } else {
        setProfile(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId: string, email: string) {
    if (!supabase) return;
    const [{ data }, { data: teacherData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('teachers').select('name').eq('user_id', userId).maybeSingle(),
    ]);
    if (data) {
      setProfile({ ...data, linkedTeacherName: teacherData?.name });
    } else {
      setProfile({
        id: userId,
        full_name: email.split('@')[0],
        email,
        role: 'coordinator',
        department: 'Computer Science & Engineering',
        linkedTeacherName: teacherData?.name,
      });
    }
  }

  async function signIn(email: string, password: string) {
    if (!supabase) {
      signInDemo();
      return { error: null };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? error.message : null };
  }

  async function signUp(email: string, password: string, fullName: string) {
    if (!supabase) {
      signInDemo();
      return { error: null, needsEmailConfirmation: false };
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    if (!error && data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        email,
        role: 'coordinator',
        department: 'Computer Science & Engineering',
      });
    }
    return {
      error: error ? error.message : null,
      needsEmailConfirmation: Boolean(!error && data.user && !data.session),
    };
  }

  async function resendConfirmation(email: string) {
    if (!supabase) {
      return { error: 'Email confirmation requires Supabase configuration.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });
    return { error: error ? error.message : null };
  }

  async function signOut() {
    if (!supabase) {
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
      setProfile(null);
      return;
    }
    await supabase.auth.signOut();
  }

  async function resetPassword(email: string) {
    if (!supabase) {
      return { error: 'Password reset requires Supabase configuration.' };
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    return { error: error ? error.message : null };
  }

  function signInDemo() {
    const demoUser = { id: 'demo-coordinator-01', email: 'coordinator@classrescue.edu' } as User;
    const demoProfile: Profile = {
      id: 'demo-coordinator-01',
      full_name: 'Dr. A. Sharma',
      email: 'coordinator@classrescue.edu',
      role: 'coordinator',
      department: 'Computer Science & Engineering',
    };
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify({ user: demoUser, profile: demoProfile }));
    setUser(demoUser);
    setProfile(demoProfile);
    setIsDemoMode(true);
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, isDemoMode, signIn, signUp, resendConfirmation, signOut, resetPassword, signInDemo }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
