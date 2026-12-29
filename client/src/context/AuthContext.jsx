import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { loginApi, registerApi, getMeApi, logoutApi } from "../api/auth.js";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from "../api/client.js";

const AuthContext = createContext(null);

/**
 * Returns the default dashboard URL for a given user role.
 */
export function getDashboardPath(role) {
  if (role === "employer") return "/employer/dashboard";
  if (role === "admin") return "/admin/dashboard";
  return "/seeker/dashboard";
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    logoutApi().catch(() => {});
  }, []);

  // Register global 401 handler so expired/invalid tokens clear local session
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Verify stored token on initial app load by calling GET /api/auth/me
  useEffect(() => {
    let isMounted = true;

    async function hydrateUser() {
      const savedToken = getStoredToken();
      if (!savedToken) {
        if (isMounted) {
          setLoading(false);
        }
        return;
      }

      try {
        const data = await getMeApi();
        if (isMounted) {
          setToken(savedToken);
          setUser(data.user);
        }
      } catch {
        // Invalid or expired token — clear local session
        if (isMounted) {
          clearStoredToken();
          setToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    hydrateUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginApi(credentials);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerApi(payload);
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await getMeApi();
    setUser(data.user);
    return data.user;
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider.");
  }
  return context;
}
