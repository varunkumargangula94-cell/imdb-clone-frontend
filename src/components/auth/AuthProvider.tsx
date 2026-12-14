"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import type { SessionUser } from "@/lib/auth/session";
import type { Role } from "@/lib/security/policy";

interface AuthContextValue {
  user: SessionUser | null;
  isSigningIn: boolean;
  signIn: (input: { name: string; email: string; role?: Role }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: SessionUser | null;
}) {
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [isSigningIn, setIsSigningIn] = useState(false);

  const signIn = useCallback(
    async (input: { name: string; email: string; role?: Role }) => {
      setIsSigningIn(true);
      try {
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as { user: SessionUser };
          setUser(data.user);
        }
      } finally {
        setIsSigningIn(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    await fetch("/api/auth/session", { method: "DELETE" });
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isSigningIn, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
