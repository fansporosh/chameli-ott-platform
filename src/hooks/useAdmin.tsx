import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';

type LoginResult = 'ok' | 'invalid' | 'not_admin' | 'error';

interface AdminContextType {
  isAdmin: boolean;
  loading: boolean;
  email: string | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType | null>(null);

// This only decides what the UI shows. The database enforces the same check on
// every write through its row level security policies.
export function AdminProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading, signOut } = useAuth();
  const userId = user?.id ?? null;
  const [checked, setChecked] = useState<{ userId: string; isAdmin: boolean } | null>(null);

  useEffect(() => {
    if (!userId) {
      setChecked(null);
      return;
    }
    let active = true;
    supabase.rpc('is_admin').then(({ data, error }) => {
      if (active) setChecked({ userId, isAdmin: !error && data === true });
    });
    return () => { active = false; };
  }, [userId]);

  const current = userId && checked?.userId === userId ? checked : null;

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const { data: auth, error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) return authError.code === 'invalid_credentials' ? 'invalid' : 'error';

    const { data, error } = await supabase.rpc('is_admin');
    if (error || data !== true) {
      await supabase.auth.signOut({ scope: 'local' });
      return error ? 'error' : 'not_admin';
    }
    setChecked({ userId: auth.user.id, isAdmin: true });
    return 'ok';
  };

  return (
    <AdminContext.Provider
      value={{
        isAdmin: !!current?.isAdmin,
        loading: authLoading || (!!userId && !current),
        email: user?.email ?? null,
        login,
        logout: signOut,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
