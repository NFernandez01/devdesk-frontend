import type { Language } from "../i18n/languages";
import type { User } from "./user";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  /** Idioma de la pantalla de registro. */
  locale?: Language;
}

export type ProfileData =
  | { name: string; email: string; currentPassword?: never; newPassword?: never }
  | { currentPassword: string; newPassword: string; name?: never; email?: never };

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}
