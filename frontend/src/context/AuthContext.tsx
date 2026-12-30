import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AUTH_EXPIRED_EVENT,
  clearStoredToken,
  getStoredToken,
} from '@/lib/apiClient';
import { isJwtExpired } from '@/lib/jwt';
import { authService, type ResolvedSession } from '@/services/authService';
import type { LoginPayload, UserProfile, UserRole } from '@/types/api';

interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  token: string | null;
  role: UserRole | null;
  user: UserProfile | null;
  sessionExpiredNotice: boolean;
}

interface AuthContextValue extends AuthState {
  login: (payload: LoginPayload) => Promise<ResolvedSession>;
  logout: () => void;
  dismissSessionExpiredNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>(() => ({
    isLoading: Boolean(getStoredToken()),
    isAuthenticated: false,
    token: getStoredToken(),
    role: null,
    user: null,
    sessionExpiredNotice: false,
  }));

  const logout = useCallback(() => {
    const currentToken = getStoredToken();
    clearStoredToken();
    queryClient.clear();
    if (currentToken && !isJwtExpired(currentToken)) {
      void authService.logout(currentToken);
    }
    setState({
      isLoading: false,
      isAuthenticated: false,
      token: null,
      role: null,
      user: null,
      sessionExpiredNotice: false,
    });
  }, [queryClient]);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setState((prev) => ({ ...prev, isLoading: false }));
      return;
    }

    if (isJwtExpired(token)) {
      clearStoredToken();
      setState({
        isLoading: false,
        isAuthenticated: false,
        token: null,
        role: null,
        user: null,
        sessionExpiredNotice: true,
      });
      return;
    }

    let cancelled = false;
    authService
      .resolveSession(token)
      .then((session) => {
        if (cancelled) return;
        setState({
          isLoading: false,
          isAuthenticated: true,
          token: session.token,
          role: session.role,
          user: session.profile,
          sessionExpiredNotice: false,
        });
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredToken();
        setState({
          isLoading: false,
          isAuthenticated: false,
          token: null,
          role: null,
          user: null,
          sessionExpiredNotice: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleExpired = () => {
      clearStoredToken();
      queryClient.clear();
      setState({
        isLoading: false,
        isAuthenticated: false,
        token: null,
        role: null,
        user: null,
        sessionExpiredNotice: true,
      });
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleExpired);
  }, [queryClient]);

  const login = useCallback(async (payload: LoginPayload): Promise<ResolvedSession> => {
    const session = await authService.login(payload);
    queryClient.clear();
    setState({
      isLoading: false,
      isAuthenticated: true,
      token: session.token,
      role: session.role,
      user: session.profile,
      sessionExpiredNotice: false,
    });
    return session;
  }, [queryClient]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setState((prev) => ({ ...prev, sessionExpiredNotice: false }));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login,
      logout,
      dismissSessionExpiredNotice,
    }),
    [state, login, logout, dismissSessionExpiredNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
