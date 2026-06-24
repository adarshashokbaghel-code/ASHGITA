"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoginModal } from "@/components/auth/LoginModal";

interface AuthContextValue {
  authenticated: boolean;
  checking: boolean;
  openLogin: (redirectTo?: string) => void;
  closeLogin: () => void;
  requireAuth: (onSuccess: () => void) => void;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [open, setOpen] = useState(false);
  const [redirectTo, setRedirectTo] = useState<string | undefined>();
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session");
      const data = (await res.json()) as { authenticated: boolean };
      setAuthenticated(data.authenticated);
    } catch {
      setAuthenticated(false);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (searchParams.get("login") === "1" && !checking && !authenticated) {
      setRedirectTo("/campaign");
      setPendingAction(null);
      setOpen(true);
      router.replace("/", { scroll: false });
    }
  }, [searchParams, checking, authenticated, router]);

  const closeLogin = useCallback(() => {
    setOpen(false);
    setRedirectTo(undefined);
    setPendingAction(null);
  }, []);

  const openLogin = useCallback((to?: string) => {
    setPendingAction(null);
    setRedirectTo(to);
    setOpen(true);
  }, []);

  const requireAuth = useCallback(
    (onSuccess: () => void) => {
      if (authenticated) {
        onSuccess();
        return;
      }
      setRedirectTo(undefined);
      setPendingAction(() => onSuccess);
      setOpen(true);
    },
    [authenticated]
  );

  const handleLoginSuccess = useCallback(() => {
    setAuthenticated(true);
    setOpen(false);

    if (pendingAction) {
      pendingAction();
      setPendingAction(null);
      return;
    }

    if (redirectTo) {
      router.push(redirectTo);
      setRedirectTo(undefined);
    }
  }, [pendingAction, redirectTo, router]);

  return (
    <AuthContext.Provider
      value={{
        authenticated,
        checking,
        openLogin,
        closeLogin,
        requireAuth,
        refreshSession,
      }}
    >
      {children}
      <LoginModal open={open} onClose={closeLogin} onSuccess={handleLoginSuccess} />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
