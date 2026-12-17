
import { createContext } from "react";

import type { Language } from "../../i18n/languages";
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
  /** Cambia el idioma y, con sesión iniciada, lo guarda en la cuenta. */
  updateLanguage: (language: Language) => Promise<void>;
}

export const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);
