import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { LoginRequest, User } from "@x02/shared";
import {
  getMe,
  login as loginRequest,
  logout as logoutRequest,
} from "../api/auth.ts";
import { AuthContext } from "./auth-context.ts";
import type { AuthStatus } from "./auth-context.ts";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const authRequestVersion = useRef(0);

  // Resolve the HTTP-only session cookie on every app start/refresh.
  useEffect(() => {
    let active = true;
    const requestVersion = authRequestVersion.current;

    getMe()
      .then(({ user: currentUser }) => {
        if (!active || requestVersion !== authRequestVersion.current) return;
        setUser(currentUser);
        setStatus("authenticated");
      })
      .catch(() => {
        if (!active || requestVersion !== authRequestVersion.current) return;
        setUser(null);
        setStatus("anonymous");
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(body: LoginRequest) {
    const requestVersion = ++authRequestVersion.current;
    try {
      const response = await loginRequest(body);
      if (requestVersion !== authRequestVersion.current) return;
      setUser(response.user);
      setStatus("authenticated");
    } catch (error) {
      if (requestVersion === authRequestVersion.current && !user) {
        setStatus("anonymous");
      }
      throw error;
    }
  }

  async function logout() {
    // Keep the user signed in locally if the server cannot invalidate the session.
    await logoutRequest();
    authRequestVersion.current += 1;
    setUser(null);
    setStatus("anonymous");
  }

  return (
    <AuthContext.Provider value={{ user, status, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
