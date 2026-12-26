import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

const ADMIN_EMAIL = 'fansporosh@gmail.com';
const ADMIN_PASSWORD = '@@porosh';
const STORAGE_KEY = 'chameli_admin_session';

interface AdminSession {
  email: string;
  loginAt: string;
}

interface AdminContextType {
  isAdmin: boolean;
  session: AdminSession | null;
  login: (email: string, password: string) => boolean;
  logout: () => void;
}

const AdminContext = createContext<AdminContextType | null>(null);

export function AdminProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s ? JSON.parse(s) : null;
    } catch {
      return null;
    }
  });

  const login = (email: string, password: string): boolean => {
    if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
      const s: AdminSession = { email, loginAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
      setSession(s);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
  };

  return (
    <AdminContext.Provider value={{ isAdmin: !!session, session, login, logout }}>
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
