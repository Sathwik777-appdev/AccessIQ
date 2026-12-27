import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser } from '../services/api';
import { onUnauthorized } from '../services/api';
import { authConfigured, getAuth } from '../lib/supabase';

interface AuthContextValue {
  user: AuthUser | null;
  /** True until the stored Supabase session has been read. */
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  /** Creates an account. needsConfirmation is true when Supabase sent a confirmation email first. */
  signUp: (email: string, password: string) => Promise<{ needsConfirmation: boolean }>;
  logout: () => Promise<void>;
  /** Emails a link that opens /reset-password signed in, so a new password can be set. */
  requestPasswordReset: (email: string) => Promise<void>;
  /** Sets a new password for the signed-in account (also used after a reset link). */
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(authConfigured);

  useEffect(() => {
    if (!authConfigured) return;
    let alive = true;
    let unsubscribe = () => {};
    const toUser = (email?: string) => (email ? { email } : null);
    getAuth()
      .then(async (auth) => {
        // The session lives in localStorage, so this resolves without a network round trip
        const { data } = await auth.getSession();
        if (!alive) return;
        setUser(toUser(data.session?.user.email));
        const { data: sub } = auth.onAuthStateChange((_event, session) =>
          setUser(toUser(session?.user.email)),
        );
        unsubscribe = () => sub.subscription.unsubscribe();
      })
      .catch(() => alive && setUser(null))
      .finally(() => alive && setLoading(false));
    // The API rejected the token (revoked or expired beyond refresh): drop the local session
    const off = onUnauthorized(
      () => void getAuth().then((auth) => auth.signOut({ scope: 'local' })),
    );
    return () => {
      alive = false;
      unsubscribe();
      off();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { error } = await (await getAuth()).signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await (
      await getAuth()
    ).signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    if (error) throw new Error(error.message);
    return { needsConfirmation: !data.session };
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await (
      await getAuth()
    ).resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) throw new Error(error.message);
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await (await getAuth()).updateUser({ password });
    if (error) throw new Error(error.message);
  }, []);

  const logout = useCallback(async () => {
    if (authConfigured) await (await getAuth()).signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, signUp, logout, requestPasswordReset, updatePassword }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
