import { createContext, useContext, useEffect, useState } from 'react';

import {
  loginAdmin,
  logoutAdmin,
  refreshAccessToken,
  getCurrentAdmin,
} from '../services/authService';
import { clearAccessToken } from '../api/tokenManager.jsx';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check existing session when application loads
  useEffect(() => {
    const handleAuthExpired = () => setUser(null);
    window.addEventListener('auth:expired', handleAuthExpired);

    const checkAuth = async () => {
      try {
        await refreshAccessToken();

        const response = await getCurrentAdmin();

        const admin =
          response.admin ||
          response.user ||
          response.data?.admin ||
          response.data?.user ||
          response.data ||
          response;

        setUser(admin);
      } catch (error) {
        clearAccessToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkAuth();

    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  // Login
  const login = async (credentials) => {
    try {
      await loginAdmin(credentials);

      const response = await getCurrentAdmin();

      const admin =
        response.admin ||
        response.user ||
        response.data?.admin ||
        response.data?.user ||
        response.data ||
        response;

      setUser(admin);

      return admin;
    } catch (error) {
      clearAccessToken();
      throw error;
    }
  };

  // Logout
  const logout = async () => {
    try {
      await logoutAdmin();
    } finally {
      setUser(null);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  return useContext(AuthContext);
};
