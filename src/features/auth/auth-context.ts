
import { createContext } from "react";

import type { User } from "../../types/user";

import type {
  LoginCredentials,
  RegisterData,
  ProfileData,
} from "../../types/auth";

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isInitializing: boolean;

  signIn: (credentials: LoginCredentials) => Promise<void>;
  signUp: (data: RegisterData) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (data: ProfileData) => Promise<void>;
}

export const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);
