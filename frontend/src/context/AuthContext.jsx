import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { SESSION_EXPIRED_EVENT } from '../services/httpClient';
import { clearSession, decodeToken, loadSession, saveSession } from '../services/tokenStorage';

const AuthContext = createContext(null);

/**
 * Holds the logged-in user. Restores the session on refresh, and logs out
 * automatically when the token expires or the backend rejects it.
 */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => loadSession());
  const [sessionEnded, setSessionEnded] = useState(false);

  const startSession = useCallback((result) => {
    saveSession(result);
    setSession(result);
    setSessionEnded(false);
    return result.user;
  }, []);

  const login = useCallback(async (credentials) => startSession(await authService.login(credentials)), [startSession]);
  const register = useCallback(async (details) => startSession(await authService.register(details)), [startSession]);

  const logout = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  // The backend answered 401 on some request: the token is no longer valid.
  useEffect(() => {
    function onExpired() {
      logout();
      setSessionEnded(true);
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [logout]);

  // Log out at the moment the token expires, even if the user is idle.
  useEffect(() => {
    const exp = session ? decodeToken(session.token)?.exp : null;
    if (!exp) return undefined;
    const msLeft = exp * 1000 - Date.now();
    const timer = setTimeout(() => {
      logout();
      setSessionEnded(true);
    }, Math.max(msLeft, 0));
    return () => clearTimeout(timer);
  }, [session, logout]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      isAuthenticated: Boolean(session),
      isAdmin: session?.user?.role === 'ADMIN',
      sessionEnded,
      login,
      register,
      logout,
    }),
    [session, sessionEnded, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
