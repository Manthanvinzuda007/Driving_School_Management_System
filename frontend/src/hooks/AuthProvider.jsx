import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  fetchMe,
  login as apiLogin,
  logout as apiLogout,
  resetDemoData as apiResetDemoData,
} from '../api/authApi';
import { AuthContext } from './authContext';

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMe();
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const login = useCallback(
    async ({ identifier, password }) => {
      const data = await apiLogin({ identifier, password });
      setUser(data.user);
      queryClient.clear();
      return data.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await apiLogout();
    } finally {
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const resetDemo = useCallback(async () => {
    await apiResetDemoData();
    setUser(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(
    () => ({
      user,
      loading,
      login,
      logout,
      resetDemo,
      refreshSession: loadSession,
    }),
    [user, loading, login, logout, resetDemo, loadSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
