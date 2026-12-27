import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api, AuthUser, onUnauthorized } from '../services/api';

interface AuthContextValue {
  user: AuthUser | null;
  /** True until a session check has completed (or been skipped as unnecessary). */
  loading: boolean;
  /** Runs the session check if it hasn't run yet. Safe to call repeatedly. */
  ensureSession: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

// Non-sensitive hint that this browser has signed in before. The session itself
// stays in the HttpOnly cookie; the hint only avoids a guaranteed-401 request
// for anonymous visitors on the public website.
const SESSION_HINT_KEY = 'accessiq.hasSession';
const PUBLIC_PATHS = new Set(['/', '/platform', '/standards', '/contact', '/accessibility']);
// The workspace runs on sample data and needs no session
const isPublicPath = (p: string) => PUBLIC_PATHS.has(p) || p === '/app' || p.startsWith('/app/');

const readHint = () => {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
};
const writeHint = (on: boolean) => {
  try {
    if (on) localStorage.setItem(SESSION_HINT_KEY, '1');
    else localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    /* storage unavailable — the hint is optional */
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<'idle' | 'checking' | 'done'>('idle');
  const started = useRef(false);
  const mounted = useRef(true);

  const ensureSession = useCallback(() => {
    if (started.current) return;
    started.current = true;
    setStatus('checking');
    api
      .fetchMe()
      .then((res) => {
        if (!mounted.current) return;
        setUser(res.authenticated ? res.user : null);
        writeHint(res.authenticated);
      })
      .catch(() => {
        if (!mounted.current) return;
        setUser(null);
        writeHint(false);
      })
      .finally(() => mounted.current && setStatus('done'));
  }, []);

  useEffect(() => {
    mounted.current = true;
    if (readHint() || !isPublicPath(window.location.pathname)) ensureSession();

    const unsubscribe = onUnauthorized(() => {
      setUser(null);
      writeHint(false);
    });
    return () => {
      mounted.current = false;
      unsubscribe();
    };
  }, [ensureSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    started.current = true;
    setUser(res.user);
    setStatus('done');
    writeHint(true);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      writeHint(false);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading: status !== 'done', ensureSession, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
