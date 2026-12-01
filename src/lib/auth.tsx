import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import {
  AuthContext,
  type AuthContextValue,
  type AuthUser,
  type Credentials,
  type Registration,
} from "@/lib/auth-context";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const result = await api<{ user: AuthUser | null }>("/api/auth/me");
      setUser(result.user);
      setError(null);
    } catch (reason) {
      setUser(null);
      setError(reason instanceof Error ? reason.message : "Could not check your sign-in status.");
      throw reason;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);

  const signIn = useCallback(async (credentials: Credentials) => {
    const result = await api<{ user: AuthUser }>("/api/auth/login", {
      method: "POST",
      body: credentials,
    });
    setUser(result.user);
    setError(null);
    return result.user;
  }, []);

  const register = useCallback(async (registration: Registration) => {
    const result = await api<{ user: AuthUser }>("/api/auth/register", {
      method: "POST",
      body: registration,
    });
    setUser(result.user);
    setError(null);
    return result.user;
  }, []);

  const signOut = useCallback(async () => {
    await api<{ success: boolean }>("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, error, signIn, register, signOut, refresh }),
    [user, loading, error, signIn, register, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
