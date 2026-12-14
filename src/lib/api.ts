
import axios, {
  type InternalAxiosRequestConfig,
} from "axios";

import { clearSession, getToken, saveSession } from "../features/auth/authStorage";
import type { AuthResponse } from "../types/auth";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let refreshPromise: Promise<AuthResponse["data"]> | null = null;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// This separate client prevents the refresh request from triggering
// the response interceptor recursively.
const refreshClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: unknown) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as
      | RetryableRequestConfig
      | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? "";

    const isAuthEndpoint =
      /^\/?auth\/(login|register|refresh|logout)(?:[/?#]|$)/.test(
        requestUrl,
      );

    if (isAuthEndpoint) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (!refreshPromise) {
      refreshPromise = refreshClient
        .post<AuthResponse>("/auth/refresh")
        .then((response) => {
          const session = response.data.data;

          saveSession(session.token, session.user);

          return session;
        })
        .catch((refreshError: unknown) => {
          clearSession();
          window.dispatchEvent(
            new Event("devdesk:session-expired"),
          );

          throw refreshError;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    try {
      const session = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${session.token}`;

      return api(originalRequest);
    } catch (refreshError: unknown) {
      return Promise.reject(refreshError);
    }
  },
);

export default api;
