import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { reportDevice, type DeviceAnswer } from '../lib/devices';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True after an admin suspended the account while it was signed in here. */
  suspended: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, fullName?: string, phone?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  /** Reports this device, and signs out if the account has been suspended. */
  reportPresence: (watching: boolean | null) => Promise<DeviceAnswer>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (mounted) {
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signUp = async (email: string, password: string, fullName?: string, phone?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    if (!error && data.user) {
      await supabase.from('profiles').insert({
        user_id: data.user.id,
        full_name: fullName,
        phone: phone || null,
        subscription_status: 'inactive',
      });
    }

    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
  };

  const reportPresence = useCallback(async (watching: boolean | null) => {
    const answer = await reportDevice(watching);
    if (answer !== 'suspended') return answer;
    setSuspended(true);
    // Suspending already ended the session on the server. auth-js then reports an
    // error and keeps the local copy; the refused refresh makes it drop that too.
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) await supabase.auth.refreshSession();
    return answer;
  }, []);

  useEffect(() => {
    if (!userId) return;
    setSuspended(false);
    reportPresence(null);
  }, [userId, reportPresence]);

  return (
    <AuthContext.Provider value={{ user, session, loading, suspended, signIn, signUp, signOut, reportPresence }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
