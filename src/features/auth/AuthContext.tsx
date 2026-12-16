
import {
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  login,
  register,
  refreshSession,
  logout,
  updateProfile as updateProfileRequest,
} from "./authService";

import { AuthContext } from "./auth-context";
import {
  clearSession,
  saveSession,
  saveUser,
} from "./authStorage";

import type {
  LoginCredentials,
  RegisterData,
  ProfileData,
} from "../../types/auth";

import type { User } from "../../types/user";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    function handleSessionExpired(): void {
      clearSession();
      setUser(null);
    }

    window.addEventListener(
      "devdesk:session-expired",
      handleSessionExpired,
    );

    async function initializeSession(): Promise<void> {
      try {
        const response = await refreshSession();

        if (!active) {
          return;
        }

        saveSession(
          response.data.token,
          response.data.user,
        );

        setUser(response.data.user);
      } catch {
        clearSession();

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    }

    initializeSession();

    return () => {
      active = false;

      window.removeEventListener(
        "devdesk:session-expired",
        handleSessionExpired,
      );
    };
  }, []);

  async function signIn(
    credentials: LoginCredentials,
  ): Promise<void> {
    const response = await login(credentials);

    saveSession(
      response.data.token,
      response.data.user,
    );

    setUser(response.data.user);
  }

  async function signUp(
    data: RegisterData,
  ): Promise<void> {
    const response = await register(data);

    saveSession(
      response.data.token,
      response.data.user,
    );

    setUser(response.data.user);
  }

  async function signOut(): Promise<void> {
    try {
      await logout();
    } finally {
      clearSession();
      setUser(null);
    }
  }

  async function updateProfile(data: ProfileData): Promise<void> {
    const updatedUser = await updateProfileRequest(data);
    saveUser(updatedUser);
    setUser(updatedUser);
  }

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isInitializing,
    signIn,
    signUp,
    signOut,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
