import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setCsrfToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const checkSession = useCallback(async () => {
    setCheckingAuth(true);
    try {
      const res = await api.get('/admin/me');
      setAdmin(res.data?.admin || null);
    } catch {
      setAdmin(null);
    } finally {
      setCheckingAuth(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  const login = useCallback(async (email, password) => {
    const res = await api.post('/admin/login', { email, password });
    if (res.data?.csrfToken) {
      setCsrfToken(res.data.csrfToken);
    }
    setAdmin(res.data?.admin || null);
    return res.data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/admin/logout');
    } finally {
      setAdmin(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        checkingAuth,
        login,
        logout,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

