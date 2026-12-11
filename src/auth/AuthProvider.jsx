import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { apiRequest, clearAccessToken, saveAccessToken } from "../api/client.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      setUser(null);
    }

    window.addEventListener("campusfind:unauthorized", handleUnauthorized);
    const token = window.localStorage.getItem("campusfind.accessToken");
    if (!token) {
      setLoading(false);
    } else {
      apiRequest("/api/auth/me")
        .then((response) => setUser(response.data.user))
        .catch((error) => {
          if (error.status === 401) clearSession();
          else setUser(null);
        })
        .finally(() => setLoading(false));
    }

    return () => window.removeEventListener("campusfind:unauthorized", handleUnauthorized);
  }, [clearSession]);

  const establishSession = useCallback((session) => {
    saveAccessToken(session.token);
    setUser(session.user);
    return session.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await apiRequest("/api/auth/login", { method: "POST", body: credentials });
    return establishSession(response.data);
  }, [establishSession]);

  const register = useCallback(async (details) => {
    const response = await apiRequest("/api/auth/register", { method: "POST", body: details });
    return establishSession(response.data);
  }, [establishSession]);

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
