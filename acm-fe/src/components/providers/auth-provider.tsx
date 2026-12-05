"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { setUnauthorizedHandler } from "@/lib/api-client";
import { authService, type HrUser } from "@/services/auth.service";

interface AuthContextValue {
  user: HrUser | null;
  isLoading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = React.useState<HrUser | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      router.replace("/sign-in");
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [router]);

  React.useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const currentUser = await authService.getMe();
        if (active) {
          setUser(currentUser);
          setIsLoading(false);
        }
      } catch {
        if (active) {
          setUser(null);
          setIsLoading(false);
          router.replace("/sign-in");
        }
      }
    }

    // HttpOnly refresh cookies can only be updated by browser-initiated requests,
    // so session bootstrap and 401->refresh recovery run in this client guard.
    void verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  const logout = React.useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      router.replace("/sign-in");
    }
  }, [router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg text-text-2 text-sm">
        Checking HR session...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthGuard");
  }
  return ctx;
}
