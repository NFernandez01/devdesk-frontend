import api, { refreshAuthSession } from "../../lib/api";

import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
  ProfileData,
} from "../../types/auth";
import type { Language } from "../../i18n/languages";
import type { User } from "../../types/user";

export async function login(
  credentials: LoginCredentials,
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    credentials,
  );

  return response.data;
}

export async function register(
  data: RegisterData,
): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>(
    "/auth/register",
    data,
  );

  return response.data;
}

export async function refreshSession(): Promise<AuthResponse> {
  const data = await refreshAuthSession();

  return {
    success: true,
    message: "Session refreshed successfully",
    data,
  };
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}

/** Guarda el idioma de la interfaz en la cuenta. */
export async function updatePreferences(locale: Language): Promise<User> {
  const response = await api.patch<{ data: User }>("/auth/preferences", { locale });
  return response.data.data;
}

export async function updateProfile(data: ProfileData): Promise<User> {
  const response = await api.patch<{ data: User }>("/auth/profile", data);
  return response.data.data;
}