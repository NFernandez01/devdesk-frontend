import api from "../../lib/api";

import type {
  AuthResponse,
  LoginCredentials,
  RegisterData,
} from "../../types/auth";

let refreshPromise: Promise<AuthResponse> | null = null;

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

export function refreshSession(): Promise<AuthResponse> {
  if (!refreshPromise) {
    refreshPromise = api
      .post<AuthResponse>("/auth/refresh")
      .then((response) => response.data)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}