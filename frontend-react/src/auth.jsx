import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  LOGOUT_EVENT,
  apiFetch,
  clearSession,
  getStoredUser,
  getToken,
  saveSession,
} from "./api";

const AuthCtx = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  // Start from the saved session so the navbar is correct on the first paint.
  const [user, setUser] = useState(() => (getToken() ? getStoredUser() : null));

  // Ask the server whether the saved token is still valid (and refresh the
  // profile). If it expired, apiFetch clears the session and we log out below.
  useEffect(() => {
    if (!getToken()) return;

    let active = true;

    apiFetch("/api/auth/me", { auth: true })
      .then((data) => {
        if (!active || !data?.user) return;
        saveSession(getToken(), data.user);
        setUser(data.user);
      })
      .catch(() => {
        /* 401 is handled by the logout event; other errors keep the saved user */
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener(LOGOUT_EVENT, onLogout);
    return () => window.removeEventListener(LOGOUT_EVENT, onLogout);
  }, []);

  // Called with the response of /api/auth/login or /api/auth/register
  const signIn = useCallback((data) => {
    saveSession(data.access_token, data.user);
    setUser(data.user);
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, signIn, signOut }),
    [user, signIn, signOut]
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
