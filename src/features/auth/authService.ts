import api, { refreshAuthSession } from "../../lib/api";

import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
} from "../../types/auth";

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